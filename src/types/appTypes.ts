export type AppTab =
  | 'beranda'
  | 'chat'
  | 'jurnal'
  | 'rutinitas'
  | 'momen'
  | 'game'
  | 'android';

export type PartnerId = 'dira' | 'raka';

export type QuickStatusType =
  | 'Sekolah / Kuliah / Kerja'
  | 'Lagi Santai'
  | 'Lagi Capek'
  | 'Siap Telepon'
  | 'Lagi Kangen'
  | 'Sudah Tidur';

export interface CoupleSpace {
  spaceCode: string;
  diraName: string;
  rakaName: string;
  diraCity: string;
  diraDistrict: string;
  diraTimezone: string;
  diraLat: number;
  diraLon: number;
  diraStatus: QuickStatusType;
  rakaCity: string;
  rakaDistrict: string;
  rakaTimezone: string;
  rakaLat: number;
  rakaLon: number;
  rakaStatus: QuickStatusType;
  anniversaryDate: string;
  pinEnabled: boolean;
  darkMode: boolean;
  distanceConsent: boolean;
}

export interface MeetingChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface MeetingCountdown {
  title: string;
  targetDate: string;
  city: string;
  convertedToMemory: boolean;
  checklist: MeetingChecklistItem[];
}

export interface PlantState {
  growthPoints: number;
  lastWateredAt: string;
  simulatedWilted: boolean;
}

export type EntryType = 'jurnal' | 'catatan';
export type MoodType = 'senang' | 'kangen' | 'lelah' | 'tenang' | 'bersyukur';
export type VisibilityType = 'berdua' | 'pribadi';

export interface JournalReply {
  id: string;
  authorId: PartnerId;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface EditHistoryItem {
  editedAt: string;
  previousTitle: string;
  previousContent: string;
}

export interface JournalEntry {
  id: string;
  authorId: PartnerId;
  authorName: string;
  title: string;
  content: string;
  entryType: EntryType;
  mood: MoodType;
  tags: string[];
  location: string;
  visibility: VisibilityType;
  photoUrl?: string;
  voiceDurationSec?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  reactions: Partial<Record<PartnerId, string>>;
  replies: JournalReply[];
  editHistory: EditHistoryItem[];
}

export type RoutineId = 'makan' | 'tidur' | 'sholat' | 'belajar' | 'istirahat' | 'ngaji' | 'olahraga';

export interface RoutineRecord {
  id: string;
  ownerId: PartnerId;
  routineId: RoutineId;
  dateIso: string;
  reportedAt?: string;
  checkedBy?: PartnerId;
  checkedAt?: string;
}

export interface CoupleTargetItem {
  id: string;
  scope: 'bersama' | 'pribadi';
  ownerId: PartnerId;
  authorName: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface LoveJarNote {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface TimeCapsuleItem {
  id: string;
  authorName: string;
  title: string;
  message: string;
  unlockDate: string;
}

export interface DailyQuestionState {
  question: string;
  diraAnswer?: string;
  rakaAnswer?: string;
}

export type ChatMessageType = 'text' | 'voice' | 'image' | 'call_log';

export interface ChatMessage {
  id: string;
  senderId: PartnerId;
  senderName: string;
  text: string;
  messageType: ChatMessageType;
  photoUrl?: string;
  voiceDurationSec?: number;
  replyToText?: string;
  reaction?: string;
  read: boolean;
  createdAt: string;
}

export interface WatchPartyState {
  videoUrl: string;
  isPlaying: boolean;
  positionSec: number;
  updatedById: PartnerId;
  updatedByName: string;
  updatedAt: number;
}

export interface BirthdayCelebrationState {
  celebrantName: string;
  birthdayDate: string; // YYYY-MM-DD
  wishMessage: string;
  locked: boolean;
  updatedById: PartnerId;
  updatedByName: string;
  updatedAt: number;
}

export interface AndroidFileItem {
  path: string;
  category: 'Gradle & Config' | 'Data & Sync' | 'UI & Tema' | 'Fitur & Game' | 'Panduan Setup';
  language: string;
  description: string;
  content: string;
}

