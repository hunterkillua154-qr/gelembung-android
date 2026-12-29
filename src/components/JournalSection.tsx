import React, { useMemo, useState } from 'react';
import {
  BookHeart,
  ImagePlus,
  Lock,
  MessageCircleHeart,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CoupleSpace,
  EntryType,
  JournalEntry,
  MoodType,
  PartnerId,
  VisibilityType,
} from '../types/appTypes';

interface JournalSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  entries: JournalEntry[];
  onCreateOrUpdate: (
    payload: Omit<
      JournalEntry,
      'id' | 'createdAt' | 'updatedAt' | 'reactions' | 'replies' | 'editHistory'
    >,
    existingId?: string
  ) => void;
  onReply: (entryId: string, text: string) => void;
  onReact: (entryId: string, emoji: string) => void;
  onMoveToTrash: (id: string) => void;
  onRestoreFromTrash: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}

const MOODS: Array<{ id: MoodType; label: string; emoji: string }> = [
  { id: 'senang', label: 'Senang', emoji: '☀️' },
  { id: 'kangen', label: 'Kangen', emoji: '💗' },
  { id: 'tenang', label: 'Tenang', emoji: '🌿' },
  { id: 'lelah', label: 'Lelah', emoji: '🌙' },
  { id: 'bersyukur', label: 'Bersyukur', emoji: '🤲' },
];

export const JournalSection: React.FC<JournalSectionProps> = ({
  space,
  activePartner,
  entries,
  onCreateOrUpdate,
  onReply,
  onReact,
  onMoveToTrash,
  onRestoreFromTrash,
  onPermanentDelete,
}) => {
  const [search, setSearch] = useState('');
  const [showTrash, setShowTrash] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<MoodType>('kangen');
  const [entryType, setEntryType] = useState<EntryType>('jurnal');
  const [visibility, setVisibility] = useState<VisibilityType>('berdua');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [voiceSec, setVoiceSec] = useState<number | undefined>(undefined);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const myName = activePartner === 'dira' ? space.diraName : space.rakaName;
  const myLoc =
    activePartner === 'dira'
      ? `${space.diraDistrict}, ${space.diraCity}`
      : `${space.rakaDistrict}, ${space.rakaCity}`;

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (showTrash ? !e.deletedAt : Boolean(e.deletedAt)) return false;
      if (e.visibility === 'pribadi' && e.authorId !== activePartner) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        e.authorName.toLowerCase().includes(q)
      );
    });
  }, [entries, showTrash, search, activePartner]);

  const openNew = () => {
    setEditingEntry(null);
    setTitle('');
    setContent('');
    setMood('kangen');
    setEntryType('jurnal');
    setVisibility('berdua');
    setPhotoUrl(undefined);
    setVoiceSec(undefined);
    setShowEditor(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood);
    setEntryType(entry.entryType);
    setVisibility(entry.visibility);
    setPhotoUrl(entry.photoUrl);
    setVoiceSec(entry.voiceDurationSec);
    setShowEditor(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onCreateOrUpdate(
      {
        authorId: activePartner,
        authorName: myName,
        title: title.trim(),
        content: content.trim(),
        entryType,
        mood,
        tags: [mood, entryType],
        location: myLoc,
        visibility,
        photoUrl,
        voiceDurationSec: voiceSec,
      },
      editingEntry?.id
    );
    setShowEditor(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
            <BookHeart className="h-6 w-6 text-[#2F6F4F] dark:text-[#8FC4A3]" />
            Jurnal &amp; Catatan Berdua
          </h2>
          <p className="text-sm text-[#5C7365] dark:text-[#A9BEB1]">
            Simpan cerita harian, foto kenangan, suara singkat, dan balasan manis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTrash((v) => !v)}
            className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer ${
              showTrash
                ? 'border-[#D97C8F] bg-[#D97C8F]/15 text-[#B8576C]'
                : 'border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721]'
            }`}
          >
            {showTrash ? 'Lihat Jurnal Aktif' : 'Kotak Sampah'}
          </button>

          <button
            type="button"
            onClick={openNew}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tulis Cerita
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 text-[#7E9285] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul atau isi jurnal..."
          className="w-full rounded-2xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      {showEditor && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm"
        >
          <h3 className="font-display text-lg font-semibold">
            {editingEntry ? 'Edit Cerita' : 'Tulis Cerita Baru'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul cerita hari ini..."
              className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2.5 text-sm"
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVisibility('berdua')}
                className={`flex-1 rounded-xl py-2 text-xs font-medium cursor-pointer ${
                  visibility === 'berdua'
                    ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                    : 'bg-[#FAF3E3] dark:bg-[#26332B]'
                }`}
              >
                Untuk Berdua
              </button>
              <button
                type="button"
                onClick={() => setVisibility('pribadi')}
                className={`flex-1 rounded-xl py-2 text-xs font-medium cursor-pointer inline-flex items-center justify-center gap-1 ${
                  visibility === 'pribadi'
                    ? 'bg-[#D97C8F] text-white'
                    : 'bg-[#FAF3E3] dark:bg-[#26332B]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Pribadi
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  mood === m.id
                    ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                    : 'bg-[#FAF3E3] dark:bg-[#26332B]'
                }`}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Ceritakan harimu untuk pasangan..."
            className="w-full rounded-2xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] p-3.5 text-sm"
            required
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-2 text-xs font-medium cursor-pointer">
              <ImagePlus className="h-4 w-4 text-[#2F6F4F] dark:text-[#8FC4A3]" />
              {photoUrl ? 'Ganti Foto' : 'Lampirkan Foto'}
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setVoiceSec((v) => (v ? undefined : 15))}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                voiceSec
                  ? 'border-[#D97C8F] bg-[#D97C8F]/15 text-[#B8576C]'
                  : 'border-[#DFD5BE] dark:border-[#34463B]'
              }`}
            >
              <Mic className="h-4 w-4" />
              {voiceSec ? `Rekaman Suara (${voiceSec} dtk)` : 'Tambah Catatan Suara'}
            </button>

            <div className="flex-1" />
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Simpan (+5 poin)
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {visibleEntries.length === 0 ? (
          <div className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-10 text-center text-sm text-[#5C7365] dark:text-[#A9BEB1]">
            Belum ada catatan di sini.
          </div>
        ) : (
          visibleEntries.map((entry) => {
            const moodMeta = MOODS.find((m) => m.id === entry.mood) ?? MOODS[1];
            return (
              <article
                key={entry.id}
                className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C7365] dark:text-[#A9BEB1]">
                      <span className="font-semibold text-[#1E3328] dark:text-[#F2EDE4]">
                        {entry.authorName}
                      </span>
                      <span>· {moodMeta.emoji} {moodMeta.label}</span>
                      <span>· {entry.location}</span>
                      {entry.visibility === 'pribadi' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D97C8F]/15 text-[#B8576C] px-2 py-0.5">
                          <Lock className="h-3 w-3" /> Pribadi
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold">{entry.title}</h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {!showTrash ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="p-2 rounded-xl hover:bg-[#FAF3E3] dark:hover:bg-[#26332B] cursor-pointer"
                          aria-label="Edit jurnal"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveToTrash(entry.id)}
                          className="p-2 rounded-xl text-[#B8576C] hover:bg-[#D97C8F]/10 cursor-pointer"
                          aria-label="Hapus ke sampah"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onRestoreFromTrash(entry.id)}
                          className="p-2 rounded-xl text-[#2F6F4F] cursor-pointer"
                          aria-label="Pulihkan"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPermanentDelete(entry.id)}
                          className="p-2 rounded-xl text-[#B8576C] cursor-pointer"
                          aria-label="Hapus permanen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-line">{entry.content}</p>

                {entry.photoUrl && (
                  <img
                    src={entry.photoUrl}
                    alt={entry.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-72 object-cover rounded-2xl border border-[#E5DCC8] dark:border-[#2E3D34]"
                  />
                )}

                {entry.voiceDurationSec && (
                  <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] px-3.5 py-2 text-xs font-medium">
                    <Mic className="h-4 w-4 text-[#D97C8F]" />
                    Rekaman Suara · {entry.voiceDurationSec} detik
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFE6D2] dark:border-[#2E3D34]">
                  {['💚', '❤️', '🌸', '🥺', '👏'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => onReact(entry.id, em)}
                      className={`rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                        entry.reactions[activePartner] === em
                          ? 'bg-[#2F6F4F]/15 ring-1 ring-[#2F6F4F]'
                          : 'bg-[#FAF3E3] dark:bg-[#26332B]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                  {Object.values(entry.reactions).length > 0 && (
                    <span className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
                      Reaksi: {Object.values(entry.reactions).join(' ')}
                    </span>
                  )}
                </div>

                {entry.replies.length > 0 && (
                  <div className="space-y-2 rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-3.5">
                    {entry.replies.map((rep) => (
                      <div key={rep.id} className="text-xs">
                        <span className="font-semibold">{rep.authorName}: </span>
                        <span>{rep.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {!showTrash && (
                  <div className="flex gap-2">
                    <input
                      value={replyDrafts[entry.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      placeholder="Tulis balasan manis..."
                      className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = (replyDrafts[entry.id] ?? '').trim();
                        if (txt) {
                          onReply(entry.id, txt);
                          setReplyDrafts((prev) => ({ ...prev, [entry.id]: '' }));
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#D97C8F] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <MessageCircleHeart className="h-3.5 w-3.5" />
                      Balas
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
