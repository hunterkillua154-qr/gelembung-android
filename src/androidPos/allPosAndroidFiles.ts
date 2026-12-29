import { AndroidFileItem } from '../types/posTypes';
import { PART1_GRADLE_MANIFEST } from './part1GradleManifest';
import { PART2_ROOM_DATABASE } from './part2RoomDatabase';
import { PART3_REPO_AND_VIEWMODELS } from './part3RepoAndViewModels';
import { PART4_COMPOSE_THEME_AND_HOME } from './part4ComposeThemeAndHome';
import { PART5_COMPOSE_SCREENS_AND_GUIDE } from './part5ComposeScreensAndGuide';

export const ALL_POS_ANDROID_FILES: AndroidFileItem[] = [
  ...PART1_GRADLE_MANIFEST,
  ...PART2_ROOM_DATABASE,
  ...PART3_REPO_AND_VIEWMODELS,
  ...PART4_COMPOSE_THEME_AND_HOME,
  ...PART5_COMPOSE_SCREENS_AND_GUIDE,
];
