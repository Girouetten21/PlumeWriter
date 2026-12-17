import React from 'react';
import { ChevronDown, ChevronUp, Replace, Search, X } from 'lucide-react';
import type { TranslationSchema } from '../../../i18n/types';

interface SceneSearchBarProps {
  isOpen: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  replaceQuery: string;
  onReplaceQueryChange: (query: string) => void;
  searchMatchesCount: number;
  searchMatchIndex: number;
  isCaseSensitive: boolean;
  onToggleCaseSensitive: () => void;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onReplaceCurrent: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
  t: TranslationSchema;
}

export const SceneSearchBar: React.FC<SceneSearchBarProps> = ({
  isOpen,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  replaceQuery,
  onReplaceQueryChange,
  searchMatchesCount,
  searchMatchIndex,
  isCaseSensitive,
  onToggleCaseSensitive,
  onPrevMatch,
  onNextMatch,
  onReplaceCurrent,
  onReplaceAll,
  onClose,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="w-full bg-[#211D1A] border border-[#C86D51]/50 rounded-2xl p-3 shadow-2xl flex items-center justify-between gap-3 flex-wrap animate-in fade-in slide-in-from-top-2 duration-150">
      <div className="flex items-center gap-2 flex-1 min-w-[260px]">
        <Search className="w-4 h-4 text-[#C86D51] shrink-0" />
        <div className="relative flex-1">
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) onPrevMatch();
                else onNextMatch();
              }
            }}
            placeholder={t.searchInScenePlaceholder}
            className="w-full bg-[#181513] border border-[#3D352F] rounded-xl px-3 py-1.5 text-xs text-[#E5DEC9] focus:border-[#C86D51] focus:outline-hidden"
          />
          {searchQuery && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#A89B8D] bg-[#241F1C] px-1.5 py-0.5 rounded-md border border-[#3D352F]">
              {searchMatchesCount > 0 ? `${searchMatchIndex + 1}/${searchMatchesCount}` : '0/0'}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onPrevMatch}
          disabled={searchMatchesCount === 0}
          className="p-1.5 bg-[#181513] hover:bg-[#2C2622] disabled:opacity-30 rounded-xl border border-[#3D352F] text-[#E5DEC9] hover:text-[#C86D51] transition-colors cursor-pointer"
          title="Coincidencia anterior (Shift+Enter)"
          aria-label="Coincidencia anterior"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onNextMatch}
          disabled={searchMatchesCount === 0}
          className="p-1.5 bg-[#181513] hover:bg-[#2C2622] disabled:opacity-30 rounded-xl border border-[#3D352F] text-[#E5DEC9] hover:text-[#C86D51] transition-colors cursor-pointer"
          title="Siguiente coincidencia (Enter)"
          aria-label="Siguiente coincidencia"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleCaseSensitive}
          className={`px-2 py-1 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer ${
            isCaseSensitive
              ? 'bg-[#C86D51] text-white border-[#C86D51]'
              : 'bg-[#181513] text-[#A89B8D] border-[#3D352F] hover:text-[#E5DEC9]'
          }`}
          title={t.caseSensitiveTooltip}
          aria-label={t.caseSensitiveTooltip}
        >
          Aa
        </button>
      </div>

      <div className="flex items-center gap-2 flex-1 min-w-[260px]">
        <Replace className="w-4 h-4 text-[#C86D51] shrink-0" />
        <input
          type="text"
          value={replaceQuery}
          onChange={(e) => onReplaceQueryChange(e.target.value)}
          placeholder={t.replaceWithPlaceholder}
          className="flex-1 bg-[#181513] border border-[#3D352F] rounded-xl px-3 py-1.5 text-xs text-[#E5DEC9] focus:border-[#C86D51] focus:outline-hidden"
        />
        <button
          type="button"
          onClick={onReplaceCurrent}
          disabled={searchMatchesCount === 0}
          className="px-2.5 py-1.5 bg-[#2C2622] hover:bg-[#3D352F] disabled:opacity-30 text-[#E5DEC9] hover:text-white rounded-xl border border-[#4A3F37] text-xs font-medium transition-colors cursor-pointer"
        >
          {t.replaceBtn}
        </button>
        <button
          type="button"
          onClick={onReplaceAll}
          disabled={searchMatchesCount === 0}
          className="px-2.5 py-1.5 bg-[#C86D51] hover:bg-[#B35D43] disabled:opacity-30 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          {t.replaceAllBtn}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl text-[#A89B8D] hover:text-white hover:bg-[#2C2622] transition-colors cursor-pointer"
          title="Cerrar búsqueda (Esc)"
          aria-label="Cerrar búsqueda"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
