import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Highlighter,
  Maximize2,
  MessageSquareText,
  Minimize2,
  PanelRightClose,
  Plus,
  RotateCcw,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { Entity } from '../../../types';
import type { TranslationSchema } from '../../../i18n/types';
import { pickLocale, useTranslation } from '../../../i18n/translations';
import { COLOR_CONFIGS } from '../WritingStickyNotes';
import type { WritingStickyNote } from '../useWritingStickyNotes';
import {
  filterSceneComments,
  normalizeQuotedText,
  type CommentCategory,
  type CommentFilter,
  type SceneComment,
} from '../sceneComments';

const COMMENT_CATEGORY_META: Record<
  CommentCategory,
  { label: string; badgeClass: string }
> = {
  continuity: {
    label: 'Continuidad',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  pacing: {
    label: 'Ritmo',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  style: {
    label: 'Estilo',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  lore: {
    label: 'Lore',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  general: {
    label: 'General',
    badgeClass: 'bg-surface-elevated text-ink-secondary border-border-default',
  },
};

interface RightInspectorPanelProps {
  rightPanelRef: React.RefObject<HTMLElement | null>;
  rightVisible: boolean;
  rightWidth: number;
  isTablet?: boolean;
  onHidePanel: () => void;
  rightPanelView: 'entities' | 'notes' | 'comments';
  onChangeRightPanelView: (view: 'entities' | 'notes' | 'comments') => void;
  activePageInfo: {
    pageIndex: number;
    mentionedEntityIds: string[];
    anchorBlockId: string | null;
  } | null;
  pageEntities: Entity[];
  manualEntities: Entity[];
  availableToAdd: Entity[];
  onAddManualEntity: (entityId: string) => void;
  onRemoveManualEntity: (entityId: string) => void;
  onOpenCreateLoreModal: () => void;
  onQuickViewEntity: (entity: Entity) => void;
  stickyNotes: WritingStickyNote[];
  stickyNotesVisible: boolean;
  onToggleStickyNotesVisibility: () => void;
  onCreateStickyNote: (targetPageIndex?: number | 'unassigned') => void;
  onUpdateStickyNote: (id: string, patch: Partial<WritingStickyNote>) => void;
  onDeleteStickyNote: (id: string) => void;
  editorPagesCount: number;
  comments: SceneComment[];
  pendingCommentsCount: number;
  activeBlockId?: string;
  activeBlockSnippet?: string;
  selectedText: string;
  reviewMode: boolean;
  onToggleReviewMode: () => void;
  capturedSelection: { text: string; blockId?: string; blockIds?: string[] } | null;
  onClearCapturedSelection: () => void;
  commentComposerFocusTick?: number;
  onFocusComment?: (commentId: string) => void;
  blockPageMap?: Record<string, number>;
  currentActTitle?: string;
  currentChapterTitle?: string;
  currentSceneTitle?: string;
  onAddComment: (params: {
    blockId?: string;
    blockIds?: string[];
    quotedText?: string;
    body: string;
    category?: CommentCategory;
  }) => void;
  onToggleCommentResolved: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  t: TranslationSchema;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  rightPanelRef,
  rightVisible,
  rightWidth,
  isTablet = false,
  onHidePanel,
  rightPanelView,
  onChangeRightPanelView,
  activePageInfo,
  pageEntities,
  manualEntities,
  availableToAdd,
  onAddManualEntity,
  onRemoveManualEntity,
  onOpenCreateLoreModal,
  onQuickViewEntity,
  stickyNotes,
  stickyNotesVisible,
  onToggleStickyNotesVisibility,
  onCreateStickyNote,
  onUpdateStickyNote,
  onDeleteStickyNote,
  editorPagesCount,
  comments,
  pendingCommentsCount,
  activeBlockId,
  selectedText,
  reviewMode,
  onToggleReviewMode,
  capturedSelection,
  onClearCapturedSelection,
  commentComposerFocusTick = 0,
  onFocusComment,
  blockPageMap = {},
  currentActTitle = '',
  currentChapterTitle = '',
  currentSceneTitle = '',
  onAddComment,
  onToggleCommentResolved,
  onDeleteComment,
  t,
}) => {
  const { lang } = useTranslation();
  const [addEntityOpen, setAddEntityOpen] = useState(false);
  const [addEntitySearch, setAddEntitySearch] = useState('');
  const [stickyNotesFilter, setStickyNotesFilter] = useState<'page' | 'all' | 'unassigned'>('page');
  const [commentFilter, setCommentFilter] = useState<CommentFilter>('pending');
  const [commentCategory, setCommentCategory] = useState<CommentCategory>('continuity');
  const [commentDraft, setCommentDraft] = useState('');
  const commentTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (commentComposerFocusTick > 0 && rightPanelView === 'comments') {
      const timer = window.setTimeout(() => {
        commentTextareaRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [commentComposerFocusTick, rightPanelView]);

  const rawSelected = selectedText.trim() || capturedSelection?.text?.trim() || '';
  const selectedWordCount = rawSelected ? rawSelected.split(/\s+/).filter(Boolean).length : 0;
  const selectedCharCount = rawSelected.length;
  const anchorQuotedText = normalizeQuotedText(rawSelected);
  const anchorBlockId = (selectedText.trim() ? activeBlockId : capturedSelection?.blockId) || activeBlockId;
  const anchorBlockIds =
    capturedSelection?.blockIds && capturedSelection.blockIds.length > 0
      ? capturedSelection.blockIds
      : anchorBlockId
        ? [anchorBlockId]
        : undefined;
  const displayedComments = filterSceneComments(comments, commentFilter);
  const resolvedCommentsCount = comments.length - pendingCommentsCount;
  const commentCategoryLabels: Record<CommentCategory, string> = {
    continuity: t.commentsCatContinuity,
    pacing: t.commentsCatPacing,
    style: t.commentsCatStyle,
    lore: t.commentsCatLore,
    general: t.commentsCatGeneral,
  };

  const handleSubmitComment = () => {
    if (!anchorQuotedText) return;
    const trimmed = commentDraft.trim();
    if (!trimmed) {
      commentTextareaRef.current?.focus();
      return;
    }
    onAddComment({
      blockId: anchorBlockId,
      blockIds: anchorBlockIds,
      quotedText: anchorQuotedText,
      body: trimmed,
      category: commentCategory,
    });
    setCommentDraft('');
    onClearCapturedSelection();
    if (commentFilter === 'resolved') {
      setCommentFilter('pending');
    }
  };

  const activePageIndex = activePageInfo?.pageIndex ?? 0;
  const displayedNotes =
    stickyNotesFilter === 'page'
      ? stickyNotes.filter((n) => (n.pageIndex ?? 0) === activePageIndex)
      : stickyNotesFilter === 'unassigned'
        ? stickyNotes.filter((n) => n.pageIndex === undefined || n.pageIndex === null)
        : stickyNotes;

  return (
    <aside
      ref={rightPanelRef}
      className={`${isTablet ? 'absolute inset-y-0 right-0 z-40 shadow-2xl max-w-[85vw]' : 'relative z-30'} bg-[#EFECE6] border-l border-[#E0DACF] flex flex-col gap-6 overflow-hidden flex-shrink-0 select-none`}
      style={{
        width: rightVisible ? rightWidth : 0,
        padding: rightVisible ? '1.25rem' : 0,
        opacity: rightVisible ? 1 : 0,
        overflow: rightVisible ? 'auto' : 'hidden',
        pointerEvents: isTablet && !rightVisible ? 'none' : undefined,
        transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1), padding 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.25s ease',
      }}
    >
      {/* Header con tabs de vista: Entidades / Sticky Notes / Comentarios */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[#E0DACF] dark:border-[#3A332C] pb-3 shrink-0">
        <div className="flex-1 min-w-0 flex items-center gap-0.5 bg-[#EFECE6] dark:bg-[#1B1714] p-1 rounded-xl border border-[#E0DACF] dark:border-[#3A332C] shadow-2xs">
          <button
            onClick={() => onChangeRightPanelView('entities')}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${rightPanelView === 'entities'
                ? 'bg-[#FFFDFA] dark:bg-[#2C2621] text-[#2C221E] dark:text-white shadow-xs font-bold'
                : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#E8E2D5] dark:hover:bg-[#241F1B]'
              }`}
            title={t.rightPanelEntities}
          >
            <Eye className={`w-3.5 h-3.5 shrink-0 ${rightPanelView === 'entities' ? 'text-[#C86D51]' : 'text-[#8A7C72]'}`} />
            <span className="truncate">{t.rightPanelEntities}</span>
            {pageEntities.length > 0 && (
              <span className="shrink-0 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold bg-[#C86D51] text-white shadow-2xs">
                {pageEntities.length}
              </span>
            )}
          </button>
          <button
            onClick={() => onChangeRightPanelView('notes')}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${rightPanelView === 'notes'
                ? 'bg-[#FFFDFA] dark:bg-[#2C2621] text-[#2C221E] dark:text-white shadow-xs font-bold'
                : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#E8E2D5] dark:hover:bg-[#241F1B]'
              }`}
            title={t.rightPanelStickyNotes}
          >
            <StickyNote className={`w-3.5 h-3.5 shrink-0 ${rightPanelView === 'notes' ? 'text-[#C86D51]' : 'text-[#8A7C72]'}`} />
            <span className="truncate">{t.rightPanelStickyNotes}</span>
            {stickyNotes.length > 0 && (
              <span className="shrink-0 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold bg-[#C86D51] text-white shadow-2xs">
                {stickyNotes.length}
              </span>
            )}
          </button>
          <button
            onClick={() => onChangeRightPanelView('comments')}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${rightPanelView === 'comments'
                ? 'bg-[#FFFDFA] dark:bg-[#2C2621] text-[#2C221E] dark:text-white shadow-xs font-bold'
                : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#E8E2D5] dark:hover:bg-[#241F1B]'
              }`}
            title={t.rightPanelComments}
          >
            <MessageSquareText className={`w-3.5 h-3.5 shrink-0 ${rightPanelView === 'comments' ? 'text-[#C86D51]' : 'text-[#8A7C72]'}`} />
            <span className="truncate">{t.rightPanelComments}</span>
            {pendingCommentsCount > 0 && (
              <span className="shrink-0 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold bg-[#C86D51] text-white shadow-2xs">
                {pendingCommentsCount}
              </span>
            )}
          </button>
        </div>

        <button
          onClick={onHidePanel}
          title="Ocultar panel"
          aria-label="Ocultar panel del inspector"
          className="p-1.5 rounded-lg hover:bg-[#E0DACF] text-[#6E635B] hover:text-[#C86D51] transition-colors cursor-pointer"
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {rightPanelView === 'entities' ? (
        <div className="flex flex-col gap-3 relative">
          <div className="text-xs font-bold text-[#6E635B] uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1">
              {t.entitiesInPageTitle || 'Entities in Page'}
              {activePageInfo && (
                <span className="normal-case font-mono text-[10px] text-[#C86D51]">
                  #{activePageInfo.pageIndex + 1}
                </span>
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] bg-[#C86D51] text-white px-2 py-0.5 rounded-full font-mono font-bold">
                {pageEntities.length}
              </span>
              <button
                onClick={() => {
                  setAddEntityOpen((v) => !v);
                  setAddEntitySearch('');
                }}
                title="Agregar entidad del Codex a esta hoja"
                aria-label="Agregar entidad del Codex a esta hoja"
                className="p-1.5 rounded-lg hover:bg-[#E0DACF] text-[#6E635B] hover:text-[#C86D51] transition-colors cursor-pointer bg-[#FFFDFA] border border-[#E8E2D5]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {addEntityOpen && (
            <div className="bg-[#FFFDFA] border border-[#E0DACF] rounded-2xl p-2 shadow-lg flex flex-col gap-1.5 z-10 animate-in fade-in zoom-in-95 duration-100">
              <button
                onClick={() => {
                  setAddEntityOpen(false);
                  onOpenCreateLoreModal();
                }}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left bg-[#F5EBE6] hover:bg-[#EFECE6] text-[#C86D51] transition-colors cursor-pointer border border-[#ECCDC5]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                <span className="flex-1 truncate font-semibold text-xs text-[#C86D51]">
                  {t.newLoreEntityBtn}
                </span>
              </button>

              <input
                autoFocus
                value={addEntitySearch}
                onChange={(e) => setAddEntitySearch(e.target.value)}
                placeholder={t.searchCodexPlaceholder}
                className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-[#E8E2D5] bg-[#F7F4EE] focus:outline-hidden focus:border-[#C86D51] text-[#2C221E]"
              />
              <div className="max-h-44 overflow-y-auto flex flex-col gap-0.5 overscroll-contain">
                {availableToAdd
                  .filter(
                    (e) =>
                      !addEntitySearch ||
                      e.name.toLowerCase().includes(addEntitySearch.toLowerCase())
                  )
                  .slice(0, 12)
                  .map((entity) => (
                    <button
                      key={entity.id}
                      onClick={() => {
                        onAddManualEntity(entity.id);
                        setAddEntityOpen(false);
                      }}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#EFECE6] transition-colors cursor-pointer"
                    >
                      {entity.avatar ? (
                        <img src={entity.avatar} alt="" className="w-6 h-6 rounded-md object-cover" />
                      ) : (
                        <div className="w-6 h-6 rounded-md bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-[10px]">
                          {entity.name[0]}
                        </div>
                      )}
                      <span className="flex-1 truncate">
                        <span className="block text-xs font-semibold text-[#2C221E] truncate">
                          {entity.name}
                        </span>
                        <span className="block text-[9px] text-[#6E635B] truncate">
                          {entity.type.toUpperCase()}
                        </span>
                      </span>
                    </button>
                  ))}
                {availableToAdd.length === 0 && (
                  <div className="text-[10px] italic text-[#9E9287] px-2 py-2">
                    Todas las entidades del Codex ya están en esta hoja.
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {pageEntities.length === 0 && !addEntityOpen && (
              <div className="text-[10px] italic text-[#9E9287] px-1 py-2">
                Ninguna entidad en esta hoja. Usa "@" para mencionar o "+" para vincularla manualmente.
              </div>
            )}

            {pageEntities.map((entity) => {
              const isManual = manualEntities.some((e) => e.id === entity.id);
              return (
                <div
                  key={entity.id}
                  onClick={() => onQuickViewEntity(entity)}
                  className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-2xl p-3 shadow-2xs hover:border-[#C86D51] transition-all cursor-pointer group flex items-start gap-3"
                >
                  {entity.avatar ? (
                    <img src={entity.avatar} alt={entity.name} className="w-9 h-9 rounded-xl object-cover border border-[#C86D51]" />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-xs">
                      {entity.name[0]}
                    </div>
                  )}

                  <div className="flex-1 truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-[#2C221E] group-hover:text-[#C86D51] transition-colors truncate">
                        {entity.name}
                      </span>
                      {isManual && (
                        <span
                          className="text-[8px] px-1 py-0.5 rounded font-mono"
                          style={{ backgroundColor: '#E2EADF', color: '#3B5B38' }}
                        >
                          MANUAL
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#6E635B] truncate">
                      {entity.role || entity.type.toUpperCase()}
                    </div>
                    {entity.standAbility && (
                      <div className="text-[9px] text-[#8A6A1C] bg-[#FDF3D8] px-1.5 py-0.5 rounded-md mt-1 font-mono inline-block truncate max-w-full">
                        ✨ {entity.standAbility}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {isManual && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveManualEntity(entity.id);
                        }}
                        title="Quitar de esta hoja"
                        aria-label={`Quitar ${entity.name} de esta hoja`}
                        className="p-1 rounded-md text-[#9E9287] hover:text-[#C86D51] hover:bg-[#EFECE6] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <ExternalLink className="w-3.5 h-3.5 text-[#9E9287] group-hover:text-[#C86D51] transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : rightPanelView === 'notes' ? (
        <div className="flex flex-col gap-3 flex-1 min-h-0">
          {/* Sticky Notes Quick Actions Bar */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#FFFDFA] dark:bg-[#211D1A] border border-[#E0DACF] dark:border-[#3D352F] shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C221E] dark:text-[#F3EDE4]">
              <StickyNote className="w-3.5 h-3.5 text-[#C86D51]" />
              <span>
                {t.sheetLabel} #{activePageIndex + 1}
                <span className="text-[11px] font-normal text-[#8A7C72] ml-1">
                  ({stickyNotes.filter((n) => (n.pageIndex ?? 0) === activePageIndex).length} / {stickyNotes.length})
                </span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleStickyNotesVisibility}
                className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${stickyNotesVisible
                    ? 'bg-[#EFECE6] dark:bg-[#2C2621] text-[#C86D51] border-[#E0DACF] dark:border-[#3D352F]'
                    : 'bg-transparent text-[#8A7C72] border-transparent hover:bg-[#EFECE6]'
                  }`}
                title={stickyNotesVisible ? 'Ocultar notas del lienzo' : 'Mostrar notas en lienzo'}
              >
                {stickyNotesVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="text-[10px]">{stickyNotesVisible ? pickLocale(lang, { en: 'Visible', es: 'Visible', fr: 'Visible', it: 'Visibile', pt: 'Visível' }) : pickLocale(lang, { en: 'Hidden', es: 'Oculto', fr: 'Masqué', it: 'Nascosto', pt: 'Oculto' })}</span>
              </button>
              <button
                type="button"
                onClick={() => onCreateStickyNote()}
                className="px-2.5 py-1.5 rounded-xl bg-[#C86D51] hover:bg-[#B35D43] text-white text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                title={pickLocale(lang, { en: 'Add sticky note on current sheet', es: 'Añadir nota adhesiva en la hoja actual', fr: 'Ajouter une note', it: 'Aggiungi nota', pt: 'Adicionar nota' })}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ {pickLocale(lang, { en: 'Note', es: 'Nota', fr: 'Note', it: 'Nota', pt: 'Nota' })}</span>
              </button>
            </div>
          </div>

          {/* Filter Toggle: [Esta Hoja] vs [Todas] vs [Sin Asignar] */}
          <div className="flex items-center gap-1 bg-[#EFECE6] dark:bg-[#2C2621] p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStickyNotesFilter('page')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${stickyNotesFilter === 'page'
                  ? 'bg-white dark:bg-[#3D352F] text-[#C86D51] shadow-2xs font-bold'
                  : 'text-[#8A7C72] hover:text-[#2C221E] dark:hover:text-[#F3EDE4]'
                }`}
            >
              {pickLocale(lang, { en: 'This Sheet', es: 'Esta Hoja', fr: 'Cette feuille', it: 'Questo foglio', pt: 'Esta folha' })} ({stickyNotes.filter((n) => (n.pageIndex ?? 0) === activePageIndex).length})
            </button>
            <button
              type="button"
              onClick={() => setStickyNotesFilter('all')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${stickyNotesFilter === 'all'
                  ? 'bg-white dark:bg-[#3D352F] text-[#C86D51] shadow-2xs font-bold'
                  : 'text-[#8A7C72] hover:text-[#2C221E] dark:hover:text-[#F3EDE4]'
                }`}
            >
              {pickLocale(lang, { en: 'All', es: 'Todas', fr: 'Toutes', it: 'Tutte', pt: 'Todas' })} ({stickyNotes.length})
            </button>
            <button
              type="button"
              onClick={() => setStickyNotesFilter('unassigned')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${stickyNotesFilter === 'unassigned'
                  ? 'bg-white dark:bg-[#3D352F] text-[#C86D51] shadow-2xs font-bold'
                  : 'text-[#8A7C72] hover:text-[#2C221E] dark:hover:text-[#F3EDE4]'
                }`}
              title={pickLocale(lang, { en: 'Notes not pinned to any sheet', es: 'Notas no ancladas a ninguna hoja física (o guardadas de hojas eliminadas)', fr: 'Notes non assignées', it: 'Note non assegnate', pt: 'Notas não atribuídas' })}
            >
              {pickLocale(lang, { en: 'Unassigned', es: 'Sin Asignar', fr: 'Non assigné', it: 'Non assegnato', pt: 'Não atribuído' })} ({stickyNotes.filter((n) => n.pageIndex === undefined || n.pageIndex === null).length})
            </button>
          </div>

          {/* List of Sticky Notes */}
          {displayedNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center bg-[#FFFDFA] dark:bg-[#211D1A] rounded-2xl border border-[#E8E2D5] dark:border-[#3D352F] gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F5EBE6] dark:bg-[#341F14] text-[#C86D51] flex items-center justify-center">
                <StickyNote className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-xs text-[#2C221E] dark:text-[#F3EDE4]">
                  {stickyNotesFilter === 'page'
                    ? `${pickLocale(lang, { en: 'No notes on', es: 'Sin notas en', fr: 'Aucune note sur', it: 'Nessuna nota su', pt: 'Sem notas em' })} ${t.sheetLabel} #${activePageIndex + 1}`
                    : stickyNotesFilter === 'unassigned'
                      ? pickLocale(lang, { en: 'No unassigned notes', es: 'Sin notas sin asignar', fr: 'Aucune note non assignée', it: 'Nessuna nota non assegnata', pt: 'Sem notas não atribuídas' })
                      : t.noStickyNotesTitle}
                </h4>
                <p className="text-[11px] text-[#6E635B] dark:text-[#A89E92] mt-1 leading-relaxed">
                  {stickyNotesFilter === 'unassigned'
                    ? pickLocale(lang, { en: 'Notes from deleted sheets or unanchored reminders appear here.', es: 'Aquí se guardan las notas de hojas eliminadas o recordatorios que no deseas anclar a una hoja específica.', fr: 'Les notes des feuilles supprimées apparaissent ici.', it: 'Le note dei fogli eliminati appaiono qui.', pt: 'Notas de folhas excluídas aparecem aqui.' })
                    : t.noStickyNotesDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCreateStickyNote(stickyNotesFilter === 'unassigned' ? 'unassigned' : activePageIndex)}
                className="px-3.5 py-1.5 bg-[#C86D51] hover:bg-[#B35D43] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{stickyNotesFilter === 'unassigned' ? `+ ${pickLocale(lang, { en: 'Create unassigned note', es: 'Crear nota sin asignar', fr: 'Créer une note', it: 'Crea nota', pt: 'Criar nota' })}` : t.createFirstNoteBtn}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
              {displayedNotes.map((note) => {
                const cfg = COLOR_CONFIGS[note.color] || COLOR_CONFIGS.yellow;
                const hasPage = note.pageIndex !== undefined && note.pageIndex !== null;
                const notePageIndex = note.pageIndex ?? 0;
                return (
                  <div
                    key={note.id}
                    className="bg-[#FFFDFA] dark:bg-[#211D1A] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-3 shadow-2xs hover:border-[#C86D51] transition-all flex flex-col gap-2 group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border shadow-2xs"
                          style={{ backgroundColor: cfg.dotColor }}
                        />
                        <span className="font-bold text-xs text-[#2C221E] dark:text-[#F3EDE4] truncate">
                          {note.title || pickLocale(lang, { en: 'Untitled note', es: 'Nota sin título', fr: 'Note sans titre', it: 'Nota senza titolo', pt: 'Nota sem título' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateStickyNote(note.id, { isCollapsed: !note.isCollapsed })}
                          title={note.isCollapsed ? t.add : t.close}
                          className="p-1 rounded-md text-[#9E9287] hover:text-[#C86D51] hover:bg-[#EFECE6] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
                        >
                          {note.isCollapsed ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStickyNote(note.id)}
                          title={t.delete}
                          className="p-1 rounded-md text-[#9E9287] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {note.image && (
                      <div className="relative rounded-xl overflow-hidden max-h-28 border border-[#E0DACF] dark:border-[#3D352F]">
                        <img src={note.image} alt={note.title} className="w-full h-24 object-cover" />
                      </div>
                    )}

                    {note.content ? (
                      <p className="text-xs text-[#6E635B] dark:text-[#A89E92] line-clamp-3 leading-relaxed">
                        {note.content}
                      </p>
                    ) : (
                      <p className="text-[11px] italic text-[#9E9287] dark:text-[#6E635B]">
                        {pickLocale(lang, { en: '(No text content)', es: '(Sin contenido de texto)', fr: '(Aucun texte)', it: '(Nessun testo)', pt: '(Sem conteúdo de texto)' })}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-[#9E9287] pt-1.5 border-t border-[#EFECE6] dark:border-[#2C2621]">
                      <div className="flex items-center gap-1.5">
                        {hasPage ? (
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById(`sheet-wrapper-${notePageIndex}`);
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }
                            }}
                            className="font-semibold text-[#C86D51] hover:underline cursor-pointer flex items-center gap-0.5"
                            title="Desplazarse a esta hoja en el lienzo"
                          >
                            📄 {t.sheetLabel} #{notePageIndex + 1}
                          </button>
                        ) : (
                          <span className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1 bg-amber-500/10 px-1.5 py-0.5 rounded-md">
                            📦 {pickLocale(lang, { en: 'Unassigned', es: 'Sin asignar', fr: 'Non assigné', it: 'Non assegnato', pt: 'Não atribuído' })}
                          </span>
                        )}

                        <select
                          value={hasPage ? notePageIndex : 'unassigned'}
                          onChange={(e) => {
                            const val = e.target.value;
                            const pIdx = val === 'unassigned' ? undefined : parseInt(val, 10);
                            onUpdateStickyNote(note.id, { pageIndex: pIdx });
                          }}
                          className="bg-transparent text-[10px] text-[#6E635B] dark:text-[#A89E92] border border-[#E0DACF] dark:border-[#3D352F] rounded px-1 cursor-pointer focus:outline-hidden"
                          title={pickLocale(lang, { en: 'Assign to a sheet or Unassigned', es: 'Asignar a una hoja o guardar en Sin Asignar', fr: 'Assigner à une feuille', it: 'Assegna a un foglio', pt: 'Atribuir a uma folha' })}
                        >
                          <option value="unassigned" className="bg-white dark:bg-[#211D1A]">
                            📦 {pickLocale(lang, { en: 'Unassigned', es: 'Sin asignar', fr: 'Non assigné', it: 'Non assegnato', pt: 'Não atribuído' })}
                          </option>
                          {Array.from({ length: editorPagesCount }, (_, pIdx) => (
                            <option key={pIdx} value={pIdx} className="bg-white dark:bg-[#211D1A]">
                              {t.sheetLabel} #{pIdx + 1}
                            </option>
                          ))}
                        </select>
                      </div>
                      {hasPage && (
                        <span className="font-mono text-[9px]">X:{Math.round(note.x)} Y:{Math.round(note.y)}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 flex-1 min-h-0">
          {/* Interruptor de Modo Editor (resaltado inline + hover popover en la hoja) */}
          <div className="bg-surface border border-border-default rounded-2xl p-3 shadow-2xs flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                <Highlighter className={`w-3.5 h-3.5 shrink-0 ${reviewMode ? 'text-accent' : 'text-ink-tertiary'}`} />
                <span>{t.commentsEditorModeLabel}</span>
              </div>
              <p className="text-[10px] text-ink-secondary mt-0.5 leading-snug">
                {t.commentsEditorModeDesc}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reviewMode}
              onClick={onToggleReviewMode}
              aria-label={t.commentsEditorModeLabel}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-hidden ${reviewMode ? 'bg-accent' : 'bg-surface-elevated border border-border-default'
                }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ${reviewMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
              />
            </button>
          </div>

          {/* Composer anclado exclusivamente al texto subrayado con el mouse */}
          <div className="bg-surface border border-border-default rounded-2xl p-3 shadow-2xs flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-ink-primary flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-accent" />
                {t.commentsNewTitle}
              </span>
              <select
                value={commentCategory}
                onChange={(e) => setCommentCategory(e.target.value as CommentCategory)}
                aria-label={t.commentsNewTitle}
                className="text-[10px] font-semibold bg-app text-ink-secondary border border-border-default rounded-lg px-2 py-1 focus:outline-hidden focus:border-accent cursor-pointer"
              >
                {(Object.keys(COMMENT_CATEGORY_META) as CommentCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {commentCategoryLabels[cat]}
                  </option>
                ))}
              </select>
            </div>

            {anchorQuotedText ? (
              <div className="rounded-xl bg-app border border-accent/40 px-2.5 py-2 text-[11px] relative group">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-accent truncate">
                      {t.commentsSelectedPhrase}
                    </span>
                    <span className="shrink-0 text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-semibold">
                      {selectedWordCount}w · {selectedCharCount}c
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClearCapturedSelection();
                      window.getSelection()?.removeAllRanges();
                    }}
                    title={t.commentsClearSelection}
                    aria-label={t.commentsClearSelection}
                    className="p-0.5 rounded text-ink-tertiary hover:text-ink-primary cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="italic text-ink-secondary line-clamp-2 leading-snug">
                  “{anchorQuotedText}”
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-app border border-dashed border-amber-500/40 px-2.5 py-2 text-[10px] text-ink-secondary leading-snug">
                <span>{t.commentsSelectTextHint}</span>
                <span className="ml-1 font-mono text-[9px] text-accent font-semibold">(Ctrl + Alt + M)</span>
              </div>
            )}

            <textarea
              ref={commentTextareaRef}
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitComment();
                }
              }}
              rows={3}
              placeholder={t.commentsPlaceholder}
              className="w-full text-xs rounded-xl border border-border-default bg-app px-2.5 py-2 text-ink-primary placeholder:text-ink-tertiary focus:outline-hidden focus:border-accent resize-none"
            />

            <button
              type="button"
              onClick={handleSubmitComment}
              disabled={!anchorQuotedText}
              className="w-full py-1.5 px-3 rounded-xl bg-accent text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.commentsAddBtn}</span>
            </button>
          </div>

          {/* Filtros de revisión */}
          <div className="flex items-center gap-1 bg-surface-elevated p-1 rounded-xl text-xs font-semibold border border-border-default">
            <button
              type="button"
              onClick={() => setCommentFilter('pending')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${commentFilter === 'pending'
                  ? 'bg-surface text-accent shadow-2xs font-bold'
                  : 'text-ink-tertiary hover:text-ink-primary'
                }`}
            >
              {t.commentsFilterPending} ({pendingCommentsCount})
            </button>
            <button
              type="button"
              onClick={() => setCommentFilter('resolved')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${commentFilter === 'resolved'
                  ? 'bg-surface text-accent shadow-2xs font-bold'
                  : 'text-ink-tertiary hover:text-ink-primary'
                }`}
            >
              {t.commentsFilterResolved} ({resolvedCommentsCount})
            </button>
            <button
              type="button"
              onClick={() => setCommentFilter('all')}
              className={`flex-1 py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer text-[10px] sm:text-[11px] ${commentFilter === 'all'
                  ? 'bg-surface text-accent shadow-2xs font-bold'
                  : 'text-ink-tertiary hover:text-ink-primary'
                }`}
            >
              {t.commentsFilterAll} ({comments.length})
            </button>
          </div>

          {/* Lista de comentarios */}
          {displayedComments.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center bg-surface rounded-2xl border border-border-default gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-app text-accent flex items-center justify-center border border-border-default">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-xs text-ink-primary">
                  {commentFilter === 'pending'
                    ? t.commentsEmptyPending
                    : commentFilter === 'resolved'
                      ? t.commentsEmptyResolved
                      : t.commentsEmptyAll}
                </h4>
                <p className="text-[11px] text-ink-secondary mt-1 leading-relaxed">
                  {t.commentsEmptyDesc}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
              {displayedComments.map((comment) => {
                const catMeta = COMMENT_CATEGORY_META[comment.category] ?? COMMENT_CATEGORY_META.general;
                const pageNum = comment.blockId ? blockPageMap[comment.blockId] : undefined;
                const locationBreadcrumb = [currentActTitle, currentChapterTitle, currentSceneTitle]
                  .filter(Boolean)
                  .join(' › ');
                const compactLocation = [currentChapterTitle, currentSceneTitle]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={comment.id}
                    onClick={() => onFocusComment?.(comment.id)}
                    className={`bg-surface border rounded-2xl p-3 shadow-2xs transition-all flex flex-col gap-2 cursor-pointer ${comment.resolved
                        ? 'border-border-default opacity-70'
                        : 'border-border-default hover:border-accent'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${catMeta.badgeClass}`}
                        >
                          {commentCategoryLabels[comment.category] ?? catMeta.label}
                        </span>
                        <span className="text-[10px] text-ink-tertiary font-mono truncate">
                          {new Date(comment.createdAt).toLocaleDateString([], {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCommentResolved(comment.id);
                          }}
                          title={comment.resolved ? t.commentsReopenTooltip : t.commentsResolveTooltip}
                          aria-label={comment.resolved ? t.commentsReopenTooltip : t.commentsResolveTooltip}
                          className={`p-1 rounded-md transition-colors cursor-pointer ${comment.resolved
                              ? 'text-emerald-600 dark:text-emerald-400 hover:bg-surface-elevated'
                              : 'text-ink-tertiary hover:text-emerald-600 hover:bg-surface-elevated'
                            }`}
                        >
                          {comment.resolved ? (
                            <RotateCcw className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteComment(comment.id);
                          }}
                          title={t.commentsDeleteTooltip}
                          aria-label={t.commentsDeleteTooltip}
                          className="p-1 rounded-md text-ink-tertiary hover:text-red-500 hover:bg-surface-elevated transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(pageNum || compactLocation) && (
                      <div
                        className="flex items-center justify-between gap-2 text-[10px] text-ink-tertiary"
                        title={locationBreadcrumb || undefined}
                      >
                        <span className="truncate">
                          {compactLocation || locationBreadcrumb}
                        </span>
                        {pageNum && (
                          <span className="shrink-0 font-mono text-[9px] px-1.5 py-0.2 rounded-md bg-app border border-border-default text-accent font-semibold">
                            {t.sheetLabel} #{pageNum}
                          </span>
                        )}
                      </div>
                    )}

                    {(comment.quotedText || comment.blockId) && (
                      <div className="text-left rounded-xl bg-app border border-border-default px-2.5 py-1.5 text-[11px] text-ink-secondary">
                        <span className="italic line-clamp-2 leading-snug">
                          {comment.quotedText ? `“${comment.quotedText}”` : 'Fragmento anclado'}
                        </span>
                      </div>
                    )}

                    <p
                      className={`text-xs leading-relaxed whitespace-pre-wrap wrap-break-word ${comment.resolved ? 'line-through text-ink-tertiary' : 'text-ink-primary'
                        }`}
                    >
                      {comment.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
