import React from 'react';
import { Check, Plus } from 'lucide-react';
import { Subject } from './types';
import { MimiSvg } from './MimiMascot';

export function subjectClayStyle(subjectId: number): { bg: string; className: string } {
  const idx = Math.abs(subjectId) % 3;
  if (idx === 0) return { bg: '#B9DFC2', className: 'bg-[#B9DFC2] text-[#315F4A]' };
  if (idx === 1) return { bg: '#D9E8AD', className: 'bg-[#D9E8AD] text-[#315F4A]' };
  return { bg: '#F4B9A8', className: 'bg-[#F4B9A8] text-[#315F4A]' };
}

export const ClayTag: React.FC<{
  children: React.ReactNode;
  variant?: 'matcha' | 'peach' | 'yellow' | 'green' | 'neutral';
  className?: string;
}> = ({ children, variant = 'matcha', className = '' }) => {
  const styles: Record<string, string> = {
    matcha: 'bg-[#B9DFC2] text-[#315F4A]',
    peach: 'bg-[#F4B9A8] text-[#315F4A]',
    yellow: 'bg-[#D9E8AD] text-[#315F4A]',
    green: 'bg-[#315F4A] text-white',
    neutral: 'bg-[var(--clay-bg)] text-[var(--clay-muted)]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-[0.02em] leading-4 ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const SectionTitle: React.FC<{
  children: React.ReactNode;
  className?: string;
  colorClass?: string;
}> = ({ children, className = '', colorClass = 'text-[var(--clay-muted)]' }) => (
  <p className={`font-display text-[13px] font-semibold tracking-[0.02em] leading-4 ${colorClass} ${className}`}>
    {children}
  </p>
);

export const SquareCheckBox: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  accent?: 'navy' | 'rust';
  label: string;
}> = ({ checked, onChange, accent = 'navy', label }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className="w-12 h-12 shrink-0 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#315F4A] dark:focus-visible:ring-[#B9DFC2] rounded-[16px] clay-press-sm"
  >
    {checked ? (
      <span
        className={`w-[28px] h-[28px] rounded-[10px] flex items-center justify-center animate-clay-pop text-[#21352A] ${
          accent === 'rust' ? 'clay-card-peach' : 'clay-card-matcha'
        }`}
        style={{ borderRadius: '10px' }}
      >
        <Check className="w-4 h-4 stroke-[3]" />
      </span>
    ) : (
      <span
        className="w-[28px] h-[28px] rounded-[10px] clay-inset"
        style={{ borderRadius: '10px' }}
      />
    )}
  </button>
);

export const EmptyState: React.FC<{
  code?: string;
  message: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ message, detail, actionLabel, onAction }) => (
  <div className="clay-card my-4 px-5 py-7 flex flex-col items-center text-center">
    <MimiSvg size={84} pose="happy" animateMode="none" />
    <p className="mt-2 font-display text-[19px] font-semibold text-[var(--clay-text)] leading-snug">
      {message}
    </p>
    {detail && (
      <p className="mt-1.5 text-[14px] text-[var(--clay-muted)] leading-relaxed max-w-[260px]">
        {detail}
      </p>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 min-h-[48px] px-6 rounded-[24px] clay-card-green font-display text-[14px] font-semibold cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const SegmentChip: React.FC<{
  label: string;
  selected: boolean;
  onClick: () => void;
  accent?: 'navy' | 'rust';
  className?: string;
}> = ({ label, selected, onClick, accent = 'navy', className = '' }) => {
  const activeClass =
    accent === 'rust'
      ? 'clay-card-peach text-[#21352A]'
      : 'clay-card-matcha text-[#21352A]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[44px] px-4 rounded-[22px] text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer clay-press ${
        selected ? activeClass : 'clay-card-sm text-[var(--clay-text)]'
      } ${className}`}
      style={{ borderRadius: '22px' }}
    >
      {label}
    </button>
  );
};

export const ConfirmModal: React.FC<{
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ title, message, confirmLabel = 'Hapus', onConfirm, onCancel }) => {
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-[#151C2B]/55 p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
  >
    <div className="w-full max-w-sm clay-card p-6">
      <div className="flex items-center gap-3">
        <MimiSvg size={44} pose="studying" animateMode="none" />
        <h3 className="font-display text-[21px] font-semibold text-[var(--clay-text)]">{title}</h3>
      </div>
      <p className="mt-3 text-[14px] text-[var(--clay-muted)] leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[48px] px-5 rounded-[22px] clay-card-sm text-[13px] font-bold text-[var(--clay-text)] cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[48px] px-5 rounded-[22px] clay-card-peach text-[13px] font-bold text-[#315F4A] cursor-pointer"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
  );
};

export const ModalSheet: React.FC<{
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}> = ({ title, children, onClose }) => {
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#151C2B]/55 sm:p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    onClick={onClose}
  >
    <div
      className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto agenda-scrollbar clay-card rounded-b-none sm:rounded-[30px] p-6"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-12 h-1.5 rounded-full bg-[var(--clay-divider)] mx-auto mb-4 sm:hidden" />
      <h3 className="font-display text-[23px] font-semibold text-[var(--clay-text)] mb-4">
        {title}
      </h3>
      {children}
    </div>
  </div>
  );
};

export const FieldLabel: React.FC<{
  children: React.ReactNode;
  error?: boolean;
}> = ({ children, error }) => (
  <label
    className={`block text-[12px] font-bold mb-1.5 ${
      error ? 'text-[#C86040] dark:text-[#FFC2A8]' : 'text-[var(--clay-muted)]'
    }`}
  >
    {children}
  </label>
);

export const SubjectSelect: React.FC<{
  subjects: Subject[];
  value: number | null;
  onChange: (id: number) => void;
  onAddSubject: (name: string, shortCode: string) => number;
}> = ({ subjects, value, onChange, onAddSubject }) => {
  const [adding, setAdding] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [newCode, setNewCode] = React.useState('');
  const [subError, setSubError] = React.useState<string | null>(null);

  if (adding) {
    return (
      <div className="p-4 clay-inset space-y-2.5">
        <FieldLabel error={!!subError}>Mata Pelajaran Baru</FieldLabel>
        <input
          type="text"
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            setSubError(null);
          }}
          placeholder="Contoh: Ekonomi"
          className="w-full min-h-[48px] px-4 rounded-[20px] clay-card-sm text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
        />
        <input
          type="text"
          value={newCode}
          onChange={(e) => setNewCode(e.target.value.slice(0, 5).toUpperCase())}
          placeholder="Kode (EKO)"
          className="w-full min-h-[48px] px-4 rounded-[20px] clay-card-sm text-[15px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
        />
        {subError && (
          <p className="text-[12px] font-bold text-[#C86040] dark:text-[#FFC2A8]">{subError}</p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setSubError(null);
            }}
            className="min-h-[44px] px-4 rounded-[20px] text-[12px] font-bold text-[var(--clay-muted)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              const trimmed = newName.trim();
              if (!trimmed) {
                setSubError('Nama mata pelajaran wajib diisi.');
                return;
              }
              const code = newCode.trim() || trimmed.replace(/\s+/g, '').slice(0, 3).toUpperCase();
              const id = onAddSubject(trimmed, code);
              onChange(id);
              setNewName('');
              setNewCode('');
              setSubError(null);
              setAdding(false);
            }}
            className="min-h-[44px] px-5 rounded-[20px] clay-card-green text-[12px] font-bold cursor-pointer clay-press"
          >
            Simpan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12px] font-bold text-[var(--clay-muted)]">Mata Pelajaran</span>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1 text-[12px] font-bold text-[#315F4A] dark:text-[#B9DFC2] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Mapel Baru
        </button>
      </div>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full min-h-[48px] px-4 clay-inset text-[15px] font-semibold text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/40"
      >
        {subjects.length === 0 && <option value="">Belum ada mapel</option>}
        {subjects.map((s) => (
          <option key={s.id} value={s.id} className="bg-[var(--clay-card)] text-[var(--clay-text)]">
            {s.shortCode} · {s.name}
          </option>
        ))}
      </select>
    </div>
  );
};
