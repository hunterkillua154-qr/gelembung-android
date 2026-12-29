import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { formatRupiah } from '../utils/posFormat';

interface CountUpValueProps {
  value: number;
  isCurrency?: boolean;
  className?: string;
}

export const CountUpValue: React.FC<CountUpValueProps> = ({
  value,
  isCurrency = false,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    const start = display;
    const diff = value - start;
    if (diff === 0) return;

    const duration = 380;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + diff * eased));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className={`tabular-nums ${className}`}>
      {isCurrency ? formatRupiah(display) : display.toLocaleString('id-ID')}
    </span>
  );
};

interface EmptyStateIllustrationProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyStateIllustration: React.FC<EmptyStateIllustrationProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="rounded-[26px] border border-[#C9A961]/35 bg-[#FFFDF8] dark:bg-[#13261C] p-8 text-center flex flex-col items-center justify-center gap-4">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="48" cy="48" r="42" fill="#DDEBDD" className="dark:opacity-20" />
        <circle
          cx="48"
          cy="48"
          r="38"
          stroke="#C9A961"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <path
          d="M32 58C32 45 43 34 59 34C59 50 48 61 35 61"
          fill="#0F5132"
          fillOpacity="0.88"
        />
        <path
          d="M35 61C41 53 49 46 58 36"
          stroke="#C9A961"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="64" cy="30" r="3" fill="#C9A961" />
      </svg>

      <div className="max-w-sm space-y-1.5">
        <h3 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
          {title}
        </h3>
        <p className="text-sm text-[#4A6555] dark:text-[#A9C2B2] leading-relaxed">
          {description}
        </p>
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="min-h-[44px] rounded-2xl bg-[#0F5132] hover:bg-[#14532D] text-[#FAF7F0] border border-[#C9A961]/50 px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  destructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A1811]/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-[26px] bg-[#FAF7F0] dark:bg-[#13261C] border border-[#C9A961]/45 p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#DDEBDD] dark:bg-[#1C3829] flex items-center justify-center text-[#0F5132] dark:text-[#A8C3A0] shrink-0">
              <AlertTriangle className="h-5 w-5 text-[#B45309] dark:text-[#FBBF24]" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#112A1E] dark:text-[#EDF3EE]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#4A6555] hover:bg-[#DDEBDD]/60 dark:hover:bg-[#1C3829] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-[#355242] dark:text-[#BDD2C4] leading-relaxed">
          {message}
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-2xl border border-[#C9A961]/40 px-4 py-2 text-sm font-medium text-[#112A1E] dark:text-[#EDF3EE] hover:bg-[#DDEBDD]/50 dark:hover:bg-[#1C3829] cursor-pointer whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-2xl px-5 py-2 text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 ${
              destructive
                ? 'bg-[#9E2A2B] hover:bg-[#7D1E1F]'
                : 'bg-[#0F5132] hover:bg-[#14532D]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
