import React from 'react';
import type { Entity, EntityType } from '../types';
import { ExternalLink, X, Sparkles } from 'lucide-react';
import { useTranslation, pickLocale } from '../i18n/translations';

interface EntityMiniCardProps {
  entity: Entity;
  /** etiqueta corta que describe el tipo (ej "Character"). Se muestra como badge. */
  typeLabel?: string;
  onClose?: () => void;
  onOpenModal?: (entity: Entity) => void;
  onOpenCodex?: (entity: Entity) => void;
}

/** Colores de acento por tipo de entidad, coherentes con la paleta del proyecto. */
const TYPE_COLORS: Record<EntityType, { bg: string; text: string; badgeBg: string }> = {
  character: { bg: '#F5EBE6', text: '#C86D51', badgeBg: '#C86D51' },
  location: { bg: '#EBF2EA', text: '#3B5B38', badgeBg: '#3B5B38' },
  artifact: { bg: '#F0EAF5', text: '#5A4570', badgeBg: '#5A4570' },
  faction: { bg: '#FAF3E3', text: '#8A6A1C', badgeBg: '#8A6A1C' },
  magic_system: { bg: '#E6EFF5', text: '#2E6E8A', badgeBg: '#2E6E8A' },
};

export const EntityMiniCard: React.FC<EntityMiniCardProps> = ({
  entity,
  typeLabel,
  onClose,
  onOpenModal,
  onOpenCodex,
}) => {
  const { t, lang } = useTranslation();
  const typeConfig = TYPE_COLORS[entity.type] ?? TYPE_COLORS.character;
  const badgeText = typeLabel ?? entity.type.toUpperCase();

  let initials = '';
  if (entity.name) {
    const parts = entity.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length > 1) {
      initials = parts[0][0] + parts[parts.length - 1][0];
    } else {
      initials = entity.name.trim().charAt(0);
    }
    initials = initials.toUpperCase();
  }

  const handleOpenModal = () => {
    if (onOpenModal) {
      onOpenModal(entity);
    } else if (onOpenCodex) {
      onOpenCodex(entity);
    }
    onClose?.();
  };

  const handleOpenCodex = () => {
    if (onOpenCodex) {
      onOpenCodex(entity);
      onClose?.();
    }
  };

  return (
    <div className="rounded-2xl border border-[#E0DACF] dark:border-[#3D352F] bg-[#FFFDFA] dark:bg-[#1E1A17] shadow-2xl w-80 overflow-hidden font-sans text-xs text-[#2C221E] dark:text-[#EDE8E1] animate-in fade-in zoom-in-95 duration-150">
      {/* Cabecera: avatar + nombre + badge + botón cerrar */}
      <div className="flex items-start gap-3 p-3.5 border-b border-[#EFECE6] dark:border-[#2E2722] bg-[#F7F4EE]/70 dark:bg-[#25201C]">
        {entity.avatar ? (
          <img
            src={entity.avatar}
            alt={entity.name}
            onClick={handleOpenModal}
            className="h-11 w-11 rounded-xl object-cover flex-shrink-0 border border-[#E0DACF] dark:border-[#3D352F] cursor-pointer hover:opacity-90 hover:border-[#C86D51] transition-all"
            title={pickLocale(lang, { en: 'Click to view full profile', es: 'Clic para ver ficha completa', fr: 'Cliquer pour voir la fiche complète', it: 'Clicca per vedere la scheda completa', pt: 'Clique para ver a ficha completa' })}
          />
        ) : (
          <div
            onClick={handleOpenModal}
            className="flex h-11 w-11 items-center justify-center rounded-xl font-serif font-bold text-base flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
            style={{ backgroundColor: typeConfig.bg, color: typeConfig.text }}
            title={pickLocale(lang, { en: 'Click to view full profile', es: 'Clic para ver ficha completa', fr: 'Cliquer pour voir la fiche complète', it: 'Clicca per vedere la scheda completa', pt: 'Clique para ver a ficha completa' })}
          >
            {initials}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4
              onClick={handleOpenModal}
              className="truncate font-serif text-sm font-bold text-[#2C221E] dark:text-[#F3EDE4] hover:text-[#C86D51] cursor-pointer transition-colors"
              title={pickLocale(lang, { en: 'Click to view full profile', es: 'Clic para ver ficha completa', fr: 'Cliquer pour voir la fiche complète', it: 'Clicca per vedere la scheda completa', pt: 'Clique para ver a ficha completa' })}
            >
              {entity.name}
            </h4>
            <span
              className="rounded-full px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: typeConfig.badgeBg }}
            >
              {badgeText}
            </span>
          </div>
          {entity.role && (
            <p className="truncate text-[11px] font-medium text-[#6E635B] dark:text-[#A89E92] mt-0.5">
              {entity.role}
            </p>
          )}
        </div>

        {onClose && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1 -mr-1 -mt-1 rounded-lg text-[#9E9287] hover:text-[#2C221E] dark:hover:text-white hover:bg-[#E0DACF]/50 dark:hover:bg-[#3D352F]/50 transition-colors cursor-pointer"
            title={pickLocale(lang, { en: 'Close preview', es: 'Cerrar vista previa', fr: 'Fermer l’aperçu', it: 'Chiudi anteprima', pt: 'Fechar visualização' })}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Contenido */}
      <div className="p-3.5 flex flex-col gap-2.5 bg-[#FFFDFA] dark:bg-[#1E1A17]">
        {entity.tagline && (
          <p className="italic text-[11px] text-[#8A6A1C] dark:text-[#EAD096] bg-[#FDF3D8] dark:bg-amber-950/30 px-2 py-1 rounded-lg border border-transparent dark:border-amber-900/30">
            &quot;{entity.tagline}&quot;
          </p>
        )}

        <p className="text-[11px] leading-relaxed text-[#4A3E38] dark:text-[#C9BFB5] line-clamp-3 select-text">
          {entity.description || t.noDescriptionRecorded}
        </p>

        {entity.standAbility && (
          <div className="rounded-xl px-2.5 py-1.5 text-[11px] font-medium bg-[#FDF3D8] dark:bg-amber-950/20 border border-[#F4E3B5] dark:border-amber-900/40 text-[#8A6A1C] dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
            <span className="truncate">{entity.standAbility}</span>
          </div>
        )}

        {/* Acciones principales */}
        <div className="flex flex-col gap-1.5 mt-1">
          {/* Botón Principal: Ver Ficha Completa (Abre el Modal) */}
          <button
            type="button"
            onClick={handleOpenModal}
            className="w-full rounded-xl bg-[#C86D51] hover:bg-[#b55b3f] text-white text-xs font-bold py-2.5 px-3 transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs group"
            title={pickLocale(lang, { en: 'Open full profile modal', es: 'Abrir modal con la ficha completa de información', fr: 'Ouvrir la fiche complète', it: 'Apri la scheda completa', pt: 'Abrir ficha completa' })}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-200 group-hover:rotate-12 transition-transform" />
            <span>{t.viewFullCard}</span>
          </button>

          {/* Botón Secundario: Abrir en World Codex */}
          {onOpenCodex && (
            <button
              type="button"
              onClick={handleOpenCodex}
              className="w-full rounded-xl border border-[#E0DACF] dark:border-[#3D352F] bg-[#F7F4EE] dark:bg-[#25201C] hover:bg-[#EFECE6] dark:hover:bg-[#2E2722] text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-white text-[11px] font-semibold py-1.5 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              title={pickLocale(lang, { en: 'Go edit this entity in World Codex', es: 'Ir a editar esta entidad en el World Codex', fr: 'Modifier cette entité dans le World Codex', it: 'Modifica questa entità nel World Codex', pt: 'Editar esta entidade no World Codex' })}
            >
              <span>{t.openInCodex}</span>
              <ExternalLink className="w-3 h-3 text-[#C86D51]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
