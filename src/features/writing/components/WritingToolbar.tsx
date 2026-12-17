import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  FilePlus2,
  Flame,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Pause,
  Pilcrow,
  Play,
  Quote,
  RotateCcw,
  RotateCw,
  Search,
  Sliders,
  Strikethrough,
  Target,
  Timer,
  Type,
  Underline,
  ZoomIn,
} from 'lucide-react';
import type { Block, BlockAlign, LayoutConfig } from '../../../types';
import type { TranslationSchema } from '../../../i18n/types';
import { useTranslation, pickLocale } from '../../../i18n/translations';
import { PAGE_SIZES, getPageSizeLabel } from '../geometry';
import type { CanvasSpread, EditorialFont, EditorFormatState, EditorHandle } from '../PaginatedEditor';

interface WritingToolbarProps {
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  isToolbarCollapsed: boolean;
  onSetToolbarCollapsed: (collapsed: boolean) => void;
  editorRef: React.RefObject<EditorHandle | null>;
  fontFamily: EditorialFont;
  onSetFontFamily: (font: EditorialFont) => void;
  formatState: EditorFormatState;
  onSelectFontSize: (size: number) => void;
  onIncreaseFontSize: () => void;
  onDecreaseFontSize: () => void;
  onInlineFormat: (cmd: string) => void;
  onFormatBlock: (type: Block['type']) => void;
  onInsertPageBreak: () => void;
  onAlignBlock: (align: BlockAlign) => void;
  lineSpacing: '1.0' | '1.5' | '2.0';
  onSetLineSpacing: (spacing: '1.0' | '1.5' | '2.0') => void;
  canvasSpread: CanvasSpread;
  onSetCanvasSpread: (spread: CanvasSpread) => void;
  layout: LayoutConfig;
  onSetPageSize: (id: string) => void;
  canvasZoom: number;
  onSetCanvasZoom: (zoom: number) => void;
  selectionStats: { words: number; chars: number; text: string };
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  isParagraphFocus: boolean;
  onToggleParagraphFocus: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  isZenMode: boolean;
  onToggleZenMode: () => void;
  currentSceneWordCount: number;
  isSprintRunning: boolean;
  sprintSecondsLeft: number;
  sprintDuration: number;
  sessionWordsWritten: number;
  sessionGoal: number;
  sessionProgress: number;
  onSetSessionGoal: (goal: number) => void;
  onStartSprint: (durationSeconds: number) => void;
  onPauseSprint: () => void;
  onResumeSprint: () => void;
  onResetSprint: () => void;
  formatTime: (seconds: number) => string;
  t: TranslationSchema;
}

export const WritingToolbar: React.FC<WritingToolbarProps> = ({
  toolbarRef,
  isToolbarCollapsed,
  onSetToolbarCollapsed,
  editorRef,
  fontFamily,
  onSetFontFamily,
  formatState,
  onSelectFontSize,
  onIncreaseFontSize,
  onDecreaseFontSize,
  onInlineFormat,
  onFormatBlock,
  onInsertPageBreak,
  onAlignBlock,
  lineSpacing,
  onSetLineSpacing,
  canvasSpread,
  onSetCanvasSpread,
  layout,
  onSetPageSize,
  canvasZoom,
  onSetCanvasZoom,
  selectionStats,
  isSearchOpen,
  onToggleSearch,
  isParagraphFocus,
  onToggleParagraphFocus,
  isTypewriterMode,
  onToggleTypewriter,
  isZenMode,
  onToggleZenMode,
  currentSceneWordCount,
  isSprintRunning,
  sprintSecondsLeft,
  sprintDuration,
  sessionWordsWritten,
  sessionGoal,
  sessionProgress,
  onSetSessionGoal,
  onStartSprint,
  onPauseSprint,
  onResumeSprint,
  onResetSprint,
  formatTime,
  t,
}) => {
  const { lang } = useTranslation();
  const [fontSizeMenuOpen, setFontSizeMenuOpen] = useState(false);
  const fontSizeMenuRef = useRef<HTMLDivElement>(null);

  const [pageSizeMenuOpen, setPageSizeMenuOpen] = useState(false);
  const pageSizeMenuRef = useRef<HTMLDivElement>(null);

  const [fontFamilyMenuOpen, setFontFamilyMenuOpen] = useState(false);
  const fontFamilyMenuRef = useRef<HTMLDivElement>(null);

  const [lineSpacingMenuOpen, setLineSpacingMenuOpen] = useState(false);
  const lineSpacingMenuRef = useRef<HTMLDivElement>(null);

  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const zoomMenuRef = useRef<HTMLDivElement>(null);

  const [sprintPopoverOpen, setSprintPopoverOpen] = useState(false);

  useEffect(() => {
    if (!fontSizeMenuOpen && !pageSizeMenuOpen && !fontFamilyMenuOpen && !lineSpacingMenuOpen && !zoomMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (fontSizeMenuRef.current && !fontSizeMenuRef.current.contains(target)) {
        setFontSizeMenuOpen(false);
      }
      if (pageSizeMenuRef.current && !pageSizeMenuRef.current.contains(target)) {
        setPageSizeMenuOpen(false);
      }
      if (fontFamilyMenuRef.current && !fontFamilyMenuRef.current.contains(target)) {
        setFontFamilyMenuOpen(false);
      }
      if (lineSpacingMenuRef.current && !lineSpacingMenuRef.current.contains(target)) {
        setLineSpacingMenuOpen(false);
      }
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(target)) {
        setZoomMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [fontSizeMenuOpen, pageSizeMenuOpen, fontFamilyMenuOpen, lineSpacingMenuOpen, zoomMenuOpen]);

  const closeAllMenus = () => {
    setFontFamilyMenuOpen(false);
    setFontSizeMenuOpen(false);
    setLineSpacingMenuOpen(false);
    setPageSizeMenuOpen(false);
    setZoomMenuOpen(false);
  };

  return (
    <div data-print-hide="true" className="sticky top-0 z-40 w-full flex justify-center" style={{ transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)' }}>
      {isToolbarCollapsed ? (
        <div className="w-full flex justify-center pointer-events-none py-1">
          <button
            onClick={() => onSetToolbarCollapsed(false)}
            className="pointer-events-auto flex items-center gap-2 px-4 py-1.5 rounded-b-xl border-t-0 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:text-[var(--accent-primary)] border border-[var(--border-default)] shadow-xl backdrop-blur-md text-xs font-semibold cursor-pointer transition-all duration-200 hover:scale-105"
            title={t.expandToolbarTooltip}
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>{t.expandToolbarTooltip}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="w-full max-w-5xl mx-auto pt-2 pb-2 bg-[var(--bg-desk)]/85 backdrop-blur-md mb-3 flex flex-col items-center" style={{ animation: 'slideDown 0.25s ease forwards' }}>
          <div
            ref={toolbarRef}
            className="relative w-full bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl p-2.5 shadow-2xl backdrop-blur-md flex flex-col gap-2 text-xs text-[var(--text-primary)] transition-colors duration-200"
          >
            {/* FILA 1: Tipografía & Formato de Texto */}
            <div className="flex items-center gap-1.5 flex-wrap border-b border-[var(--border-subtle)] pb-2">
              {/* 1. History (Undo / Redo) */}
              <div className="flex items-center bg-[var(--bg-surface-elevated)] rounded-xl p-0.5 border border-[var(--border-default)]">
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    editorRef.current?.performUndo();
                  }}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                  title={t.undoTooltip}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    editorRef.current?.performRedo();
                  }}
                  className="p-1.5 rounded-lg text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51] transition-colors cursor-pointer"
                  title={t.redoTooltip}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

              {/* 2. Tipografía Editorial (Fuente) */}
              <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner">
                <div className="relative" ref={fontFamilyMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !fontFamilyMenuOpen;
                      closeAllMenus();
                      setFontFamilyMenuOpen(next);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer font-bold text-xs shadow-2xs group"
                    title={pickLocale(lang, { en: 'Editorial Font', es: 'Tipografía Editorial', fr: 'Police éditoriale', it: 'Carattere Editoriale', pt: 'Tipografia Editorial' })}
                  >
                    <Type className="w-3.5 h-3.5 text-[#C86D51] group-hover:scale-110 transition-transform" />
                    <span className="text-[#FFFDFA] font-bold text-center bg-[#181513] px-2 py-0.5 rounded-md border border-[#3D352F]">
                      {fontFamily === 'lora' ? 'Lora'
                        : fontFamily === 'garamond' ? 'EB Garamond'
                          : fontFamily === 'merriweather' ? 'Merriweather'
                            : fontFamily === 'literata' ? 'Literata'
                              : fontFamily === 'sans' ? 'Jakarta Sans'
                                : 'JetBrains Mono'}
                    </span>
                    <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 ${fontFamilyMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                  </button>

                  {fontFamilyMenuOpen && (
                    <div className="absolute top-full left-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 min-w-[160px] flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
                      {[
                        { id: 'lora' as EditorialFont, label: 'Lora', fontStyle: 'font-serif' },
                        { id: 'garamond' as EditorialFont, label: 'EB Garamond', fontStyle: 'font-serif' },
                        { id: 'merriweather' as EditorialFont, label: 'Merriweather', fontStyle: 'font-serif' },
                        { id: 'literata' as EditorialFont, label: 'Literata', fontStyle: 'font-serif' },
                        { id: 'sans' as EditorialFont, label: 'Jakarta Sans', fontStyle: 'font-sans' },
                        { id: 'mono' as EditorialFont, label: 'JetBrains Mono', fontStyle: 'font-mono' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            onSetFontFamily(f.id);
                            setFontFamilyMenuOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${fontFamily === f.id
                            ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                            : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                            }`}
                        >
                          <span className={f.fontStyle}>{f.label}</span>
                          {fontFamily === f.id && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Selector de Tamaño de Fuente numérico y Botones Aumentar / Reducir */}
              <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner gap-1">
                <div className="relative" ref={fontSizeMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !fontSizeMenuOpen;
                      closeAllMenus();
                      setFontSizeMenuOpen(next);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer font-mono font-bold text-xs shadow-2xs group"
                    title={t.fontSizeLabel}
                  >
                    <span className="text-[#FFFDFA] font-bold min-w-[34px] text-center bg-[#181513] px-1.5 py-0.5 rounded-md border border-[#3D352F]">
                      {formatState.fontSizePx} pt
                    </span>
                    <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 ${fontSizeMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                  </button>

                  {fontSizeMenuOpen && (
                    <div
                      className="absolute top-full left-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 min-w-[120px] max-h-56 overflow-y-auto flex flex-col gap-0.5 animate-in zoom-in-95 duration-100"
                    >
                      {[8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 48, 72].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            onSelectFontSize(s);
                            setFontSizeMenuOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer ${formatState.fontSizePx === s
                            ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                            : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                            }`}
                        >
                          <span>{s} pt</span>
                          {formatState.fontSizePx === s && <Check className="w-3 h-3 text-white" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onIncreaseFontSize();
                    }}
                    className="p-1.5 rounded-lg text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51] transition-colors cursor-pointer flex items-center justify-center font-bold text-xs"
                    title={t.increaseFontSizeTooltip}
                  >
                    <span className="text-xs font-serif font-bold">A</span>
                    <span className="text-[8px] text-[#C86D51] font-extrabold leading-none -mt-1 ml-0.5">▲</span>
                  </button>
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onDecreaseFontSize();
                    }}
                    className="p-1.5 rounded-lg text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51] transition-colors cursor-pointer flex items-center justify-center font-bold text-xs"
                    title={t.decreaseFontSizeTooltip}
                  >
                    <span className="text-xs font-serif font-bold">A</span>
                    <span className="text-[8px] text-[#A89B8D] font-extrabold leading-none mt-1 ml-0.5">▼</span>
                  </button>
                </div>
              </div>

              <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

              {/* 4. Inline Styles (Bold, Italic, Underline, Strike) */}
              <div className="flex items-center gap-0.5 bg-[#181513] rounded-xl p-0.5 border border-[#3D352F]">
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onInlineFormat('bold');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors font-bold ${formatState.isBold
                    ? 'bg-[#C86D51] text-white shadow-xs font-bold'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.boldTooltip}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onInlineFormat('italic');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors italic ${formatState.isItalic
                    ? 'bg-[#C86D51] text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.italicTooltip}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onInlineFormat('underline');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors underline ${formatState.isUnderline
                    ? 'bg-[#C86D51] text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.underlineTooltip}
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onInlineFormat('strikeThrough');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.isStrike
                    ? 'bg-[#C86D51] text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.strikethroughTooltip}
                >
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

              {/* 5. Block Format Buttons */}
              <div className="flex items-center gap-0.5 bg-[#181513] rounded-xl p-0.5 border border-[#3D352F]">
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatBlock('paragraph');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.blockType === 'paragraph'
                    ? 'bg-[#C86D51] text-white shadow-xs font-bold'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.paragraphFormatTooltip}
                >
                  <Pilcrow className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatBlock('quote');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.blockType === 'quote'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.quoteFormatTooltip}
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatBlock('bulletList');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.blockType === 'bulletList'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.bulletListTooltip}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatBlock('numberedList');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.blockType === 'numberedList'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.numberedListTooltip}
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onInsertPageBreak();
                  }}
                  className="p-1.5 rounded-lg text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51] transition-colors cursor-pointer"
                  title={t.pageBreakTooltip}
                >
                  <FilePlus2 className="w-4 h-4 text-[#C86D51]" />
                </button>
              </div>

              <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

              {/* 6. Text Alignment */}
              <div className="flex items-center gap-0.5 bg-[#181513] rounded-xl p-0.5 border border-[#3D352F]">
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onAlignBlock('left');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.align === 'left'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.alignLeftTooltip}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onAlignBlock('center');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.align === 'center'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.alignCenterTooltip}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onAlignBlock('right');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.align === 'right'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.alignRightTooltip}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onAlignBlock('justify');
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${formatState.align === 'justify'
                    ? 'bg-[#C86D51] font-bold text-white shadow-xs'
                    : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-[#C86D51]'
                    }`}
                  title={t.alignJustifyTooltip}
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

              {/* 7. Interlineado */}
              <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner">
                <div className="relative" ref={lineSpacingMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !lineSpacingMenuOpen;
                      closeAllMenus();
                      setLineSpacingMenuOpen(next);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer font-bold text-xs shadow-2xs group"
                    title={t.lineSpacingLabel}
                  >
                    <span className="text-[10px] font-bold text-[#A89B8D] uppercase tracking-wider select-none">{t.lineSpacingLabel.replace(/:+$/, '')}:</span>
                    <span className="text-[#FFFDFA] font-bold text-center bg-[#181513] px-2 py-0.5 rounded-md border border-[#3D352F]">
                      {lineSpacing === '1.0' ? '1.0x' : lineSpacing === '1.5' ? '1.5x' : '2.0x'}
                    </span>
                    <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 ${lineSpacingMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                  </button>

                  {lineSpacingMenuOpen && (
                    <div className="absolute top-full left-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 min-w-[140px] flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
                      {[
                        { id: '1.0' as const, label: pickLocale(lang, { en: '1.0x (Single)', es: '1.0x (Sencillo)', fr: '1.0x (Simple)', it: '1.0x (Singolo)', pt: '1.0x (Simples)' }) },
                        { id: '1.5' as const, label: pickLocale(lang, { en: '1.5x (Standard)', es: '1.5x (Estándar)', fr: '1.5x (Standard)', it: '1.5x (Standard)', pt: '1.5x (Padrão)' }) },
                        { id: '2.0' as const, label: pickLocale(lang, { en: '2.0x (Double)', es: '2.0x (Doble)', fr: '2.0x (Double)', it: '2.0x (Doppio)', pt: '2.0x (Duplo)' }) },
                      ].map((ls) => (
                        <button
                          key={ls.id}
                          type="button"
                          onClick={() => {
                            onSetLineSpacing(ls.id);
                            setLineSpacingMenuOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${lineSpacing === ls.id
                            ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                            : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                            }`}
                        >
                          <span>{ls.label}</span>
                          {lineSpacing === ls.id && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* FILA 2: Lienzo, Tamaño de Hoja, Zoom, Búsqueda, Modos de Activación, Sprints y Plegar */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Vista 1 Pág / 2 Págs */}
                <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F]">
                  <button
                    onClick={() => onSetCanvasSpread('single')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${canvasSpread === 'single'
                      ? 'bg-[#2C2622] text-[#E5DEC9] shadow-2xs font-bold border border-[#3D352F]'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9]'
                      }`}
                    title={pickLocale(lang, { en: 'Single Page View (Vertical)', es: 'Vista de Página Simple (Vertical)', fr: 'Vue page simple (Verticale)', it: 'Vista Pagina Singola (Verticale)', pt: 'Visualização de Página Única' })}
                  >
                    {t.onePageSpread}
                  </button>
                  <button
                    onClick={() => onSetCanvasSpread('double')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${canvasSpread === 'double'
                      ? 'bg-[#2C2622] text-[#E5DEC9] shadow-2xs font-bold border border-[#3D352F]'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9]'
                      }`}
                    title={pickLocale(lang, { en: 'Two-Page Spread View (Side by Side)', es: 'Vista Doble Página (Facing Pages / 2 páginas lado a lado)', fr: 'Vue double page (Côte à côte)', it: 'Vista Doppia Pagina (Affiancate)', pt: 'Visualização Página Dupla (Lado a lado)' })}
                  >
                    {t.twoPagesSpread}
                  </button>
                </div>

                <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

                {/* Tamaño de Hoja */}
                <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner">
                  <div className="relative" ref={pageSizeMenuRef}>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !pageSizeMenuOpen;
                        closeAllMenus();
                        setPageSizeMenuOpen(next);
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer font-bold text-xs shadow-2xs group"
                      title={pickLocale(lang, { en: 'Paper Sheet Size', es: 'Tamaño de Hoja de Papel', fr: 'Format du papier', it: 'Formato del foglio', pt: 'Tamanho do Papel' })}
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#C86D51] group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-bold text-[#A89B8D] uppercase tracking-wider select-none">{t.sheetSizeLabel.replace(/:+$/, '')}:</span>
                      <span className="text-[#FFFDFA] font-bold text-center bg-[#181513] px-2 py-0.5 rounded-md border border-[#3D352F]">
                        {getPageSizeLabel(layout.pageSizeId, lang)}
                      </span>
                      <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 ${pageSizeMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                    </button>

                    {pageSizeMenuOpen && (
                      <div className="absolute top-full left-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 min-w-[150px] flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
                        {PAGE_SIZES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              onSetPageSize(p.id);
                              setPageSizeMenuOpen(false);
                            }}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${layout.pageSizeId === p.id
                              ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                              : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                              }`}
                          >
                            <span>{getPageSizeLabel(p.id, lang)}</span>
                            {layout.pageSizeId === p.id && <Check className="w-3.5 h-3.5 text-white" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

                {/* Canvas Zoom Selector */}
                <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner">
                  <div className="relative" ref={zoomMenuRef}>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !zoomMenuOpen;
                        closeAllMenus();
                        setZoomMenuOpen(next);
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer font-bold text-xs shadow-2xs group"
                      title={pickLocale(lang, { en: 'Sheet Canvas Zoom', es: 'Zoom del Lienzo de Hojas', fr: 'Zoom de la page', it: 'Zoom del foglio', pt: 'Zoom da Folha' })}
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-[#C86D51] group-hover:scale-110 transition-transform" />
                      <span className="text-[#FFFDFA] font-bold text-center bg-[#181513] px-1.5 py-0.5 rounded-md border border-[#3D352F]">
                        {Math.round(canvasZoom * 100)}%
                      </span>
                      <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 ${zoomMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                    </button>

                    {zoomMenuOpen && (
                      <div className="absolute top-full left-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 min-w-[110px] flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
                        {[
                          { label: '75%', val: 0.75 },
                          { label: '90%', val: 0.9 },
                          { label: '100%', val: 1.0 },
                          { label: '115%', val: 1.15 },
                          { label: '125%', val: 1.25 },
                        ].map((z) => (
                          <button
                            key={z.val}
                            type="button"
                            onClick={() => {
                              onSetCanvasZoom(z.val);
                              setZoomMenuOpen(false);
                            }}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${canvasZoom === z.val ? 'bg-[#C86D51] text-white font-bold shadow-xs' : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                              }`}
                          >
                            <span>{z.label}</span>
                            {canvasZoom === z.val && <Check className="w-3.5 h-3.5 text-white" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Derecha de Fila 2 */}
              <div className="flex items-center gap-2">
                {/* Modos de Activación y Búsqueda */}
                <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] gap-0.5 shadow-inner">
                  <button
                    onClick={onToggleSearch}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isSearchOpen
                      ? 'bg-[#C86D51] text-white shadow-2xs font-semibold'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9] hover:bg-[#241F1C]'
                      }`}
                    title={pickLocale(lang, { en: 'Find and Replace in scene (Ctrl+F)', es: 'Buscar y Reemplazar en la escena (Ctrl+F)', fr: 'Rechercher et remplacer (Ctrl+F)', it: 'Trova e sostituisci nella scena (Ctrl+F)', pt: 'Localizar e substituir na cena (Ctrl+F)' })}
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span className="text-[11px]">{t.searchBarBtn}</span>
                  </button>

                  <button
                    onClick={onToggleParagraphFocus}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isParagraphFocus
                      ? 'bg-[#C86D51] text-white shadow-2xs font-semibold'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9] hover:bg-[#241F1C]'
                      }`}
                    title={pickLocale(lang, { en: 'Focus Paragraph Mode (dims inactive paragraphs while writing)', es: 'Modo Párrafo Focus (atenúa los párrafos inactivos mientras escribes)', fr: 'Mode Focus paragraphe (atténue les paragraphes inactifs)', it: 'Modalità Focus Paragrafo (attenua i paragrafi inattivi)', pt: 'Modo Foco no Parágrafo (escurece parágrafos inativos)' })}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span className="text-[11px]">{t.focusModeBtn}</span>
                  </button>

                  <button
                    onClick={onToggleTypewriter}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isTypewriterMode
                      ? 'bg-[#C86D51] text-white shadow-2xs font-semibold'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9] hover:bg-[#241F1C]'
                      }`}
                    title={pickLocale(lang, { en: 'Typewriter Mode (keeps active line vertically centered)', es: 'Modo Máquina de Escribir (centra verticalmente la línea activa al escribir)', fr: 'Mode Machine à écrire (centre la ligne active)', it: 'Modalità Macchina da Scrivere (centra la riga attiva)', pt: 'Modo Máquina de Escrever (centraliza a linha ativa)' })}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span className="text-[11px]">{t.typewriterMode}</span>
                  </button>

                  <button
                    onClick={onToggleZenMode}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isZenMode
                      ? 'bg-[#C86D51] text-white shadow-2xs font-semibold'
                      : 'text-[#A89B8D] hover:text-[#E5DEC9] hover:bg-[#241F1C]'
                      }`}
                    title={isZenMode
                      ? pickLocale(lang, { en: 'Restore side panels', es: 'Restaurar paneles laterales', fr: 'Restaurer les panneaux latéraux', it: 'Ripristina pannelli laterali', pt: 'Restaurar painéis laterais' })
                      : pickLocale(lang, { en: 'Zen Mode (hide side panels for distraction-free writing)', es: 'Modo Zen (oculta paneles laterales para escribir sin distracciones)', fr: 'Mode Zen (masque les panneaux pour écrire sans distraction)', it: 'Modalità Zen (nasconde i pannelli per scrivere senza distrazioni)', pt: 'Modo Zen (oculta painéis para escrever sem distrações)' })}
                  >
                    {isZenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    <span className="text-[11px]">{t.zenModeBtn}</span>
                  </button>
                </div>

                <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

                {/* Writing Sprint & Word Counter Widget */}
                <div className="relative">
                  <button
                    onClick={() => setSprintPopoverOpen((v) => !v)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono transition-all cursor-pointer border ${isSprintRunning
                      ? 'bg-[#C86D51] text-white border-[#C86D51] animate-pulse shadow-xs font-bold'
                      : 'bg-[#181513] text-[#E5DEC9] border-[#3D352F] hover:bg-[#2C2622]'
                      }`}
                    title={pickLocale(lang, { en: 'Session Goals & Writing Sprints', es: 'Metas de Sesión y Writing Sprints', fr: 'Objectifs de session et sprints', it: 'Obiettivi sessione e Writing Sprint', pt: 'Metas da Sessão e Sprints' })}
                  >
                    {isSprintRunning ? (
                      <>
                        <Flame className="w-3.5 h-3.5 text-white animate-bounce" />
                        <span>{formatTime(sprintSecondsLeft)}</span>
                        <span className="text-[10px] opacity-90">({sessionWordsWritten}w)</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 text-[#C86D51]" />
                        <span>{currentSceneWordCount} w</span>
                        <span className="text-[10px] text-[#A89B8D] font-sans">
                          (+{sessionWordsWritten}/{sessionGoal})
                        </span>
                      </>
                    )}
                  </button>

                  {sprintPopoverOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-[#211D1A] border border-[#3D352F] rounded-2xl p-4 shadow-2xl z-50 flex flex-col gap-3 font-sans text-xs text-[#E5DEC9]">
                      <div className="flex items-center justify-between border-b border-[#3D352F] pb-2">
                        <div className="font-bold flex items-center gap-1.5 text-xs text-[#F5EFE6]">
                          <Timer className="w-4 h-4 text-[#C86D51]" /> {t.writingSprintTitle}
                        </div>
                        <button
                          onClick={() => setSprintPopoverOpen(false)}
                          className="text-[#A89B8D] hover:text-[#F5EFE6] text-xs p-1 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#A89B8D] flex items-center gap-1">
                            <Target className="w-3.5 h-3.5 text-[#6FCF97]" /> {pickLocale(lang, { en: 'Session Goal:', es: 'Meta de Sesión:', fr: 'Objectif de session :', it: 'Obiettivo sessione:', pt: 'Meta da Sessão:' })}
                          </span>
                          <span className="font-mono font-bold text-[#F5EFE6]">
                            {sessionWordsWritten} / {sessionGoal} w ({sessionProgress}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#181513] rounded-full overflow-hidden border border-[#3D352F]">
                          <div
                            className="h-full bg-[#3B5B38] rounded-full transition-all duration-300"
                            style={{ width: `${sessionProgress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#A89B8D] mt-0.5">
                          <span>{pickLocale(lang, { en: 'Set goal:', es: 'Ajustar meta:', fr: 'Définir objectif :', it: 'Imposta obiettivo:', pt: 'Definir meta:' })}</span>
                          <div className="flex gap-1">
                            {[250, 500, 1000, 2000].map((goal) => (
                              <button
                                key={goal}
                                onClick={() => onSetSessionGoal(goal)}
                                className={`px-1.5 py-0.5 rounded border text-[9px] cursor-pointer ${sessionGoal === goal
                                  ? 'bg-[#C86D51] text-white border-[#C86D51]'
                                  : 'bg-[#181513] border-[#3D352F] text-[#A89B8D] hover:text-[#E5DEC9]'
                                  }`}
                              >
                                {goal}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#181513] border border-[#3D352F] rounded-xl p-3 flex flex-col items-center gap-2">
                        <div className="text-[10px] uppercase font-bold text-[#A89B8D] tracking-wider">
                          {pickLocale(lang, { en: 'Sprint Timer', es: 'Temporizador de Sprint', fr: 'Minuteur de sprint', it: 'Timer dello Sprint', pt: 'Temporizador de Sprint' })}
                        </div>
                        <div className="font-mono text-2xl font-bold text-[#F5EFE6] tracking-tight">
                          {formatTime(sprintSecondsLeft)}
                        </div>

                        <div className="flex items-center gap-2">
                          {!isSprintRunning ? (
                            <button
                              onClick={() => (sprintSecondsLeft > 0 ? onResumeSprint() : onStartSprint(sprintDuration))}
                              className="px-3 py-1.5 bg-[#C86D51] text-white rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-[#B35D43] transition-colors cursor-pointer shadow-xs"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" /> {t.startSprint}
                            </button>
                          ) : (
                            <button
                              onClick={onPauseSprint}
                              className="px-3 py-1.5 bg-[#8A6A1C] text-white rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-[#735815] transition-colors cursor-pointer shadow-xs"
                            >
                              <Pause className="w-3.5 h-3.5 fill-current" /> {t.pauseSprint}
                            </button>
                          )}
                          <button
                            onClick={onResetSprint}
                            className="p-1.5 bg-[#211D1A] border border-[#3D352F] text-[#A89B8D] rounded-xl hover:text-[#E5DEC9] transition-colors cursor-pointer"
                            title={t.resetSprint}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] mt-1">
                          <span className="text-[#A89B8D]">Presets:</span>
                          {[
                            { label: '15m', sec: 900 },
                            { label: '25m', sec: 1500 },
                            { label: '45m', sec: 2700 },
                          ].map((p) => (
                            <button
                              key={p.sec}
                              onClick={() => onStartSprint(p.sec)}
                              className="px-2 py-0.5 rounded-lg bg-[#211D1A] border border-[#3D352F] text-[#A89B8D] hover:text-[#C86D51] hover:border-[#C86D51] cursor-pointer"
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-4 w-px bg-[#3D352F] mx-0.5"></div>

                <button
                  onClick={() => onSetToolbarCollapsed(true)}
                  className="p-1.5 rounded-xl bg-[#181513] border border-[#3D352F] hover:bg-[#2C2622] text-[#A89B8D] hover:text-[#C86D51] transition-all cursor-pointer flex items-center justify-center shadow-xs"
                  title={t.collapseToolbarTooltip || pickLocale(lang, { en: 'Collapse toolbar', es: 'Plegar barra de herramientas', fr: 'Réduire la barre d’outils', it: 'Comprimi barra degli strumenti', pt: 'Recolher barra de ferramentas' })}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
