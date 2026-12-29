import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderTree, Smartphone } from 'lucide-react';
import { ALL_ANDROID_FILES } from '../android/allFiles';
import { AndroidFileItem } from '../types/appTypes';

const CATEGORIES: Array<AndroidFileItem['category']> = [
  'Gradle & Config',
  'Data & Sync',
  'UI & Tema',
  'Fitur & Game',
  'Panduan Setup',
];

export const AndroidStudioSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | AndroidFileItem['category']>('Semua');
  const [selectedPath, setSelectedPath] = useState<string>(ALL_ANDROID_FILES[0]?.path ?? '');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const filteredFiles = useMemo(() => {
    if (selectedCategory === 'Semua') return ALL_ANDROID_FILES;
    return ALL_ANDROID_FILES.filter((f) => f.category === selectedCategory);
  }, [selectedCategory]);

  const activeFile = useMemo(
    () => ALL_ANDROID_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0],
    [selectedPath, filteredFiles]
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('TumbuhBerduaLDR');
      if (root) {
        for (const file of ALL_ANDROID_FILES) {
          root.file(file.path, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TumbuhBerduaLDR-AndroidKotlin.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs font-medium text-[#2F6F4F] dark:text-[#8FC4A3] flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5" />
            Kotlin + Jetpack Compose + Material 3 + Room + Firestore + WebRTC Call + GitHub Actions
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#1E3328] dark:text-[#F2EDE4]">
            Proyek Android Native Tumbuh Berdua LDR ({ALL_ANDROID_FILES.length} File)
          </h2>
          <p className="mt-1 text-xs text-[#5C7365] dark:text-[#A9BEB1]">
            Sudah mencakup seluruh fitur sebelumnya + Ruang Interaksi (Chat ala WhatsApp, Telepon Suara &amp; Video Call real-time).
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2F6F4F] hover:bg-[#25593F] dark:bg-[#8FC4A3] dark:text-[#141C17] text-white px-5 py-3 text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-60 shrink-0"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Mengemas ZIP...' : 'Download Proyek Lengkap (.zip)'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('Semua')}
          className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
            selectedCategory === 'Semua'
              ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
              : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B]'
          }`}
        >
          Semua ({ALL_ANDROID_FILES.length})
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-4 max-h-[560px] overflow-y-auto space-y-1.5 shadow-sm">
          <p className="px-2 pb-2 text-xs font-semibold text-[#5C7365] dark:text-[#A9BEB1] flex items-center gap-1.5 border-b border-[#EFE6D2] dark:border-[#2A3830]">
            <FolderTree className="h-3.5 w-3.5" />
            Daftar File Proyek
          </p>
          {filteredFiles.map((f) => {
            const active = activeFile?.path === f.path;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`w-full text-left rounded-xl px-3 py-2 text-xs transition-colors cursor-pointer flex items-start gap-2 ${
                  active
                    ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                    : 'hover:bg-[#F5EDD8] dark:hover:bg-[#26332B] text-[#1E3328] dark:text-[#E8EFE9]'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-mono-tabular font-medium truncate">{f.path}</p>
                  <p className={`text-[11px] truncate ${active ? 'opacity-85' : 'text-[#5C7365] dark:text-[#A9BEB1]'}`}>
                    {f.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-3xl bg-[#1A241E] text-[#EAE4D7] border border-[#2E3D34] overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 bg-[#222F27] border-b border-[#2E3D34] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-tabular text-xs font-semibold truncate">{activeFile?.path}</p>
              <p className="text-[11px] text-[#A9BEB1] truncate">{activeFile?.description}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F6F4F] text-white px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono-tabular overflow-x-auto max-h-[500px] leading-relaxed">
            <code>{activeFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
