import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  ImagePlus,
  Mic,
  Phone,
  Reply,
  Send,
  Smile,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ChatMessage, CoupleSpace, PartnerId } from '../types/appTypes';

interface ChatCallSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  messages: ChatMessage[];
  partnerOnline: boolean;
  onStartAudioCall: () => void;
  onStartVideoCall: () => void;
  onSendMessage: (payload: {
    text: string;
    messageType: ChatMessage['messageType'];
    photoUrl?: string;
    voiceDurationSec?: number;
    replyToText?: string;
  }) => void;
  onReactMessage: (msgId: string, emoji: string) => void;
  onDeleteMessage: (msgId: string) => void;
  onMarkAllRead: () => void;
}

const CHAT_EMOJIS = ['❤️', '💚', '😂', '🥺', '🌸', '😘', '🤗', '🔥', '🙏', '✨'];
const REACTION_CHOICES = ['❤️', '💚', '😂', '🥺', '👍'];

function formatTimeHm(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ChatCallSection: React.FC<ChatCallSectionProps> = ({
  space,
  activePartner,
  messages,
  partnerOnline,
  onStartAudioCall,
  onStartVideoCall,
  onSendMessage,
  onReactMessage,
  onDeleteMessage,
  onMarkAllRead,
}) => {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [activeBubbleMenuId, setActiveBubbleMenuId] = useState<string | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordSec, setRecordSec] = useState(0);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  const myName = activePartner === 'dira' ? space.diraName : space.rakaName;
  const partnerName = activePartner === 'dira' ? space.rakaName : space.diraName;
  const partnerStatus = activePartner === 'dira' ? space.rakaStatus : space.diraStatus;
  const partnerInitial = partnerName.trim().charAt(0).toUpperCase() || 'P';

  useEffect(() => {
    onMarkAllRead();
  }, [activePartner, messages.length, onMarkAllRead]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!recordingVoice) return;
    const t = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [recordingVoice]);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage({
      text: draft.trim(),
      messageType: 'text',
      replyToText: replyTo?.text,
    });
    setDraft('');
    setReplyTo(null);
    setShowEmojiBar(false);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onSendMessage({
        text: 'Mengirim foto kenangan',
        messageType: 'image',
        photoUrl: String(reader.result),
        replyToText: replyTo?.text,
      });
      setReplyTo(null);
    };
    reader.readAsDataURL(file);
  };

  const handleToggleVoiceRecord = () => {
    if (!recordingVoice) {
      setRecordSec(1);
      setRecordingVoice(true);
    } else {
      const dur = Math.max(1, recordSec);
      setRecordingVoice(false);
      setRecordSec(0);
      onSendMessage({
        text: `Pesan suara (${dur} detik)`,
        messageType: 'voice',
        voiceDurationSec: dur,
        replyToText: replyTo?.text,
      });
      setReplyTo(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] overflow-hidden shadow-sm flex flex-col h-[74vh] min-h-[520px]">
        {/* WhatsApp-style Header */}
        <header className="bg-[#2F6F4F] dark:bg-[#192820] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-10 w-10 rounded-full bg-[#A8D5BA] text-[#1E3328] font-display font-bold flex items-center justify-center shrink-0">
              {partnerInitial}
              <span
                className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#2F6F4F] ${
                  partnerOnline ? 'bg-[#4ADE80]' : 'bg-[#9CA3AF]'
                }`}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold truncate">{partnerName}</h2>
              <p className="text-[11px] text-[#D8EDE0] truncate">
                {partnerOnline
                  ? `Online · ${partnerStatus}`
                  : `Ruang ${space.spaceCode} · ${partnerStatus}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onStartVideoCall}
              className="h-9 w-9 rounded-xl bg-white/12 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              title="Video Call"
              aria-label="Mulai Video Call"
            >
              <Video className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onStartAudioCall}
              className="h-9 w-9 rounded-xl bg-white/12 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              title="Telepon Suara"
              aria-label="Mulai Telepon Suara"
            >
              <Phone className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5 bg-[#F4ECE0] dark:bg-[#141C17]">
          <div className="flex justify-center pb-2">
            <span className="rounded-full bg-[#FFFDF7]/90 dark:bg-[#222D27] border border-[#E5DCC8] dark:border-[#2E3D34] px-3 py-1 text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
              🔒 Ruang Interaksi Pribadi {space.diraName} &amp; {space.rakaName}
            </span>
          </div>

          {messages.map((msg) => {
            if (msg.messageType === 'call_log') {
              return (
                <div key={msg.id} className="flex justify-center my-1.5">
                  <div className="rounded-full bg-[#FFFDF7] dark:bg-[#222D27] border border-[#E5DCC8] dark:border-[#2E3D34] px-3.5 py-1 text-xs text-[#475F51] dark:text-[#C5D5CA] shadow-xs">
                    {msg.text} · {formatTimeHm(msg.createdAt)}
                  </div>
                </div>
              );
            }

            const isMine = msg.senderId === activePartner;
            const menuOpen = activeBubbleMenuId === msg.id;

            return (
              <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <div
                  onClick={() => setActiveBubbleMenuId(menuOpen ? null : msg.id)}
                  className={`relative max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-xs cursor-pointer transition-transform ${
                    isMine
                      ? 'bg-[#DCF2D9] dark:bg-[#254D38] text-[#1E3328] dark:text-[#F2EDE4] rounded-tr-xs'
                      : 'bg-[#FFFDF7] dark:bg-[#1D2721] text-[#1E3328] dark:text-[#F2EDE4] border border-[#E5DCC8] dark:border-[#2E3D34] rounded-tl-xs'
                  }`}
                >
                  {msg.replyToText && (
                    <div className="mb-1.5 rounded-lg bg-black/5 dark:bg-white/10 border-l-3 border-[#2F6F4F] dark:border-[#8FC4A3] px-2.5 py-1 text-[11px] opacity-85 line-clamp-2">
                      {msg.replyToText}
                    </div>
                  )}

                  {msg.messageType === 'image' && msg.photoUrl && (
                    <img
                      src={msg.photoUrl}
                      alt="Foto chat"
                      referrerPolicy="no-referrer"
                      className="mb-1.5 max-h-56 w-full object-cover rounded-xl"
                    />
                  )}

                  {msg.messageType === 'voice' ? (
                    <div className="flex items-center gap-2.5 py-0.5 min-w-[160px]">
                      <span className="h-7 w-7 rounded-full bg-[#2F6F4F] text-white flex items-center justify-center shrink-0">
                        <Mic className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex-1">
                        <div className="h-1.5 rounded-full bg-[#2F6F4F]/25 dark:bg-white/20 overflow-hidden">
                          <div className="h-full w-2/3 rounded-full bg-[#2F6F4F] dark:bg-[#8FC4A3]" />
                        </div>
                        <p className="text-[11px] mt-1 font-mono-tabular">
                          Voice Note · {msg.voiceDurationSec ?? 5} dtk
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  )}

                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70 font-mono-tabular">
                    <span>{formatTimeHm(msg.createdAt)}</span>
                    {isMine &&
                      (msg.read ? (
                        <CheckCheck className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      ))}
                  </div>

                  {msg.reaction && (
                    <span className="absolute -bottom-2.5 right-2 rounded-full bg-[#FFFDF7] dark:bg-[#26332B] border border-[#E5DCC8] dark:border-[#34463B] px-1.5 py-0.5 text-xs shadow-xs">
                      {msg.reaction}
                    </span>
                  )}
                </div>

                {menuOpen && (
                  <div className="mt-2 flex flex-wrap items-center gap-1 rounded-2xl bg-[#FFFDF7] dark:bg-[#222D27] border border-[#E5DCC8] dark:border-[#34463B] px-2.5 py-1.5 shadow-sm">
                    {REACTION_CHOICES.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          onReactMessage(msg.id, em);
                          setActiveBubbleMenuId(null);
                        }}
                        className="px-1.5 py-0.5 text-sm hover:scale-110 transition-transform cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                    <span className="h-4 w-px bg-[#E5DCC8] dark:bg-[#34463B] mx-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(msg);
                        setActiveBubbleMenuId(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2F6F4F] dark:text-[#8FC4A3] px-1.5 py-0.5 cursor-pointer"
                    >
                      <Reply className="h-3.5 w-3.5" /> Balas
                    </button>
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMessage(msg.id);
                          setActiveBubbleMenuId(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#B8576C] px-1.5 py-0.5 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Hapus
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={listEndRef} />
        </div>

        {/* Reply Banner & Emoji Bar */}
        {replyTo && (
          <div className="px-4 py-2 bg-[#FAF3E3] dark:bg-[#26332B] border-t border-[#E5DCC8] dark:border-[#2E3D34] flex items-center justify-between gap-2 text-xs">
            <div className="border-l-3 border-[#2F6F4F] pl-2.5 min-w-0">
              <p className="font-semibold text-[#2F6F4F] dark:text-[#8FC4A3]">
                Membalas {replyTo.senderName}
              </p>
              <p className="truncate opacity-75">{replyTo.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="p-1 cursor-pointer"
              aria-label="Batal balas"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {showEmojiBar && (
          <div className="px-4 py-2 bg-[#FFFDF7] dark:bg-[#1D2721] border-t border-[#E5DCC8] dark:border-[#2E3D34] flex flex-wrap gap-2">
            {CHAT_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setDraft((d) => d + em)}
                className="text-lg hover:scale-110 transition-transform cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSendText}
          className="px-3 sm:px-4 py-3 bg-[#FFFDF7] dark:bg-[#1D2721] border-t border-[#E5DCC8] dark:border-[#2E3D34] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowEmojiBar((v) => !v)}
            className="h-10 w-10 rounded-full hover:bg-[#FAF3E3] dark:hover:bg-[#26332B] flex items-center justify-center text-[#5C7365] dark:text-[#A9BEB1] cursor-pointer shrink-0"
            aria-label="Emoji"
          >
            <Smile className="h-5 w-5" />
          </button>

          <label
            className="h-10 w-10 rounded-full hover:bg-[#FAF3E3] dark:hover:bg-[#26332B] flex items-center justify-center text-[#5C7365] dark:text-[#A9BEB1] cursor-pointer shrink-0"
            title="Kirim foto"
          >
            <ImagePlus className="h-5 w-5" />
            <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
          </label>

          {recordingVoice ? (
            <div className="flex-1 rounded-full bg-[#D97C8F]/15 text-[#B8576C] px-4 py-2 text-xs font-semibold flex items-center justify-between">
              <span className="animate-pulse">🎙️ Merekam pesan suara... {recordSec} dtk</span>
              <button
                type="button"
                onClick={() => {
                  setRecordingVoice(false);
                  setRecordSec(0);
                }}
                className="text-xs underline cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Ketik pesan untuk ${partnerName} (sebagai ${myName})...`}
              className="flex-1 rounded-full border border-[#DFD5BE] dark:border-[#34463B] bg-[#FAF3E3] dark:bg-[#141C17] px-4 py-2.5 text-sm"
            />
          )}

          {draft.trim() ? (
            <button
              type="submit"
              className="h-10 w-10 rounded-full bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Kirim pesan"
            >
              <Send className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleVoiceRecord}
              className={`h-10 w-10 rounded-full flex items-center justify-center cursor-pointer shrink-0 ${
                recordingVoice
                  ? 'bg-[#D97C8F] text-white'
                  : 'bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17]'
              }`}
              aria-label={recordingVoice ? 'Kirim voice note' : 'Rekam voice note'}
            >
              {recordingVoice ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
