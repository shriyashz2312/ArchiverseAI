import { SUPPORTED_LANGUAGES, LanguageMeta } from '../i18n/languages.ts';

export interface LanguageVoiceConfig {
  code: string;
  defaultLocale: string;
  name: string;
  nativeName: string;
  testPhrase: string;
  orbGreeting: string;
  telemetrySummaryPrefix: string;
  fallbackNotice: string;
}

/**
 * Curated multilingual voice & speech configurations for all 26 supported languages.
 * Provides translated preview phrases, spatial orb greetings, and localized executive summaries.
 */
export const LANGUAGE_VOICE_CONFIGS: Record<string, LanguageVoiceConfig> = {
  en: {
    code: 'en',
    defaultLocale: 'en-US',
    name: 'English',
    nativeName: 'English',
    testPhrase: 'AETHER AI audio transmission online. All digital twin systems nominal.',
    orbGreeting: 'AETHER Airport Intelligence system standing online. Ready for telemetry queries.',
    telemetrySummaryPrefix: 'AETHER Airport Intelligence report compiled.',
    fallbackNotice: 'Technical airport report synthesized.',
  },
  hi: {
    code: 'hi',
    defaultLocale: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    testPhrase: 'एथर एआई ऑडियो ट्रांसमिशन ऑनलाइन। सभी डिजिटल ट्विन सिस्टम सामान्य हैं।',
    orbGreeting: 'एथर एयरपोर्ट इंटेलिजेंस सिस्टम ऑनलाइन है। टेलीमेट्री विश्लेषण के लिए तैयार।',
    telemetrySummaryPrefix: 'एथर एयरपोर्ट इंटेलिजेंस विश्लेषण पूर्ण हुआ।',
    fallbackNotice: 'विस्तृत तकनीकी रिपोर्ट अंग्रेजी में प्रस्तुत की गई है।',
  },
  de: {
    code: 'de',
    defaultLocale: 'de-DE',
    name: 'German',
    nativeName: 'Deutsch',
    testPhrase: 'AETHER KI-Sprachübertragung online. Alle Digital-Twin-Systeme nominal.',
    orbGreeting: 'AETHER Flughafen-Intelligenzsystem online. Bereit für Telemetrie-Abfragen.',
    telemetrySummaryPrefix: 'AETHER Flughafen-Intelligenzbericht zusammengestellt.',
    fallbackNotice: 'Detaillierter technischer Bericht auf Englisch verfügbar.',
  },
  es: {
    code: 'es',
    defaultLocale: 'es-ES',
    name: 'Spanish',
    nativeName: 'Español',
    testPhrase: 'Transmisión de audio de AETHER IA en línea. Todos los sistemas de gemelo digital nominales.',
    orbGreeting: 'Sistema de inteligencia aeroportuaria AETHER en línea. Listo para consultas de telemetría.',
    telemetrySummaryPrefix: 'Informe de inteligencia aeroportuaria AETHER IA compilado.',
    fallbackNotice: 'Informe técnico detallado presentado en inglés.',
  },
  fr: {
    code: 'fr',
    defaultLocale: 'fr-FR',
    name: 'French',
    nativeName: 'Français',
    testPhrase: 'Transmission audio AETHER IA en ligne. Tous les systèmes de jumeau numérique sont nominaux.',
    orbGreeting: 'Système d\'intelligence aéroportuaire AETHER en ligne. Prêt pour les requêtes télémétriques.',
    telemetrySummaryPrefix: 'Rapport d\'intelligence aéroportuaire AETHER compilé.',
    fallbackNotice: 'Rapport technique détaillé présenté en anglais.',
  },
  pt: {
    code: 'pt',
    defaultLocale: 'pt-BR',
    name: 'Portuguese',
    nativeName: 'Português',
    testPhrase: 'Transmissão de áudio AETHER IA online. Todos os sistemas de gêmeo digital nominais.',
    orbGreeting: 'Sistema de inteligência aeroportuária AETHER online. Pronto para consultas de telemetria.',
    telemetrySummaryPrefix: 'Relatório de inteligência aeroportuária AETHER compilado.',
    fallbackNotice: 'Relatório técnico detalhado apresentado em inglês.',
  },
  it: {
    code: 'it',
    defaultLocale: 'it-IT',
    name: 'Italian',
    nativeName: 'Italiano',
    testPhrase: 'Trasmissione vocale AETHER AI online. Tutti i sistemi di gemello digitale nominali.',
    orbGreeting: 'Sistema di intelligence aeroportuale AETHER online. Pronto per le query telemetriche.',
    telemetrySummaryPrefix: 'Rapporto di intelligence aeroportuale AETHER compilato.',
    fallbackNotice: 'Rapporto tecnico dettagliato presentato in inglese.',
  },
  nl: {
    code: 'nl',
    defaultLocale: 'nl-NL',
    name: 'Dutch',
    nativeName: 'Nederlands',
    testPhrase: 'AETHER AI audiotransmissie online. Alle digital twin-systemen nominaal.',
    orbGreeting: 'AETHER luchthaven-intelligentiesysteem online. Gereed voor telemetrievragen.',
    telemetrySummaryPrefix: 'AETHER luchthaven-intelligentierapport samengesteld.',
    fallbackNotice: 'Gedetailleerd technisch rapport gepresenteerd in het Engels.',
  },
  ru: {
    code: 'ru',
    defaultLocale: 'ru-RU',
    name: 'Russian',
    nativeName: 'Русский',
    testPhrase: 'Голосовая передача AETHER AI в сети. Все системы цифрового двойника в норме.',
    orbGreeting: 'Интеллектуальная система аэропорта AETHER в сети. Готова к запросам телеметрии.',
    telemetrySummaryPrefix: 'Отчет об анализе аэропорта AETHER составлен.',
    fallbackNotice: 'Подробный технический отчет представлен на английском языке.',
  },
  ja: {
    code: 'ja',
    defaultLocale: 'ja-JP',
    name: 'Japanese',
    nativeName: '日本語',
    testPhrase: 'AETHER AI 音声送信オンライン。すべてのデジタルツインシステムは正常です。',
    orbGreeting: 'AETHER 空港インテリジェンスシステムがオンラインです。テレメトリクエリの準備が完了しました。',
    telemetrySummaryPrefix: 'AETHER 空港インテリジェンスレポートが作成されました。',
    fallbackNotice: '詳細な技術レポートは英語で表示されています。',
  },
  ko: {
    code: 'ko',
    defaultLocale: 'ko-KR',
    name: 'Korean',
    nativeName: '한국어',
    testPhrase: 'AETHER AI 음성 전송 온라인. 모든 디지털 트윈 시스템이 정상입니다.',
    orbGreeting: 'AETHER 공항 지능형 시스템 온라인. 원격 측정 쿼리 준비 완료.',
    telemetrySummaryPrefix: 'AETHER 공항 인텔리전스 보고서가 작성되었습니다.',
    fallbackNotice: '상세 기술 보고서는 영어로 제공됩니다.',
  },
  zh: {
    code: 'zh',
    defaultLocale: 'zh-CN',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    testPhrase: 'AETHER AI 语音传输已上线。所有数字孪生系统运行正常。',
    orbGreeting: 'AETHER 机场智能系统在线。随时可以进行遥测查询。',
    telemetrySummaryPrefix: 'AETHER 机场智能分析报告已生成。',
    fallbackNotice: '详细的技术报告以英文提供。',
  },
  ar: {
    code: 'ar',
    defaultLocale: 'ar-SA',
    name: 'Arabic',
    nativeName: 'العربية',
    testPhrase: 'إرسال صوت أثير الذكاء الاصطناعي متصل. جميع أنظمة التوأم الرقمي اسمية.',
    orbGreeting: 'نظام استخبارات مطار أثير متصل بالإنترنت. جاهز للاستعلام عن القياس عن بعد.',
    telemetrySummaryPrefix: 'تم تجميع تقرير استخبارات مطار أثير.',
    fallbackNotice: 'التقرير الفني المفصل معروض باللغة الإنجليزية.',
  },
  bn: {
    code: 'bn',
    defaultLocale: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    testPhrase: 'ইথার এআই অডিও ট্রান্সমিশন অনলাইন। সমস্ত ডিজিটাল টুইন সিস্টেম স্বাভাবিক।',
    orbGreeting: 'ইথার এয়ারপোর্ট ইন্টেলিজেন্স সিস্টেম অনলাইন। টেলিমেট্রি অনুসন্ধানের জন্য প্রস্তুত।',
    telemetrySummaryPrefix: 'ইথার এয়ারপোর্ট ইন্টেলিজেন্স রিপোর্ট সংকলিত হয়েছে।',
    fallbackNotice: 'বিস্তারিত প্রযুক্তিগত প্রতিবেদন ইংরেজিতে প্রদর্শিত হয়েছে।',
  },
  mr: {
    code: 'mr',
    defaultLocale: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    testPhrase: 'एथर एआय ऑडिओ ट्रान्समिशन ऑनलाइन. सर्व डिजिटल ट्विन प्रणाली सामान्य आहेत.',
    orbGreeting: 'एथर विमानतळ बुद्धिमत्ता प्रणाली ऑनलाइन. टेलिमेट्री प्रश्नांसाठी सज्ज.',
    telemetrySummaryPrefix: 'एथर विमानतळ बुद्धिमत्ता अहवाल संकलित केला आहे.',
    fallbackNotice: 'तपशीलवार तांत्रिक अहवाल इंग्रजीमध्ये सादर केला आहे.',
  },
  ta: {
    code: 'ta',
    defaultLocale: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    testPhrase: 'ஈதர் AI ஆடியோ டிரான்ஸ்மிஷன் ஆன்லைன். அனைத்து டிஜிட்டல் இரட்டை அமைப்புகளும் இயல்பானவை.',
    orbGreeting: 'ஈதர் விமான நிலைய நுண்ணறிவு அமைப்பு ஆன்லைனில் உள்ளது. தொலை அளவீட்டு வினவல்களுக்கு தயார்.',
    telemetrySummaryPrefix: 'ஈதர் விமான நிலைய நுண்ணறிவு அறிக்கை தொகுக்கப்பட்டது.',
    fallbackNotice: 'விரிவான தொழில்நுட்ப அறிக்கை ஆங்கிலத்தில் வழங்கப்பட்டுள்ளது.',
  },
  te: {
    code: 'te',
    defaultLocale: 'te-IN',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    testPhrase: 'ఈథర్ AI ఆడియో ట్రాన్స్మిషన్ ఆన్‌లైన్. అన్ని డిజిటల్ ట్విన్ సిస్టమ్స్ సాధారణంగా ఉన్నాయి.',
    orbGreeting: 'ఈథర్ విమానాశ్రయ ఇంటెలిజెన్స్ సిస్టమ్ ఆన్‌లైన్‌లో ఉంది. టెలిమెట్రీ ప్రశ్నల కోసం సిద్ధంగా ఉంది.',
    telemetrySummaryPrefix: 'ఈథర్ విమానాశ్రయ ఇంటెలిజెన్స్ నివేదిక సంకలనం చేయబడింది.',
    fallbackNotice: 'వివరణాత్మక సాంకేతిక నివేదిక ఆంగ్లంలో అందించబడింది.',
  },
  ur: {
    code: 'ur',
    defaultLocale: 'ur-PK',
    name: 'Urdu',
    nativeName: 'اردو',
    testPhrase: 'ایتھر اے آئی آڈیو ٹرانسمیشن آن لائن۔ تمام ڈیجیٹل ٹوئن سسٹمز معمول کے مطابق ہیں۔',
    orbGreeting: 'ایتھر ہوائی اڈے کا انٹیلی جنس سسٹم آن لائن ہے۔ ٹیلی میٹری سوالات کے لیے تیار ہے۔',
    telemetrySummaryPrefix: 'ایتھر ایئرپورٹ انٹیلی جنس رپورٹ مرتب کی گئی۔',
    fallbackNotice: 'تفصیلی تکنیکی رپورٹ انگریزی میں پیش کی گئی ہے۔',
  },
  pa: {
    code: 'pa',
    defaultLocale: 'pa-IN',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    testPhrase: 'ਈਥਰ ਏਆਈ ਆਡੀਓ ਪ੍ਰਸਾਰਣ ਆਨਲਾਈਨ ਹੈ। ਸਾਰੇ ਡਿਜੀਟਲ ਟਵਿਨ ਸਿਸਟਮ ਆਮ ਹਨ।',
    orbGreeting: 'ਈਥਰ ਹਵਾਈ ਅੱਡਾ ਇੰਟੈਲੀਜੈਂਸ ਸਿਸਟਮ ਆਨਲਾਈਨ ਹੈ। ਟੈਲੀਮੈਟਰੀ ਪੁੱਛਗਿੱਛ ਲਈ ਤਿਆਰ।',
    telemetrySummaryPrefix: 'ਈਥਰ ਹਵਾਈ ਅੱਡਾ ਇੰਟੈਲੀਜੈਂਸ ਰਿਪੋਰਟ ਤਿਆਰ ਕੀਤੀ ਗਈ ਹੈ।',
    fallbackNotice: 'ਵਿਸਤ੍ਰਿਤ ਤਕਨੀਕੀ ਰਿਪੋਰਟ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਪੇਸ਼ ਕੀਤੀ ਗਈ ਹੈ।',
  },
  tr: {
    code: 'tr',
    defaultLocale: 'tr-TR',
    name: 'Turkish',
    nativeName: 'Türkçe',
    testPhrase: 'AETHER AI ses iletimi devrede. Tüm dijital ikiz sistemleri nominal.',
    orbGreeting: 'AETHER Havalimanı İstihbarat sistemi devrede. Telemetri sorguları için hazır.',
    telemetrySummaryPrefix: 'AETHER Havalimanı İstihbarat raporu derlendi.',
    fallbackNotice: 'Ayrıntılı teknik rapor İngilizce olarak sunulmuştur.',
  },
  id: {
    code: 'id',
    defaultLocale: 'id-ID',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    testPhrase: 'Transmisi audio AETHER AI daring. Semua sistem digital twin normal.',
    orbGreeting: 'Sistem kecerdasan bandara AETHER daring. Siap untuk kueri telemetri.',
    telemetrySummaryPrefix: 'Laporan intelijen bandara AETHER telah disusun.',
    fallbackNotice: 'Laporan teknis terperinci disajikan dalam bahasa Inggris.',
  },
  th: {
    code: 'th',
    defaultLocale: 'th-TH',
    name: 'Thai',
    nativeName: 'ไทย',
    testPhrase: 'การส่งสัญญาณเสียง AETHER AI ออนไลน์แล้ว ระบบดิจิทัลทวินทั้งหมดทำงานปกติ',
    orbGreeting: 'ระบบปัญญาประดิษฐ์ท่าอากาศยาน AETHER ออนไลน์แล้ว พร้อมสำหรับการสอบถามข้อมูลการวัดระยะไกล',
    telemetrySummaryPrefix: 'รวบรวมรายงานปัญญาประดิษฐ์ท่าอากาศยาน AETHER แล้ว',
    fallbackNotice: 'รายงานทางเทคนิคโดยละเอียดแสดงเป็นภาษาอังกฤษ',
  },
  vi: {
    code: 'vi',
    defaultLocale: 'vi-VN',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    testPhrase: 'Truyền tải âm thanh AETHER AI trực tuyến. Tất cả các hệ thống bản sao kỹ thuật số bình thường.',
    orbGreeting: 'Hệ thống trí tuệ sân bay AETHER trực tuyến. Sẵn sàng cho các truy vấn từ xa.',
    telemetrySummaryPrefix: 'Báo cáo thông minh sân bay AETHER đã được tổng hợp.',
    fallbackNotice: 'Báo cáo kỹ thuật chi tiết được hiển thị bằng tiếng Anh.',
  },
  pl: {
    code: 'pl',
    defaultLocale: 'pl-PL',
    name: 'Polish',
    nativeName: 'Polski',
    testPhrase: 'Transmisja audio AETHER AI aktywna. Wszystkie systemy cyfrowego bliźniaka działają nominalnie.',
    orbGreeting: 'System inteligencji lotniskowej AETHER online. Gotowy na zapytania telemetryczne.',
    telemetrySummaryPrefix: 'Raport wywiadu lotniskowego AETHER sporządzony.',
    fallbackNotice: 'Szczegółowy raport techniczny przedstawiono w języku angielskim.',
  },
  uk: {
    code: 'uk',
    defaultLocale: 'uk-UA',
    name: 'Ukrainian',
    nativeName: 'Українська',
    testPhrase: 'Голосова трансляція AETHER AI активна. Усі системи цифрового двійника працюють номінально.',
    orbGreeting: 'Інтелектуальна система аеропорту AETHER у мережі. Готова до запитів телеметрії.',
    telemetrySummaryPrefix: 'Звіт інтелекту аеропорту AETHER сформовано.',
    fallbackNotice: 'Детальний технічний звіт надано англійською мовою.',
  },
  sw: {
    code: 'sw',
    defaultLocale: 'sw-KE',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    testPhrase: 'Usambazaji wa sauti wa AETHER AI uko mtandaoni. Mifumo yote ya pacha ya dijitali ni ya kawaida.',
    orbGreeting: 'Mfumo wa ujasusi wa uwanja wa ndege wa AETHER uko mtandaoni. Tayari kwa maswali ya telemetry.',
    telemetrySummaryPrefix: 'Ripoti ya ujasusi wa uwanja wa ndege wa AETHER imeandaliwa.',
    fallbackNotice: 'Ripoti ya kina ya kiufundi imewasilishwa kwa Kiingereza.',
  },
};

/**
 * Returns voice configuration for a language code, falling back to English.
 */
export const getLanguageVoiceConfig = (langCode: string): LanguageVoiceConfig => {
  const norm = langCode.toLowerCase().split('-')[0].split('_')[0];
  return LANGUAGE_VOICE_CONFIGS[norm] || {
    code: norm,
    defaultLocale: langCode,
    name: langCode.toUpperCase(),
    nativeName: langCode.toUpperCase(),
    testPhrase: `AETHER AI voice transmission online in ${langCode}.`,
    orbGreeting: `AETHER Airport Intelligence online in ${langCode}.`,
    telemetrySummaryPrefix: `AETHER Airport Intelligence analysis complete.`,
    fallbackNotice: `Technical airport telemetry report available.`,
  };
};

/**
 * Normalizes and cleans voice names to remove OS/browser redundant clutter.
 * Preserves the actual voice name (e.g. "David", "Zira", "Swara", "Katja", "Google हिन्दी").
 */
export const cleanVoiceName = (name: string): string => {
  return name
    .replace(/Microsoft|Apple|Desktop|Online \(Natural\)/gi, '')
    .replace(/[\(\)]/g, '')
    .replace(/\s+/g, ' ')
    .trim() || name.substring(0, 18);
};

/**
 * Extracts the 2-letter base language code from voice.lang or voice.name.
 */
export const getVoiceBaseLanguage = (voice: SpeechSynthesisVoice): string => {
  if (voice.lang) {
    const primary = voice.lang.split('-')[0].split('_')[0].toLowerCase();
    if (primary) return primary;
  }
  // Fallback to name inspection
  const lowerName = voice.name.toLowerCase();
  for (const [code, cfg] of Object.entries(LANGUAGE_VOICE_CONFIGS)) {
    if (lowerName.includes(cfg.name.toLowerCase()) || lowerName.includes(cfg.nativeName.toLowerCase())) {
      return code;
    }
  }
  return 'en';
};

/**
 * Deduplicates voices by unique combination of name and lang.
 */
export const deduplicateVoices = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] => {
  const seen = new Set<string>();
  const unique: SpeechSynthesisVoice[] = [];
  for (const v of voices) {
    const key = `${v.name}:::${v.lang}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(v);
    }
  }
  return unique;
};

/**
 * Strips markdown characters, code blocks, lists, and headers to make text speakable.
 */
export const cleanTextForSpeech = (rawText: string): string => {
  return rawText
    .replace(/```[\s\S]*?```/g, ' ')        // remove code blocks
    .replace(/`([^`]+)`/g, '$1')            // inline code
    .replace(/#+\s+/g, ' ')                 // headers
    .replace(/[#*`_~\[\]()\-]/g, ' ')       // markdown symbols
    .replace(/\d+\.\s+/g, ' ')              // list numbers
    .replace(/\n+/g, ' . ')                 // newlines to period pauses
    .replace(/\s+/g, ' ')                   // multiple spaces
    .trim();
};

/**
 * Formulates the appropriate spoken text for the selected language.
 * If Gemini returned a response translated into that language, speaks the translated text.
 * If fallback returned English text and the voice is non-English, produces a localized
 * spoken summary and explains that technical telemetry is in English.
 */
export const prepareSpokenText = (
  text: string,
  targetLangCode: string,
  statusText?: string,
  recommendation?: string
): string => {
  const normLang = targetLangCode.toLowerCase().split('-')[0].split('_')[0];
  const cfg = getLanguageVoiceConfig(normLang);

  // If language is English, speak the provided text directly
  if (normLang === 'en') {
    return cleanTextForSpeech(text);
  }

  // Check if text is an unlocalized legacy English report fallback
  const isLegacyEnglishReport =
    text.includes('Critical Congestion Telemetry Report') ||
    text.includes('Network Traffic Adaptive Report') ||
    (text.startsWith('# Project Overview: ArchiVerse AI') && normLang !== 'en');

  if (isLegacyEnglishReport) {
    // Only for legacy English fallback reports passed with a non-English language:
    const cleanSummary = statusText ? cleanTextForSpeech(statusText) : '';
    const cleanRec = recommendation ? cleanTextForSpeech(recommendation) : '';

    const spokenParts: string[] = [
      cfg.telemetrySummaryPrefix,
      cfg.fallbackNotice,
    ];

    if (cleanSummary) {
      spokenParts.push(cleanSummary);
    }
    if (cleanRec) {
      spokenParts.push(cleanRec);
    }

    return spokenParts.join(' . ');
  }

  // The text is already generated in the target language (German, Hindi, French, etc.)
  // Clean markdown symbols cleanly and speak the complete localized response without truncating
  return cleanTextForSpeech(text);
};
