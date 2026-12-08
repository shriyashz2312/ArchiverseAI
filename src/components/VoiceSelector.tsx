import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Volume2, Search, Check, ChevronDown, Mic, Play, Square, AlertCircle, Globe, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../i18n/languages.ts';
import {
  cleanVoiceName,
  getVoiceBaseLanguage,
  deduplicateVoices,
  getLanguageVoiceConfig,
} from '../utils/voiceSynthesis.ts';

interface VoiceGroup {
  langCode: string;
  name: string;
  nativeName: string;
  voices: SpeechSynthesisVoice[];
}

interface VoiceSelectorProps {
  availableVoices: SpeechSynthesisVoice[];
  selectedVoiceName: string;
  onSelectVoice: (voiceName: string, langCode: string) => void;
  onTestVoice?: (voice: SpeechSynthesisVoice) => void;
  isTestingVoice?: boolean;
  testingVoiceName?: string;
  className?: string;
}

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  availableVoices,
  selectedVoiceName,
  onSelectVoice,
  onTestVoice,
  isTestingVoice = false,
  testingVoiceName = '',
  className = '',
}) => {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLangFilter, setActiveLangFilter] = useState<string>(
    (i18n.language || 'en').toLowerCase().split('-')[0]
  );
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Synchronize activeLangFilter whenever i18n.language changes
  useEffect(() => {
    const curCode = (i18n.language || 'en').toLowerCase().split('-')[0];
    if (curCode) {
      setActiveLangFilter(curCode);
    }
  }, [i18n.language]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Clean and deduplicate voices
  const uniqueVoices = useMemo(() => {
    return deduplicateVoices(availableVoices);
  }, [availableVoices]);

  // Currently selected voice object
  const activeVoice = useMemo(() => {
    return uniqueVoices.find((v) => v.name === selectedVoiceName) || uniqueVoices[0] || null;
  }, [uniqueVoices, selectedVoiceName]);

  // Map voices per language code
  const voicesByLangCode = useMemo(() => {
    const map = new Map<string, SpeechSynthesisVoice[]>();
    for (const v of uniqueVoices) {
      const base = getVoiceBaseLanguage(v);
      if (!map.has(base)) {
        map.set(base, []);
      }
      map.get(base)!.push(v);
    }
    return map;
  }, [uniqueVoices]);

  // Available languages summary for filter
  const languageOptions = useMemo(() => {
    const options: Array<{
      code: string;
      name: string;
      nativeName: string;
      voiceCount: number;
    }> = [];

    for (const lang of SUPPORTED_LANGUAGES) {
      const count = voicesByLangCode.get(lang.code)?.length || 0;
      options.push({
        code: lang.code,
        name: lang.name,
        nativeName: lang.nativeName,
        voiceCount: count,
      });
    }

    // Sort: languages with available voices first, then alphabetical
    return options.sort((a, b) => {
      if (a.voiceCount > 0 && b.voiceCount === 0) return -1;
      if (a.voiceCount === 0 && b.voiceCount > 0) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [voicesByLangCode]);

  // Filter voices by active search query & selected language filter
  const filteredVoices = useMemo(() => {
    let result = uniqueVoices;

    // Filter by language pill if not 'all'
    if (activeLangFilter !== 'all') {
      result = result.filter((v) => getVoiceBaseLanguage(v) === activeLangFilter);
    }

    // Filter by search query
    const q = searchQuery.trim().toLowerCase();
    if (!q) return result;

    return result.filter((v) => {
      const baseLang = getVoiceBaseLanguage(v);
      const meta = getLanguageMeta(baseLang);
      const cfg = getLanguageVoiceConfig(baseLang);
      return (
        v.name.toLowerCase().includes(q) ||
        v.lang.toLowerCase().includes(q) ||
        meta.name.toLowerCase().includes(q) ||
        meta.nativeName.toLowerCase().includes(q) ||
        cfg.name.toLowerCase().includes(q) ||
        cfg.nativeName.toLowerCase().includes(q)
      );
    });
  }, [uniqueVoices, activeLangFilter, searchQuery]);

  // Group filtered voices by language
  const groupedVoices = useMemo(() => {
    const groups: Record<string, VoiceGroup> = {};

    for (const voice of filteredVoices) {
      const baseCode = getVoiceBaseLanguage(voice);
      const meta = getLanguageMeta(baseCode);
      const key = meta.name;

      if (!groups[key]) {
        groups[key] = {
          langCode: baseCode,
          name: meta.name,
          nativeName: meta.nativeName,
          voices: [],
        };
      }
      groups[key].voices.push(voice);
    }

    return groups;
  }, [filteredVoices]);

  // Info for active language filter when activeLangFilter != 'all'
  const selectedLangMeta = useMemo(() => {
    if (activeLangFilter === 'all') return null;
    return getLanguageMeta(activeLangFilter);
  }, [activeLangFilter]);

  const activeLangVoiceCount = useMemo(() => {
    if (activeLangFilter === 'all') return uniqueVoices.length;
    return voicesByLangCode.get(activeLangFilter)?.length || 0;
  }, [activeLangFilter, uniqueVoices.length, voicesByLangCode]);

  const handleSelect = (voice: SpeechSynthesisVoice) => {
    const baseCode = getVoiceBaseLanguage(voice);
    if (i18n.language !== baseCode) {
      i18n.changeLanguage(baseCode);
    }
    onSelectVoice(voice.name, baseCode);
    setIsOpen(false);
  };

  const activeVoiceBaseLang = activeVoice ? getVoiceBaseLanguage(activeVoice) : 'en';
  const activeVoiceMeta = getLanguageMeta(activeVoiceBaseLang);

  return (
    <div ref={dropdownRef} className={`relative z-50 inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-slate-300 transition-all text-[10px] font-mono hover:text-white shadow-md cursor-pointer outline-none"
        title="Select Synthesizer Voice & Language"
      >
        <Volume2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span className="truncate max-w-[130px] font-semibold text-slate-200">
          {activeVoice ? cleanVoiceName(activeVoice.name) : 'Default OS Voice'}
        </span>
        {activeVoice && (
          <span className="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/60 uppercase font-black shrink-0">
            {activeVoiceMeta.nativeName || activeVoice.lang.split('-')[0]}
          </span>
        )}
        <ChevronDown
          className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-cyan-400' : ''}`}
        />
      </button>

      {/* Dropdown Modal */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute z-[100] mt-2 w-84 sm:w-[420px] max-h-[520px] flex flex-col rounded-2xl bg-[#060814] border border-cyan-500/50 backdrop-blur-3xl shadow-[0_25px_70px_rgba(0,0,0,0.95)] ring-1 ring-cyan-500/30 overflow-hidden animate-fadeIn right-0 top-full"
        >
          {/* Header Bar */}
          <div className="p-3.5 border-b border-slate-800/90 bg-slate-950/90 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 font-extrabold uppercase">
              <span className="flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-cyan-400" />
                Synthesizer Voice Matrix
              </span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-bold">
                {uniqueVoices.length} DETECTED
              </span>
            </div>

            {/* DEDICATED LANGUAGE SELECTOR SECTION */}
            <div className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 rounded-xl">
              <div className="flex items-center gap-1.5 shrink-0 text-cyan-400">
                <Globe className="w-3.5 h-3.5" />
                <label htmlFor="voice-lang-dropdown" className="text-[10px] font-mono uppercase font-extrabold text-slate-300 cursor-pointer">
                  Language:
                </label>
              </div>
              <select
                id="voice-lang-dropdown"
                value={activeLangFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setActiveLangFilter(val);
                  if (val !== 'all') {
                    i18n.changeLanguage(val);
                    const matchingVoice = voicesByLangCode.get(val)?.[0];
                    if (matchingVoice) {
                      onSelectVoice(matchingVoice.name, val);
                    }
                  }
                }}
                className="flex-1 bg-slate-950 border border-slate-800 text-cyan-300 text-[11px] font-mono rounded-lg px-2.5 py-1 focus:outline-none focus:border-cyan-400 cursor-pointer min-w-0"
              >
                <option value="all">🌐 All Languages ({uniqueVoices.length} voices)</option>
                {languageOptions.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.name}) — {lang.voiceCount} voice{lang.voiceCount === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search voices or languages (e.g. Hindi, हिन्दी, Katja)..."
                className="w-full bg-slate-900/90 border border-slate-800 focus:border-cyan-400/60 rounded-xl py-1.5 pl-8 pr-3 text-[11px] text-slate-200 placeholder-slate-500 font-sans focus:outline-none focus:ring-1 focus:ring-cyan-500/30 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Quick Language Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 cyber-scrollbar select-none">
              <button
                type="button"
                onClick={() => setActiveLangFilter('all')}
                className={`px-2 py-1 rounded-lg text-[9px] font-mono font-bold uppercase transition-all shrink-0 cursor-pointer ${
                  activeLangFilter === 'all'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All ({uniqueVoices.length})
              </button>

              {languageOptions.map((lang) => {
                const isSelected = activeLangFilter === lang.code;
                const hasVoices = lang.voiceCount > 0;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setActiveLangFilter(lang.code)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-mono transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 font-bold shadow-sm'
                        : hasVoices
                        ? 'bg-slate-900/60 text-slate-300 hover:text-white border border-slate-800'
                        : 'bg-slate-950/40 text-slate-600 border border-slate-900 hover:text-slate-400'
                    }`}
                    title={`${lang.name} (${lang.nativeName}) - ${lang.voiceCount} compatible voice(s)`}
                  >
                    <span>{lang.nativeName}</span>
                    <span
                      className={`text-[8px] font-mono px-1 py-0.2 rounded ${
                        hasVoices ? 'bg-slate-800 text-cyan-400' : 'bg-slate-900 text-slate-600'
                      }`}
                    >
                      {lang.voiceCount}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Language Filter Pill Status Banner */}
            {activeLangFilter !== 'all' && selectedLangMeta && (
              <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-[9.5px] font-mono">
                <span className="text-cyan-300 flex items-center gap-1.5 font-bold">
                  <span>Filtered:</span>
                  <span className="text-white">{selectedLangMeta.nativeName}</span>
                  <span className="text-slate-400 font-normal">({selectedLangMeta.name})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLangFilter('all')}
                  className="text-[9px] text-cyan-400 hover:text-cyan-200 underline font-mono cursor-pointer"
                >
                  Clear Filter
                </button>
              </div>
            )}
          </div>

          {/* Voices List Body */}
          <div className="overflow-y-auto flex-1 p-3 space-y-3 cyber-scrollbar max-h-[300px]">
            {/* If no voices exist at all in browser */}
            {uniqueVoices.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-2">
                <AlertCircle className="w-6 h-6 text-amber-400 mx-auto" />
                <p className="text-xs text-slate-300 font-mono font-bold">
                  No system speech synthesis voices detected.
                </p>
                <p className="text-[10px] text-slate-500 font-sans">
                  Your browser or OS has not loaded Web Speech API voices. Using browser default audio output.
                </p>
              </div>
            ) : activeLangFilter !== 'all' && activeLangVoiceCount === 0 ? (
              /* Specific language selected but 0 compatible voices installed in OS */
              <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-500/40 text-left space-y-2.5">
                <div className="flex items-center gap-2 text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wide">
                    No compatible voice installed in OS / Browser
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                  No compatible voice package is currently installed on your device for{' '}
                  <strong className="text-white">
                    {selectedLangMeta?.nativeName} ({selectedLangMeta?.name})
                  </strong>
                  .
                </p>
                <div className="p-2.5 rounded-lg bg-black/50 border border-slate-800 text-[10px] text-slate-400 font-mono space-y-1">
                  <p className="text-cyan-400 font-bold uppercase">To enable speech for this language:</p>
                  <p>• Windows: Settings → Time & Language → Speech → Add voices</p>
                  <p>• Or open ArchiVerse AI in Microsoft Edge or Google Chrome for online cloud natural voices.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLangFilter('all')}
                  className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-cyan-500/30 text-[10px] font-mono font-bold uppercase transition-all cursor-pointer"
                >
                  View All Available Installed Voices
                </button>
              </div>
            ) : Object.keys(groupedVoices).length === 0 ? (
              /* Search query matched nothing */
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-slate-400 font-mono">No matching voices found for "{searchQuery}".</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveLangFilter('all');
                  }}
                  className="text-[10px] text-cyan-400 underline font-mono hover:text-cyan-300 cursor-pointer"
                >
                  Clear search and reset filters
                </button>
              </div>
            ) : (
              /* Render grouped voices by language */
              (Object.entries(groupedVoices) as [string, VoiceGroup][]).map(([langName, { langCode, nativeName, voices }]) => {
                const langConfig = getLanguageVoiceConfig(langCode);
                return (
                  <div key={langName} className="space-y-1.5">
                    {/* Language Header */}
                    <div className="px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-900 text-[9.5px] font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-cyan-400" />
                        <span className="text-cyan-300">{nativeName}</span>
                        <span className="text-slate-500 font-normal">({langName})</span>
                      </span>
                      <span className="text-[8.5px] text-cyan-500/80 font-mono font-bold">
                        {voices.length} {voices.length === 1 ? 'VOICE' : 'VOICES'}
                      </span>
                    </div>

                    {/* Voice Buttons */}
                    <div className="space-y-1 pl-1">
                      {voices.map((voice) => {
                        const isSelected = activeVoice?.name === voice.name;
                        const isTesting = isTestingVoice && testingVoiceName === voice.name;
                        const isNatural =
                          voice.name.includes('Natural') ||
                          voice.name.includes('Google') ||
                          voice.name.includes('Neural');

                        return (
                          <div
                            key={`${voice.name}-${voice.lang}`}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all gap-2 group ${
                              isSelected
                                ? 'bg-cyan-500/15 border border-cyan-500/50 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.12)]'
                                : 'hover:bg-slate-900/80 border border-transparent text-slate-300 hover:text-white'
                            }`}
                          >
                            {/* Voice Selection Click Target */}
                            <button
                              type="button"
                              onClick={() => handleSelect(voice)}
                              className="flex-1 flex items-center gap-2 min-w-0 cursor-pointer outline-none text-left"
                            >
                              <span className="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800 shrink-0 uppercase">
                                {voice.lang}
                              </span>
                              <div className="flex flex-col min-w-0">
                                <span className="truncate text-xs font-medium text-slate-200 group-hover:text-cyan-200 transition-colors">
                                  {cleanVoiceName(voice.name)}
                                </span>
                                {voice.name !== cleanVoiceName(voice.name) && (
                                  <span className="truncate text-[8.5px] font-mono text-slate-500">
                                    {voice.name.substring(0, 32)}
                                  </span>
                                )}
                              </div>
                            </button>

                            {/* Badges & Actions */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isNatural && (
                                <span className="text-[7.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                                  HQ
                                </span>
                              )}

                              {/* Test Voice Button */}
                              {onTestVoice && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onTestVoice(voice);
                                  }}
                                  className={`p-1.5 rounded-lg border transition-all cursor-pointer outline-none flex items-center justify-center ${
                                    isTesting
                                      ? 'bg-cyan-500 text-black border-cyan-400 animate-pulse'
                                      : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/40'
                                  }`}
                                  title={`Preview voice: "${cleanVoiceName(voice.name)}" (${langConfig.testPhrase})`}
                                >
                                  {isTesting ? (
                                    <Square className="w-2.5 h-2.5 fill-current" />
                                  ) : (
                                    <Play className="w-2.5 h-2.5 fill-current" />
                                  )}
                                </button>
                              )}

                              {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 ml-1" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-2.5 border-t border-slate-800/90 bg-slate-950/95 flex items-center justify-between text-[9px] font-mono text-slate-400">
            <span className="flex items-center gap-1 text-slate-500">
              <Sparkles className="w-3 h-3 text-cyan-500" />
              <span>Independent of UI language</span>
            </span>
            {activeVoice && onTestVoice && (
              <button
                type="button"
                onClick={() => onTestVoice(activeVoice)}
                className="px-2.5 py-1 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 font-bold transition-all cursor-pointer"
              >
                <Volume2 className="w-3 h-3 text-cyan-400" />
                <span>Test Selected Voice</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceSelector;
