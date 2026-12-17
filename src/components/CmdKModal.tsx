import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Book, ArrowRight, X, FileText, Sparkles } from 'lucide-react';
import { ViewType, Scene } from '../types';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTranslation } from '../i18n/translations';

export const CmdKModal: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const { isCmdKOpen, setIsCmdKOpen, projects, entities, setSelectedEntity, setActiveProject, activeProject } = useWorkspace();

  // Bloqueo de scroll de fondo mientras la paleta de comandos está abierta
  useEffect(() => {
    if (!isCmdKOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isCmdKOpen]);

  // Cerrar al pulsar Escape
  useEffect(() => {
    if (!isCmdKOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsCmdKOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCmdKOpen, setIsCmdKOpen]);

  const matchingScenes = useMemo(() => {
    if (!isCmdKOpen || !query.trim() || !activeProject?.acts) return [];
    const q = query.toLowerCase();
    const results: { scene: Scene; chapterTitle: string; actTitle: string; snippet?: string }[] = [];

    for (const act of activeProject.acts) {
      for (const chap of act.chapters) {
        for (const sc of chap.scenes) {
          const matchTitle = sc.title.toLowerCase().includes(q);
          const matchContent = sc.content.toLowerCase().indexOf(q);
          if (matchTitle || matchContent !== -1) {
            let snippet: string | undefined;
            if (matchContent !== -1) {
              const start = Math.max(0, matchContent - 25);
              const end = Math.min(sc.content.length, matchContent + q.length + 35);
              snippet = (start > 0 ? '…' : '') + sc.content.substring(start, end).replace(/\n+/g, ' ') + (end < sc.content.length ? '…' : '');
            }
            results.push({
              scene: sc,
              chapterTitle: chap.title,
              actTitle: act.title,
              snippet,
            });
            if (results.length >= 8) break;
          }
        }
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [isCmdKOpen, query, activeProject]);

  if (!isCmdKOpen) return null;

  const handleNavigate = (view: ViewType) => {
    navigate(view === 'projects' ? '/' : `/${view}`);
    setQuery('');
    setIsCmdKOpen(false);
  };

  const filteredEntities = entities.filter(e =>
    e.name.toLowerCase().includes(query.toLowerCase()) ||
    e.type.toLowerCase().includes(query.toLowerCase()) ||
    (e.role && e.role.toLowerCase().includes(query.toLowerCase()))
  );

  const filteredProjects = projects.filter(p =>
    p.title.toLowerCase().includes(query.toLowerCase()) ||
    p.universeTag.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-start justify-center pt-24 p-4 font-sans select-none overscroll-contain"
      onClick={() => setIsCmdKOpen(false)}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de comandos y navegación rápida"
        className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center gap-3 bg-[var(--bg-surface)]">
          <Search className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          <input
            type="text"
            placeholder={t.cmdKSearchPlaceholder || 'Buscar personajes, proyectos, vistas... (Ctrl + K)'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-hidden font-medium"
            autoFocus
          />
          <button
            onClick={() => setIsCmdKOpen(false)}
            className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="max-h-96 overflow-y-auto p-3 flex flex-col gap-4 text-xs overscroll-contain">
          {/* View Jump shortcuts */}
          <div>
            <div className="px-3 py-1 font-semibold text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              {t.cmdKJumpViews}
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-1">
              {[
                { id: 'projects', label: `🏛️ ${t.dashboard}`, view: 'projects' as ViewType, shortcut: 'Ctrl+1' },
                { id: 'writing', label: `✍️ ${t.writing}`, view: 'writing' as ViewType, shortcut: 'Ctrl+2' },
                { id: 'codex', label: `🌍 ${t.codex}`, view: 'codex' as ViewType, shortcut: 'Ctrl+3' },
                { id: 'graph', label: `🕸️ ${t.graph}`, view: 'graph' as ViewType, shortcut: 'Ctrl+4' },
                { id: 'timeline', label: `⏳ ${t.timeline}`, view: 'timeline' as ViewType, shortcut: 'Ctrl+5' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.view)}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)]/60 text-[var(--text-primary)] text-left transition-all cursor-pointer group"
                >
                  <span className="font-medium text-xs truncate">{item.label}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                      {item.shortcut}
                    </kbd>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Matching Projects */}
          {filteredProjects.length > 0 && (
            <div>
              <div className="px-3 py-1 font-semibold text-[10px] uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1">
                <Book className="w-3 h-3 text-[var(--accent-primary)]" /> {t.cmdKSagabooks}
              </div>
              <div className="flex flex-col gap-1 mt-1">
                {filteredProjects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActiveProject(p);
                      navigate(`/writing/${p.id}`);
                      setQuery('');
                      setIsCmdKOpen(false);
                    }}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[var(--bg-surface-elevated)] border border-transparent hover:border-[var(--border-default)] text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg overflow-hidden border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] shrink-0">
                        <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--text-primary)] truncate">{p.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {p.universeTag} • {p.totalWords.toLocaleString()} {t.words}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] text-[var(--accent-primary)] px-2 py-0.5 rounded-lg font-medium shrink-0">
                      {p.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Scenes in Current Project */}
          {matchingScenes.length > 0 && (
            <div>
              <div className="px-3 py-1 font-semibold text-[10px] uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <FileText className="w-3 h-3 text-[#C86D51]" /> Escenas del Manuscrito
              </div>
              <div className="flex flex-col gap-1 mt-1">
                {matchingScenes.map((item) => (
                  <button
                    key={item.scene.id}
                    onClick={() => {
                      localStorage.setItem(`isekaiser.activeSceneId.${activeProject.id}`, item.scene.id);
                      navigate(`/writing/${activeProject.id}`);
                      setQuery('');
                      setIsCmdKOpen(false);
                    }}
                    className="flex flex-col gap-0.5 p-2.5 rounded-xl hover:bg-[var(--bg-surface-elevated)] border border-transparent hover:border-[var(--border-default)] text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-[var(--text-primary)] group-hover:text-[#C86D51] transition-colors truncate">
                        {item.scene.title || (activeProject ? 'Untitled' : 'Untitled')}
                      </div>
                      <span className="text-[10px] text-[var(--text-secondary)] font-mono">
                        {item.scene.wordCount} w
                      </span>
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)] truncate">
                      {item.actTitle} • {item.chapterTitle}
                    </div>
                    {item.snippet && (
                      <div className="text-[10px] text-[var(--text-secondary)] italic bg-black/5 dark:bg-white/5 p-1 rounded mt-0.5 line-clamp-1">
                        {item.snippet}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Entities */}
          {filteredEntities.length > 0 && (
            <div>
              <div className="px-3 py-1 font-semibold text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                {t.cmdKEntities}
              </div>
              <div className="flex flex-col gap-1 mt-1">
                {filteredEntities.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      setSelectedEntity(e);
                      navigate('/codex');
                      setQuery('');
                      setIsCmdKOpen(false);
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-surface-elevated)] border border-transparent hover:border-[var(--border-default)] text-left transition-all cursor-pointer group"
                  >
                    <span className="text-base shrink-0">{e.type === 'character' ? '🧙' : e.type === 'location' ? '🌍' : '📜'}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)] truncate">{e.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] capitalize truncate">{e.type}{e.role ? ` • ${e.role}` : ''}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredProjects.length === 0 && filteredEntities.length === 0 && matchingScenes.length === 0 && query && (
            <div className="p-4 text-center text-[var(--text-secondary)]">
              {t.cmdKNoResults} "{query}"
            </div>
          )}
        </div>

        {/* Footer con acceso rápido a todos los atajos */}
        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>{t.cmdKNavHint}</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-default)] font-mono text-[10px]">Ctrl+1..5</kbd>
            <span>{t.cmdKSaveHint}</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-default)] font-mono text-[10px]">Ctrl+S</kbd>
          </div>
          <button
            onClick={() => {
              setIsCmdKOpen(false);
              window.dispatchEvent(new CustomEvent('isekaiser:open-settings'));
            }}
            className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{t.cmdKAllShortcuts}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
