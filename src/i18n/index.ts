import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.ts';
import hi from './locales/hi.ts';
import de from './locales/de.ts';
import es from './locales/es.ts';
import fr from './locales/fr.ts';
import ja from './locales/ja.ts';
import zh from './locales/zh.ts';
import ar from './locales/ar.ts';
import ru from './locales/ru.ts';
import pt from './locales/pt.ts';
import it from './locales/it.ts';
import ko from './locales/ko.ts';
import nl from './locales/nl.ts';
import ur from './locales/ur.ts';
import bn from './locales/bn.ts';
import mr from './locales/mr.ts';
import ta from './locales/ta.ts';
import te from './locales/te.ts';
import tr from './locales/tr.ts';
import id from './locales/id.ts';
import pa from './locales/pa.ts';
import th from './locales/th.ts';
import vi from './locales/vi.ts';
import pl from './locales/pl.ts';
import uk from './locales/uk.ts';
import sw from './locales/sw.ts';
import { isRTL } from './languages.ts';

const resources = {
  en,
  hi,
  de,
  es,
  fr,
  ja,
  zh,
  ar,
  ru,
  pt,
  it,
  ko,
  nl,
  ur,
  bn,
  mr,
  ta,
  te,
  tr,
  id,
  pa,
  th,
  vi,
  pl,
  uk,
  sw,
};

const STORAGE_KEY = 'archiverse_language';

// Read existing user preference or default to English
const getSavedLanguage = (): string => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && resources[saved as keyof typeof resources]) {
      return saved;
    }
  } catch {
    // LocalStorage unavailable
  }
  return 'en';
};

const initialLang = getSavedLanguage();

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLang,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
    },
  });

// Apply document attributes on language change
const applyDocumentDirection = (lng: string) => {
  const normalized = lng.toLowerCase().split('-')[0];
  const rtl = isRTL(normalized);
  
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    if (rtl) {
      document.documentElement.classList.add('rtl-layout');
    } else {
      document.documentElement.classList.remove('rtl-layout');
    }
  }
};

// Initial sync
applyDocumentDirection(i18n.language || initialLang);

// Listen for language changes
i18n.on('languageChanged', (lng: string) => {
  const normalized = lng.toLowerCase().split('-')[0];
  try {
    localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore error
  }
  applyDocumentDirection(normalized);
});

export default i18n;
