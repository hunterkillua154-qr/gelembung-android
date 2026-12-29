import React, { useEffect, useState } from 'react';

export type MimiPose = 'default' | 'happy' | 'studying';

export const MIMI_COLORS = {
  mint: '#B9DFC2',
  sage: '#91B99A',
  pistachio: '#D9E8AD',
  forest: '#365B46',
  cream: '#FFF8E9',
  peach: '#F4B9A8',
  darkBg: '#132018',
} as const;

const BODY_PATH =
  'M52,32.5 C67.5,31.5 79,41 80.5,56 C82,70.5 72,81 54.5,81 C36,81 27.5,71.5 29,56.5 C30.2,43 38.5,33.2 52,32.5 Z';
const SAGE_PATH =
  'M80.4,57.5 C81.4,70.8 71.8,81 54.5,81 C43,81 35,76.8 31.2,70.2 C39,75.5 51,77.2 62.5,74.2 C72.5,71.5 78.2,65.2 80.4,57.5 Z';
const HIGHLIGHT_PATH =
  'M37.5,47.5 C37,43.2 40.2,39.2 45,38.2 C47.2,37.8 48.2,39.6 46.8,41.4 C44.2,44.4 42,46.2 40,48.5 C38.8,49.8 37.6,49.1 37.5,47.5 Z';
const STAR_PATH =
  'M64,23 Q65.5,29.2 71.2,31.2 Q65.5,33.2 64,39.4 Q62.5,33.2 56.8,31.2 Q62.5,29.2 64,23 Z';

// Penanda sesi di memori JS agar animasi Home idle tidak mengulang saat berpindah tab
let hasPlayedHomeIdleSession = false;

export const MimiSvg: React.FC<{
  size?: number;
  pose?: MimiPose;
  monochrome?: boolean;
  monochromeColor?: string;
  animateMode?: 'none' | 'splash' | 'home-once';
  showEyeHighlight?: boolean;
  className?: string;
}> = ({
  size = 56,
  pose = 'default',
  monochrome = false,
  monochromeColor = '#000000',
  animateMode = 'none',
  showEyeHighlight,
  className = '',
}) => {
  const [playHomeIdle] = useState(() => {
    if (animateMode !== 'home-once' || hasPlayedHomeIdleSession) return false;
    hasPlayedHomeIdleSession = true;
    return true;
  });

  const isSplash = animateMode === 'splash';
  const isHomeAnim = animateMode === 'home-once' && playHomeIdle;
  const shouldEyeHighlight = showEyeHighlight ?? size >= 32;

  const wrapperAnimClass = isSplash
    ? 'animate-mimi-splash-bounce'
    : isHomeAnim
    ? 'animate-mimi-home-once'
    : '';
  const eyeBlinkClass = isSplash
    ? 'animate-mimi-splash-blink'
    : isHomeAnim
    ? 'animate-mimi-home-blink-once'
    : '';

  if (monochrome) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="24 20 60 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Ikon monokrom Mimi"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${BODY_PATH} M41.7,56.5 a3.8,4.1 0 1,0 7.6,0 a3.8,4.1 0 1,0 -7.6,0 Z M58.7,56.5 a3.8,4.1 0 1,0 7.6,0 a3.8,4.1 0 1,0 -7.6,0 Z`}
          fill={monochromeColor}
        />
        <path d={STAR_PATH} fill={monochromeColor} />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="24 20 60 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${wrapperAnimClass} ${className}`}
      aria-label="Maskot Mimi"
    >
      {/* Tubuh Mimi slightly asymmetric */}
      <path d={BODY_PATH} fill={MIMI_COLORS.mint} />
      <path d={SAGE_PATH} fill={MIMI_COLORS.sage} />
      <path d={HIGHLIGHT_PATH} fill={MIMI_COLORS.pistachio} />

      {/* Aksesori bintang kecil di kepala */}
      <path
        d={STAR_PATH}
        fill={MIMI_COLORS.pistachio}
        stroke={MIMI_COLORS.forest}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {pose === 'happy' && (
        <circle cx="33.7" cy="33.5" r="2.2" fill={MIMI_COLORS.peach} />
      )}

      {/* Pipi peach sangat halus */}
      <ellipse
        cx="39.2"
        cy={pose === 'studying' ? 60.8 : 62.2}
        rx="4"
        ry="2.3"
        fill={MIMI_COLORS.peach}
        fillOpacity={pose === 'happy' ? 0.72 : 0.62}
      />
      <ellipse
        cx="68.8"
        cy={pose === 'studying' ? 60.8 : 62.2}
        rx="4"
        ry="2.3"
        fill={MIMI_COLORS.peach}
        fillOpacity={pose === 'happy' ? 0.72 : 0.62}
      />

      {/* Mata Forest Green */}
      {pose === 'happy' ? (
        <g className={eyeBlinkClass}>
          <path
            d="M41.5,58 Q45.5,53.2 49.5,58"
            stroke={MIMI_COLORS.forest}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M58.5,58 Q62.5,53.2 66.5,58"
            stroke={MIMI_COLORS.forest}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g className={eyeBlinkClass}>
          <ellipse
            cx="45.5"
            cy={pose === 'studying' ? 56 : 56.5}
            rx={pose === 'studying' ? 3.5 : 3.8}
            ry={pose === 'studying' ? 3.7 : 4.1}
            fill={MIMI_COLORS.forest}
          />
          <ellipse
            cx="62.5"
            cy={pose === 'studying' ? 56 : 56.5}
            rx={pose === 'studying' ? 3.5 : 3.8}
            ry={pose === 'studying' ? 3.7 : 4.1}
            fill={MIMI_COLORS.forest}
          />
          {shouldEyeHighlight && pose !== 'studying' && (
            <>
              <circle cx="44.4" cy="54.8" r="1.2" fill={MIMI_COLORS.cream} />
              <circle cx="61.4" cy="54.8" r="1.2" fill={MIMI_COLORS.cream} />
            </>
          )}
        </g>
      )}

      {/* Senyum kecil */}
      <path
        d={
          pose === 'happy'
            ? 'M50.5,62.2 Q54,66 57.5,62.2'
            : pose === 'studying'
            ? 'M51.8,60.2 Q54,61.8 56.2,60.2'
            : 'M51.2,62 Q54,64.8 56.8,62'
        }
        stroke={MIMI_COLORS.forest}
        strokeWidth={pose === 'studying' ? 2.1 : 2.5}
        strokeLinecap="round"
      />

      {/* Buku catatan terbuka mungil khusus pose studying */}
      {pose === 'studying' && (
        <g>
          <path
            d="M37,68.5 Q45.5,66.5 54,69.5 Q62.5,66.5 71,68.5 L71,81.5 Q62.5,79.5 54,82.5 Q45.5,79.5 37,81.5 Z"
            fill={MIMI_COLORS.cream}
            stroke={MIMI_COLORS.forest}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line
            x1="54"
            y1="69.5"
            x2="54"
            y2="82.2"
            stroke={MIMI_COLORS.forest}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M41.5,73.5 L49.5,73.5 M41.5,77.2 L48.5,77.2 M58.5,73.5 L66.5,73.5 M58.5,77.2 L65.5,77.2"
            stroke={MIMI_COLORS.sage}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};

export const MimiSplashOverlay: React.FC<{
  isDark?: boolean;
  onFinish: () => void;
}> = ({ isDark = false, onFinish }) => {
  useEffect(() => {
    const doneTimer = window.setTimeout(() => onFinish(), 1250);
    return () => window.clearTimeout(doneTimer);
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      role="button"
      tabIndex={0}
      aria-label="Lewati splash screen"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onFinish();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center cursor-pointer"
      style={{
        backgroundColor: isDark ? '#151C2B' : '#FFF8E8',
      }}
    >
      <MimiSvg size={112} pose="happy" animateMode="splash" />
      <p
        className="mt-4 font-display text-[22px] font-extrabold tracking-[0.30em] pl-[0.30em] animate-mimi-wordmark-fade select-none"
        style={{
          color: isDark ? '#FFF8E8' : '#315F4A',
        }}
      >
        AGENDA
      </p>
    </div>
  );
};
