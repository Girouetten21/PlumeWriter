import React, { useState, useMemo } from 'react';
import type { Entity, EntityType, Relationship, Act } from '../types';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { useTranslation, pickLocale } from '../i18n/translations';
import {
  X,
  ExternalLink,
  Sparkles,
  User,
  MapPin,
  Shield,
  Layers,
  Wand2,
  Heart,
  Tag,
  Images,
  ZoomIn,
  Activity,
  Brain,
  Zap,
  Sliders,
  Flame,
  FileText,
  AlertTriangle,
} from 'lucide-react';

export interface EntityQuickViewModalProps {
  entity: Entity | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenCodex?: (entity: Entity) => void;
  onPreviewImage?: (imageUrl: string) => void;
  allEntities?: Entity[];
  relationships?: Relationship[];
  acts?: Act[];
  onSelectEntity?: (entity: Entity) => void;
}

const TYPE_CONFIGS: Record<
  EntityType,
  { label: string; bg: string; text: string; badgeBg: string; icon: React.ComponentType<{ className?: string }> }
> = {
  character: { label: 'Personaje', bg: '#F5EBE6', text: '#C86D51', badgeBg: '#C86D51', icon: User },
  location: { label: 'Lugar / Mundo', bg: '#EBF2EA', text: '#3B5B38', badgeBg: '#3B5B38', icon: MapPin },
  artifact: { label: 'Objeto / Reliquia', bg: '#F0EAF5', text: '#5A4570', badgeBg: '#5A4570', icon: Shield },
  faction: { label: 'Facción / Grupo', bg: '#FAF3E3', text: '#8A6A1C', badgeBg: '#8A6A1C', icon: Layers },
  magic_system: { label: 'Sistema Mágico', bg: '#E6EFF5', text: '#2E6E8A', badgeBg: '#2E6E8A', icon: Wand2 },
};

/**
 * Parsea formato inline (**negrita**, *cursiva*, `código`).
 */
const parseInlineMarkdown = (text: string) => {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.substring(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={match.index} className="font-bold text-[#2C221E] dark:text-[#F3EDE4]">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={match.index} className="italic text-[#8A6A1C] dark:text-[#EAD096]">{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={match.index} className="px-1 py-0.5 bg-[#EFECE6] dark:bg-[#2C2621] border border-[#E0DACF] dark:border-[#3D352F] rounded text-[#C86D51] font-mono text-[11px]">{token.slice(1, -1)}</code>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(text.substring(lastIdx));
  }

  return parts.length > 0 ? parts : text;
};

/**
 * Renderizador ligero y seguro de Markdown (negrita, cursiva, listas, saltos de línea y citas).
 */
const renderFormattedMarkdown = (text?: string) => {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className="flex flex-col gap-2 leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        // Lista con viñetas
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          const content = trimmed.substring(2);
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-[#C86D51] font-bold">•</span>
              <div>{parseInlineMarkdown(content)}</div>
            </div>
          );
        }

        // Cita en bloque (Blockquote)
        if (trimmed.startsWith('> ')) {
          const quoteContent = trimmed.substring(2);
          return (
            <div key={idx} className="border-l-2 border-[#C86D51] pl-3 italic text-[#8A6A1C] dark:text-[#EAD096] bg-[#FDF3D8]/40 dark:bg-amber-950/20 py-1 rounded-r-lg">
              {parseInlineMarkdown(quoteContent)}
            </div>
          );
        }

        return <p key={idx}>{parseInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
};

export const EntityQuickViewModal: React.FC<EntityQuickViewModalProps> = ({
  entity: propEntity,
  isOpen,
  onClose,
  onOpenCodex,
  onPreviewImage,
  allEntities,
  relationships,
  acts,
  onSelectEntity,
}) => {
  const [internalEntity, setInternalEntity] = useState<Entity | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'biometrics' | 'psychology' | 'skills' | 'relationships' | 'gallery'>('overview');

  // Si cambia la entidad por props, resincronizamos
  const entity = internalEntity || propEntity;

  // Acceso al store global para fallbacks automáticos
  const storeEntities = useWorkspaceStore((s) => s.entities);
  const storeRelationships = useWorkspaceStore((s) => s.relationships);
  const storeProject = useWorkspaceStore((s) => s.activeProject);
  const { t, lang } = useTranslation();
  const typeLabelMap: Record<EntityType, string> = {
    character: t.entityCharacter,
    location: t.entityLocation,
    artifact: t.entityArtifact,
    faction: t.entityFaction,
    magic_system: t.entityMagic,
  };

  const entityList = allEntities || storeEntities;
  const relationshipList = relationships || storeRelationships;
  const projectActs = acts || storeProject?.acts || [];

  // Vínculos relacionados con esta entidad
  const entityRelationships = useMemo(() => {
    if (!entity) return [];
    return relationshipList.filter(
      (r) => r.sourceEntityId === entity.id || r.targetEntityId === entity.id
    );
  }, [entity, relationshipList]);

  if (!isOpen || !entity) return null;

  const typeConfig = TYPE_CONFIGS[entity.type] ?? TYPE_CONFIGS.character;
  const TypeIcon = typeConfig.icon;
  const gallery = entity.gallery || [];

  const handleSelectRelatedEntity = (relatedEntity: Entity) => {
    if (onSelectEntity) {
      onSelectEntity(relatedEntity);
    } else {
      setInternalEntity(relatedEntity);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de información de ${entity.name}`}
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDFA] dark:bg-[#1C1815] border border-[#E8E2D5] dark:border-[#3D352F] rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera / Banner Araki Sheet */}
        <div className="relative p-5 pb-4 border-b border-[#EFECE6] dark:border-[#2C2621] bg-gradient-to-b from-[#F7F4EE] to-[#FFFDFA] dark:from-[#241F1C] dark:to-[#1C1815] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            {entity.avatar ? (
              <img
                src={entity.avatar}
                alt={entity.name}
                className="w-16 h-16 rounded-2xl object-cover shadow-sm border-2 border-[#C86D51] shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => onPreviewImage?.(entity.avatar!)}
                title="Ampliar foto de perfil"
              />
            ) : (
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center font-serif font-bold text-2xl shadow-xs shrink-0"
                style={{ backgroundColor: typeConfig.bg, color: typeConfig.text }}
              >
                <TypeIcon className="w-8 h-8" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-serif font-bold text-xl text-[#2C221E] dark:text-[#F3EDE4] truncate">
                  {entity.name}
                </h3>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-2xs tracking-wider uppercase"
                  style={{ backgroundColor: typeConfig.badgeBg }}
                >
                  [ {typeLabelMap[entity.type] ?? typeConfig.label} ]
                </span>
                {entity.role && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F5EBE6] dark:bg-[#322A24] text-[#C86D51] border border-[#ECCDC5] dark:border-[#4A3B32]">
                    {entity.role}
                  </span>
                )}
              </div>
              {entity.tagline && (
                <p className="text-xs italic text-[#8A6A1C] dark:text-[#D4B36A] truncate mt-1">
                  «{entity.tagline}»
                </p>
              )}
              {entity.standAbility && (
                <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-[#8A6A1C] dark:text-[#EAD096] truncate">
                  <Flame className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                  <span className="truncate">{entity.standAbility}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-white hover:bg-[#EFECE6] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
              title={t.close}
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Profile Navigation Tabs — Idéntico a World Codex */}
        <div className="bg-[#EFECE6] dark:bg-[#241F1C] p-1.5 mx-5 mt-3 rounded-2xl border border-[#E0DACF] dark:border-[#3D352F] flex gap-1 text-xs font-medium text-[#6E635B] dark:text-[#A89E92] shadow-2xs overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
            <span>{t.overview}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('biometrics')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'biometrics'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
            <span>{pickLocale(lang, { en: 'Biometrics & Gestures', es: 'Biometría y Gestos', fr: 'Biométrie & Gestes', it: 'Biometria e Gesti', pt: 'Biometria e Gestos' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('psychology')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'psychology'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-[#5A4570] shrink-0" />
            <span>{pickLocale(lang, { en: 'Psychology & Traumas', es: 'Psicología y Traumas', fr: 'Psychologie & Traumas', it: 'Psicologia e Traumi', pt: 'Psicologia e Traumas' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('skills')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'skills'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-[#8A6A1C] shrink-0" />
            <span>{pickLocale(lang, { en: 'Skills & Lore', es: 'Habilidades y Lore', fr: 'Compétences & Lore', it: 'Abilità e Lore', pt: 'Habilidades e Lore' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('relationships')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'relationships'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-[#3B5B38] shrink-0" />
            <span>{pickLocale(lang, { en: 'Relationships', es: 'Relaciones', fr: 'Relations', it: 'Relazioni', pt: 'Relações' })} ({entityRelationships.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'gallery'
                ? 'bg-[#FFFDFA] dark:bg-[#1C1815] text-[#2C221E] dark:text-[#F3EDE4] font-bold shadow-2xs'
                : 'hover:text-[#2C221E] dark:hover:text-white'
            }`}
          >
            <Images className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
            <span>{pickLocale(lang, { en: 'Gallery', es: 'Galería', fr: 'Galerie', it: 'Galleria', pt: 'Galeria' })} ({gallery.length})</span>
          </button>
        </div>

        {/* Contenido con Scroll */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-5 font-sans text-xs text-[#2C221E] dark:text-[#EDE6DC]">
          {/* ============================================================= */}
          {/* TAB 1: DESCRIPCIÓN & LORE GENERAL */}
          {/* ============================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              {/* Stand / Sovereign Ability Banner */}
              {entity.standAbility && (
                <div className="bg-[#FDF3D8] dark:bg-amber-950/30 border border-[#EAD096] dark:border-amber-900/50 p-4 rounded-2xl flex items-start gap-3">
                  <Flame className="w-5 h-5 text-[#C86D51] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-[#8A6A1C] dark:text-amber-400">
                      Araki Stand / Sovereign Ability
                    </div>
                    <div className="font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] mt-0.5">
                      {entity.standAbility}
                    </div>
                  </div>
                </div>
              )}

              {/* Main Description with Formatted Markdown */}
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs">
                <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#9E9287] mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#C86D51]" />
                  {t.loreSummary}
                </h4>
                <div className="text-xs text-[#6E635B] dark:text-[#D5CFC7] leading-relaxed select-text">
                  {renderFormattedMarkdown(entity.description || t.noDescriptionRecorded)}
                </div>
              </div>

              {/* Tags */}
              {entity.tags && entity.tags.length > 0 && (
                <div>
                  <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#9E9287] mb-2 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    {t.classificationTags}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {entity.tags.map((tg, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-[#EFECE6] dark:bg-[#2C2621] text-[#6E635B] dark:text-[#A89E92] text-[11px] font-bold border border-[#E0DACF] dark:border-[#3D352F]"
                      >
                        🏷️ {tg}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Vista previa rápida de fotos si la galería tiene elementos */}
              {gallery.length > 0 && (
                <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#9E9287] flex items-center gap-1.5">
                      <Images className="w-3.5 h-3.5 text-[#C86D51]" />
                      {pickLocale(lang, { en: 'Concept Art & Gallery', es: 'Concept Art y Galería', fr: 'Concept Art & Galerie', it: 'Concept Art e Galleria', pt: 'Concept Art e Galeria' })} ({gallery.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setActiveTab('gallery')}
                      className="text-[11px] text-[#C86D51] font-semibold hover:underline cursor-pointer"
                    >
                      {pickLocale(lang, { en: 'View all photos →', es: 'Ver todas las fotos →', fr: 'Voir toutes les photos →', it: 'Vedi tutte le foto →', pt: 'Ver todas as fotos →' })}
                    </button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {gallery.slice(0, 6).map((imgUrl, i) => (
                      <div
                        key={i}
                        className="relative group rounded-xl overflow-hidden border border-[#E0DACF] dark:border-[#3D352F] h-16 bg-black/5 cursor-pointer shadow-2xs"
                        onClick={() => onPreviewImage?.(imgUrl)}
                      >
                        <img src={imgUrl} alt={`Foto ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <ZoomIn className="w-4 h-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 2: BIOMETRICS & GESTURES */}
          {/* ============================================================= */}
          {activeTab === 'biometrics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-100">
              {/* Physical Telemetry Card */}
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
                <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#C86D51]" /> Physical Telemetry
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Height', es: 'Estatura', fr: 'Taille', it: 'Altezza', pt: 'Altura' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.height || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Age', es: 'Edad', fr: 'Âge', it: 'Età', pt: 'Idade' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.age || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Birth Date', es: 'Fecha de Nacimiento', fr: 'Date de naissance', it: 'Data di nascita', pt: 'Data de Nascimento' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.birthDate || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Blood Type / Essence', es: 'Tipo de Sangre / Esencia', fr: 'Groupe sanguin / Essence', it: 'Gruppo sanguigno / Essenza', pt: 'Tipo Sanguíneo / Essência' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.bloodType || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Skin Tone / Build', es: 'Tono de Piel / Complexión', fr: 'Teint / Corpulence', it: 'Carnagione / Corporatura', pt: 'Tom de Pele / Porte' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.skinColor || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Eye Color', es: 'Color de Ojos', fr: 'Couleur des yeux', it: 'Colore degli occhi', pt: 'Cor dos Olhos' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.eyeColor || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Hair Color', es: 'Color de Cabello', fr: 'Couleur des cheveux', it: 'Colore dei capelli', pt: 'Cor do Cabelo' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.hairColor || t.unspecified}
                    </div>
                  </div>

                  <div className="bg-[#F7F4EE] dark:bg-[#1C1815] p-2.5 rounded-xl border border-[#E0DACF] dark:border-[#3D352F]">
                    <div className="text-[10px] text-[#6E635B] dark:text-[#A89E92] font-medium">{pickLocale(lang, { en: 'Origin Realm', es: 'Reino de Origen', fr: 'Royaume d’origine', it: 'Regno d’origine', pt: 'Reino de Origem' })}</div>
                    <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs mt-0.5">
                      {entity.biometrics?.origin || t.unspecified}
                    </div>
                  </div>
                </div>
              </div>

              {/* Habitual Gestures (Araki Style) */}
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
                <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#8A6A1C]" /> {pickLocale(lang, { en: 'Habitual Mannerisms & Gestures', es: 'Gestos y Manierismos Habituales', fr: 'Gestes & Manies habituelles', it: 'Gesti e Manierismi Abituali', pt: 'Gestos e Maneirismos Habituais' })}
                </div>

                <div className="flex flex-col gap-2 text-xs">
                  {entity.biometrics?.habitualGestures && entity.biometrics.habitualGestures.length > 0 ? (
                    entity.biometrics.habitualGestures.map((gesture, i) => (
                      <div
                        key={i}
                        className="bg-[#FDF3D8] dark:bg-amber-950/20 border border-[#F4E3B5] dark:border-amber-900/40 p-2.5 rounded-xl text-[#8A6A1C] dark:text-amber-300 font-medium flex items-start gap-2"
                      >
                        <span className="shrink-0">🖐️</span>
                        <span>{gesture}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs italic text-[#9E9287]">{t.unspecified}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 3: ARAKI PSYCHOLOGY & TRAUMAS */}
          {/* ============================================================= */}
          {activeTab === 'psychology' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-100">
              {/* Moral Scale Slider & Alignment */}
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
                <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#3B5B38]" /> Moral Alignment Scale
                  </span>
                  <span className="text-xs bg-[#E2EADF] dark:bg-emerald-950/40 text-[#3B5B38] dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold">
                    {entity.psychology?.moralAlignment || 'Neutral Good'}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="flex justify-between font-medium text-[#6E635B] dark:text-[#A89E92]">
                    <span>Lawful / Chaotic Index</span>
                    <span className="font-mono font-bold text-[#2C221E] dark:text-[#F3EDE4]">
                      {entity.psychology?.moralScore || 78}/100
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#EFECE6] dark:bg-[#1C1815] rounded-full overflow-hidden p-0.5 border border-[#E0DACF] dark:border-[#3D352F]">
                    <div
                      className="h-full bg-[#3B5B38] rounded-full transition-all"
                      style={{ width: `${entity.psychology?.moralScore || 78}%` }}
                    />
                  </div>
                </div>

                <div className="mt-1 bg-[#F7F4EE] dark:bg-[#1C1815] p-3 rounded-xl border border-[#E0DACF] dark:border-[#3D352F] text-xs">
                  <div className="font-bold text-[#2C221E] dark:text-[#F3EDE4] mb-1">
                    Core Internal Motivation:
                  </div>
                  <div className="text-[#6E635B] dark:text-[#D5CFC7] leading-relaxed">
                    {renderFormattedMarkdown(entity.psychology?.coreDrive || t.unspecified)}
                  </div>
                </div>
              </div>

              {/* Traumas & Phobias */}
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
                <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-[#5A4570]" /> Past Traumas & Phobias
                </div>

                <div className="bg-[#E8E1F0] dark:bg-[#32233F]/40 p-3 rounded-xl border border-[#D5CBE3] dark:border-[#523B69] text-xs text-[#5A4570] dark:text-[#D4C3E8]">
                  <div className="font-bold mb-1">Foundational Trauma Summary:</div>
                  <div className="leading-relaxed">
                    {renderFormattedMarkdown(entity.psychology?.pastTrauma || t.unspecified)}
                  </div>
                </div>

                <div className="flex flex-col gap-1 text-xs">
                  <div className="font-bold text-[#6E635B] dark:text-[#A89E92]">{pickLocale(lang, { en: 'Specific Phobias:', es: 'Fobias Específicas:', fr: 'Phobies spécifiques :', it: 'Fobie specifiche:', pt: 'Fobias Específicas:' })}</div>
                  {entity.psychology?.phobias && entity.psychology.phobias.length > 0 ? (
                    entity.psychology.phobias.map((phobia, i) => (
                      <span
                        key={i}
                        className="bg-[#F7F4EE] dark:bg-[#1C1815] border border-[#E0DACF] dark:border-[#3D352F] text-[#2C221E] dark:text-[#EDE8E1] px-2.5 py-1 rounded-xl font-medium"
                      >
                        ⚠️ {phobia}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs italic text-[#9E9287]">{t.unspecified}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 4: SKILLS & LORE */}
          {/* ============================================================= */}
          {activeTab === 'skills' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
                <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#8A6A1C]" /> Combat & Tactical Skills
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {entity.skills && entity.skills.length > 0 ? (
                    entity.skills.map((skill, i) => (
                      <div
                        key={i}
                        className="bg-[#FDF3D8] dark:bg-amber-950/20 border border-[#F4E3B5] dark:border-amber-900/40 p-2.5 rounded-xl text-[#8A6A1C] dark:text-amber-300 font-semibold flex items-center gap-2"
                      >
                        <span className="shrink-0">⚔️</span>
                        <span>{skill}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs italic text-[#9E9287]">{t.unspecified}</p>
                  )}
                </div>
              </div>

              {entity.standAbility && (
                <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-2">
                  <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#C86D51]" /> Araki Sovereign Ability
                  </div>
                  <p className="text-xs text-[#6E635B] dark:text-[#D5CFC7] leading-relaxed">
                    {entity.standAbility}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 5: RELATIONSHIP GRAPH */}
          {/* ============================================================= */}
          {activeTab === 'relationships' && (
            <div className="bg-[#FFFDFA] dark:bg-[#241F1C] border border-[#E8E2D5] dark:border-[#3D352F] rounded-2xl p-4 shadow-2xs flex flex-col gap-3 animate-in fade-in duration-100">
              <div className="font-serif font-bold text-sm text-[#2C221E] dark:text-[#F3EDE4] border-b border-[#E8E2D5] dark:border-[#3D352F] pb-2 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#C86D51]" /> {pickLocale(lang, { en: 'Direct Links & Relationships', es: 'Vínculos y Relaciones Directas', fr: 'Liens & Relations directs', it: 'Legami e Relazioni Dirette', pt: 'Vínculos e Relações Diretas' })} ({entityRelationships.length})
                </span>
                {onOpenCodex && (
                  <button
                    type="button"
                    onClick={() => onOpenCodex(entity)}
                    className="text-[11px] font-semibold text-[#C86D51] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{pickLocale(lang, { en: 'Edit in Codex', es: 'Editar en Codex', fr: 'Modifier dans le Codex', it: 'Modifica nel Codex', pt: 'Editar no Codex' })}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                {entityRelationships.length > 0 ? (
                  entityRelationships.map((rel) => {
                    const isSource = rel.sourceEntityId === entity.id;
                    const otherEntityId = isSource ? rel.targetEntityId : rel.sourceEntityId;
                    const otherEntity = entityList.find((e) => e.id === otherEntityId);
                    const displayLabel = isSource ? rel.label : rel.reverseLabel || rel.label;
                    const actObj = projectActs.find(
                      (a) => a.id === rel.actState || a.title === rel.actState
                    );
                    const actDisplay =
                      actObj?.title ||
                      (rel.actState && rel.actState !== 'All'
                        ? rel.actState.replace(' State', '')
                        : null);

                    return (
                      <div
                        key={rel.id}
                        onClick={() => otherEntity && handleSelectRelatedEntity(otherEntity)}
                        className="p-3 bg-[#F7F4EE] dark:bg-[#1C1815] border border-[#E0DACF] dark:border-[#3D352F] rounded-2xl flex items-center justify-between gap-3 shadow-2xs hover:border-[#C86D51] transition-all cursor-pointer group"
                        title={otherEntity ? pickLocale(lang, {
                          en: `Click to view ${otherEntity.name}'s profile`,
                          es: `Hacer clic para ver la ficha de ${otherEntity.name}`,
                          fr: `Cliquer pour voir la fiche de ${otherEntity.name}`,
                          it: `Clicca per vedere la scheda di ${otherEntity.name}`,
                          pt: `Clique para ver a ficha de ${otherEntity.name}`,
                        }) : undefined}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {otherEntity?.avatar ? (
                            <img
                              src={otherEntity.avatar}
                              alt={otherEntity.name}
                              className="w-10 h-10 rounded-xl object-cover border border-[#C86D51] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-[#E8E1F0] dark:bg-[#32233F] text-[#5A4570] dark:text-[#D4C3E8] flex items-center justify-center font-bold text-xs shrink-0">
                              {otherEntity?.name[0] || 'E'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-[#2C221E] dark:text-[#F3EDE4] text-xs group-hover:text-[#C86D51] transition-colors truncate">
                                {otherEntity?.name || 'Entidad Desconocida'}
                              </span>
                              {actDisplay && (
                                <span className="text-[9px] bg-[#EFECE6] dark:bg-[#2C2621] border border-[#E0DACF] dark:border-[#3D352F] text-[#6E635B] dark:text-[#A89E92] px-1.5 py-0.2 rounded font-mono font-bold">
                                  ⏳ {actDisplay}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6E635B] dark:text-[#A89E92] mt-0.5 flex items-center gap-1">
                              <span className="font-semibold text-[#2C221E] dark:text-[#EDE8E1]">
                                {displayLabel}
                              </span>
                              {rel.reverseLabel && (
                                <span className="text-[10px] text-[#A89B8D] font-mono">
                                  (⇄ {isSource ? rel.reverseLabel : rel.label})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <span className="bg-[#F5EBE6] dark:bg-[#322A24] text-[#C86D51] px-2.5 py-1 rounded-full font-bold text-[10px] border border-[#ECCDC5] dark:border-[#4A3B32] shrink-0">
                          {rel.category}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-[#9E9287] italic text-xs py-6 text-center bg-[#F7F4EE] dark:bg-[#1C1815] rounded-2xl border border-[#E0DACF] dark:border-[#3D352F]">
                    {pickLocale(lang, { en: 'No direct links recorded yet for this entity in the Codex.', es: 'No hay vínculos directos registrados aún para esta entidad en el codex.', fr: 'Aucun lien direct enregistré pour cette entité.', it: 'Nessun legame diretto registrato per questa entità.', pt: 'Nenhum vínculo direto registrado para esta entidade.' })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 6: GALERÍA DE IMÁGENES */}
          {/* ============================================================= */}
          {activeTab === 'gallery' && (
            <div className="animate-in fade-in duration-100">
              {gallery.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center bg-[#F7F4EE] dark:bg-[#241F1C] rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#3D352F] gap-2">
                  <Images className="w-8 h-8 text-[#9E9287]" />
                  <p className="font-medium text-xs text-[#6E635B] dark:text-[#A89E92]">
                    {pickLocale(lang, { en: `No images recorded in ${entity.name}'s gallery.`, es: `No hay imágenes registradas en la galería de ${entity.name}.`, fr: `Aucune image dans la galerie de ${entity.name}.`, it: `Nessuna immagine nella galleria di ${entity.name}.`, pt: `Nenhuma imagem na galeria de ${entity.name}.` })}
                  </p>
                  <p className="text-[11px] text-[#9E9287]">
                    {pickLocale(lang, { en: 'You can upload photos, concept art, or paste images with Ctrl+V from the World Codex.', es: 'Puedes subir fotos, concept art o pegar imágenes con Ctrl+V desde el World Codex.', fr: 'Vous pouvez importer des photos ou coller avec Ctrl+V depuis le World Codex.', it: 'Puoi caricare foto o incollare con Ctrl+V dal World Codex.', pt: 'Você pode enviar fotos ou colar com Ctrl+V no World Codex.' })}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {gallery.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="group relative rounded-2xl overflow-hidden border border-[#E0DACF] dark:border-[#3D352F] bg-black/5 dark:bg-black/30 aspect-square cursor-pointer shadow-xs hover:shadow-md transition-all"
                      onClick={() => onPreviewImage?.(imgUrl)}
                    >
                      <img
                        src={imgUrl}
                        alt={`${entity.name} - ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1">
                        <ZoomIn className="w-6 h-6" />
                        <span className="text-[10px] font-bold">{pickLocale(lang, { en: 'Zoom in', es: 'Ver con zoom', fr: 'Zoomer', it: 'Ingrandisci', pt: 'Ampliar' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EFECE6] dark:border-[#2C2621] bg-[#F7F4EE]/50 dark:bg-[#241F1C]/50 flex items-center justify-between text-xs shrink-0">
          <span className="text-[11px] text-[#9E9287]">
            {t.interactiveCardHint}
          </span>
          <div className="flex items-center gap-2">
            {onOpenCodex && (
              <button
                type="button"
                onClick={() => onOpenCodex(entity)}
                className="px-3 py-1.5 rounded-xl bg-[#C86D51] hover:bg-[#B35D43] text-white font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.openInCodex}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-[#EFECE6] dark:bg-[#2C2621] text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] font-medium transition-colors cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
