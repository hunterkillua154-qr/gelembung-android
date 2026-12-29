export type BubbleType = 'WEB' | 'APP_SHORTCUT';
export type ThemeMode = 'LIGHT' | 'DARK' | 'SYSTEM';
export type AppTab = 'splash' | 'onboarding' | 'home' | 'bubbles' | 'add' | 'settings' | 'about';
export type IconKey =
  | 'chat'
  | 'globe'
  | 'group'
  | 'mail'
  | 'forum'
  | 'camera'
  | 'megaphone'
  | 'shortcut';

export type PresetCompatibilityNote =
  | 'WHATSAPP_LINKED_DEVICE'
  | 'MAY_LIMIT_WEBVIEW'
  | 'STANDARD_WEB';

export interface BubbleItem {
  id: number;
  name: string;
  url: string;
  icon: IconKey;
  packageName: string | null;
  positionX: number;
  positionY: number;
  isActive: boolean;
  orderIndex: number;
  bubbleType: BubbleType;
  createdAt: number;
  updatedAt: number;
}

export interface AppSetting {
  bubbleSize: number;
  bubbleOpacity: number;
  snapToEdge: boolean;
  batterySaverEnabled: boolean;
  batteryThreshold: number;
  batteryAutoDisable: boolean;
  allBubblesEnabled: boolean;
  themeMode: ThemeMode;
  onboardingCompleted: boolean;
  badgeDetectionEnabled: boolean;
  bubblesGrouped: boolean;
  allowHttpCustomUrl: boolean;
}

export interface ServicePreset {
  id: string;
  name: string;
  url: string;
  iconKey: IconKey;
  suggestedPackageName: string;
  defaultType: BubbleType;
  note: PresetCompatibilityNote;
}

export interface BatteryStatus {
  levelPercent: number;
  isCharging: boolean;
}

export interface GelembungStorageState {
  bubbles: BubbleItem[];
  setting: AppSetting;
}

export const DEFAULT_SETTING: AppSetting = {
  bubbleSize: 56,
  bubbleOpacity: 0.92,
  snapToEdge: true,
  batterySaverEnabled: true,
  batteryThreshold: 15,
  batteryAutoDisable: false,
  allBubblesEnabled: true,
  themeMode: 'SYSTEM',
  onboardingCompleted: false,
  badgeDetectionEnabled: false,
  bubblesGrouped: true,
  allowHttpCustomUrl: false,
};

export const SERVICE_PRESETS: ServicePreset[] = [
  {
    id: 'whatsapp_web',
    name: 'WhatsApp Web',
    url: 'https://web.whatsapp.com',
    iconKey: 'chat',
    suggestedPackageName: 'com.whatsapp',
    defaultType: 'WEB',
    note: 'WHATSAPP_LINKED_DEVICE',
  },
  {
    id: 'telegram_web',
    name: 'Telegram Web',
    url: 'https://web.telegram.org',
    iconKey: 'megaphone',
    suggestedPackageName: 'org.telegram.messenger',
    defaultType: 'WEB',
    note: 'STANDARD_WEB',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com',
    iconKey: 'camera',
    suggestedPackageName: 'com.instagram.android',
    defaultType: 'WEB',
    note: 'MAY_LIMIT_WEBVIEW',
  },
  {
    id: 'x_twitter',
    name: 'X (Twitter)',
    url: 'https://x.com',
    iconKey: 'globe',
    suggestedPackageName: 'com.twitter.android',
    defaultType: 'WEB',
    note: 'MAY_LIMIT_WEBVIEW',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://m.facebook.com',
    iconKey: 'group',
    suggestedPackageName: 'com.facebook.katana',
    defaultType: 'WEB',
    note: 'MAY_LIMIT_WEBVIEW',
  },
  {
    id: 'messenger',
    name: 'Messenger',
    url: 'https://www.messenger.com',
    iconKey: 'forum',
    suggestedPackageName: 'com.facebook.orca',
    defaultType: 'APP_SHORTCUT',
    note: 'MAY_LIMIT_WEBVIEW',
  },
  {
    id: 'discord',
    name: 'Discord',
    url: 'https://discord.com/app',
    iconKey: 'forum',
    suggestedPackageName: 'com.discord',
    defaultType: 'WEB',
    note: 'MAY_LIMIT_WEBVIEW',
  },
  {
    id: 'email_web',
    name: 'Web Mail',
    url: 'https://mail.google.com',
    iconKey: 'mail',
    suggestedPackageName: '',
    defaultType: 'WEB',
    note: 'MAY_LIMIT_WEBVIEW',
  },
];

export const INITIAL_DEMO_BUBBLES: BubbleItem[] = [
  {
    id: 1,
    name: 'WhatsApp Web',
    url: 'https://web.whatsapp.com',
    icon: 'chat',
    packageName: 'com.whatsapp',
    positionX: 12,
    positionY: 72,
    isActive: true,
    orderIndex: 0,
    bubbleType: 'WEB',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 2,
    name: 'Telegram Web',
    url: 'https://web.telegram.org',
    icon: 'megaphone',
    packageName: 'org.telegram.messenger',
    positionX: 12,
    positionY: 144,
    isActive: true,
    orderIndex: 1,
    bubbleType: 'WEB',
    createdAt: Date.now() - 80000000,
    updatedAt: Date.now() - 80000000,
  },
  {
    id: 3,
    name: 'Messenger',
    url: 'https://www.messenger.com',
    icon: 'forum',
    packageName: 'com.facebook.orca',
    positionX: 12,
    positionY: 216,
    isActive: true,
    orderIndex: 2,
    bubbleType: 'APP_SHORTCUT',
    createdAt: Date.now() - 72000000,
    updatedAt: Date.now() - 72000000,
  },
];
