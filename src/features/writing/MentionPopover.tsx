import React, { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Entity } from '../../types';
import { EntityMiniCard } from '../../components/EntityMiniCard';

export interface MentionPopoverState {
  entity: Entity;
  /** coordenadas absolutas (viewport) donde anclar el popover */
  x: number;
  y: number;
}

interface MentionPopoverProps {
  /** entidad mostrada, o null si no hay popover activo */
  entity: Entity | null;
  x: number;
  y: number;
  /** callback para abrir la modal de ficha completa */
  onOpenModal?: (entity: Entity) => void;
  /** callback para ir al codex (opcional; el popover puede no tener botones) */
  onOpenCodex?: (entity: Entity) => void;
  onClose?: () => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export const MentionPopover: React.FC<MentionPopoverProps> = ({
  entity,
  x,
  y,
  onOpenModal,
  onOpenCodex,
  onClose,
  containerRef,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  // Cerrar al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!entity) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose?.();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [entity, onClose]);

  // Realizar el posicionamiento real dentro del contenedor.
  useLayoutEffect(() => {
    if (!entity || !ref.current) return;
    const el = ref.current;
    const w = el.offsetWidth;
    const h = el.offsetHeight;

    const container = containerRef?.current;
    const containerRect = container ? container.getBoundingClientRect() : { left: 0, top: 0 };

    let left = x - containerRect.left + 12;
    let top = y - containerRect.top - h - 12;

    // Anticipo colisiones: si se sale por la derecha o abajo, mover.
    const maxLeft = (container?.clientWidth ?? 300) - w - 8;
    if (left + w > (container?.clientWidth ?? 1200)) left = Math.max(8, maxLeft);
    if (top < 8) top = y - containerRect.top + 16;

    setPos({ left, top });
  }, [entity, x, y, containerRef]);

  if (!entity) return null;

  return (
    <div
      ref={ref}
      className="fixed z-50 pointer-events-auto"
      style={{ left: pos.left + 4, top: pos.top + 4 }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <EntityMiniCard
        entity={entity}
        onClose={onClose}
        onOpenModal={
          onOpenModal
            ? (ent) => {
                onOpenModal(ent);
                onClose?.();
              }
            : undefined
        }
        onOpenCodex={
          onOpenCodex
            ? (ent) => {
                onOpenCodex(ent);
                onClose?.();
              }
            : undefined
        }
      />
    </div>
  );
};