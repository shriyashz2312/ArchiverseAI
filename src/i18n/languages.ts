export interface LanguageMeta {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  region: 'Global' | 'Europe' | 'Asia & Pacific' | 'Middle East & South Asia' | 'Americas' | 'Africa';
  coverage: 'full' | 'standard' | 'preview';
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  // Global / Core (Fully Translated)
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', region: 'Global', coverage: 'full' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'full' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', region: 'Europe', coverage: 'full' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', region: 'Americas', coverage: 'full' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', region: 'Europe', coverage: 'full' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', region: 'Asia & Pacific', coverage: 'full' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', region: 'Middle East & South Asia', coverage: 'full' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文', dir: 'ltr', region: 'Asia & Pacific', coverage: 'full' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', region: 'Europe', coverage: 'full' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', region: 'Americas', coverage: 'full' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr', region: 'Europe', coverage: 'full' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr', region: 'Asia & Pacific', coverage: 'full' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr', region: 'Europe', coverage: 'full' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', region: 'Middle East & South Asia', coverage: 'full' },
  
  // South Asian & Regional Languages
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  
  // Southeast Asia & Others
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', region: 'Middle East & South Asia', coverage: 'standard' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', region: 'Asia & Pacific', coverage: 'standard' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', dir: 'ltr', region: 'Asia & Pacific', coverage: 'standard' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr', region: 'Asia & Pacific', coverage: 'standard' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', dir: 'ltr', region: 'Europe', coverage: 'standard' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', dir: 'ltr', region: 'Europe', coverage: 'standard' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', dir: 'ltr', region: 'Africa', coverage: 'standard' },
];

export const DEFAULT_LANGUAGE = 'en';
export const RTL_LANGUAGES = ['ar', 'ur'];

export const getLanguageMeta = (code: string): LanguageMeta => {
  const normalized = code.toLowerCase().split('-')[0];
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === normalized) ||
    SUPPORTED_LANGUAGES[0] // fallback to English
  );
};

export const isRTL = (code: string): boolean => {
  const meta = getLanguageMeta(code);
  return meta.dir === 'rtl';
};
