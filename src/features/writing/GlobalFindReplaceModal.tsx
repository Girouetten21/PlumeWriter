import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Replace,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { toast } from '../../stores/useToast';
import { useTranslation, pickLocale } from '../../i18n/translations';
import {
  GlobalSearchMatch,
  replaceInProjectManuscript,
  searchProjectManuscript,
} from './globalSearch';

export const GlobalFindReplaceModal: React.FC = () => {
  const navigate = useNavigate();
  const { activeProject, updateProject } = useWorkspace();
  const { t, lang } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [protectMentions, setProtectMentions] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 40);
    };
    window.addEventListener('isekaiser:open-global-replace', handleOpen);
    return () => window.removeEventListener('isekaiser:open-global-replace', handleOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const matches = useMemo(() => {
    if (!isOpen || !query.trim()) return [];
    return searchProjectManuscript(activeProject, query, {
      caseSensitive,
      wholeWord,
      protectMentions,
    });
  }, [isOpen, activeProject, query, caseSensitive, wholeWord, protectMentions]);

  const groupedByScene = useMemo(() => {
    const map = new Map<
      string,
      {
        sceneId: string;
        sceneTitle: string;
        actTitle: string;
        chapterTitle: string;
        matches: GlobalSearchMatch[];
      }
    >();

    for (const m of matches) {
      const existing = map.get(m.sceneId);
      if (existing) {
        existing.matches.push(m);
      } else {
        map.set(m.sceneId, {
          sceneId: m.sceneId,
          sceneTitle: m.sceneTitle,
          actTitle: m.actTitle,
          chapterTitle: m.chapterTitle,
          matches: [m],
        });
      }
    }

    return Array.from(map.values());
  }, [matches]);

  if (!isOpen) return null;

  const handleJumpToScene = (sceneId: string) => {
    setIsOpen(false);
    navigate(`/writing/${activeProject.id}?sceneId=${sceneId}`);
  };

  const handleReplaceInScene = async (sceneId: string, sceneTitle: string) => {
    if (!query.trim()) return;
    const result = replaceInProjectManuscript(activeProject, query, replacement, {
      caseSensitive,
      wholeWord,
      protectMentions,
      sceneIds: [sceneId],
    });
    if (result.replacementsCount > 0) {
      await updateProject(result.project);
      toast.success(
        `${result.replacementsCount} reemplazo(s) aplicados en "${sceneTitle}"`,
        'Reemplazo en escena'
      );
    }
  };

  const handleReplaceAll = async () => {
    if (!query.trim() || matches.length === 0) return;
    const result = replaceInProjectManuscript(activeProject, query, replacement, {
      caseSensitive,
      wholeWord,
      protectMentions,
    });
    if (result.replacementsCount > 0) {
      await updateProject(result.project);
      toast.success(
        `${result.replacementsCount} reemplazo(s) en ${result.affectedScenesCount} escena(s)`,
        'Reemplazo global completado'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buscar y Reemplazar Global en el Manuscrito"
      className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-start justify-center pt-14 px-4 pb-6 animate-in fade-in duration-150"
      onClick={() => setIsOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-surface border border-border-default rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh] animate-in zoom-in-95 duration-150 font-sans"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default bg-surface-elevated">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-accent/15 text-accent flex items-center justify-center">
              <Replace className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-serif font-bold text-ink-primary">
                {t.globalFindTitle} — {activeProject.title}
              </h2>
              <p className="text-[11px] text-ink-secondary">
                {t.globalFindSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label={t.globalFindTitle}
            className="p-2 rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="p-5 border-b border-border-default bg-app/50 flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-accent absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.globalFindPlaceholder}
                className="w-full bg-surface border border-border-default rounded-xl pl-9 pr-3 py-2 text-xs text-ink-primary placeholder-ink-tertiary focus:border-accent outline-hidden"
              />
            </div>

            <div className="relative">
              <Replace className="w-4 h-4 text-ink-tertiary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                placeholder={t.globalReplacePlaceholder}
                className="w-full bg-surface border border-border-default rounded-xl pl-9 pr-3 py-2 text-xs text-ink-primary placeholder-ink-tertiary focus:border-accent outline-hidden"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCaseSensitive((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border font-semibold transition-colors cursor-pointer ${
                  caseSensitive
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t.globalCaseSensitive}
              </button>

              <button
                type="button"
                onClick={() => setWholeWord((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border font-semibold transition-colors cursor-pointer ${
                  wholeWord
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t.globalWholeWord}
              </button>

              <button
                type="button"
                onClick={() => setProtectMentions((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  protectMentions
                    ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary'
                }`}
                title={t.globalProtectMentions}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.globalProtectMentions}</span>
              </button>
            </div>

            <span className="text-[11px] font-mono text-ink-secondary">
              {query.trim()
                ? `${matches.length} coincidencia(s) en ${groupedByScene.length} escena(s)`
                : 'Ctrl + Shift + H'}
            </span>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
          {!query.trim() ? (
            <div className="text-center py-10 text-xs text-ink-tertiary flex flex-col items-center gap-2">
              <Search className="w-7 h-7 opacity-40" />
              <p>{pickLocale(lang, { en: 'Type a word or phrase to search across all manuscript scenes.', es: 'Escribe una palabra o frase para buscar coincidencias en todas las escenas del manuscrito.', fr: 'Tapez un mot ou une phrase pour rechercher dans tout le manuscrit.', it: 'Digita una parola o frase per cercare in tutto il manoscritto.', pt: 'Digite uma palavra ou frase para buscar em todas as cenas do manuscrito.' })}</p>
            </div>
          ) : groupedByScene.length === 0 ? (
            <div className="text-center py-10 text-xs text-ink-tertiary flex flex-col items-center gap-2">
              <AlertTriangle className="w-7 h-7 opacity-40" />
              <p>{pickLocale(lang, { en: `No matches found for "${query}".`, es: `No se encontraron coincidencias para "${query}".`, fr: `Aucun résultat pour « ${query} ».`, it: `Nessun risultato per "${query}".`, pt: `Nenhum resultado para "${query}".` })}</p>
            </div>
          ) : (
            groupedByScene.map((group) => (
              <div
                key={group.sceneId}
                className="rounded-2xl border border-border-default bg-app/40 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-surface-elevated border-b border-border-default flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-accent shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ink-primary truncate">
                        {group.sceneTitle}
                      </div>
                      <div className="text-[10px] text-ink-tertiary truncate">
                        {group.actTitle} • {group.chapterTitle} • {group.matches.length} coincidencia(s)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReplaceInScene(group.sceneId, group.sceneTitle)}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-border-default hover:border-accent text-[11px] font-semibold text-ink-primary transition-colors cursor-pointer"
                    >
                      {pickLocale(lang, { en: 'Replace', es: 'Reemplazar', fr: 'Remplacer', it: 'Sostituisci', pt: 'Substituir' })} ({group.matches.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJumpToScene(group.sceneId)}
                      className="p-1.5 rounded-lg bg-surface border border-border-default hover:border-accent text-ink-secondary hover:text-accent transition-colors cursor-pointer"
                      title={pickLocale(lang, { en: 'Open scene in Writing Studio', es: 'Abrir escena en el Writing Studio', fr: 'Ouvrir dans le Writing Studio', it: 'Apri in Writing Studio', pt: 'Abrir no Writing Studio' })}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-border-subtle">
                  {group.matches.slice(0, 8).map((m, idx) => (
                    <button
                      key={`${m.blockId}-${m.start}-${idx}`}
                      type="button"
                      onClick={() => handleJumpToScene(m.sceneId)}
                      className="w-full text-left px-4 py-2 text-xs text-ink-secondary hover:bg-surface-hover/50 transition-colors cursor-pointer font-serif"
                    >
                      <span>{m.snippetBefore}</span>
                      <mark className="bg-accent/25 text-ink-primary font-bold px-1 rounded">
                        {m.matchedText}
                      </mark>
                      <span>{m.snippetAfter}</span>
                    </button>
                  ))}
                  {group.matches.length > 8 && (
                    <div className="px-4 py-1.5 text-[10px] text-ink-tertiary italic">
                      + {group.matches.length - 8} coincidencia(s) adicionales en esta escena
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-border-default bg-surface-elevated flex items-center justify-between gap-3">
          <div className="text-[11px] text-ink-tertiary flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{pickLocale(lang, { en: 'Word counts are recalculated automatically.', es: 'Las palabras y conteos totales se recalculan automáticamente.', fr: 'Les compteurs de mots sont recalculés automatiquement.', it: 'I conteggi parole vengono ricalcolati automaticamente.', pt: 'As contagens de palavras são recalculadas automaticamente.' })}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-ink-secondary hover:bg-surface-hover cursor-pointer"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={handleReplaceAll}
              disabled={!query.trim() || matches.length === 0}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-accent hover:bg-accent-hover disabled:opacity-40 text-white transition-colors cursor-pointer shadow-xs"
            >
              {t.globalReplaceAllBtn} ({matches.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
