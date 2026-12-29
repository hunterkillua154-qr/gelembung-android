import {
  ChatMessage,
  CoupleSpace,
  CoupleTargetItem,
  DailyQuestionState,
  JournalEntry,
  LoveJarNote,
  MeetingCountdown,
  PlantState,
  RoutineId,
  RoutineRecord,
  TimeCapsuleItem,
} from '../types/appTypes';

import mascotImg from '../assets/images/mascot_tunas_berdua_1795682236494.jpg';
import plantBloomImg from '../assets/images/tanaman_kita_mekar_1795682237805.jpg';
import memoryBeachImg from '../assets/images/kenangan_pantai_senja_1795682238562.jpg';
import memoryCoffeeImg from '../assets/images/kenangan_kopi_hujan_1795682239187.jpg';

export const ASSETS = {
  mascot: mascotImg,
  plantBloom: plantBloomImg,
  memoryBeach: memoryBeachImg,
  memoryCoffee: memoryCoffeeImg,
};

export const INITIAL_SPACE: CoupleSpace = {
  spaceCode: 'TUMBUH-1406',
  diraName: 'Dira 💚',
  rakaName: 'Raka 🤍',
  diraCity: 'Bandung',
  diraDistrict: 'Coblong',
  diraTimezone: 'Asia/Jakarta',
  diraLat: -6.8915,
  diraLon: 107.6107,
  diraStatus: 'Lagi Santai',
  rakaCity: 'Makassar',
  rakaDistrict: 'Panakkukang',
  rakaTimezone: 'Asia/Makassar',
  rakaLat: -5.1477,
  rakaLon: 119.4327,
  rakaStatus: 'Sekolah / Kuliah / Kerja',
  anniversaryDate: '2024-06-14',
  pinEnabled: false,
  darkMode: false,
  distanceConsent: true,
};

const today = new Date();
const nextMeet = new Date(today.getTime() + 18 * 86400000).toISOString().slice(0, 10);
const todayIso = today.toISOString().slice(0, 10);

export const INITIAL_COUNTDOWN: MeetingCountdown = {
  title: 'Ketemu di Bandung Akhir Pekan',
  targetDate: nextMeet,
  city: 'Bandung',
  convertedToMemory: false,
  checklist: [
    { id: 'c1', label: 'Pesan tiket pesawat & kereta', done: true },
    { id: 'c2', label: 'Bawa oleh-oleh kesukaan berdua', done: false },
    { id: 'c3', label: 'List kedai kopi & tempat foto sore', done: false },
  ],
};

export const INITIAL_PLANT: PlantState = {
  growthPoints: 58,
  lastWateredAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  simulatedWilted: false,
};

export const INITIAL_ENTRIES: JournalEntry[] = [
  {
    id: 'ent-1',
    authorId: 'dira',
    authorName: 'Dira 💚',
    title: 'Hujan Sore & Secangkir Kopi Hangat',
    content:
      'Tadi sore hujan turun deras banget di Bandung. Duduk di dekat jendela sambil ingat waktu kita kehujanan bareng habis beli kopi susu. Sebentar lagi ketemu ya!',
    entryType: 'jurnal',
    mood: 'kangen',
    tags: ['hujan', 'kopi', 'bandung'],
    location: 'Coblong, Bandung',
    visibility: 'berdua',
    photoUrl: ASSETS.memoryCoffee,
    createdAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    reactions: { raka: '💚' },
    replies: [
      {
        id: 'r1',
        authorId: 'raka',
        authorName: 'Raka 🤍',
        text: 'Aku juga lagi ingat kopi itu! Sabar dikit lagi ya, 18 hari lagi nyampe.',
        createdAt: new Date(Date.now() - 14 * 3600000).toISOString(),
      },
    ],
    editHistory: [],
  },
  {
    id: 'ent-2',
    authorId: 'raka',
    authorName: 'Raka 🤍',
    title: 'Senja di Pantai Losari',
    content:
      'Langitnya oranye lembut banget hari ini. Aku rekam sebentar suara ombaknya buat kamu dengar sebelum tidur nanti.',
    entryType: 'jurnal',
    mood: 'tenang',
    tags: ['senja', 'pantai', 'makassar'],
    location: 'Panakkukang, Makassar',
    visibility: 'berdua',
    photoUrl: ASSETS.memoryBeach,
    voiceDurationSec: 18,
    createdAt: new Date(Date.now() - 42 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 42 * 3600000).toISOString(),
    reactions: { dira: '🌸' },
    replies: [],
    editHistory: [],
  },
];

export type RoutineCategory = 'harian' | 'ibadah';

export const ROUTINE_DEFINITIONS: Array<{
  id: RoutineId;
  category: RoutineCategory;
  label: string;
  hint: string;
  emoji: string;
}> = [
  { id: 'makan', category: 'harian', label: 'Sudah Makan Teratur', hint: 'Jangan sampai telat makan', emoji: '🍚' },
  { id: 'istirahat', category: 'harian', label: 'Minum Air Putih & Istirahat', hint: 'Cukup minum & jaga kesehatan fisik', emoji: '💧' },
  { id: 'belajar', category: 'harian', label: 'Sekolah / Kuliah / Kerja', hint: 'Fokus menuntaskan amanah hari ini', emoji: '📚' },
  { id: 'sholat', category: 'ibadah', label: 'Sholat', hint: 'Jaga waktu sholat & saling mendoakan', emoji: '🕌' },
  { id: 'ngaji', category: 'ibadah', label: 'Ngaji', hint: 'Luangkan waktu membaca Al-Qur’an', emoji: '📖' },
  { id: 'olahraga', category: 'ibadah', label: 'Olahraga', hint: 'Gerak ringan agar badan tetap bugar', emoji: '🏃' },
];

export const INITIAL_ROUTINES: RoutineRecord[] = [
  {
    id: `dira-makan-${todayIso}`,
    ownerId: 'dira',
    routineId: 'makan',
    dateIso: todayIso,
    reportedAt: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: `raka-belajar-${todayIso}`,
    ownerId: 'raka',
    routineId: 'belajar',
    dateIso: todayIso,
    reportedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    checkedBy: 'dira',
    checkedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
];

export const INITIAL_TARGETS: CoupleTargetItem[] = [
  {
    id: 'tg-1',
    scope: 'bersama',
    ownerId: 'dira',
    authorName: 'Dira 💚',
    title: 'Nabung bareng untuk liburan akhir tahun',
    done: false,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'tg-2',
    scope: 'pribadi',
    ownerId: 'raka',
    authorName: 'Raka 🤍',
    title: 'Tidur sebelum jam 23.00 WITA minggu ini',
    done: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const INITIAL_LOVE_JAR: LoveJarNote[] = [
  {
    id: 'lj-1',
    authorName: 'Dira 💚',
    message: 'Terima kasih selalu sabar dengerin ceritaku walau beda zona waktu.',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'lj-2',
    authorName: 'Raka 🤍',
    message: 'Setiap kali lihat langit senja, rasanya jarak Makassar–Bandung mengecil.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

export const INITIAL_CAPSULES: TimeCapsuleItem[] = [
  {
    id: 'tc-1',
    authorName: 'Dira 💚',
    title: 'Untuk Hari Anniversary Kita',
    message: 'Semoga tahun depan kita sudah merayakannya di meja makan yang sama tanpa layar video call.',
    unlockDate: nextMeet,
  },
];

export const INITIAL_DAILY_QUESTION: DailyQuestionState = {
  question: 'Hal kecil apa dari pasanganmu yang paling bikin kamu kangen minggu ini?',
  diraAnswer: 'Suara ketawanya pas cerita hal receh sebelum tidur.',
  rakaAnswer: '',
};

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'chat-1',
    senderId: 'raka',
    senderName: 'Raka 🤍',
    text: 'Selamat pagi sayang, sudah sarapan belum di Bandung?',
    messageType: 'text',
    read: true,
    createdAt: new Date(Date.now() - 95 * 60000).toISOString(),
  },
  {
    id: 'chat-2',
    senderId: 'dira',
    senderName: 'Dira 💚',
    text: 'Sudah barusan! Kamu juga jangan lupa makan siang nanti ya di Makassar 🌿',
    messageType: 'text',
    replyToText: 'Selamat pagi sayang, sudah sarapan belum di Bandung?',
    reaction: '💚',
    read: true,
    createdAt: new Date(Date.now() - 80 * 60000).toISOString(),
  },
  {
    id: 'chat-3',
    senderId: 'raka',
    senderName: 'Raka 🤍',
    text: 'Siap! Nanti malam kalau sudah senggang kita telepon atau video call sebentar ya.',
    messageType: 'text',
    read: true,
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
  },
];
