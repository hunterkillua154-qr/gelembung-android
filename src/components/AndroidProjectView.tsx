import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderTree, Smartphone } from 'lucide-react';
import { ALL_POS_ANDROID_FILES } from '../androidPos/allPosAndroidFiles';
import { AndroidFileItem } from '../types/posTypes';

const CATEGORIES: Array<AndroidFileItem['category']> = [
  'Gradle & Manifest',
  'Database Room',
  'Repository & ViewModel',
  'Tema & Komponen Bento',
  'Layar Aplikasi',
  'Panduan & Aset',
];

export const AndroidProjectView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<
    'Semua' | AndroidFileItem['category']
  >('Semua');
  const [selectedPath, setSelectedPath] = useState<string>(
    ALL_POS_ANDROID_FILES[ALL_POS_ANDROID_FILES.length - 1]?.path ?? ''
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const filteredFiles = useMemo(() => {
    if (selectedCategory === 'Semua') return ALL_POS_ANDROID_FILES;
    return ALL_POS_ANDROID_FILES.filter((f) => f.category === selectedCategory);
  }, [selectedCategory]);

  const activeFile = useMemo(
    () =>
      ALL_POS_ANDROID_FILES.find((f) => f.path === selectedPath) ??
      filteredFiles[0],
    [selectedPath, filteredFiles]
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan error clipboard
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('KasirZamrudOffline');
      if (root) {
        for (const file of ALL_POS_ANDROID_FILES) {
          root.file(file.path, file.content);
        }
        const fontAssets = [
          'fraunces_warm_semibold.ttf',
          'cormorant_garamond_semibold.ttf',
        ];
        await Promise.all(
          fontAssets.map(async (fontName) => {
            try {
              const res = await fetch(`/fonts/${fontName}`);
              if (res.ok) {
                const buf = await res.arrayBuffer();
                root.file(`app/src/main/res/font/${fontName}`, buf);
              }
            } catch {
              // Abaikan jika gagal mengambil aset font
            }
          })
        );
      }
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'KasirZamrud-AndroidKotlin.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Proyek Android */}
      <div className="rounded-[26px] bg-gradient-to-br from-[#0F5132] to-[#14532D] text-[#FAF7F0] border border-[#C9A961]/55 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#DDEBDD] flex items-center gap-1.5">
            <Smartphone className="h-4 w-4 text-[#C9A961]" />
            Kotlin · Jetpack Compose + Material 3 · SQLite Room · MVVM StateFlow · ML Kit Bundled · Tanpa Izin Internet
          </p>
          <h1 className="font-display text-2xl font-semibold text-white">
            Proyek Android Studio Lengkap ({ALL_POS_ANDROID_FILES.length} File)
          </h1>
          <p className="text-xs sm:text-sm text-[#DDEBDD]">
            Berisi seluruh file Gradle, Manifest, Entity/DAO/Database Room, Repository, ViewModel, Tema Bento Grid, seluruh Layar Compose, dan panduan membuat APK.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#C9A961] hover:bg-[#b8974e] text-[#112A1E] px-5 py-3 text-xs sm:text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Mengemas ZIP...' : 'Unduh Proyek Lengkap (.zip)'}
        </button>
      </div>

      {/* Filter Kategori */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('Semua')}
          className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
            selectedCategory === 'Semua'
              ? 'bg-[#0F5132] text-[#FAF7F0]'
              : 'bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/40'
          }`}
        >
          Semua ({ALL_POS_ANDROID_FILES.length})
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#0F5132] text-[#FAF7F0]'
                : 'bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Penjelajah File & Kode */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 rounded-[24px] bg-[#FFFDF8] dark:bg-[#13261C] border border-[#C9A961]/35 p-4 max-h-[600px] overflow-y-auto space-y-1.5 shadow-sm">
          <p className="px-2 pb-2 text-xs font-semibold text-[#4A6555] dark:text-[#A9C2B2] flex items-center gap-1.5 border-b border-[#DDEBDD] dark:border-[#203B2C]">
            <FolderTree className="h-3.5 w-3.5 text-[#0F5132] dark:text-[#C9A961]" />
            Struktur File Proyek Android
          </p>
          {filteredFiles.map((f) => {
            const active = activeFile?.path === f.path;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`w-full text-left rounded-xl px-3 py-2.5 text-xs transition-colors cursor-pointer flex items-start gap-2 ${
                  active
                    ? 'bg-[#0F5132] text-[#FAF7F0]'
                    : 'hover:bg-[#DDEBDD]/60 dark:hover:bg-[#1C3829] text-[#112A1E] dark:text-[#EDF3EE]'
                }`}
              >
                <FileCode2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-mono-tabular font-semibold truncate">{f.path}</p>
                  <p
                    className={`text-[11px] truncate ${
                      active ? 'text-[#DDEBDD]' : 'text-[#4A6555] dark:text-[#A9C2B2]'
                    }`}
                  >
                    {f.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-[24px] bg-[#0E2017] text-[#EDF3EE] border border-[#C9A961]/40 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 py-3.5 bg-[#132A1E] border-b border-[#C9A961]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono-tabular text-xs font-semibold text-[#F4E7C1] truncate">
                {activeFile?.path}
              </p>
              <p className="text-[11px] text-[#A8C3A0] truncate">
                {activeFile?.description}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F5132] border border-[#C9A961]/55 text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin Kode'}
            </button>
          </div>
          <pre className="p-4 sm:p-5 text-xs font-mono-tabular overflow-x-auto max-h-[420px] lg:max-h-[540px] leading-relaxed">
            <code>{activeFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
