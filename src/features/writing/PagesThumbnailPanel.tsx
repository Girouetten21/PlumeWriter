import React, { useState, useEffect } from 'react';
import { ArrowUp, ArrowDown, Trash2, GripVertical, Move, Plus } from 'lucide-react';
import type { PageLayout } from './pagination';
import type { PaperTheme } from './PaginatedEditor';
import { THEME_STYLES } from './PaginatedEditor';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface PagesThumbnailPanelProps {
  pages: PageLayout[];
  activePageIndex: number;
  paperTheme: PaperTheme;
  sceneName: string;
  totalScenePages: number;
  onPageClick: (pageIndex: number) => void;
  onPageReorder?: (fromIndex: number, toIndex: number) => void;
  onPageMove?: (pageIndex: number, direction: 'up' | 'down') => void;
  onPageDelete?: (pageIndex: number) => void;
  onAddNewPage?: () => void;
}

/**
 * Panel de miniaturas de páginas estilo Nitro PDF / Apple Pages / Canva.
 * Menú hover consolidado con acciones de reordenamiento y eliminación,
 * dejando el pie de la tarjeta limpio y minimalista.
 */
export const PagesThumbnailPanel: React.FC<PagesThumbnailPanelProps> = ({
  pages,
  activePageIndex,
  paperTheme,
  sceneName,
  totalScenePages,
  onPageClick,
  onPageReorder,
  onPageMove,
  onPageDelete,
  onAddNewPage,
}) => {
  const { t, lang } = useTranslation();
  const themeStyle = THEME_STYLES[paperTheme] || THEME_STYLES.dark;
  const isDarkPaper = paperTheme === 'dark' || paperTheme === 'obsidian';

  // Estado local para respuesta visual instantánea (0ms de latencia al hacer clic)
  const [localActiveIndex, setLocalActiveIndex] = useState<number>(activePageIndex);

  useEffect(() => {
    setLocalActiveIndex(activePageIndex);
  }, [activePageIndex]);

  // Drag and Drop state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dropPosition, setDropPosition] = useState<'before' | 'after' | null>(null);

  // Menú flotante de "Mover a posición..."
  const [movingPageIndex, setMovingPageIndex] = useState<number | null>(null);

  const handleCardClick = (idx: number) => {
    setLocalActiveIndex(idx);
    onPageClick(idx);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    if (draggedIndex === null || draggedIndex === index) {
      setDragOverIndex(null);
      setDropPosition(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const pos = e.clientY < midY ? 'before' : 'after';

    setDragOverIndex(index);
    setDropPosition(pos);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
    setDropPosition(null);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      setDropPosition(null);
      return;
    }

    let calculatedToIndex = targetIndex;
    if (dropPosition === 'after' && draggedIndex < targetIndex) {
      calculatedToIndex = targetIndex;
    } else if (dropPosition === 'after' && draggedIndex > targetIndex) {
      calculatedToIndex = targetIndex + 1;
    } else if (dropPosition === 'before' && draggedIndex < targetIndex) {
      calculatedToIndex = targetIndex - 1;
    }

    const clamped = Math.max(0, Math.min(calculatedToIndex, pages.length - 1));

    if (onPageReorder) {
      setLocalActiveIndex(clamped);
      onPageReorder(draggedIndex, clamped);
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
    setDropPosition(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    setDropPosition(null);
  };

  return (
    <div className="flex flex-col gap-3 h-full select-none">
      {/* Header con información y botón añadir hoja */}
      <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E0DACF]">
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-xs font-serif font-bold text-[#2C221E] truncate" title={sceneName}>
            {sceneName}
          </span>
          <span className="text-[11px] text-[#7A6E65] font-mono font-medium">
            {totalScenePages} {totalScenePages === 1
              ? pickLocale(lang, { en: 'sheet', es: 'hoja', fr: 'feuille', it: 'foglio', pt: 'folha' })
              : pickLocale(lang, { en: 'sheets', es: 'hojas', fr: 'feuilles', it: 'fogli', pt: 'folhas' })}
          </span>
        </div>

        {onAddNewPage && (
          <button
            type="button"
            onClick={onAddNewPage}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2C221E] hover:bg-[#C86D51] text-white text-[11px] font-medium transition-all shadow-2xs cursor-pointer"
            title={pickLocale(lang, { en: 'Add new blank sheet', es: 'Añadir nueva hoja vacía', fr: 'Ajouter une feuille vierge', it: 'Aggiungi nuovo foglio vuoto', pt: 'Adicionar nova folha vazia' })}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.add}</span>
          </button>
        )}
      </div>

      {/* Lista de miniaturas con Drag & Drop */}
      <div className="flex flex-col items-center gap-4 overflow-y-auto flex-1 pr-1 pb-4 pt-1">
        {pages.map((page, idx) => {
          const isActive = idx === localActiveIndex;
          const isBeingDragged = draggedIndex === idx;
          const isTargeted = dragOverIndex === idx;
          const isFirst = idx === 0;
          const isLast = idx === pages.length - 1;

          return (
            <div
              key={`page-container-${idx}`}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, idx)}
              className="relative flex flex-col items-center w-[140px] transition-all"
            >
              {/* Indicador visual de inserción Arriba */}
              {isTargeted && dropPosition === 'before' && (
                <div className="absolute -top-2 left-0 right-0 h-1 bg-[#3B82F6] rounded-full z-20 shadow-sm animate-pulse flex items-center justify-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] -left-1 absolute" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] -right-1 absolute" />
                </div>
              )}

              {/* Tarjeta de miniatura de la Hoja */}
              <div
                draggable={true}
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragEnd={handleDragEnd}
                onMouseDown={() => handleCardClick(idx)}
                className={`
                  group relative w-full rounded-md cursor-pointer overflow-hidden
                  transition-all duration-150 shadow-sm hover:shadow-md
                  ${isBeingDragged ? 'opacity-25 scale-95 border-2 border-dashed border-[#3B82F6]' : ''}
                  ${isActive && !isBeingDragged
                    ? 'ring-2 ring-[#3B82F6] ring-offset-2 ring-offset-[#EFECE6] shadow-md'
                    : 'ring-1 ring-[#D0C8BC] hover:ring-[#C86D51]'
                  }
                `}
                style={{
                  aspectRatio: '8.5 / 11',
                  backgroundColor: themeStyle.sheetBg,
                }}
                title={`Hoja ${page.pageNumber} — Arrastra para mover o clic para enfocar`}
              >
                {/* Badge número de hoja (Top-Left) */}
                <div className="absolute top-1.5 left-1.5 z-10 flex items-center gap-1 bg-[#2C221E]/85 backdrop-blur-xs text-white px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shadow-xs">
                  <GripVertical className="w-2.5 h-2.5 text-[#C86D51] opacity-70 group-hover:opacity-100" />
                  <span>{page.pageNumber}</span>
                </div>

                {/* Contenido real renderizado en micro-tipografía */}
                <div
                  className="w-full h-full flex flex-col overflow-hidden select-none pointer-events-none pt-6 px-2.5 pb-2 gap-[3px]"
                  style={{
                    fontSize: '5.2px',
                    lineHeight: '7.2px',
                    color: isDarkPaper ? 'rgba(255,255,255,0.80)' : '#2C221E',
                    fontFamily: 'serif',
                  }}
                >
                  {page.blocks.map((pb, bIdx) => {
                    if (pb.block.type === 'pageBreak') return null;

                    const alignClass =
                      pb.block.align === 'center'
                        ? 'text-center'
                        : pb.block.align === 'right'
                        ? 'text-right'
                        : pb.block.align === 'justify'
                        ? 'text-justify'
                        : 'text-left';

                    if (pb.block.type === 'heading1') {
                      return (
                        <div
                          key={bIdx}
                          className={`font-bold text-[7px] leading-[9px] text-[#C86D51] truncate ${alignClass}`}
                        >
                          {pb.text || pickLocale(lang, { en: 'Heading 1', es: 'Encabezado 1', fr: 'Titre 1', it: 'Titolo 1', pt: 'Título 1' })}
                        </div>
                      );
                    }

                    if (pb.block.type === 'heading2') {
                      return (
                        <div
                          key={bIdx}
                          className={`font-bold text-[6.2px] leading-[8px] opacity-90 truncate ${alignClass}`}
                        >
                          {pb.text || pickLocale(lang, { en: 'Heading 2', es: 'Encabezado 2', fr: 'Titre 2', it: 'Titolo 2', pt: 'Título 2' })}
                        </div>
                      );
                    }

                    if (pb.block.type === 'quote') {
                      return (
                        <div
                          key={bIdx}
                          className={`border-l-[1.5px] border-[#C86D51] pl-1 my-0.5 italic opacity-85 break-words line-clamp-3 ${alignClass}`}
                          style={{
                            color: isDarkPaper ? 'rgba(200,109,81,0.95)' : '#A34E35',
                          }}
                        >
                          {pb.text || pickLocale(lang, { en: 'Quote...', es: 'Cita...', fr: 'Citation...', it: 'Citazione...', pt: 'Citação...' })}
                        </div>
                      );
                    }

                    if (pb.block.type === 'bulletList') {
                      return (
                        <div key={bIdx} className="flex items-start gap-0.5 pl-0.5">
                          <span className="text-[#C86D51] text-[5px] leading-[7px]">•</span>
                          <span className="flex-1 break-words line-clamp-2">{pb.text}</span>
                        </div>
                      );
                    }

                    if (pb.block.type === 'numberedList') {
                      return (
                        <div key={bIdx} className="flex items-start gap-0.5 pl-0.5">
                          <span className="text-[#C86D51] text-[4.5px] leading-[7px]">1.</span>
                          <span className="flex-1 break-words line-clamp-2">{pb.text}</span>
                        </div>
                      );
                    }

                    return (
                      <div key={bIdx} className={`break-words line-clamp-3 ${alignClass}`}>
                        {pb.text || '\u00A0'}
                      </div>
                    );
                  })}
                </div>

                {/* Acciones flotantes en Hover (Top-Right): Mover a posición, Subir, Bajar, Eliminar */}
                <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-[#2C221E]/90 backdrop-blur-xs p-0.5 rounded shadow-sm z-10">
                  {pages.length > 1 && onPageReorder && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMovingPageIndex(movingPageIndex === idx ? null : idx);
                      }}
                      className={`p-1 rounded text-white transition-colors cursor-pointer ${
                        movingPageIndex === idx ? 'bg-[#C86D51]' : 'hover:bg-white/20'
                      }`}
                      title={pickLocale(lang, { en: 'Move to position...', es: 'Mover a otra posición...', fr: 'Déplacer vers...', it: 'Sposta in posizione...', pt: 'Mover para posição...' })}
                    >
                      <Move className="w-2.5 h-2.5" />
                    </button>
                  )}

                  {onPageMove && (
                    <>
                      <button
                        type="button"
                        disabled={isFirst}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPageMove(idx, 'up');
                        }}
                        className={`p-1 rounded text-white transition-colors ${
                          isFirst ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/20 cursor-pointer'
                        }`}
                        title={pickLocale(lang, { en: 'Move sheet up', es: 'Mover hoja hacia arriba', fr: 'Monter la feuille', it: 'Sposta foglio su', pt: 'Mover folha para cima' })}
                      >
                        <ArrowUp className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isLast}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPageMove(idx, 'down');
                        }}
                        className={`p-1 rounded text-white transition-colors ${
                          isLast ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/20 cursor-pointer'
                        }`}
                        title={pickLocale(lang, { en: 'Move sheet down', es: 'Mover hoja hacia abajo', fr: 'Descendre la feuille', it: 'Sposta foglio giù', pt: 'Mover folha para baixo' })}
                      >
                        <ArrowDown className="w-2.5 h-2.5" />
                      </button>
                    </>
                  )}

                  {onPageDelete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPageDelete(idx);
                      }}
                      className="p-1 rounded text-red-300 hover:text-red-100 hover:bg-red-500/50 transition-colors cursor-pointer"
                      title={pickLocale(lang, { en: 'Delete sheet', es: 'Eliminar hoja', fr: 'Supprimer la feuille', it: 'Elimina foglio', pt: 'Excluir folha' })}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Selector emergente para "Mover a posición..." */}
              {movingPageIndex === idx && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-8 bg-[#FFFDFA] border border-[#E0DACF] rounded-xl shadow-2xl p-2 z-30 flex flex-col gap-1 min-w-[130px] animate-in zoom-in-95 duration-100"
                >
                  <span className="text-[9px] font-bold text-[#6E635B] uppercase tracking-wider px-1">
                    {pickLocale(lang, { en: 'Move to position:', es: 'Mover a posición:', fr: 'Déplacer vers :', it: 'Sposta in posizione:', pt: 'Mover para posição:' })}
                  </span>
                  <div className="max-h-36 overflow-y-auto flex flex-col gap-0.5">
                    {pages.map((_, targetPIdx) => {
                      if (targetPIdx === idx) return null;
                      return (
                        <button
                          key={`target-pos-${targetPIdx}`}
                          type="button"
                          onClick={() => {
                            if (onPageReorder) onPageReorder(idx, targetPIdx);
                            setMovingPageIndex(null);
                          }}
                          className="text-[11px] px-2 py-1 rounded-lg text-left text-[#2C221E] hover:bg-[#F7F4EE] hover:text-[#C86D51] font-mono transition-colors cursor-pointer"
                        >
                          {pickLocale(lang, { en: 'Page', es: 'Página', fr: 'Page', it: 'Pagina', pt: 'Página' })} {targetPIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Indicador visual de inserción Abajo */}
              {isTargeted && dropPosition === 'after' && (
                <div className="absolute -bottom-2 left-0 right-0 h-1 bg-[#3B82F6] rounded-full z-20 shadow-sm animate-pulse flex items-center justify-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] -left-1 absolute" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] -right-1 absolute" />
                </div>
              )}

              {/* Pie de la tarjeta: Título limpio de la Página */}
              <div className="flex items-center justify-center w-full mt-1.5 px-1">
                <span
                  className={`text-[11px] font-medium transition-colors ${
                    isActive ? 'text-[#3B82F6] font-bold' : 'text-[#6E635B]'
                  }`}
                >
                  {pickLocale(lang, { en: 'Page', es: 'Página', fr: 'Page', it: 'Pagina', pt: 'Página' })} {page.pageNumber}
                </span>
              </div>
            </div>
          );
        })}

        {/* Botón grande para añadir nueva hoja */}
        {onAddNewPage && (
          <button
            type="button"
            onClick={onAddNewPage}
            className="w-[140px] py-2.5 border border-dashed border-[#CDC4B5] hover:border-[#C86D51] rounded-md text-xs text-[#5C5048] hover:text-[#C86D51] hover:bg-[#FFFDFA] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs font-semibold mt-1"
            title={pickLocale(lang, { en: 'Add a clean new sheet', es: 'Añadir una nueva hoja limpia', fr: 'Ajouter une nouvelle feuille vierge', it: 'Aggiungi un nuovo foglio vuoto', pt: 'Adicionar uma nova folha em branco' })}
          >
            <Plus className="w-4 h-4 text-[#C86D51]" />
            <span>{pickLocale(lang, { en: 'New Sheet', es: 'Nueva Hoja', fr: 'Nouvelle feuille', it: 'Nuovo foglio', pt: 'Nova folha' })}</span>
          </button>
        )}
      </div>
    </div>
  );
};
