import React from 'react';
import { Entity } from '../../../types';
import { ExternalLink, Link2, Sparkles, User, MapPin, Shield, Wand2 } from 'lucide-react';

interface CustomEntityCardProps {
  entity: Entity;
  isSelected?: boolean;
  isHighlighted?: boolean;
  isConnecting?: boolean;
  onOpenCodex?: (entityId: string) => void;
  onStartConnection?: (entityId: string, e: React.MouseEvent) => void;
}

export const CustomEntityCard = React.memo<CustomEntityCardProps>(
  ({
    entity,
    isSelected,
    isHighlighted,
    isConnecting,
    onOpenCodex,
    onStartConnection,
  }) => {
    const typeIcon =
      entity.type === 'character' ? (
        <User className="w-3 h-3 text-[#C86D51]" />
      ) : entity.type === 'location' ? (
        <MapPin className="w-3 h-3 text-[#5A7854]" />
      ) : entity.type === 'artifact' ? (
        <Shield className="w-3 h-3 text-[#8A6A1C]" />
      ) : entity.type === 'faction' ? (
        <Wand2 className="w-3 h-3 text-[#5A4570]" />
      ) : (
        <Sparkles className="w-3 h-3 text-[#C86D51]" />
      );

    const typeBorderColor =
      entity.type === 'character'
        ? 'border-[#C86D51]'
        : entity.type === 'location'
        ? 'border-[#7E9A78]'
        : entity.type === 'artifact'
        ? 'border-[#C4A964]'
        : entity.type === 'faction'
        ? 'border-[#947EB2]'
        : 'border-[#C86D51]';

    return (
      <div
        className={`w-60 bg-[#FFFDFA] border-2 rounded-2xl shadow-md transition-[box-shadow,border-color,transform] duration-150 select-none p-3.5 flex flex-col gap-2 relative group ${
          isSelected
            ? 'border-[#C86D51] ring-3 ring-[#C86D51]/35 shadow-xl scale-[1.02]'
            : isHighlighted
            ? 'border-[#8A6A1C] ring-4 ring-[#E6C762]/60 shadow-xl scale-[1.03]'
            : `${typeBorderColor} hover:shadow-lg hover:border-[#2C221E]`
        }`}
      >
      {/* Top Header: Type badge & Codex Link */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#F7F4EE] border border-[#EAE5DC] text-[10px] font-bold text-[#6E635B] uppercase tracking-wider">
          {typeIcon}
          <span className="capitalize">{entity.type}</span>
        </div>

        <div className="flex items-center gap-1">
          {onStartConnection && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.stopPropagation();
                onStartConnection(entity.id, e);
              }}
              className="p-1 rounded-lg text-[#9E9287] hover:text-white hover:bg-[#C86D51] transition-colors cursor-pointer"
              title="Arrastrar para conectar relación con otra entidad"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
          )}

          {onOpenCodex && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.stopPropagation();
                onOpenCodex(entity.id);
              }}
              className="p-1 rounded-lg text-[#9E9287] hover:text-[#2C221E] hover:bg-[#EAE5DC] transition-colors cursor-pointer"
              title="Abrir ficha completa en Códice"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Identity: Avatar + Name + Role */}
      <div className="flex items-center gap-3">
        {entity.avatar ? (
          <img
            src={entity.avatar}
            alt={entity.name}
            className={`w-11 h-11 rounded-xl object-cover border-2 ${typeBorderColor} shadow-2xs shrink-0 pointer-events-none`}
          />
        ) : (
          <div
            className={`w-11 h-11 rounded-xl bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-serif font-bold text-base border-2 ${typeBorderColor} shadow-2xs shrink-0`}
          >
            {entity.name ? entity.name[0].toUpperCase() : '?'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="font-serif font-bold text-xs text-[#2C221E] truncate leading-snug">
            {entity.name}
          </h3>
          <p className="text-[10px] text-[#6E635B] truncate font-medium">
            {entity.role || entity.tagline || 'Sin rol asignado'}
          </p>
        </div>
      </div>

      {/* Stand Ability / Lore Snippet */}
      {entity.standAbility && (
        <div className="bg-[#FDF3D8] border border-[#F4E3B5] px-2 py-0.5 rounded-lg text-[9px] font-mono text-[#8A6A1C] truncate flex items-center gap-1">
          <span>✨</span>
          <span className="truncate">{entity.standAbility}</span>
        </div>
      )}

      {/* Moral alignment or tags */}
      <div className="flex items-center justify-between text-[9px] text-[#8C7E72] pt-1 border-t border-[#F0EBE1]">
        <span className="font-semibold text-[#6E635B] truncate max-w-[120px]">
          {entity.psychology?.moralAlignment || 'True Neutral'}
        </span>
        {entity.tags && entity.tags.length > 0 && (
          <span className="bg-[#EFECE6] px-1.5 py-0.5 rounded font-mono font-medium text-[#6E635B]">
            #{entity.tags[0]}
          </span>
        )}
      </div>

      {/* Interactive Connection Handle Point on Right */}
      <div
        className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#FFFDFA] border-2 border-[#C86D51] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-crosshair shadow-sm hover:scale-125"
        onMouseDown={(e) => {
          e.stopPropagation();
          onStartConnection?.(entity.id, e);
        }}
        title="Arrastra para conectar"
      >
        <div className="w-1.5 h-1.5 bg-[#C86D51] rounded-full" />
      </div>

      {/* Left Connection Handle */}
      <div
        className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#FFFDFA] border-2 border-[#C86D51] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-crosshair shadow-sm hover:scale-125"
        onMouseDown={(e) => {
          e.stopPropagation();
          onStartConnection?.(entity.id, e);
        }}
        title="Arrastra para conectar"
      >
        <div className="w-1.5 h-1.5 bg-[#C86D51] rounded-full" />
      </div>
    </div>
  );
});
