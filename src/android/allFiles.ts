import { AndroidFileItem } from '../types/appTypes';
import { PART1_BUILD_AND_CONFIG } from './part1BuildAndConfig';
import { PART2_DATA_LAYER } from './part2DataLayer';
import { PART3_UI_THEME_AND_HOME } from './part3UiThemeAndHome';
import { PART4_JOURNAL_MOMENTS_GAMES_AND_GUIDE } from './part4JournalMomentsGamesAndGuide';
import { PART5_CHAT_AND_CALL } from './part5ChatAndCall';

export const ALL_ANDROID_FILES: AndroidFileItem[] = [
  ...PART1_BUILD_AND_CONFIG,
  ...PART2_DATA_LAYER,
  ...PART3_UI_THEME_AND_HOME,
  ...PART4_JOURNAL_MOMENTS_GAMES_AND_GUIDE,
  ...PART5_CHAT_AND_CALL,
];
