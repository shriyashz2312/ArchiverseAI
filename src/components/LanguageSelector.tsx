import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Search, Check, ChevronDown, Sparkles } from 'lucide-react';
import { SUPPORTED_LANGUAGES, getLanguageMeta, type LanguageMeta } from '../i18n/languages.ts';

interface LanguageSelectorProps {
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ className = '' }) => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentLang = i18n.language || 'en';
  const currentMeta = useMemo(() => getLanguageMeta(currentLang), [currentLang]);

  // Handle outside clicks to close the dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Handle keyboard navigation (Escape to close)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleSelectLanguage = (code: string) => {
    i18n.changeLanguage(code);
    setIsOpen(false);
  };

  // Filter languages by search query
  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Group languages by region
  const groupedLanguages = useMemo(() => {
    const groups: Record<string, LanguageMeta[]> = {};
    for (const lang of filteredLanguages) {
      if (!groups[lang.region]) {
        groups[lang.region] = [];
      }
      groups[lang.region].push(lang);
    }
    return groups;
  }, [filteredLanguages]);

  return (
    <div
      ref={dropdownRef}
      className={`relative inline-block text-left ${className}`}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t('languageSelector.title', 'Language')}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-slate-200 transition-all duration-200 shadow-sm hover:shadow-cyan-500/10 active:scale-95 group focus:outline-none focus:ring-1 focus:ring-cyan-400"
      >
        <Globe className="w-3.5 h-3.5 text-cyan-400 group-hover:rotate-45 transition-transform duration-300" />
        <span className="text-[11px] font-mono font-bold text-slate-200 tracking-wide">
          {currentMeta.nativeName}
        </span>
        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40 uppercase">
          {currentMeta.code}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-cyan-400' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Modal */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className="absolute z-50 mt-2 w-72 sm:w-80 max-h-[460px] flex flex-col rounded-2xl bg-[#070913]/95 border border-cyan-500/30 backdrop-blur-xl shadow-2xl shadow-cyan-950/40 overflow-hidden animate-fadeIn ltr:right-0 rtl:left-0 top-full"
          style={{ transformOrigin: 'top right' }}
        >
          {/* Header & Search */}
          <div className="p-3 border-b border-slate-800/80 bg-slate-950/50 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                {t('languageSelector.title', 'Global Language')}
              </span>
              <span className="text-[9px] font-mono text-slate-500">
                {SUPPORTED_LANGUAGES.length} LOCS
              </span>
            </div>

            {/* Search Input */}
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('languageSelector.searchPlaceholder', 'Search languages...')}
                className="w-full bg-slate-900/90 border border-slate-800 focus:border-cyan-400/60 rounded-lg py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 font-sans focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Languages List */}
          <div className="overflow-y-auto flex-1 p-2 space-y-3 cyber-scrollbar">
            {Object.keys(groupedLanguages).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 font-mono">
                No matching languages found
              </div>
            ) : (
              (Object.entries(groupedLanguages) as [string, LanguageMeta[]][]).map(([region, languages]) => (
                <div key={region} className="space-y-1">
                  <div className="px-2.5 py-1 text-[9px] font-mono font-extrabold uppercase tracking-widest text-slate-400/80">
                    {region}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {languages.map((lang) => {
                      const isSelected = currentMeta.code === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handleSelectLanguage(lang.code)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all ${
                            isSelected
                              ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 shadow-sm shadow-cyan-500/10'
                              : 'hover:bg-slate-900/80 border border-transparent text-slate-300 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                                isSelected
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-slate-900 text-slate-400 border border-slate-800'
                              }`}
                            >
                              {lang.code}
                            </span>
                            <div className="flex flex-col min-w-0 leading-tight">
                              <span className="text-xs font-semibold text-slate-100 truncate">
                                {lang.nativeName}
                              </span>
                              <span className="text-[10px] text-slate-400 truncate">
                                {lang.name}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {lang.coverage === 'full' ? (
                              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                FULL
                              </span>
                            ) : (
                              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-slate-700/50">
                                STD
                              </span>
                            )}
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer note */}
          <div className="p-2 border-t border-slate-800/80 bg-slate-950/80 text-center">
            <span className="text-[9px] font-mono text-slate-400">
              {currentMeta.dir === 'rtl' ? 'Right-to-Left (RTL) Active' : 'Left-to-Right (LTR) Active'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
