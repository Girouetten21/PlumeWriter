import { Fragment, useEffect, useRef } from 'react';
import { Entity, EntityType } from '../types';
import { useTranslation } from '../i18n/translations';

export interface MentionGroup {
  type: EntityType;
  label: string; // "Characters", "Locations", "Artifacts", "Factions", "Magic Systems", o "Keywords" etc.
  entities: Entity[];
  icon: React.ReactNode; // JSX del ícono lucide
}

interface MentionMenuProps {
  groups: MentionGroup[]; // ya agrupados y filtrados por el padre por query
  query: string; // texto tras la "@"
  activeIndex: number; // índice del item activo (teclado), el padre lo controla
  x: number; // coordenadas para posicionar (top/left) - opcional
  y: number;
  onSelect: (entity: Entity) => void; // elige una entidad
  onCreateEntity?: (name: string, type: EntityType) => void; // crea una entidad al vuelo
  onHighlightChange?: (index: number) => void; // cuando el arrow-sincronizamos
}

export default function MentionMenu({
  groups,
  query,
  activeIndex,
  x,
  y,
  onSelect,
  onCreateEntity,
  onHighlightChange,
}: MentionMenuProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  // Auto-scroll la fila activa dentro del contenedor scrolleable.
  useEffect(() => {
    if (activeIndex < 0) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const allEmpty = groups.every((g) => g.entities.length === 0);
  const cleanQuery = query.trim();

  return (
    <div
      data-mention-menu="true"
      className="fixed z-50 w-[260px] rounded-xl border border-[#E8E2D5] bg-[#FFFDFA] shadow-xl shadow-[#2C221E]/15 overflow-hidden pointer-events-auto"
      style={{ top: y, left: x }}
      role="listbox"
    >
      {allEmpty && !cleanQuery ? (
        <div className="px-3 py-3 text-xs italic text-[#6E635B]">
          {t.mentionSearchPlaceholder}
        </div>
      ) : (
        <div ref={listRef} className="max-h-[240px] overflow-y-auto py-1 overscroll-contain">
          {(() => {
            let flatIndex = 0;
            return groups.map((group) => {
              if (group.entities.length === 0) return null;
              return (
                <Fragment key={group.type}>
                  <div
                    data-group-header="true"
                    className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-wide text-[#6E635B]"
                  >
                    <span className="text-[#C86D51]">{group.icon}</span>
                    {group.label}
                  </div>
                  {group.entities.map((entity) => {
                    const current = flatIndex;
                    flatIndex += 1; // siguiente entidad
                    const active = current === activeIndex;
                    return (
                      <button
                        key={entity.id}
                        data-index={current}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onSelect(entity)}
                        onMouseEnter={() => onHighlightChange?.(current)}
                        className={
                          'flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors cursor-pointer ' +
                          (active
                            ? 'bg-[#C86D51]'
                            : 'hover:bg-[#EFECE6]')
                        }
                      >
                        <Avatar entity={entity} active={active} />
                        <span className="min-w-0">
                          <span
                            className={
                              'block truncate font-serif text-xs font-bold ' +
                              (active ? 'text-white' : 'text-[#2C221E]')
                            }
                          >
                            {entity.name}
                          </span>
                          <span
                            className={
                              'block truncate text-[10px] ' +
                              (active ? 'text-white/80' : 'text-[#6E635B]')
                            }
                          >
                            {entity.role ?? entity.type}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </Fragment>
              );
            });
          })()}
        </div>
      )}

      {/* Quick Lore Capture Footer */}
      {cleanQuery && onCreateEntity && (
        <div className="border-t border-[#E8E2D5] bg-[#F7F4EE] p-2 flex flex-col gap-1 text-[11px]">
          <span className="text-[10px] font-semibold text-[#6E635B] uppercase tracking-wider">
            + {t.createInCodex.replace('{query}', cleanQuery)}
          </span>
          <div className="grid grid-cols-3 gap-1 mt-0.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onCreateEntity(cleanQuery, 'character')}
              className="px-1.5 py-1 bg-[#FFFDFA] hover:bg-[#C86D51] hover:text-white border border-[#E0DACF] rounded text-[10px] font-medium text-[#2C221E] transition-colors cursor-pointer text-center truncate"
            >
              {t.entityCharacter}
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onCreateEntity(cleanQuery, 'location')}
              className="px-1.5 py-1 bg-[#FFFDFA] hover:bg-[#C86D51] hover:text-white border border-[#E0DACF] rounded text-[10px] font-medium text-[#2C221E] transition-colors cursor-pointer text-center truncate"
            >
              {t.entityLocation}
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onCreateEntity(cleanQuery, 'artifact')}
              className="px-1.5 py-1 bg-[#FFFDFA] hover:bg-[#C86D51] hover:text-white border border-[#E0DACF] rounded text-[10px] font-medium text-[#2C221E] transition-colors cursor-pointer text-center truncate"
            >
              {t.entityObject}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Convención de avatar del codex: avatar en cuadrado rounded, o la inicial
 * en un cuadro con fondo #E8E1F0 y texto #5A4570.
 */
function Avatar({ entity, active }: { entity: Entity; active: boolean }) {
  if (entity.avatar) {
    return (
      <span className="h-6 w-6 shrink-0 overflow-hidden rounded">
        <img src={entity.avatar} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span
      className={
        'flex h-6 w-6 shrink-0 items-center justify-center rounded text-[10px] font-semibold ' +
        (active ? 'bg-white/20 text-white' : 'bg-[#E8E1F0] text-[#5A4570]')
      }
    >
      {entity.name?.charAt(0)?.toUpperCase() ?? '?'}
    </span>
  );
}