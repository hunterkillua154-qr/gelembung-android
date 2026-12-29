import { useCallback, useEffect, useRef, useState } from 'react';
import { BirthdayCelebrationState, ChatMessage, PartnerId, WatchPartyState } from '../types/appTypes';
import { FlowerGardenState } from './flowerGarden';
import {
  requestExternalNotifPermission,
  showExternalNotification,
  startCallRingLoop,
  stopCallRingLoop,
} from './soundEffects';

export type CallType = 'audio' | 'video';

export interface ActiveCallSession {
  callId: string;
  callType: CallType;
  direction: 'outgoing' | 'incoming';
  status: 'ringing' | 'connecting' | 'connected';
  peerName: string;
  seconds: number;
  errorText: string | null;
}

interface UseCoupleRealtimeOptions {
  spaceCode: string;
  activePartner: PartnerId;
  myName: string;
  partnerName: string;
  onSyncMessages: (msgs: ChatMessage[]) => void;
  onRemoteChatMessage: (msg: ChatMessage) => void;
  onRemoteChatReact: (msgId: string, emoji: string) => void;
  onRemoteChatDelete: (msgId: string) => void;
  onRemoteChatRead: (readerId: PartnerId) => void;
  onRemoteKangenPing: (senderName: string, quote: string) => void;
  onAppendCallLog: (text: string) => void;
  onRemoteWatchSync?: (watchState: WatchPartyState | null) => void;
  onRemoteBirthdaySync?: (birthdayState: BirthdayCelebrationState | null) => void;
  onRemoteGameSync?: (data: {
    gameId?: string;
    payload?: unknown;
    gameStates?: Record<string, unknown>;
  }) => void;
  onRemoteGardenSync?: (gardenState: FlowerGardenState | null) => void;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  {
    urls: [
      'stun:stun.l.google.com:19302',
      'stun:stun1.l.google.com:19302',
      'stun:stun2.l.google.com:19302',
      'stun:stun3.l.google.com:19302',
      'stun:stun.cloudflare.com:3478',
    ],
  },
  {
    urls: [
      'turn:global.relay.metered.ca:80',
      'turn:global.relay.metered.ca:443',
      'turn:global.relay.metered.ca:443?transport=tcp',
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

function formatDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function useCoupleRealtime(opts: UseCoupleRealtimeOptions) {
  const {
    spaceCode,
    activePartner,
    myName,
    partnerName,
    onSyncMessages,
    onRemoteChatMessage,
    onRemoteChatReact,
    onRemoteChatDelete,
    onRemoteChatRead,
    onRemoteKangenPing,
    onAppendCallLog,
    onRemoteWatchSync,
    onRemoteBirthdaySync,
    onRemoteGameSync,
    onRemoteGardenSync,
  } = opts;

  const [wsConnected, setWsConnected] = useState(false);
  const [onlinePartners, setOnlinePartners] = useState<PartnerId[]>([]);
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [camEnabled, setCamEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const activeCallRef = useRef<ActiveCallSession | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>(DEFAULT_ICE_SERVERS);
  const pendingOfferRef = useRef<{ callId: string; sdp: string } | null>(null);
  const pendingCandidatesRef = useRef<Array<{ callId: string; candidate: RTCIceCandidateInit }>>([]);
  const iceRestartedRef = useRef(false);

  // Keep latest callbacks in refs to avoid reconnecting socket on every render
  const cbRef = useRef({
    onSyncMessages,
    onRemoteChatMessage,
    onRemoteChatReact,
    onRemoteChatDelete,
    onRemoteChatRead,
    onRemoteKangenPing,
    onAppendCallLog,
    onRemoteWatchSync,
    onRemoteBirthdaySync,
    onRemoteGameSync,
    onRemoteGardenSync,
  });
  cbRef.current = {
    onSyncMessages,
    onRemoteChatMessage,
    onRemoteChatReact,
    onRemoteChatDelete,
    onRemoteChatRead,
    onRemoteKangenPing,
    onAppendCallLog,
    onRemoteWatchSync,
    onRemoteBirthdaySync,
    onRemoteGameSync,
    onRemoteGardenSync,
  };

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  // Pre-fetch ICE servers (STUN + optional TURN from /api/ice-servers)
  useEffect(() => {
    let alive = true;
    fetch('/api/ice-servers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { iceServers?: RTCIceServer[] } | null) => {
        if (alive && data?.iceServers && data.iceServers.length > 0) {
          iceServersRef.current = data.iceServers;
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const cleanupPeerAndMedia = useCallback(() => {
    stopCallRingLoop();
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // Ignore close error
      }
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    remoteStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingCandidatesRef.current = [];
    iceRestartedRef.current = false;
    setLocalStream(null);
    setRemoteStream(null);
    setMicMuted(false);
    setCamEnabled(true);
    setFacingMode('user');
  }, []);

  const flushCandidates = useCallback(async (callId: string) => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    const queue = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const item of queue) {
      if (item.callId === callId) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(item.candidate));
        } catch {
          // Ignore malformed candidate
        }
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    (callId: string, stream: MediaStream, direction: 'outgoing' | 'incoming') => {
      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
        iceCandidatePoolSize: 4,
        bundlePolicy: 'max-bundle',
        rtcpMuxPolicy: 'require',
      });

      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      const rStream = new MediaStream();
      remoteStreamRef.current = rStream;
      setRemoteStream(rStream);

      pc.ontrack = (ev) => {
        const incomingTracks =
          ev.streams && ev.streams[0]
            ? ev.streams[0].getTracks()
            : ev.track
            ? [ev.track]
            : [];
        incomingTracks.forEach((t) => {
          if (!rStream.getTracks().some((ex) => ex.id === t.id)) {
            rStream.addTrack(t);
          }
          t.onunmute = () => {
            setRemoteStream(new MediaStream(rStream.getTracks()));
          };
        });
        // Trigger React update with fresh wrapper reference so video/audio rebind
        setRemoteStream(new MediaStream(rStream.getTracks()));
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendWs({
            type: 'call:ice',
            callId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      const handleConnState = () => {
        const st = pc.connectionState;
        const iceSt = pc.iceConnectionState;
        if (st === 'connected' || iceSt === 'connected' || iceSt === 'completed') {
          stopCallRingLoop();
          iceRestartedRef.current = false;
          setActiveCall((prev) =>
            prev && prev.callId === callId
              ? { ...prev, status: 'connected', errorText: null }
              : prev
          );
        } else if (st === 'failed' || iceSt === 'failed') {
          if (direction === 'outgoing' && !iceRestartedRef.current) {
            iceRestartedRef.current = true;
            setActiveCall((prev) =>
              prev && prev.callId === callId
                ? { ...prev, errorText: 'Menyambungkan ulang jaringan...' }
                : prev
            );
            pc.createOffer({ iceRestart: true })
              .then((offer) => pc.setLocalDescription(offer).then(() => offer))
              .then((offer) => {
                if (offer.sdp) {
                  sendWs({ type: 'call:offer', callId, sdp: offer.sdp });
                }
              })
              .catch(() => {});
          } else {
            setActiveCall((prev) =>
              prev && prev.callId === callId
                ? {
                    ...prev,
                    errorText: 'Koneksi P2P terblokir jaringan/NAT. Coba pakai Wi-Fi atau aktifkan TURN server.',
                  }
                : prev
            );
          }
        }
      };

      pc.onconnectionstatechange = handleConnState;
      pc.oniceconnectionstatechange = handleConnState;
      pcRef.current = pc;
      return pc;
    },
    [sendWs]
  );

  const acquireUserMedia = useCallback(async (callType: CallType): Promise<MediaStream> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Browser tidak mendukung akses mikrofon/kamera.');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video:
          callType === 'video'
            ? { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } }
            : false,
      });
    } catch (err) {
      // Fallback without strict constraints in case device camera fails resolution
      if (callType === 'video') {
        try {
          return await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        } catch {
          // Last fallback: audio only so voice still connects even if camera is unavailable
          return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        }
      }
      throw err;
    }
  }, []);

  const applyOfferAsCallee = useCallback(
    async (callId: string, sdp: string) => {
      const pc = pcRef.current;
      if (!pc) {
        pendingOfferRef.current = { callId, sdp };
        return;
      }
      if (pc.remoteDescription?.type === 'offer' && pc.remoteDescription.sdp === sdp) {
        return;
      }
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp });
        await flushCandidates(callId);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (answer.sdp) {
          sendWs({ type: 'call:answer', callId, sdp: answer.sdp });
        }
      } catch {
        setActiveCall((prev) =>
          prev && prev.callId === callId
            ? { ...prev, errorText: 'Gagal memproses sinyal panggilan masuk.' }
            : prev
        );
      }
    },
    [flushCandidates, sendWs]
  );

  // Connect WebSocket signaling room
  useEffect(() => {
    let closedByEffect = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;

    const connect = () => {
      if (closedByEffect) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'join',
            spaceCode,
            partnerId: activePartner,
            name: myName,
          })
        );
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20_000);
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(data.type || '');
        if (type === 'pong' || type === 'ping') return;

        if (type === 'presence') {
          const list = Array.isArray(data.onlinePartners)
            ? (data.onlinePartners as PartnerId[])
            : [];
          setOnlinePartners(list);
          return;
        }

        if (type === 'chat:sync' && Array.isArray(data.messages)) {
          cbRef.current.onSyncMessages(data.messages as ChatMessage[]);
          return;
        }
        if (type === 'chat:message' && data.message) {
          cbRef.current.onRemoteChatMessage(data.message as ChatMessage);
          return;
        }
        if (type === 'chat:react') {
          cbRef.current.onRemoteChatReact(String(data.msgId || ''), String(data.emoji || ''));
          return;
        }
        if (type === 'chat:delete') {
          cbRef.current.onRemoteChatDelete(String(data.msgId || ''));
          return;
        }
        if (type === 'chat:read') {
          cbRef.current.onRemoteChatRead(data.readerId === 'raka' ? 'raka' : 'dira');
          return;
        }
        if (type === 'ping:kangen') {
          const senderName = String(data.senderName || partnerName);
          const quote = String(data.quote || '');
          cbRef.current.onRemoteKangenPing(senderName, quote);
          return;
        }

        if (type === 'call:incoming') {
          const callId = String(data.callId || '');
          const callType: CallType = data.callType === 'video' ? 'video' : 'audio';
          const callerName = String(data.callerName || partnerName);
          if (!callId || activeCallRef.current?.callId === callId) return;

          cleanupPeerAndMedia();
          requestExternalNotifPermission();
          startCallRingLoop();
          showExternalNotification(
            callType === 'video'
              ? `📹 Video Call Masuk dari ${callerName}`
              : `📞 Telepon Masuk dari ${callerName}`,
            'Ketuk untuk menerima panggilan di Tumbuh Berdua',
            'call-incoming'
          );
          setActiveCall({
            callId,
            callType,
            direction: 'incoming',
            status: 'ringing',
            peerName: callerName,
            seconds: 0,
            errorText: null,
          });
          return;
        }

        if (type === 'call:accepted') {
          const callId = String(data.callId || '');
          stopCallRingLoop();
          setActiveCall((prev) =>
            prev && prev.callId === callId && prev.status === 'ringing'
              ? { ...prev, status: 'connecting', errorText: null }
              : prev
          );
          return;
        }

        if (type === 'call:offer') {
          const callId = String(data.callId || '');
          const sdp = typeof data.sdp === 'string' ? data.sdp : '';
          if (!callId || !sdp) return;
          const cur = activeCallRef.current;
          if (cur && cur.callId === callId && cur.direction === 'incoming') {
            if (cur.status !== 'ringing' && pcRef.current) {
              void applyOfferAsCallee(callId, sdp);
            } else {
              pendingOfferRef.current = { callId, sdp };
            }
          }
          return;
        }

        if (type === 'call:answer') {
          const callId = String(data.callId || '');
          const sdp = typeof data.sdp === 'string' ? data.sdp : '';
          const pc = pcRef.current;
          if (!pc || !sdp || activeCallRef.current?.callId !== callId) return;
          if (pc.signalingState !== 'have-local-offer') return;
          pc.setRemoteDescription({ type: 'answer', sdp })
            .then(() => flushCandidates(callId))
            .catch(() => {});
          return;
        }

        if (type === 'call:ice') {
          const callId = String(data.callId || '');
          const candidate = data.candidate as RTCIceCandidateInit | undefined;
          if (!callId || !candidate) return;
          const pc = pcRef.current;
          if (pc && pc.remoteDescription && activeCallRef.current?.callId === callId) {
            pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
          } else {
            pendingCandidatesRef.current.push({ callId, candidate });
          }
          return;
        }

        if (type === 'call:ended') {
          const cur = activeCallRef.current;
          if (!cur) return;
          cleanupPeerAndMedia();
          setActiveCall(null);
          return;
        }

        if (type === 'watch:sync') {
          const wsState = (data.watchState as WatchPartyState | null) ?? null;
          cbRef.current.onRemoteWatchSync?.(wsState);
          return;
        }

        if (type === 'birthday:sync') {
          const bState = (data.birthdayState as BirthdayCelebrationState | null) ?? null;
          cbRef.current.onRemoteBirthdaySync?.(bState);
          return;
        }

        if (type === 'game:sync') {
          cbRef.current.onRemoteGameSync?.({
            gameId: typeof data.gameId === 'string' ? data.gameId : undefined,
            payload: data.payload,
            gameStates: (data.gameStates as Record<string, unknown> | undefined) ?? undefined,
          });
          return;
        }

        if (type === 'garden:sync') {
          const gState = (data.gardenState as FlowerGardenState | null) ?? null;
          cbRef.current.onRemoteGardenSync?.(gState);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        setOnlinePartners([]);
        if (pingTimer !== null) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!closedByEffect) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closedByEffect = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (pingTimer !== null) window.clearInterval(pingTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [
    spaceCode,
    activePartner,
    myName,
    partnerName,
    applyOfferAsCallee,
    cleanupPeerAndMedia,
    flushCandidates,
  ]);

  // Live duration timer once connected
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'connected') return;
    const t = window.setInterval(() => {
      setActiveCall((prev) =>
        prev && prev.status === 'connected' ? { ...prev, seconds: prev.seconds + 1 } : prev
      );
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeCall?.callId, activeCall?.status]);

  const startCall = useCallback(
    async (callType: CallType) => {
      cleanupPeerAndMedia();
      const callId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `call-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setActiveCall({
        callId,
        callType,
        direction: 'outgoing',
        status: 'ringing',
        peerName: partnerName,
        seconds: 0,
        errorText: null,
      });

      try {
        const stream = await acquireUserMedia(callType);
        localStreamRef.current = stream;
        setLocalStream(stream);

        requestExternalNotifPermission();
        startCallRingLoop();

        sendWs({ type: 'call:start', callId, callType });

        const pc = createPeerConnection(callId, stream, 'outgoing');
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: callType === 'video',
        });
        await pc.setLocalDescription(offer);
        if (offer.sdp) {
          sendWs({ type: 'call:offer', callId, sdp: offer.sdp });
        }
      } catch (err) {
        stopCallRingLoop();
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Izin mikrofon/kamera ditolak di browser. Aktifkan izin dulu ya.'
            : 'Kamera/mikrofon tidak dapat diakses di perangkat ini.';
        setActiveCall((prev) => (prev ? { ...prev, errorText: msg } : null));
      }
    },
    [acquireUserMedia, cleanupPeerAndMedia, createPeerConnection, partnerName, sendWs]
  );

  const acceptIncomingCall = useCallback(async () => {
    const cur = activeCallRef.current;
    if (!cur || cur.direction !== 'incoming') return;
    stopCallRingLoop();
    const nextConnecting: ActiveCallSession = { ...cur, status: 'connecting', errorText: null };
    activeCallRef.current = nextConnecting;
    setActiveCall(nextConnecting);

    try {
      const stream = await acquireUserMedia(cur.callType);
      localStreamRef.current = stream;
      setLocalStream(stream);

      createPeerConnection(cur.callId, stream, 'incoming');
      sendWs({ type: 'call:accept', callId: cur.callId });

      if (pendingOfferRef.current && pendingOfferRef.current.callId === cur.callId) {
        const { sdp } = pendingOfferRef.current;
        pendingOfferRef.current = null;
        await applyOfferAsCallee(cur.callId, sdp);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Izin mikrofon/kamera ditolak di browser. Aktifkan izin lalu coba lagi.'
          : 'Gagal membuka mikrofon/kamera perangkat.';
      setActiveCall((prev) => (prev ? { ...prev, errorText: msg } : null));
    }
  }, [acquireUserMedia, applyOfferAsCallee, createPeerConnection, sendWs]);

  const endOrDeclineCall = useCallback(() => {
    const cur = activeCallRef.current;
    cleanupPeerAndMedia();
    setActiveCall(null);
    if (!cur) return;

    const isDecline = cur.direction === 'incoming' && cur.status === 'ringing';
    sendWs({
      type: isDecline ? 'call:decline' : 'call:end',
      callId: cur.callId,
    });

    if (cur.direction === 'outgoing' || cur.seconds > 0) {
      const label = cur.callType === 'video' ? '📹 Video Call' : '📞 Panggilan Suara';
      const detail =
        cur.seconds > 0 ? `${label} · ${formatDur(cur.seconds)}` : `${label} · Dibatalkan`;
      cbRef.current.onAppendCallLog(detail);
    }
  }, [cleanupPeerAndMedia, sendWs]);

  const toggleMic = useCallback(() => {
    setMicMuted((prev) => {
      const next = !prev;
      localStreamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
      return next;
    });
  }, []);

  const toggleCam = useCallback(() => {
    setCamEnabled((prev) => {
      const next = !prev;
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
      return next;
    });
  }, []);

  const switchCamera = useCallback(async () => {
    const stream = localStreamRef.current;
    const pc = pcRef.current;
    if (!stream || !pc || !navigator.mediaDevices?.getUserMedia) return;

    const prevFacing = facingMode;
    const nextFacing: 'user' | 'environment' = prevFacing === 'user' ? 'environment' : 'user';
    const currentVideoTrack = stream.getVideoTracks()[0];
    const prevDeviceId = currentVideoTrack?.getSettings?.().deviceId || '';
    const sender =
      pc.getSenders().find((s) => s.track?.kind === 'video') ||
      pc.getTransceivers?.().find((tr) => tr.receiver?.track?.kind === 'video')?.sender ||
      null;

    // Stop current camera track BEFORE opening the opposite sensor (required on mobile Android/iOS)
    stream.getVideoTracks().forEach((old) => {
      try {
        old.stop();
      } catch {
        // Ignore stop errors
      }
      stream.removeTrack(old);
    });
    setLocalStream(new MediaStream(stream.getTracks()));

    await new Promise((resolve) => setTimeout(resolve, 100));

    const acquireForFacing = async (
      target: 'user' | 'environment',
      excludeDeviceId: string
    ): Promise<MediaStreamTrack | null> => {
      let videoInputs: MediaDeviceInfo[] = [];
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        videoInputs = all.filter((d) => d.kind === 'videoinput');
      } catch {
        videoInputs = [];
      }

      const wantBack = target === 'environment';
      const backRe = /back|rear|belakang|environment|facing back/i;
      const frontRe = /front|depan|user|facing front|selfie/i;
      const candidateIds: string[] = [];

      for (const dev of videoInputs) {
        if (!dev.deviceId) continue;
        const lbl = dev.label || '';
        const matches = wantBack
          ? backRe.test(lbl) && !frontRe.test(lbl)
          : frontRe.test(lbl) && !backRe.test(lbl);
        if (matches && dev.deviceId !== excludeDeviceId) {
          candidateIds.push(dev.deviceId);
        }
      }
      for (const dev of videoInputs) {
        if (dev.deviceId && dev.deviceId !== excludeDeviceId && !candidateIds.includes(dev.deviceId)) {
          candidateIds.push(dev.deviceId);
        }
      }

      const attempts: MediaStreamConstraints[] = [
        ...candidateIds.map((did) => ({
          video: { deviceId: { exact: did }, width: { ideal: 720 }, height: { ideal: 1280 } },
          audio: false,
        })),
        { video: { facingMode: { exact: target }, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: false },
        { video: { facingMode: { exact: target } }, audio: false },
        ...candidateIds.map((did) => ({
          video: { deviceId: { exact: did } },
          audio: false,
        })),
        { video: { facingMode: target }, audio: false },
      ];

      for (const constraints of attempts) {
        try {
          const nextCamStream = await navigator.mediaDevices.getUserMedia(constraints);
          const track = nextCamStream.getVideoTracks()[0];
          if (track) return track;
        } catch {
          // Try next constraint
        }
      }
      return null;
    };

    try {
      const newTrack = await acquireForFacing(nextFacing, prevDeviceId);
      if (newTrack) {
        newTrack.enabled = true;
        if (sender) {
          await sender.replaceTrack(newTrack);
        } else {
          pc.addTrack(newTrack, stream);
        }
        stream.addTrack(newTrack);
        setCamEnabled(true);
        setFacingMode(nextFacing);
        setLocalStream(new MediaStream(stream.getTracks()));
        return;
      }

      // Rollback to previous camera if device only has one camera
      const rollbackTrack =
        (await acquireForFacing(prevFacing, '')) ||
        (await navigator.mediaDevices
          .getUserMedia({ video: true, audio: false })
          .then((s) => s.getVideoTracks()[0] || null)
          .catch(() => null));
      if (rollbackTrack) {
        rollbackTrack.enabled = true;
        if (sender) {
          await sender.replaceTrack(rollbackTrack);
        }
        stream.addTrack(rollbackTrack);
        setLocalStream(new MediaStream(stream.getTracks()));
      }
    } catch {
      // Ignore unexpected camera errors
    }
  }, [facingMode]);

  const otherPartner: PartnerId = activePartner === 'dira' ? 'raka' : 'dira';
  const partnerOnline = onlinePartners.includes(otherPartner);

  return {
    wsConnected,
    partnerOnline,
    activeCall,
    localStream,
    remoteStream,
    micMuted,
    camEnabled,
    facingMode,
    startCall,
    acceptIncomingCall,
    endOrDeclineCall,
    toggleMic,
    toggleCam,
    switchCamera,
    sendWs,
  };
}
