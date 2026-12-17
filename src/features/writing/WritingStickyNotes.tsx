import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  WritingStickyNote,
  StickyNoteColor,
} from './useWritingStickyNotes';
import { Entity } from '../../types';
import {
  GripHorizontal,
  X,
  Minimize2,
  Maximize2,
  Image as ImageIcon,
  Palette,
  Trash2,
  Plus,
  AtSign,
} from 'lucide-react';
import { ImageViewerModal } from '../../components/ImageViewerModal';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface WritingStickyNotesProps {
  notes: WritingStickyNote[];
  isVisible: boolean;
  scrollY?: number;
  pageIndex?: number;
  sheetHeight?: number;
  totalPages?: number;
  entities?: Entity[];
  onSelectEntity?: (entity: Entity) => void;
  onUpdateNote: (id: string, updates: Partial<WritingStickyNote>) => void;
  onDeleteNote: (id: string) => void;
  onAddNote: () => void;
  onMoveToPage?: (id: string, targetPageIndex: number) => void;
}

export const COLOR_CONFIGS: Record<
  StickyNoteColor,
  {
    bg: string;
    border: string;
    header: string;
    text: string;
    mutedText: string;
    chipBg: string;
    dotColor: string;
    label: string;
  }
> = {
  yellow: {
    bg: 'bg-[#FEF9C3] dark:bg-[#322B14]',
    border: 'border-[#FDE047] dark:border-[#5C4F1A]',
    header: 'bg-[#FEF08A]/80 dark:bg-[#3D3418]',
    text: 'text-[#713F12] dark:text-[#FEF08A]',
    mutedText: 'text-[#854D0E]/80 dark:text-[#EAB308]/70',
    chipBg: 'bg-[#FEF08A] dark:bg-[#4E431F]',
    dotColor: '#EAB308',
    label: 'Amarillo Cálido',
  },
  mint: {
    bg: 'bg-[#D1FAE5] dark:bg-[#133226]',
    border: 'border-[#6EE7B7] dark:border-[#1E563F]',
    header: 'bg-[#A7F3D0]/80 dark:bg-[#184232]',
    text: 'text-[#065F46] dark:text-[#A7F3D0]',
    mutedText: 'text-[#047857]/80 dark:text-[#34D399]/70',
    chipBg: 'bg-[#A7F3D0] dark:bg-[#1E563F]',
    dotColor: '#10B981',
    label: 'Menta Fresca',
  },
  lavender: {
    bg: 'bg-[#EDE9FE] dark:bg-[#251D3A]',
    border: 'border-[#C4B5FD] dark:border-[#4B3770]',
    header: 'bg-[#DDD6FE]/80 dark:bg-[#332651]',
    text: 'text-[#5B21B6] dark:text-[#DDD6FE]',
    mutedText: 'text-[#6D28D9]/80 dark:text-[#A78BFA]/70',
    chipBg: 'bg-[#DDD6FE] dark:bg-[#433169]',
    dotColor: '#8B5CF6',
    label: 'Lavanda Mística',
  },
  rose: {
    bg: 'bg-[#FFE4E6] dark:bg-[#381622]',
    border: 'border-[#FDA4AF] dark:border-[#67253B]',
    header: 'bg-[#FECDD3]/80 dark:bg-[#451B2A]',
    text: 'text-[#9F1239] dark:text-[#FECDD3]',
    mutedText: 'text-[#BE123C]/80 dark:text-[#FB7185]/70',
    chipBg: 'bg-[#FECDD3] dark:bg-[#5C2136]',
    dotColor: '#F43F5E',
    label: 'Rosa Algodón',
  },
  terracotta: {
    bg: 'bg-[#FFEDD5] dark:bg-[#341F14]',
    border: 'border-[#FDBA74] dark:border-[#63361E]',
    header: 'bg-[#FED7AA]/80 dark:bg-[#442718]',
    text: 'text-[#9A3412] dark:text-[#FED7AA]',
    mutedText: 'text-[#C2410C]/80 dark:text-[#FB923C]/70',
    chipBg: 'bg-[#FED7AA] dark:bg-[#59321E]',
    dotColor: '#F97316',
    label: 'Terracota Arcilla',
  },
  slate: {
    bg: 'bg-[#F1F5F9] dark:bg-[#1E232B]',
    border: 'border-[#CBD5E1] dark:border-[#384152]',
    header: 'bg-[#E2E8F0]/80 dark:bg-[#262C36]',
    text: 'text-[#334155] dark:text-[#E2E8F0]',
    mutedText: 'text-[#475569]/80 dark:text-[#94A3B8]/70',
    chipBg: 'bg-[#E2E8F0] dark:bg-[#333C4B]',
    dotColor: '#64748B',
    label: 'Pizarra Neutra',
  },
};

export const WritingStickyNotes: React.FC<WritingStickyNotesProps> = ({
  notes,
  isVisible,
  scrollY,
  sheetHeight,
  totalPages,
  entities,
  onSelectEntity,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [activeZIndexId, setActiveZIndexId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const { t, lang } = useTranslation();

  if (!isVisible || notes.length === 0) return null;

  return (
    <>
      <div data-sticky-canvas="true" className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
        {notes
          .filter((note) => note.pageIndex !== undefined && note.pageIndex !== null)
          .map((note) => (
            <SingleStickyNote
              key={note.id}
              note={note}
              isActiveZ={activeZIndexId === note.id}
              scrollY={scrollY}
              sheetHeight={sheetHeight}
              totalPages={totalPages}
              entities={entities}
              onSelectEntity={onSelectEntity}
              onBringToFront={() => setActiveZIndexId(note.id)}
              onUpdate={(updates) => onUpdateNote(note.id, updates)}
              onDelete={() => onDeleteNote(note.id)}
              onPreviewImage={(url) => setPreviewImage(url)}
            />
          ))}
      </div>

      {/* Lightbox / Zoom Image Modal con rueda de mouse y paneo */}
      <ImageViewerModal
        isOpen={Boolean(previewImage)}
        src={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </>
  );
};

interface SingleStickyNoteProps {
  note: WritingStickyNote;
  isActiveZ: boolean;
  scrollY?: number;
  sheetHeight?: number;
  totalPages?: number;
  entities?: Entity[];
  onSelectEntity?: (entity: Entity) => void;
  onBringToFront: () => void;
  onUpdate: (updates: Partial<WritingStickyNote>) => void;
  onDelete: () => void;
  onPreviewImage: (url: string) => void;
}

const SingleStickyNote: React.FC<SingleStickyNoteProps> = ({
  note,
  isActiveZ,
  scrollY,
  sheetHeight,
  totalPages,
  entities,
  onSelectEntity,
  onBringToFront,
  onUpdate,
  onDelete,
  onPreviewImage,
}) => {
  const { t, lang } = useTranslation();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef<number | null>(null);
  const resizeRafRef = useRef<number | null>(null);

  // Detectar entidades mencionadas en note.content con @Nombre
  const mentionedEntities = useMemo(() => {
    if (!entities || !note.content) return [];
    const text = note.content;
    return entities.filter((ent) => {
      if (!ent.name) return false;
      const regex = new RegExp(`@${ent.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      return regex.test(text);
    });
  }, [entities, note.content]);

  const handleInsertMention = (entityName: string) => {
    const textToInsert = `@${entityName} `;
    onUpdate({ content: (note.content ? note.content.trimEnd() + ' ' : '') + textToInsert });
    setShowMentionPicker(false);
    setMentionSearch('');
  };

  const dragRef = useRef<{
    startX: number;
    startY: number;
    initX: number;
    initY: number;
    minX: number;
    maxX: number;
    maxY: number;
    sheetScreenTop: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Resize state
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    initW: number;
    initH: number;
    maxW: number;
    maxH: number;
  } | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  const colors = COLOR_CONFIGS[note.color] || COLOR_CONFIGS.yellow;

  // Limpieza de cualquier requestAnimationFrame pendiente al desmontar
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (resizeRafRef.current) cancelAnimationFrame(resizeRafRef.current);
    };
  }, []);

  // Clamping inicial (SOLO al montar, NUNCA durante drag ni en cada frame)
  useEffect(() => {
    const ws = document.querySelector('[data-writing-workspace]') as HTMLElement | null;
    const wsWidth = ws?.clientWidth || window.innerWidth;
    const currentW = note.isCollapsed ? 160 : (note.width || 270);
    const currentH = note.isCollapsed ? 40 : (note.height || 220);
    const sH = sheetHeight || 1056;

    const maxX = Math.max(12, wsWidth - currentW - 12);
    const maxY = Math.max(12, sH - currentH - 12);

    const updates: Partial<WritingStickyNote> = {};
    if (note.x < 12) updates.x = 12;
    else if (note.x > maxX && wsWidth > 500) updates.x = maxX;

    if (note.y < 12) updates.y = 12;
    else if (note.y > maxY) updates.y = maxY;

    if (Object.keys(updates).length > 0) {
      onUpdate(updates);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Calcular la posición vertical y horizontal en pantalla
  const getScreenCoordinates = () => {
    let sheetScreenTop = 0;
    const sheetEl = typeof document !== 'undefined' ? document.getElementById(`sheet-wrapper-${note.pageIndex ?? 0}`) : null;
    if (sheetEl) {
      const ws = document.querySelector('[data-writing-workspace]');
      const wsTop = ws ? ws.getBoundingClientRect().top : 0;
      sheetScreenTop = sheetEl.getBoundingClientRect().top - wsTop;
    } else {
      const sH = sheetHeight || 1056;
      sheetScreenTop = 140 + (note.pageIndex ?? 0) * (sH + 32) - (scrollY || 0);
    }
    return {
      screenX: note.x,
      screenY: sheetScreenTop + note.y,
    };
  };

  const { screenX, screenY } = getScreenCoordinates();

  // Handle Dragging using PointerEvents (ultrafluido, cero lag)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, textarea, select, [data-resize-handle]')) return;

    e.preventDefault();
    onBringToFront();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const ws = document.querySelector('[data-writing-workspace]') as HTMLElement | null;
    const wsWidth = ws?.clientWidth || window.innerWidth;
    const wsTop = ws ? ws.getBoundingClientRect().top : 0;

    const sheetEl = document.getElementById(`sheet-wrapper-${note.pageIndex ?? 0}`);
    const sheetRect = sheetEl?.getBoundingClientRect();
    const sH = sheetHeight || sheetRect?.height || 1056;
    const sheetScreenTop = sheetRect ? (sheetRect.top - wsTop) : (140 + (note.pageIndex ?? 0) * (sH + 32) - (scrollY || 0));

    const cardWidth = cardRef.current?.offsetWidth || (note.isCollapsed ? 160 : (note.width || 270));
    const cardHeight = cardRef.current?.offsetHeight || (note.isCollapsed ? 40 : (note.height || 220));

    const minX = 12;
    const maxX = Math.max(12, wsWidth - cardWidth - 12);
    const maxY = Math.max(12, sH - cardHeight - 12);

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: note.x,
      initY: note.y,
      minX,
      maxX,
      maxY,
      sheetScreenTop,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    const newX = Math.max(dragRef.current.minX, Math.min(dragRef.current.maxX, dragRef.current.initX + dx));
    const newY = Math.max(12, Math.min(dragRef.current.maxY, dragRef.current.initY + dy));

    // Actualización GPU directa en el DOM para 60-120 FPS sin reflow ni lag
    if (cardRef.current) {
      const renderY = dragRef.current.sheetScreenTop + newY;
      cardRef.current.style.transform = `translate3d(${newX}px, ${renderY}px, 0)`;
    }

    // Persistencia suave en el estado sin saturar React
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      onUpdate({ x: newX, y: newY });
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    if (dragRef.current) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const newX = Math.max(dragRef.current.minX, Math.min(dragRef.current.maxX, dragRef.current.initX + dx));
      const newY = Math.max(12, Math.min(dragRef.current.maxY, dragRef.current.initY + dy));
      onUpdate({ x: newX, y: newY });
    }
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  // Handle Resizing using PointerEvents (ultrafluido)
  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    onBringToFront();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const ws = document.querySelector('[data-writing-workspace]') as HTMLElement | null;
    const wsWidth = ws?.clientWidth || window.innerWidth;
    const sH = sheetHeight || 1056;

    const maxAllowedWidth = Math.max(200, Math.min(850, wsWidth - note.x - 12));
    const maxAllowedHeight = Math.max(150, Math.min(750, sH - note.y - 12));

    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initW: note.width || 270,
      initH: note.height || 220,
      maxW: maxAllowedWidth,
      maxH: maxAllowedHeight,
    };
    setIsResizing(true);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current || !isResizing) return;
    const dw = e.clientX - resizeRef.current.startX;
    const dh = e.clientY - resizeRef.current.startY;

    const newW = Math.max(200, Math.min(resizeRef.current.maxW, resizeRef.current.initW + dw));
    const newH = Math.max(150, Math.min(resizeRef.current.maxH, resizeRef.current.initH + dh));

    if (cardRef.current) {
      cardRef.current.style.width = `${newW}px`;
      cardRef.current.style.height = `${newH}px`;
    }

    if (resizeRafRef.current) cancelAnimationFrame(resizeRafRef.current);
    resizeRafRef.current = requestAnimationFrame(() => {
      onUpdate({ width: newW, height: newH });
    });
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isResizing) return;
    setIsResizing(false);
    if (resizeRafRef.current) cancelAnimationFrame(resizeRafRef.current);

    if (resizeRef.current) {
      const dw = e.clientX - resizeRef.current.startX;
      const dh = e.clientY - resizeRef.current.startY;
      const newW = Math.max(200, Math.min(resizeRef.current.maxW, resizeRef.current.initW + dw));
      const newH = Math.max(150, Math.min(resizeRef.current.maxH, resizeRef.current.initH + dh));
      onUpdate({ width: newW, height: newH });
    }
    resizeRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  // Handle Image Upload via File Picker
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido (PNG, JPG, WebP, etc.).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdate({ image: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Handle Image Paste via Ctrl+V anywhere inside the note
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              onUpdate({ image: reader.result });
            }
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
  };

  // Collapsed View (Cute Floating Pill/Badge)
  if (note.isCollapsed) {
    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`Nota adhesiva plegada: ${note.title || 'Nota'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={onBringToFront}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onUpdate({ isCollapsed: false });
          }
        }}
        onDoubleClick={() => onUpdate({ isCollapsed: false })}
        style={{
          transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
          willChange: 'transform',
          zIndex: isActiveZ ? 25 : 15,
        }}
        className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-2 px-3 py-1.5 rounded-full shadow-lg border cursor-grab select-none transition-shadow ${colors.bg} ${colors.border} ${isDragging ? 'cursor-grabbing ring-2 ring-[#C86D51]' : 'hover:shadow-xl'
          }`}
      >
        <GripHorizontal className={`w-3.5 h-3.5 ${colors.mutedText}`} />
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: colors.dotColor }}
        />
        {note.image && (
          <img
            src={note.image}
            alt="Thumbnail"
            className="w-4 h-4 rounded-full object-cover border border-black/10 shrink-0"
          />
        )}
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md shrink-0 uppercase tracking-wider ${colors.chipBg} ${colors.text}`}>
          H#{(note.pageIndex ?? 0) + 1}
        </span>
        <span className={`text-xs font-semibold truncate max-w-[120px] ${colors.text}`}>
          {note.title || pickLocale(lang, { en: 'Note', es: 'Nota', fr: 'Note', it: 'Nota', pt: 'Nota' })}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onUpdate({ isCollapsed: false });
          }}
          className={`p-0.5 rounded-md hover:bg-black/10 transition-colors cursor-pointer ${colors.mutedText} hover:${colors.text}`}
          title={pickLocale(lang, { en: 'Expand note', es: 'Desplegar nota', fr: 'Déplier la note', it: 'Espandi nota', pt: 'Expandir nota' })}
          aria-label={pickLocale(lang, { en: 'Expand note', es: 'Desplegar nota', fr: 'Déplier la note', it: 'Espandi nota', pt: 'Expandir nota' })}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Expanded View
  return (
    <div
      ref={cardRef}
      onPointerDown={() => {
        // Bring to front on click anywhere
        onBringToFront();
      }}
      onPaste={handlePaste}
      style={{
        transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
        willChange: 'transform',
        width: Math.max(286, note.width || 292),
        height: note.height ? `${note.height}px` : undefined,
        minHeight: 150,
        zIndex: isActiveZ ? 25 : 15,
      }}
      className={`pointer-events-auto absolute top-0 left-0 rounded-2xl shadow-xl border flex flex-col overflow-hidden transition-shadow duration-150 backdrop-blur-xs select-none ${colors.bg} ${colors.border} ${isDragging || isResizing ? 'ring-2 ring-[#C86D51] shadow-2xl' : 'hover:shadow-2xl'
        }`}
    >
      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Header / Drag Bar */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`flex items-center justify-between gap-2 px-2.5 py-2 cursor-grab select-none border-b border-black/5 dark:border-white/5 shrink-0 ${colors.header} ${isDragging ? 'cursor-grabbing' : ''
          }`}
      >
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <GripHorizontal className={`w-4 h-4 shrink-0 ml-0.5 ${colors.mutedText}`} />
          <input
            type="text"
            value={note.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            placeholder={pickLocale(lang, { en: 'Title...', es: 'Título...', fr: 'Titre...', it: 'Titolo...', pt: 'Título...' })}
            className={`w-full min-w-[48px] bg-transparent text-xs font-bold focus:outline-hidden placeholder:opacity-50 truncate ${colors.text}`}
          />
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Page indicator or selector */}
          <select
            value={note.pageIndex !== undefined && note.pageIndex !== null ? note.pageIndex : 'unassigned'}
            onChange={(e) => {
              const val = e.target.value;
              const pIdx = val === 'unassigned' ? undefined : parseInt(val, 10);
              onUpdate({ pageIndex: pIdx });
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className={`text-[10px] font-bold rounded-lg px-1.5 py-0.5 border border-black/10 dark:border-white/10 cursor-pointer focus:outline-hidden ${colors.chipBg} ${colors.text}`}
            title={pickLocale(lang, { en: 'Move note to another sheet or Unassigned', es: 'Mover nota a otra hoja o guardarla en Sin Asignar', fr: 'Déplacer vers une autre feuille ou Non assigné', it: 'Sposta in un altro foglio o Non assegnato', pt: 'Mover nota para outra folha ou Não atribuído' })}
          >
            {Array.from({ length: totalPages || 1 }).map((_, idx) => (
              <option key={idx} value={idx} className="bg-white dark:bg-[#211D1A] text-black dark:text-white">
                {`${t.sheetLabel} #${idx + 1}`}
              </option>
            ))}
            <option value="unassigned" className="bg-white dark:bg-[#211D1A] text-black dark:text-white">
              📦 {pickLocale(lang, { en: 'Unassigned', es: 'Sin asignar', fr: 'Non assigné', it: 'Non assegnato', pt: 'Não atribuído' })}
            </option>
          </select>

          {/* Color palette toggle */}
          <div className="relative">
            <button
              onClick={() => {
                setShowColorPicker(!showColorPicker);
                setShowMentionPicker(false);
              }}
              className={`p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer ${colors.mutedText} hover:${colors.text}`}
              title={pickLocale(lang, { en: 'Change note color', es: 'Cambiar color de nota', fr: 'Changer la couleur', it: 'Cambia colore nota', pt: 'Alterar cor da nota' })}
              aria-label={pickLocale(lang, { en: 'Change note color', es: 'Cambiar color de nota', fr: 'Changer la couleur', it: 'Cambia colore nota', pt: 'Alterar cor da nota' })}
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            {showColorPicker && (
              <div className="absolute right-0 top-full mt-1.5 p-1.5 bg-white dark:bg-[#211D1A] border border-[#CBD5E1] dark:border-[#3D352F] rounded-xl shadow-xl flex items-center gap-1 z-50">
                {(Object.keys(COLOR_CONFIGS) as StickyNoteColor[]).map((cKey) => {
                  const cfg = COLOR_CONFIGS[cKey];
                  return (
                    <button
                      key={cKey}
                      onClick={() => {
                        onUpdate({ color: cKey });
                        setShowColorPicker(false);
                      }}
                      className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-115 cursor-pointer ${note.color === cKey ? 'border-[#C86D51] scale-110' : 'border-transparent'
                        }`}
                      style={{ backgroundColor: cfg.dotColor }}
                      title={cfg.label}
                      aria-label={cfg.label}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Mention Entity Toggle */}
          <div className="relative">
            <button
              onClick={() => {
                setShowMentionPicker(!showMentionPicker);
                setShowColorPicker(false);
                setMentionSearch('');
              }}
              className={`p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer ${colors.mutedText} hover:${colors.text}`}
              title={pickLocale(lang, { en: 'Mention entity (@)...', es: 'Mencionar entidad (@)...', fr: 'Mentionner une entité (@)...', it: 'Menziona entità (@)...', pt: 'Mencionar entidade (@)...' })}
              aria-label={pickLocale(lang, { en: 'Mention entity', es: 'Mencionar entidad', fr: 'Mentionner une entité', it: 'Menziona entità', pt: 'Mencionar entidade' })}
            >
              <AtSign className="w-3.5 h-3.5" />
            </button>

            {showMentionPicker && (
              <div
                className="absolute right-0 top-full mt-1.5 w-48 p-2 bg-white dark:bg-[#211D1A] border border-[#CBD5E1] dark:border-[#3D352F] rounded-xl shadow-xl flex flex-col gap-1.5 z-50 text-left"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="text-[10px] font-bold text-[#6E635B] dark:text-[#A89E92] uppercase tracking-wider flex items-center justify-between">
                  <span>{pickLocale(lang, { en: 'Mention Entity', es: 'Mencionar Entidad', fr: 'Mentionner une entité', it: 'Menziona Entità', pt: 'Mencionar Entidade' })}</span>
                  <button
                    onClick={() => setShowMentionPicker(false)}
                    className="p-0.5 hover:bg-black/10 dark:hover:bg-white/10 rounded cursor-pointer text-[#8A7C72]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={mentionSearch}
                  onChange={(e) => setMentionSearch(e.target.value)}
                  placeholder={t.searchEntityPlaceholder}
                  className="w-full text-xs px-2 py-1 rounded-md border border-[#E0DACF] dark:border-[#3D352F] bg-[#F7F4EE] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#EDE8E1] focus:outline-hidden"
                />
                <div className="max-h-32 overflow-y-auto flex flex-col gap-0.5">
                  {(entities || [])
                    .filter(
                      (e) =>
                        !mentionSearch ||
                        e.name.toLowerCase().includes(mentionSearch.toLowerCase())
                    )
                    .slice(0, 8)
                    .map((ent) => (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => handleInsertMention(ent.name)}
                        className="flex items-center gap-1.5 p-1 rounded-md hover:bg-[#F5EBE6] dark:hover:bg-[#322A24] text-xs text-[#2C221E] dark:text-[#EDE8E1] transition-colors cursor-pointer text-left truncate"
                      >
                        {ent.avatar ? (
                          <img src={ent.avatar} alt="" className="w-4 h-4 rounded-sm object-cover shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-sm bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-[9px] shrink-0">
                            {ent.name[0]}
                          </span>
                        )}
                        <span className="truncate flex-1 font-medium">{ent.name}</span>
                      </button>
                    ))}
                  {(entities || []).length === 0 && (
                    <span className="text-[10px] text-[#9E9287] italic p-1">{pickLocale(lang, { en: 'No entities available', es: 'No hay entidades disponibles', fr: 'Aucune entité disponible', it: 'Nessuna entità disponibile', pt: 'Nenhuma entidade disponível' })}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Add/Upload Image */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className={`p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer ${colors.mutedText} hover:${colors.text}`}
            title={pickLocale(lang, { en: 'Attach reference image (or press Ctrl+V)', es: 'Adjuntar imagen de referencia (o pulsa Ctrl+V)', fr: 'Joindre une image (ou Ctrl+V)', it: 'Allega immagine (o Ctrl+V)', pt: 'Anexar imagem (ou Ctrl+V)' })}
            aria-label={pickLocale(lang, { en: 'Attach reference image', es: 'Adjuntar imagen de referencia', fr: 'Joindre une image', it: 'Allega immagine', pt: 'Anexar imagem' })}
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>

          {/* Collapse */}
          <button
            onClick={() => onUpdate({ isCollapsed: true })}
            className={`p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer ${colors.mutedText} hover:${colors.text}`}
            title={pickLocale(lang, { en: 'Collapse sticky note', es: 'Plegar nota adhesiva', fr: 'Replier la note', it: 'Comprimi nota', pt: 'Recolher nota' })}
            aria-label={pickLocale(lang, { en: 'Collapse sticky note', es: 'Plegar nota adhesiva', fr: 'Replier la note', it: 'Comprimi nota', pt: 'Recolher nota' })}
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>

          {/* Delete */}
          <button
            onClick={onDelete}
            className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
            title={t.delete}
            aria-label={t.delete}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body Content - Fills available height */}
      <div className="p-3 flex flex-col gap-2 flex-1 min-h-0 overflow-hidden relative">
        {/* Attached Image with quick delete & preview */}
        {note.image && (
          <div className="relative group rounded-xl overflow-hidden border border-black/10 dark:border-white/10 max-h-44 shrink-0 bg-black/5 dark:bg-black/30">
            <img
              src={note.image}
              alt="Referencia"
              onClick={() => onPreviewImage(note.image!)}
              className="w-full h-auto max-h-44 object-cover cursor-zoom-in hover:opacity-95 transition-opacity"
            />
            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate({ image: undefined });
                }}
                className="p-1 bg-black/70 hover:bg-black text-white rounded-lg shadow-md transition-colors cursor-pointer"
                title={pickLocale(lang, { en: 'Remove image', es: 'Quitar imagen', fr: 'Retirer l’image', it: 'Rimuovi immagine', pt: 'Remover imagem' })}
                aria-label={pickLocale(lang, { en: 'Remove image', es: 'Quitar imagen', fr: 'Retirer l’image', it: 'Rimuovi immagine', pt: 'Remover imagem' })}
              >
                <Trash2 className="w-3 h-3 text-rose-400" />
              </button>
            </div>
          </div>
        )}

        {/* Text Note Area - Flexes smoothly with card resizing */}
        <textarea
          value={note.content}
          onChange={(e) => onUpdate({ content: e.target.value })}
          placeholder={t.stickyNotePlaceholder}
          className={`w-full flex-1 min-h-[50px] bg-transparent text-xs leading-relaxed resize-none focus:outline-hidden placeholder:opacity-40 font-sans select-text ${colors.text}`}
        />

        {/* Mention Chips inside Note - Click to open Quick View */}
        {mentionedEntities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-black/5 dark:border-white/5 shrink-0">
            {mentionedEntities.map((ent) => (
              <button
                key={ent.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEntity?.(ent);
                }}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-black/5 dark:bg-white/10 hover:bg-[#C86D51]/20 hover:text-[#C86D51] transition-colors cursor-pointer border border-black/10 dark:border-white/10"
                title={`${pickLocale(lang, { en: 'Quick view', es: 'Ver ficha rápida de', fr: 'Aperçu rapide :', it: 'Vista rapida:', pt: 'Visualização rápida:' })} ${ent.name}`}
              >
                <AtSign className="w-2.5 h-2.5 text-[#C86D51]" />
                <span className="truncate max-w-[110px]">{ent.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Footer Note Hint & Resize Handle */}
        <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/5 dark:border-white/5 opacity-60 shrink-0 pr-5">
          <span>{t.dragHeaderToMove}</span>
          <span>{t.ctrlVPasteImage}</span>
        </div>

        {/* Card Interactive Resize Handle */}
        <div
          data-resize-handle="true"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          className={`absolute bottom-0 right-0 w-6 h-6 cursor-se-resize flex items-center justify-center transition-all z-20 touch-none select-none ${colors.mutedText} hover:${colors.text} ${
            isResizing ? 'scale-125 text-[#C86D51]' : 'opacity-70 hover:opacity-100'
          }`}
          title={pickLocale(lang, { en: 'Drag to resize note', es: 'Arrastra para redimensionar el tamaño de la nota', fr: 'Glisser pour redimensionner', it: 'Trascina per ridimensionare', pt: 'Arraste para redimensionar a nota' })}
          aria-label={pickLocale(lang, { en: 'Resize sticky note', es: 'Redimensionar nota adhesiva', fr: 'Redimensionner la note', it: 'Ridimensiona nota', pt: 'Redimensionar nota' })}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <circle cx="8" cy="8" r="1.3" />
            <circle cx="8" cy="4" r="1.3" />
            <circle cx="4" cy="8" r="1.3" />
          </svg>
        </div>
      </div>
    </div>
  );
};

