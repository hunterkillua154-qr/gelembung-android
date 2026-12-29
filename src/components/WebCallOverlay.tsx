import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import { ActiveCallSession } from '../utils/useCoupleRealtime';

interface WebCallOverlayProps {
  call: ActiveCallSession;
  spaceCode: string;
  partnerOnline: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  micMuted: boolean;
  camEnabled: boolean;
  facingMode: 'user' | 'environment';
  onAccept: () => void;
  onEndOrDecline: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onSwitchCamera: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WebCallOverlay: React.FC<WebCallOverlayProps> = ({
  call,
  spaceCode,
  partnerOnline,
  localStream,
  remoteStream,
  micMuted,
  camEnabled,
  facingMode,
  onAccept,
  onEndOrDecline,
  onToggleMic,
  onToggleCam,
  onSwitchCamera,
}) => {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const partnerInitial = call.peerName.trim().charAt(0).toUpperCase() || 'P';
  const isIncomingRinging = call.direction === 'incoming' && call.status === 'ringing';
  const isVideo = call.callType === 'video';

  useEffect(() => {
    const el = localVideoRef.current;
    if (!el) return;
    el.srcObject = localStream;
    if (localStream) {
      el.play().catch(() => {});
    }
  }, [localStream, call.callId, isIncomingRinging, camEnabled]);

  useEffect(() => {
    setRemoteVideoReady(false);
    setAutoplayBlocked(false);

    if (!remoteStream) return;
    const videoTracks = remoteStream.getVideoTracks();
    const audioTracks = remoteStream.getAudioTracks();

    if (isVideo && remoteVideoRef.current) {
      const vid = remoteVideoRef.current;
      vid.muted = true;
      vid.srcObject = videoTracks.length > 0 ? new MediaStream(videoTracks) : remoteStream;
      vid.play().catch(() => {});
      if (videoTracks.length > 0) {
        const vt = videoTracks[0];
        if (vt.readyState === 'live' && !vt.muted) {
          setRemoteVideoReady(true);
        }
        vt.onunmute = () => {
          setRemoteVideoReady(true);
          vid.play().catch(() => {});
        };
      }
    }

    if (remoteAudioRef.current && audioTracks.length > 0) {
      const aud = remoteAudioRef.current;
      aud.muted = false;
      aud.volume = 1;
      aud.srcObject = new MediaStream(audioTracks);
      aud.play().catch((err: unknown) => {
        const name = (err as { name?: string })?.name;
        if (name === 'AbortError') {
          window.setTimeout(() => {
            aud.play().catch(() => {});
          }, 150);
        } else {
          setAutoplayBlocked(true);
        }
      });
    }
  }, [remoteStream, isVideo, call.callId]);

  const handleManualUnlockAudio = () => {
    setAutoplayBlocked(false);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = false;
      remoteAudioRef.current.volume = 1;
      remoteAudioRef.current.play().catch(() => {});
    }
    if (isVideo && remoteVideoRef.current) {
      remoteVideoRef.current.play().catch(() => {});
    }
  };

  if (isIncomingRinging) {
    return (
      <div className="fixed inset-0 z-50 bg-[#141C17]/95 text-white flex flex-col items-center justify-between p-8">
        <div className="text-center space-y-1">
          <span className="text-xs font-medium text-[#A8D5BA] uppercase tracking-wider">
            {isVideo ? '📹 Video Call Masuk' : '📞 Telepon Suara Masuk'}
          </span>
          <p className="text-[11px] text-[#A9BEB1]">Ruang Berdua · {spaceCode}</p>
        </div>

        <div className="flex flex-col items-center gap-4 text-center">
          <div className="h-28 w-28 rounded-full bg-[#2F6F4F] border-4 border-[#A8D5BA]/60 flex items-center justify-center text-4xl font-display font-bold shadow-xl animate-pulse">
            {partnerInitial}
          </div>
          <div>
            <h3 className="font-display text-3xl font-semibold">{call.peerName}</h3>
            <p className="text-sm text-[#C5D5CA] mt-1">Sedang memanggilmu...</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-12 pb-6">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onEndOrDecline}
              className="h-16 w-16 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white flex items-center justify-center shadow-lg cursor-pointer"
              aria-label="Tolak panggilan"
            >
              <PhoneOff className="h-7 w-7" />
            </button>
            <span className="text-xs text-[#C5D5CA]">Tolak</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onAccept}
              className="h-16 w-16 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white flex items-center justify-center shadow-lg cursor-pointer"
              aria-label="Terima panggilan"
            >
              {isVideo ? <Video className="h-7 w-7" /> : <Phone className="h-7 w-7" />}
            </button>
            <span className="text-xs text-[#A8D5BA] font-semibold">Terima</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#141C17] text-white flex flex-col items-center justify-between p-4 sm:p-6">
      <audio ref={remoteAudioRef} autoPlay playsInline className="sr-only pointer-events-none" />

      <div className="w-full max-w-2xl flex items-center justify-between text-xs text-[#C5D5CA] z-20">
        <span>
          {isVideo ? '📹 Video Call Berdua' : '📞 Telepon Suara Berdua'} · {spaceCode}
        </span>
        <span className="font-mono-tabular font-semibold text-[#A8D5BA]">
          {call.status === 'connected'
            ? formatDuration(call.seconds)
            : call.status === 'connecting'
            ? 'Menghubungkan...'
            : 'Memanggil...'}
        </span>
      </div>

      <div className="relative w-full max-w-2xl flex-1 my-3 rounded-3xl overflow-hidden bg-[#1D2721] border border-[#2E3D34] flex items-center justify-center">
        {/* Remote Video (partner's face & voice) */}
        {isVideo && (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            onLoadedMetadata={() => setRemoteVideoReady(true)}
            onLoadedData={() => setRemoteVideoReady(true)}
            onPlaying={() => setRemoteVideoReady(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              remoteVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Local Self-View PiP in Video Call */}
        {isVideo && localStream && (
          <div className="absolute right-3 top-3 z-20 w-24 h-36 sm:w-32 sm:h-44 rounded-2xl overflow-hidden border-2 border-[#A8D5BA] bg-[#141C17] shadow-lg">
            {camEnabled ? (
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[11px] text-[#A9BEB1] gap-1">
                <VideoOff className="h-5 w-5" />
                <span>Kamera mati</span>
              </div>
            )}
          </div>
        )}

        {/* Center Avatar & Honest Status while ringing / audio-only / waiting video frames */}
        {(!isVideo || !remoteVideoReady) && (
          <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
            <div className="h-24 w-24 rounded-full bg-[#2F6F4F] border-4 border-[#A8D5BA]/50 flex items-center justify-center text-3xl font-display font-bold shadow-lg">
              {partnerInitial}
            </div>
            <div>
              <h3 className="font-display text-2xl font-semibold">{call.peerName}</h3>
              <p className="text-sm text-[#C5D5CA] mt-1">
                {call.errorText
                  ? call.errorText
                  : call.status === 'connected'
                  ? isVideo
                    ? `Suara tersambung · Menunggu kamera ${call.peerName}...`
                    : `Suara tersambung · ${formatDuration(call.seconds)}`
                  : call.status === 'connecting'
                  ? `Menyambungkan suara${isVideo ? ' & kamera' : ''} dengan ${call.peerName}...`
                  : partnerOnline
                  ? `Berdering di perangkat ${call.peerName}...`
                  : `Memanggil ${call.peerName} (pastikan ${call.peerName} membuka web ini di kode ruang ${spaceCode})`}
              </p>
            </div>
          </div>
        )}

        {autoplayBlocked && (
          <button
            type="button"
            onClick={handleManualUnlockAudio}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-full bg-[#2F6F4F] px-4 py-2 text-xs font-semibold text-white shadow-lg cursor-pointer"
          >
            <Volume2 className="h-4 w-4" /> Ketuk untuk nyalakan suara pasangan
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 sm:gap-4 pb-2 z-20">
        <button
          type="button"
          onClick={onToggleMic}
          className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer ${
            micMuted ? 'bg-white text-[#141C17]' : 'bg-white/15 text-white'
          }`}
          aria-label="Mute mikrofon"
        >
          {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        {isVideo && (
          <>
            <button
              type="button"
              onClick={onToggleCam}
              className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer ${
                !camEnabled ? 'bg-white text-[#141C17]' : 'bg-white/15 text-white'
              }`}
              aria-label="Kamera on/off"
            >
              {camEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={onSwitchCamera}
              className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                facingMode === 'environment'
                  ? 'bg-[#2F6F4F] text-white ring-2 ring-[#A8D5BA]/60'
                  : 'bg-white/15 text-white'
              }`}
              aria-label="Putar kamera depan/belakang"
              title={facingMode === 'environment' ? 'Kamera Belakang Aktif (Ketuk untuk Depan)' : 'Kamera Depan Aktif (Ketuk untuk Belakang)'}
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onEndOrDecline}
          className="h-14 w-14 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white flex items-center justify-center cursor-pointer shadow-lg"
          aria-label="Akhiri panggilan"
        >
          <PhoneOff className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
};
