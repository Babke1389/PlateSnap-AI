import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import type { LanguageDetectorAsyncModule } from 'i18next';

export const SUPPORTED_LANGUAGES = ['en', 'sr', 'es', 'de', 'fr'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** Each language's own name, in its own script — shown in the Settings
 * language picker rather than translated (a language names itself). */
export const LANGUAGE_NATIVE_NAME: Record<SupportedLanguage, string> = {
  en: 'English',
  sr: 'Srpski',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
};

const STORAGE_KEY = 'platesnap:v1:language';

function isSupported(code: string | undefined): code is SupportedLanguage {
  return !!code && (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

function resolveDeviceLanguage(): SupportedLanguage {
  for (const locale of Localization.getLocales()) {
    const code = locale.languageCode?.toLowerCase();
    if (isSupported(code)) return code;
  }
  return 'en';
}

export const languageDetector: LanguageDetectorAsyncModule = {
  type: 'languageDetector',
  async: true,
  callbackApi: true,
  init: () => {},
  detect: (callback) => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        callback(isSupported(saved ?? undefined) ? (saved as SupportedLanguage) : resolveDeviceLanguage());
      })
      .catch(() => callback(resolveDeviceLanguage()));
  },
  cacheUserLanguage: (lng) => {
    AsyncStorage.setItem(STORAGE_KEY, lng).catch(() => {});
  },
};
