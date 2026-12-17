import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Move } from 'lucide-react';
import { useTranslation, pickLocale } from '../i18n/translations';

interface ImageViewerModalProps {
  src: string | null;
  alt?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ImageViewerModal: React.FC<ImageViewerModalProps> = ({
  src,
  alt,
  isOpen,
  onClose,
}) => {
  const { t, lang } = useTranslation();
  const resolvedAlt = alt || pickLocale(lang, { en: 'Image preview', es: 'Vista previa de imagen', fr: 'Aperçu de l’image', it: 'Anteprima immagine', pt: 'Visualização de imagem' });
  const [scale, setScale] = useState<number>(1.0);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const dragStartRef = useRef<{ startX: number; startY: number; initX: number; initY: number } | null>(null);

  // Reset al abrir o cambiar de imagen
  useEffect(() => {
    if (isOpen) {
      setScale(1.0);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, src]);

  // Cerrar con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Manejar Zoom con la rueda del ratón (Wheel)
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const zoomStep = 0.18;
    const factor = e.deltaY < 0 ? 1 + zoomStep : 1 - zoomStep;

    setScale((prevScale) => {
      const nextScale = Math.min(Math.max(0.5, prevScale * factor), 5.0);
      // Si volvemos a escala normal o menor, centramos
      if (nextScale <= 1.0) {
        setPosition({ x: 0, y: 0 });
      }
      return Number(nextScale.toFixed(2));
    });
  }, []);

  // Doble clic para alternar zoom rápido entre 1.0x y 2.2x
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scale > 1.05) {
      setScale(1.0);
      setPosition({ x: 0, y: 0 });
    } else {
      setScale(2.2);
    }
  };

  // Paneo (arrastre de la imagen cuando tiene zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1.0) return; // Solo arrastrar si hay zoom
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: position.x,
      initY: position.y,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    setPosition({
      x: dragStartRef.current.initX + dx,
      y: dragStartRef.current.initY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setIsPanning(false);
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  const handleReset = () => {
    setScale(1.0);
    setPosition({ x: 0, y: 0 });
  };

  const handleZoomIn = () => setScale((s) => Math.min(5.0, Number((s + 0.3).toFixed(2))));
  const handleZoomOut = () => {
    setScale((s) => {
      const next = Math.max(0.5, Number((s - 0.3).toFixed(2)));
      if (next <= 1.0) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  if (!isOpen || !src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex flex-col items-center justify-between p-4 select-none animate-in fade-in duration-150 overflow-hidden"
      onClick={onClose}
    >
      {/* Barra superior de acciones */}
      <div
        className="w-full max-w-5xl flex items-center justify-between text-white/90 z-20 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-xs bg-black/40 backdrop-blur-xs px-3 py-1.5 rounded-full border border-white/10">
          <Move className="w-3.5 h-3.5 text-[#C86D51]" />
          <span>{pickLocale(lang, { en: 'Scroll mouse wheel to zoom • Drag to pan', es: 'Gira la rueda del ratón para hacer zoom • Arrastra para explorar', fr: 'Molette pour zoomer • Glisser pour explorer', it: 'Scorri la rotella per lo zoom • Trascina per esplorare', pt: 'Use a roda do mouse para zoom • Arraste para explorar' })}</span>
        </div>

        <button
          onClick={onClose}
          className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
          title={`${t.close} (Esc)`}
          aria-label={t.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Área interactiva de la imagen (escucha rueda y drag) */}
      <div
        className="w-full flex-1 flex items-center justify-center overflow-hidden cursor-default relative my-2"
        onWheel={handleWheel}
        onClick={(e) => {
          // Si hace clic en el fondo oscuro, cierra
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
            transformOrigin: 'center center',
            transition: isPanning ? 'none' : 'transform 0.15s ease-out',
            cursor: scale > 1.0 ? (isPanning ? 'grabbing' : 'grab') : 'zoom-in',
          }}
          className="relative max-w-[85vw] max-h-[75vh] flex items-center justify-center touch-none select-none"
        >
          <img
            src={src}
            alt={resolvedAlt}
            draggable={false}
            className="max-h-[75vh] max-w-[85vw] rounded-2xl shadow-2xl object-contain border border-white/15 pointer-events-none"
          />
        </div>
      </div>

      {/* Barra flotante de controles de zoom */}
      <div
        className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/15 text-white shadow-2xl z-20 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleZoomOut}
          disabled={scale <= 0.5}
          className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          title={pickLocale(lang, { en: 'Zoom out', es: 'Alejar zoom', fr: 'Zoom arrière', it: 'Riduci zoom', pt: 'Reduzir zoom' })}
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <button
          onClick={handleReset}
          className="px-2.5 py-1 rounded-xl hover:bg-white/15 transition-colors cursor-pointer font-mono font-bold text-xs min-w-[58px] text-center"
          title={pickLocale(lang, { en: 'Click to reset zoom to 100%', es: 'Clic para reiniciar zoom a 100%', fr: 'Cliquer pour réinitialiser à 100 %', it: 'Clicca per reimpostare al 100%', pt: 'Clique para redefinir o zoom para 100%' })}
        >
          {Math.round(scale * 100)}%
        </button>

        <button
          onClick={handleZoomIn}
          disabled={scale >= 5.0}
          className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          title={pickLocale(lang, { en: 'Zoom in', es: 'Acercar zoom', fr: 'Zoom avant', it: 'Ingrandisci zoom', pt: 'Aumentar zoom' })}
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-white/20 mx-1"></div>

        <button
          onClick={handleReset}
          className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer text-white/80 hover:text-white"
          title={pickLocale(lang, { en: 'Reset position and size', es: 'Restablecer posición y tamaño', fr: 'Réinitialiser la position et la taille', it: 'Reimposta posizione e dimensione', pt: 'Redefinir posição e tamanho' })}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

