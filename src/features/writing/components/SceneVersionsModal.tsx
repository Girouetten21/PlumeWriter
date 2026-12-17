import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileDiff,
  FileText,
  History,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { Block } from '../../../types';
import { blocksToText, countWords } from '../blocks';
import {
  computeParagraphDiff,
  deleteSceneVersion,
  getSceneVersions,
  saveSceneVersion,
  type SceneVersion,
} from '../sceneVersions';
import { toast } from '../../../stores/useToast';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface SceneVersionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  sceneId: string;
  sceneTitle: string;
  currentBlocks: Block[];
  onRestoreBlocks: (blocks: Block[]) => void;
  onVersionsChanged?: (count: number) => void;
}

export const SceneVersionsModal: React.FC<SceneVersionsModalProps> = ({
  isOpen,
  onClose,
  projectId,
  sceneId,
  sceneTitle,
  currentBlocks,
  onRestoreBlocks,
  onVersionsChanged,
}) => {
  const { t, lang } = useTranslation();
  const [versions, setVersions] = useState<SceneVersion[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [labelInput, setLabelInput] = useState('');
  const [viewMode, setViewMode] = useState<'diff' | 'full'>('diff');

  useEffect(() => {
    if (!isOpen || !projectId || !sceneId) return;
    const loaded = getSceneVersions(projectId, sceneId);
    setVersions(loaded);
    setSelectedId(loaded[0]?.id ?? null);
    onVersionsChanged?.(loaded.length);
  }, [isOpen, projectId, sceneId]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const currentText = useMemo(() => blocksToText(currentBlocks), [currentBlocks]);
  const currentWordCount = useMemo(() => countWords(currentBlocks), [currentBlocks]);

  const selectedVersion = useMemo(
    () => versions.find((v) => v.id === selectedId) ?? versions[0] ?? null,
    [versions, selectedId]
  );

  const diffSummary = useMemo(() => {
    if (!selectedVersion) return null;
    return computeParagraphDiff(selectedVersion.content, currentText);
  }, [selectedVersion, currentText]);

  if (!isOpen) return null;

  const handleSaveSnapshot = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const created = saveSceneVersion(projectId, sceneId, currentBlocks, labelInput);
    const updated = getSceneVersions(projectId, sceneId);
    setVersions(updated);
    setSelectedId(created.id);
    setLabelInput('');
    onVersionsChanged?.(updated.length);
    toast.success(`Versión "${created.label}" guardada`, 'Historial de Escena');
  };

  const handleDelete = (versionId: string) => {
    const next = deleteSceneVersion(projectId, sceneId, versionId);
    setVersions(next);
    if (selectedId === versionId) {
      setSelectedId(next[0]?.id ?? null);
    }
    onVersionsChanged?.(next.length);
    toast.info('Versión eliminada');
  };

  const handleRestore = () => {
    if (!selectedVersion) return;
    // Guardar copia de seguridad automática del estado actual antes de restaurar
    saveSceneVersion(
      projectId,
      sceneId,
      currentBlocks,
      `Respaldo previo a restauración (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
    );
    const updated = getSceneVersions(projectId, sceneId);
    setVersions(updated);
    onVersionsChanged?.(updated.length);

    const restoredBlocks = selectedVersion.blocks.map((b) => ({ ...b }));
    onRestoreBlocks(restoredBlocks);
    toast.success(
      `Escena restaurada a "${selectedVersion.label}" (se guardó un respaldo del texto anterior)`,
      'Versión Restaurada'
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Versiones de Escena"
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[82vh] bg-surface border border-border-default rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-surface-elevated border-b border-border-default flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-accent-subtle text-accent flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-serif font-bold text-ink-primary truncate">
                {t.versionsModalTitle} — {sceneTitle}
              </h2>
              <p className="text-[11px] text-ink-secondary">
                {t.versionsModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.versionsModalTitle}
            className="p-2 rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de guardado rápido de versión */}
        <form
          onSubmit={handleSaveSnapshot}
          className="px-6 py-3 bg-app/60 border-b border-border-default flex flex-col sm:flex-row items-center gap-2.5 shrink-0"
        >
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder={t.versionsLabelPlaceholder}
            className="flex-1 w-full bg-surface border border-border-default rounded-xl px-3.5 py-2 text-xs text-ink-primary placeholder-ink-tertiary focus:border-accent outline-hidden"
          />
          <button
            type="submit"
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.versionsSaveCurrentBtn} ({currentWordCount.toLocaleString()} w)</span>
          </button>
        </form>

        {/* Cuerpo en 2 columnas */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Lista izquierda */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-border-default bg-app/30 overflow-y-auto p-3 flex flex-col gap-2 max-h-48 md:max-h-none">
            {versions.length === 0 ? (
              <div className="text-center py-8 px-3 text-xs text-ink-tertiary flex flex-col items-center gap-2">
                <Clock className="w-6 h-6 opacity-40" />
                <p>{t.versionsEmptyList}</p>
              </div>
            ) : (
              versions.map((v) => {
                const isSelected = selectedVersion?.id === v.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedId(v.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all group flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-surface border-accent shadow-2xs'
                        : 'bg-surface/60 border-border-default hover:border-accent/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ink-primary truncate">{v.label}</div>
                      <div className="text-[10px] text-ink-tertiary mt-1 flex items-center gap-2">
                        <span>{new Date(v.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                        <span>•</span>
                        <span className="font-mono font-semibold text-ink-secondary">
                          {v.wordCount.toLocaleString()} w
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(v.id);
                      }}
                      title={t.versionsDeleteTooltip}
                      className="p-1 rounded-lg text-ink-tertiary hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Visor derecho (Diff vs Vista completa) */}
          <div className="md:col-span-8 flex flex-col min-h-0 overflow-hidden bg-surface">
            {!selectedVersion ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-ink-tertiary gap-2">
                <FileDiff className="w-8 h-8 opacity-35" />
                <p className="max-w-sm">
                  {t.versionsEmptySelection}
                </p>
              </div>
            ) : (
              <>
                {/* Barra de controles del visor */}
                <div className="px-5 py-3 border-b border-border-default bg-surface-elevated/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1 bg-app p-1 rounded-xl border border-border-default text-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode('diff')}
                      className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        viewMode === 'diff'
                          ? 'bg-surface text-ink-primary shadow-2xs'
                          : 'text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      <FileDiff className="w-3.5 h-3.5 text-accent" />
                      <span>Comparar con actual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('full')}
                      className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        viewMode === 'full'
                          ? 'bg-surface text-ink-primary shadow-2xs'
                          : 'text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 text-accent" />
                      <span>{pickLocale(lang, { en: 'Version text', es: 'Texto de versión', fr: 'Texte de la version', it: 'Testo versione', pt: 'Texto da versão' })}</span>
                    </button>
                  </div>

                  {diffSummary && (
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                        +{diffSummary.addedCount} añadidos
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 font-bold">
                        -{diffSummary.removedCount} quitados
                      </span>
                      <span className="text-ink-tertiary">
                        ({currentWordCount - selectedVersion.wordCount >= 0 ? '+' : ''}
                        {currentWordCount - selectedVersion.wordCount} w)
                      </span>
                    </div>
                  )}
                </div>

                {/* Contenido Diff / Texto */}
                <div className="flex-1 overflow-y-auto p-5 font-serif text-sm leading-relaxed space-y-2">
                  {viewMode === 'diff' && diffSummary ? (
                    diffSummary.addedCount === 0 && diffSummary.removedCount === 0 ? (
                      <div className="py-10 text-center font-sans text-xs text-ink-secondary flex flex-col items-center gap-2">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        <span>{pickLocale(lang, { en: 'This version is identical to the current scene content.', es: 'Esta versión es idéntica al contenido actual de la escena.', fr: 'Cette version est identique au contenu actuel.', it: 'Questa versione è identica al contenuto attuale.', pt: 'Esta versão é idêntica ao conteúdo atual.' })}</span>
                      </div>
                    ) : (
                      diffSummary.lines.map((line, idx) => (
                        <div
                          key={idx}
                          className={`px-3 py-1.5 rounded-xl border text-[13px] ${
                            line.type === 'added'
                              ? 'bg-emerald-500/10 border-emerald-500/25 text-ink-primary'
                              : line.type === 'removed'
                                ? 'bg-rose-500/10 border-rose-500/25 text-ink-secondary line-through'
                                : 'bg-transparent border-transparent text-ink-secondary/80'
                          }`}
                        >
                          <span className="font-mono text-[11px] font-bold mr-2 select-none">
                            {line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' '}
                          </span>
                          <span>{line.text}</span>
                        </div>
                      ))
                    )
                  ) : (
                    <div className="whitespace-pre-wrap text-ink-primary">
                      {selectedVersion.content || pickLocale(lang, { en: '(Empty version)', es: '(Versión vacía)', fr: '(Version vide)', it: '(Versione vuota)', pt: '(Versão vazia)' })}
                    </div>
                  )}
                </div>

                {/* Footer de restauración */}
                <div className="px-5 py-3 border-t border-border-default bg-surface-elevated/60 flex items-center justify-between gap-3 shrink-0">
                  <span className="text-[11px] text-ink-tertiary">
                    Al restaurar se crea automáticamente un respaldo de seguridad del texto actual.
                  </span>
                  <button
                    type="button"
                    onClick={handleRestore}
                    className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.versionsRestoreBtn}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
