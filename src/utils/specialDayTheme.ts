import { BirthdayCelebrationState } from '../types/appTypes';

export type SpecialDayType = 'none' | 'new_year' | 'valentine' | 'ramadhan' | 'eid' | 'birthday';

export interface SpecialDayThemeInfo {
  type: SpecialDayType;
  title: string;
  subtitle: string;
  emoji: string;
  dateKey: string;
  bannerBgClass: string;
  bannerTextClass: string;
  rootThemeClass: string;
  particleSymbols: string[];
}

function getHijriMonthDay(date: Date): { month: number; day: number } | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      month: 'numeric',
      day: 'numeric',
    });
    const parts = fmt.formatToParts(date);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 0);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 0);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { month, day };
    }
  } catch {
    // Fallback below if Intl islamic-umalqura is unavailable
  }
  return null;
}

export function isBirthdayToday(
  birthdayState: BirthdayCelebrationState | null,
  now: Date = new Date()
): { isToday: boolean; turningAge: number | null } {
  if (!birthdayState?.birthdayDate) return { isToday: false, turningAge: null };
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdayState.birthdayDate.trim());
  if (!match) return { isToday: false, turningAge: null };
  const inYear = Number(match[1]);
  const inMonth = Number(match[2]);
  const inDay = Number(match[3]);
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();

  if (inYear <= todayYear && inMonth === todayMonth && inDay === todayDay) {
    const age = todayYear > inYear && todayYear - inYear <= 110 ? todayYear - inYear : null;
    return { isToday: true, turningAge: age };
  }
  return { isToday: false, turningAge: null };
}

export function detectActiveSpecialDay(
  birthdayState: BirthdayCelebrationState | null,
  partnerLabel: string,
  now: Date = new Date()
): SpecialDayThemeInfo {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const bday = isBirthdayToday(birthdayState, now);
  if (bday.isToday && birthdayState?.locked) {
    const celebrant = birthdayState.celebrantName?.trim() || partnerLabel;
    return {
      type: 'birthday',
      title: `Selamat Ulang Tahun${bday.turningAge ? ` ke-${bday.turningAge}` : ''}, ${celebrant}!`,
      subtitle: 'Tema perayaan ulang tahun aktif di seluruh tab hari ini hingga pergantian hari.',
      emoji: '🎂',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#8E354A] via-[#B8576C] to-[#C88A2B] text-white border-[#FBE8BA]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-birthday',
      particleSymbols: ['🎂', '🎉', '✨', '🎈', '💛'],
    };
  }

  const hijri = getHijriMonthDay(now);
  if (hijri && hijri.month === 10 && hijri.day === 1) {
    return {
      type: 'eid',
      title: 'Selamat Hari Raya Idul Fitri 🌙',
      subtitle: 'Mohon maaf lahir dan batin · Tema Hari Raya aktif di seluruh tab hari ini.',
      emoji: '🕌',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#145333] via-[#1F6E43] to-[#B68D2C] text-white border-[#EBD28C]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-eid',
      particleSymbols: ['🌙', '✨', '🕌', '🌿', '💛'],
    };
  }
  if (hijri && hijri.month === 12 && hijri.day === 10) {
    return {
      type: 'eid',
      title: 'Selamat Hari Raya Idul Adha 🕌',
      subtitle: 'Semoga penuh berkah dan keikhlasan · Tema Hari Raya aktif di seluruh tab hari ini.',
      emoji: '🕌',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#145333] via-[#1F6E43] to-[#B68D2C] text-white border-[#EBD28C]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-eid',
      particleSymbols: ['🕌', '✨', '🌙', '🌿', '💛'],
    };
  }
  if (hijri && hijri.month === 9) {
    return {
      type: 'ramadhan',
      title: 'Marhaban ya Ramadhan 🌙',
      subtitle: `Hari ke-${hijri.day} Ramadhan · Suasana bulan penuh berkah aktif 1 bulan penuh hingga Idul Fitri.`,
      emoji: '🌙',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#1A3B47] via-[#245953] to-[#C48B28] text-white border-[#F3D78A]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-ramadhan',
      particleSymbols: ['🌙', '🏮', '✨', '🕌', '🤲'],
    };
  }

  if (m === 2 && d === 14) {
    return {
      type: 'valentine',
      title: 'Selamat Hari Valentine 💌',
      subtitle: 'Hari kasih sayang · Tema romantis aktif di seluruh tab sampai tengah malam.',
      emoji: '💖',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#A63452] via-[#D45B7A] to-[#E88EA3] text-white border-[#FFD4DE]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-valentine',
      particleSymbols: ['💖', '🌹', '💌', '✨', '🤍'],
    };
  }

  if (m === 1 && d === 1) {
    return {
      type: 'new_year',
      title: `Selamat Tahun Baru ${y}! 🎆`,
      subtitle: 'Lembaran baru bertumbuh bersama · Tema Tahun Baru aktif di seluruh tab hari ini.',
      emoji: '🎆',
      dateKey,
      bannerBgClass:
        'bg-gradient-to-r from-[#162447] via-[#1F4068] to-[#C88A2B] text-white border-[#F6D37A]/50',
      bannerTextClass: 'text-white',
      rootThemeClass: 'theme-special-new_year',
      particleSymbols: ['🎆', '✨', '🥂', '🌟', '🎉'],
    };
  }

  return {
    type: 'none',
    title: '',
    subtitle: '',
    emoji: '',
    dateKey,
    bannerBgClass: '',
    bannerTextClass: '',
    rootThemeClass: '',
    particleSymbols: [],
  };
}
