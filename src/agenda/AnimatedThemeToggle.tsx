import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface AnimatedThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
}

/**
 * Pill-shaped animated theme toggle (Light / Dark) dengan satu tombol.
 * - Transisi posisi indikator: 280ms cubic-bezier(0.4, 0, 0.2, 1) (GPU transform)
 * - Transisi ikon: 260ms fade + subtle scale
 * - Menghormati prefers-reduced-motion melalui aturan global di index.css
 */
export const AnimatedThemeToggle: React.FC<AnimatedThemeToggleProps> = ({
  isDark,
  onToggle,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Mode Gelap aktif. Ketuk untuk beralih ke Mode Terang' : 'Mode Terang aktif. Ketuk untuk beralih ke Mode Gelap'}
      onClick={onToggle}
      className="relative inline-flex items-center w-[82px] h-[44px] p-1 rounded-full shrink-0 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#315F4A] dark:focus-visible:ring-[#C9B6E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--clay-card)]"
      style={{
        backgroundColor: isDark ? '#151C2B' : '#FFF8E8',
        border: isDark
          ? '1px solid rgba(201, 182, 232, 0.24)'
          : '1px solid rgba(49, 95, 74, 0.16)',
        transition: 'background-color 300ms cubic-bezier(0.4, 0, 0.2, 1), border-color 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Indikator lingkaran aktif yang bergeser horizontal */}
      <span
        aria-hidden="true"
        className="absolute top-1 left-1 w-[34px] h-[34px] rounded-full shadow-[0_2px_6px_rgba(21,28,43,0.16)]"
        style={{
          backgroundColor: isDark ? '#C9B6E8' : '#E7C36B',
          transform: isDark ? 'translateX(38px)' : 'translateX(0px)',
          transition:
            'transform 280ms cubic-bezier(0.4, 0, 0.2, 1), background-color 300ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />

      {/* Slot ikon Sun (Light Mode) */}
      <span
        aria-hidden="true"
        className="relative z-10 w-[34px] h-[34px] flex items-center justify-center shrink-0"
        style={{
          opacity: isDark ? 0.45 : 1,
          transform: isDark ? 'scale(0.88)' : 'scale(1)',
          color: isDark ? '#E7C36B' : '#806126',
          transition:
            'opacity 260ms cubic-bezier(0.4, 0, 0.2, 1), transform 260ms cubic-bezier(0.4, 0, 0.2, 1), color 280ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Sun className="w-[18px] h-[18px]" strokeWidth={2.2} />
      </span>

      {/* Slot ikon Moon (Dark Mode) */}
      <span
        aria-hidden="true"
        className="relative z-10 w-[34px] h-[34px] ml-[4px] flex items-center justify-center shrink-0"
        style={{
          opacity: isDark ? 1 : 0.45,
          transform: isDark ? 'scale(1)' : 'scale(0.88)',
          color: isDark ? '#29384A' : '#315F4A',
          transition:
            'opacity 260ms cubic-bezier(0.4, 0, 0.2, 1), transform 260ms cubic-bezier(0.4, 0, 0.2, 1), color 280ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Moon className="w-[18px] h-[18px]" strokeWidth={2.2} />
      </span>
    </button>
  );
};
