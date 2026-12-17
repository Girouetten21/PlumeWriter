import React, { useState, useRef, useEffect } from 'react';
import { Entity, EntityType, Relationship, ViewType } from '../../types';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  Globe, Plus, User, MapPin, Shield, Wand2, Sparkles, Heart,
  Brain, Zap, Activity, Sliders, ExternalLink, Flame, Trash2, AlertTriangle,
  Edit3, Camera, Copy, LayoutGrid, List, Tag, Check, ArrowRight,
  Search, RotateCcw, ChevronDown, X, Images, ZoomIn, Upload
} from 'lucide-react';
import { ImageViewerModal } from '../../components/ImageViewerModal';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface WorldCodexViewProps {
  entities: Entity[];
  relationships: Relationship[];
  selectedEntity: Entity;
  onSelectEntity: (entity: Entity) => void;
  onEditEntity?: (entity: Entity) => void;
  onDeleteEntity?: (entityId: string) => void;
  onDuplicateEntity?: (entityId: string) => Promise<Entity | null> | void;
  onOpenCreateEntityModal: () => void;
  onSelectView: (view: ViewType) => void;
}

/**
 * Renderizador ligero y seguro de Markdown (negrita, cursiva, listas, saltos de línea y citas).
 */
const renderFormattedMarkdown = (text: string) => {
  if (!text) return null;

  // Separar párrafos y líneas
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
            <div key={idx} className="border-l-2 border-[#C86D51] pl-3 italic text-[#8A6A1C] bg-[#FDF3D8]/40 py-1 rounded-r-lg">
              {parseInlineMarkdown(quoteContent)}
            </div>
          );
        }

        return <p key={idx}>{parseInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
};

/**
 * Parsea formato inline (**negrita**, *cursiva*, `código`).
 */
const parseInlineMarkdown = (text: string) => {
  // Expresión para encontrar **negrita**, *cursiva*, `código`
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
      parts.push(<strong key={match.index} className="font-bold text-[#2C221E]">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={match.index} className="italic text-[#8A6A1C]">{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={match.index} className="px-1 py-0.5 bg-[#EFECE6] border border-[#E0DACF] rounded text-[#C86D51] font-mono text-[11px]">{token.slice(1, -1)}</code>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(text.substring(lastIdx));
  }

  return parts.length > 0 ? parts : text;
};

export const WorldCodexView: React.FC<WorldCodexViewProps> = ({
  entities,
  relationships,
  selectedEntity,
  onSelectEntity,
  onEditEntity,
  onDeleteEntity,
  onDuplicateEntity,
  onOpenCreateEntityModal,
  onSelectView
}) => {
  const workspace = useWorkspace();
  const { t, lang } = useTranslation();
  const [activeTab, setActiveTab] = useState<'biometrics' | 'psychology' | 'skills' | 'relationships' | 'gallery'>('biometrics');
  const [codexPreviewImage, setCodexPreviewImage] = useState<string | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  // Manejador para agregar fotos a la galería
  const handleAddPhotosToGallery = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const currentGallery = selectedEntity.gallery || [];
    const newImages: string[] = [];
    let processed = 0;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        processed++;
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          newImages.push(reader.result);
        }
        processed++;
        if (processed === files.length && newImages.length > 0) {
          const updated: Entity = {
            ...selectedEntity,
            gallery: [...currentGallery, ...newImages],
          };
          await workspace.updateEntity(updated);
          onSelectEntity(updated);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Establecer foto de galería como Avatar principal
  const handleSetGalleryImageAsAvatar = async (imageUrl: string) => {
    const updated: Entity = {
      ...selectedEntity,
      avatar: imageUrl,
    };
    await workspace.updateEntity(updated);
    onSelectEntity(updated);
  };

  // Eliminar foto de galería
  const handleRemoveGalleryImage = async (indexToRemove: number) => {
    const currentGallery = selectedEntity.gallery || [];
    const updated: Entity = {
      ...selectedEntity,
      gallery: currentGallery.filter((_, idx) => idx !== indexToRemove),
    };
    await workspace.updateEntity(updated);
    onSelectEntity(updated);
  };

  // Pegar foto directamente con Ctrl+V en el Codex
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = async () => {
              if (typeof reader.result === 'string') {
                const updated: Entity = {
                  ...selectedEntity,
                  gallery: [...(selectedEntity.gallery || []), reader.result],
                };
                await workspace.updateEntity(updated);
                onSelectEntity(updated);
              }
            };
            reader.readAsDataURL(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [selectedEntity, workspace, onSelectEntity]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [isDeletingEntity, setIsDeletingEntity] = useState<boolean>(false);
  const [duplicatingFeedback, setDuplicatingFeedback] = useState<boolean>(false);

  const categories = [
    { id: 'all', label: t.allTypes, icon: Globe },
    { id: 'character', label: `${t.entityCharacter} 👤`, icon: User },
    { id: 'location', label: `${t.entityLocation} 📍`, icon: MapPin },
    { id: 'artifact', label: `${t.entityArtifact} 🛡️`, icon: Shield },
    { id: 'faction', label: `${t.entityFaction} ⚔️`, icon: Wand2 },
    { id: 'magic_system', label: `${t.entityMagic} ✨`, icon: Sparkles }
  ];

  // Extraer todas las etiquetas únicas presentes en el conjunto de entidades del proyecto
  const projectEntities = entities.filter(
    (e) => !e.projectId || e.projectId === workspace.activeProject.id
  );
  const allProjectTags = Array.from(
    new Set(projectEntities.flatMap((e) => e.tags || []))
  ).filter(Boolean);

  // Filtrado compuesto por Proyecto activo, Búsqueda de texto, Categoría y Tag
  const filteredEntities = projectEntities.filter((e) => {
    const matchesCat = filterCategory === 'all' || e.type === filterCategory;
    const matchesTag = !selectedTag || (e.tags && e.tags.includes(selectedTag));
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || (
      e.name.toLowerCase().includes(query) ||
      (e.role && e.role.toLowerCase().includes(query)) ||
      (e.tagline && e.tagline.toLowerCase().includes(query)) ||
      (e.tags && e.tags.some((t) => t.toLowerCase().includes(query))) ||
      (e.standAbility && e.standAbility.toLowerCase().includes(query))
    );
    return matchesCat && matchesTag && matchesSearch;
  });

  const hasActiveFilters = filterCategory !== 'all' || selectedTag !== null || searchQuery.trim() !== '';

  const clearAllFilters = () => {
    setFilterCategory('all');
    setSelectedTag(null);
    setSearchQuery('');
  };

  // Relaciones vinculadas a la entidad seleccionada
  const entityRelationships = relationships.filter(
    r => r.sourceEntityId === selectedEntity?.id || r.targetEntityId === selectedEntity?.id
  );

  const handleDuplicate = async () => {
    if (!selectedEntity || !onDuplicateEntity) return;
    setDuplicatingFeedback(true);
    await onDuplicateEntity(selectedEntity.id);
    setTimeout(() => {
      setDuplicatingFeedback(false);
    }, 1200);
  };

  return (
    <div className="w-full h-[calc(100vh-4rem)] flex overflow-hidden bg-[#F7F4EE] font-sans">
      {/* Entity Sidebar Navigation (330px) */}
      <aside className="w-80 md:w-[340px] bg-[#EFECE6] border-r border-[#E0DACF] p-3.5 flex flex-col gap-3 flex-shrink-0 select-none overflow-y-auto overflow-x-hidden">

        {/* Sidebar Header & Actions */}
        <div className="flex items-center justify-between border-b border-[#E0DACF] pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-[#F5EBE6] text-[#C86D51] rounded-xl border border-[#ECCDC5]">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-[#2C221E] text-sm leading-tight">World Codex</h1>
              <span className="text-[10px] text-[#A89B8D] font-mono">{projectEntities.length} {t.registeredEntities}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${viewMode === 'cards' ? 'bg-[#2C221E] text-white shadow-2xs' : 'text-[#6E635B] hover:text-[#2C221E]'
                  }`}
                title={pickLocale(lang, { en: 'Cards / Gallery View', es: 'Vista de Tarjetas / Galería', fr: 'Vue cartes / galerie', it: 'Vista Schede / Galleria', pt: 'Visualização em Cartões / Galeria' })}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compact')}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${viewMode === 'compact' ? 'bg-[#2C221E] text-white shadow-2xs' : 'text-[#6E635B] hover:text-[#2C221E]'
                  }`}
                title={pickLocale(lang, { en: 'Compact List View', es: 'Vista Lista Compacta', fr: 'Vue liste compacte', it: 'Vista Lista Compatta', pt: 'Visualização Lista Compacta' })}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={onOpenCreateEntityModal}
              className="p-1.5 px-2.5 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs shrink-0"
              title={pickLocale(lang, { en: 'Create new entity', es: 'Crear nueva entidad', fr: 'Créer une nouvelle entité', it: 'Crea nuova entità', pt: 'Criar nova entidade' })}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.add}</span>
            </button>
          </div>
        </div>

        {/* Unified Search & Filter Bar */}
        <div className="flex flex-col gap-2 shrink-0 bg-[#FFFDFA] border border-[#E0DACF] rounded-2xl p-2.5 shadow-2xs">
          {/* Input de Búsqueda */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-[#A89B8D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchEntityPlaceholder}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[#2C221E] placeholder:text-[#A89B8D] focus:outline-none focus:border-[#C86D51] focus:bg-[#FFFDFA] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A89B8D] hover:text-[#2C221E] p-0.5 rounded cursor-pointer"
                title={pickLocale(lang, { en: 'Clear search', es: 'Borrar búsqueda', fr: 'Effacer la recherche', it: 'Cancella ricerca', pt: 'Limpar pesquisa' })}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Fila de Filtros Dropdown: Categoría + Tags */}
          <div className="flex items-center gap-1.5 w-full">
            {/* Selector de Categoría */}
            <div className="flex-1 min-w-0 relative">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl pl-2 pr-6 py-1 text-[11px] font-semibold text-[#2C221E] focus:outline-none focus:border-[#C86D51] cursor-pointer appearance-none truncate transition-colors"
              >
                <option value="all">🌐 {t.allTypes} ({projectEntities.length})</option>
                <option value="character">👤 {t.entityCharacter} ({projectEntities.filter((e) => e.type === 'character').length})</option>
                <option value="location">📍 {t.entityLocation} ({projectEntities.filter((e) => e.type === 'location').length})</option>
                <option value="artifact">🛡️ {t.entityArtifact} ({projectEntities.filter((e) => e.type === 'artifact').length})</option>
                <option value="faction">⚔️ {t.entityFaction} ({projectEntities.filter((e) => e.type === 'faction').length})</option>
                <option value="magic_system">✨ {t.entityMagic} ({projectEntities.filter((e) => e.type === 'magic_system').length})</option>
              </select>
              <ChevronDown className="w-3 h-3 text-[#A89B8D] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Selector de Tags */}
            {allProjectTags.length > 0 && (
              <div className="flex-1 min-w-0 relative">
                <select
                  value={selectedTag || 'all'}
                  onChange={(e) => setSelectedTag(e.target.value === 'all' ? null : e.target.value)}
                  className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl pl-2 pr-6 py-1 text-[11px] font-semibold text-[#2C221E] focus:outline-none focus:border-[#C86D51] cursor-pointer appearance-none truncate transition-colors"
                >
                  <option value="all">🏷️ Tag: {pickLocale(lang, { en: 'All', es: 'Todos', fr: 'Tous', it: 'Tutti', pt: 'Todos' })}</option>
                  {allProjectTags.map((tag) => (
                    <option key={tag} value={tag}>#{tag}</option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-[#A89B8D] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {/* Botón de Reset si hay filtros activos */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="p-1 bg-[#F5EBE6] hover:bg-[#EBDDD6] text-[#C86D51] border border-[#ECCDC5] rounded-xl transition-colors cursor-pointer shrink-0"
                title={pickLocale(lang, { en: 'Reset all filters', es: 'Restablecer todos los filtros', fr: 'Réinitialiser tous les filtres', it: 'Ripristina tutti i filtri', pt: 'Redefinir todos os filtros' })}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Chips de Filtros Activos (solo si hay alguno activo) */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1 text-[10px] pt-1 border-t border-[#EAE5DC]">
              <span className="text-[9px] font-bold text-[#A89B8D] uppercase tracking-wider">{pickLocale(lang, { en: 'Active:', es: 'Activo:', fr: 'Actif :', it: 'Attivo:', pt: 'Ativo:' })}</span>
              {filterCategory !== 'all' && (
                <span className="bg-[#2C221E] text-white px-2 py-0.5 rounded-lg flex items-center gap-1 font-medium shadow-2xs">
                  <span>{categories.find((c) => c.id === filterCategory)?.label.split(' ')[0] || filterCategory}</span>
                  <button type="button" onClick={() => setFilterCategory('all')} className="hover:text-[#C86D51] cursor-pointer ml-0.5">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {selectedTag && (
                <span className="bg-[#C86D51] text-white px-2 py-0.5 rounded-lg flex items-center gap-1 font-medium shadow-2xs">
                  <span>#{selectedTag}</span>
                  <button type="button" onClick={() => setSelectedTag(null)} className="hover:text-[#2C221E] cursor-pointer ml-0.5">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="bg-[#EFECE6] border border-[#E0DACF] text-[#2C221E] px-2 py-0.5 rounded-lg flex items-center gap-1 font-medium shadow-2xs truncate max-w-[120px]">
                  <span className="truncate">"{searchQuery}"</span>
                  <button type="button" onClick={() => setSearchQuery('')} className="hover:text-[#C86D51] cursor-pointer ml-0.5 shrink-0">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              <span className="text-[10px] text-[#8C7E72] font-mono ml-auto">
                {filteredEntities.length} / {entities.length}
              </span>
            </div>
          )}
        </div>

        {/* Entity List / Cards */}
        <div className="flex flex-col gap-2 w-full min-w-0">
          {filteredEntities.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#9E9287] italic bg-[#FFFDFA]/40 rounded-2xl border border-dashed border-[#E0DACF]">
              {pickLocale(lang, { en: 'No entities match active filters.', es: 'No hay entidades con los filtros activos.', fr: 'Aucune entité ne correspond aux filtres.', it: 'Nessuna entità corrisponde ai filtri attivi.', pt: 'Nenhuma entidade corresponde aos filtros ativos.' })}
            </div>
          ) : viewMode === 'compact' ? (
            /* VISTA COMPACTA */
            <div className="flex flex-col gap-1 w-full min-w-0">
              {filteredEntities.map((ent) => {
                const isSelected = ent.id === selectedEntity?.id;
                return (
                  <button
                    key={ent.id}
                    onClick={() => onSelectEntity(ent)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer border text-xs min-w-0 overflow-hidden ${isSelected
                      ? 'bg-[#FFFDFA] border-[#C86D51] shadow-2xs text-[#2C221E] font-bold'
                      : 'bg-[#FFFDFA]/60 border-transparent hover:border-[#E8E2D5] hover:bg-[#FFFDFA] text-[#6E635B]'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 truncate">
                      <span className="text-xs shrink-0">
                        {ent.type === 'character' ? '👤' : ent.type === 'location' ? '📍' : ent.type === 'artifact' ? '🛡️' : ent.type === 'faction' ? '⚔️' : '✨'}
                      </span>
                      <span className="truncate">{ent.name}</span>
                    </div>
                    {ent.role && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-[#EFECE6] text-[#6E635B] font-mono shrink-0 ml-1">
                        {ent.role}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            /* VISTA TARJETAS / GALERÍA */
            filteredEntities.map((ent) => {
              const isSelected = ent.id === selectedEntity?.id;

              return (
                <button
                  key={ent.id}
                  onClick={() => onSelectEntity(ent)}
                  className={`w-full flex items-start gap-3 p-3 rounded-2xl text-left transition-all cursor-pointer border min-w-0 overflow-hidden ${isSelected
                    ? 'bg-[#FFFDFA] border-[#C86D51] shadow-xs ring-1 ring-[#C86D51]/30'
                    : 'bg-[#FFFDFA]/60 border-[#E8E2D5] hover:bg-[#FFFDFA]'
                    }`}
                >
                  {ent.avatar ? (
                    <img src={ent.avatar} alt={ent.name} className="w-10 h-10 rounded-xl object-cover border border-[#C86D51] shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-xs shrink-0">
                      {ent.name[0]}
                    </div>
                  )}

                  <div className="flex-1 min-w-0 truncate">
                    <div className="font-serif font-bold text-xs text-[#2C221E] truncate">
                      {ent.name}
                    </div>
                    <div className="text-[10px] text-[#6E635B] truncate mt-0.5">
                      {ent.role || ent.type.toUpperCase()}
                    </div>
                    {ent.standAbility && (
                      <div className="text-[9px] text-[#8A6A1C] bg-[#FDF3D8] px-1.5 py-0.5 rounded-md mt-1 font-mono inline-block truncate max-w-full">
                        ✨ {ent.standAbility}
                      </div>
                    )}
                    {ent.tags && ent.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {ent.tags.slice(0, 2).map((t, idx) => (
                          <span key={idx} className="text-[8px] bg-[#EFECE6] text-[#6E635B] px-1.5 py-0.2 rounded font-medium">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Araki Character Sheet / Entity Inspector Canvas */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto bg-[#F7F4EE]">
        {selectedEntity ? (
          <div className="max-w-4xl mx-auto flex flex-col gap-6 animate-in fade-in duration-150">
            {/* Araki Character Profile Header Card */}
            <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row gap-6 relative overflow-hidden bg-paper-texture">
              {/* Concept Art Avatar Frame */}
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl border-2 border-[#C86D51] overflow-hidden shadow-sm flex-shrink-0 bg-[#EFECE6] relative group">
                {selectedEntity.avatar ? (
                  <img src={selectedEntity.avatar} alt={selectedEntity.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-serif text-4xl font-bold">
                    {selectedEntity.name[0]}
                  </div>
                )}
                {onEditEntity && (
                  <button
                    type="button"
                    onClick={() => onEditEntity(selectedEntity)}
                    className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1.5 cursor-pointer backdrop-blur-[2px]"
                    title={pickLocale(lang, { en: 'Change profile photo or edit entity', es: 'Cambiar foto de perfil o editar entidad', fr: 'Changer la photo ou modifier l’entité', it: 'Cambia foto profilo o modifica entità', pt: 'Alterar foto de perfil ou editar entidade' })}
                  >
                    <Camera className="w-5 h-5 text-amber-300" />
                    <span className="text-[11px] font-semibold tracking-wide">{pickLocale(lang, { en: 'Change Photo', es: 'Cambiar Foto', fr: 'Changer la photo', it: 'Cambia Foto', pt: 'Alterar Foto' })}</span>
                  </button>
                )}
              </div>

              {/* Header Details */}
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] text-xs font-semibold px-3 py-0.5 rounded-full border border-[var(--border-default)]">
                        [ {selectedEntity.type.toUpperCase()} ]
                      </span>
                      {selectedEntity.role && (
                        <span className="bg-[var(--accent-subtle)] text-[var(--accent-primary)] text-xs font-semibold px-3 py-0.5 rounded-full border border-[var(--accent-primary)]/30">
                          {selectedEntity.role}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Duplicar Entidad */}
                      {onDuplicateEntity && (
                        <button
                          type="button"
                          onClick={handleDuplicate}
                          title={pickLocale(lang, { en: 'Duplicate entity / Create variant', es: 'Duplicar entidad / Crear variante', fr: 'Dupliquer l’entité / Créer une variante', it: 'Duplica entità / Crea variante', pt: 'Duplicar entidade / Criar variante' })}
                          className="p-1.5 px-3 rounded-xl border border-[#E0DACF] bg-[#FFFDFA] text-[#6E635B] hover:text-[#2C221E] hover:border-[#C86D51] hover:bg-[#F5EBE6]/50 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium shadow-2xs"
                        >
                          {duplicatingFeedback ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-[11px] text-emerald-600 font-bold">{pickLocale(lang, { en: 'Cloned!', es: '¡Clonado!', fr: 'Cloné !', it: 'Clonato!', pt: 'Clonado!' })}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#C86D51]" />
                              <span className="text-[11px]">{t.duplicate}</span>
                            </>
                          )}
                        </button>
                      )}

                      {/* Editar Entidad */}
                      {onEditEntity && (
                        <button
                          type="button"
                          onClick={() => onEditEntity(selectedEntity)}
                          title={pickLocale(lang, { en: 'Edit entity information', es: 'Editar información de la entidad', fr: 'Modifier les infos de l’entité', it: 'Modifica informazioni entità', pt: 'Editar informações da entidade' })}
                          className="p-1.5 px-3 rounded-xl border border-[#E0DACF] bg-[#FFFDFA] text-[#6E635B] hover:text-[#2C221E] hover:border-[#C86D51] hover:bg-[#F5EBE6]/50 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium shadow-2xs"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#C86D51]" />
                          <span className="text-[11px]">{t.edit}</span>
                        </button>
                      )}

                      {/* Eliminar Entidad */}
                      {onDeleteEntity && (
                        <button
                          type="button"
                          onClick={() => setIsDeletingEntity(true)}
                          title={pickLocale(lang, { en: 'Delete from World Codex', es: 'Eliminar del World Codex', fr: 'Supprimer du World Codex', it: 'Elimina dal World Codex', pt: 'Excluir do World Codex' })}
                          className="p-1.5 px-3 rounded-xl border border-red-200 bg-[#FFFDFA] text-red-600 hover:bg-red-50 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium shadow-2xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[11px]">{t.delete}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isDeletingEntity && (
                    <div className="my-2 p-3 bg-red-50 border border-red-200 rounded-2xl flex flex-col gap-2 animate-in fade-in duration-150">
                      <div className="flex items-center gap-2 text-red-800 text-xs font-semibold">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>{pickLocale(lang, { en: `Delete "${selectedEntity.name}" from World Codex?`, es: `¿Eliminar "${selectedEntity.name}" del World Codex?`, fr: `Supprimer « ${selectedEntity.name} » du World Codex ?`, it: `Eliminare "${selectedEntity.name}" dal World Codex?`, pt: `Excluir "${selectedEntity.name}" do World Codex?` })}</span>
                      </div>
                      <p className="text-[11px] text-red-700 leading-snug">
                        {pickLocale(lang, { en: `Mentions in the manuscript (like @${selectedEntity.name}) will automatically convert to plain text.`, es: `Sus menciones en el manuscrito (como @${selectedEntity.name}) se convertirán automáticamente en texto plano sin arroba (${selectedEntity.name}).`, fr: `Les mentions dans le manuscrit (comme @${selectedEntity.name}) seront converties en texte brut.`, it: `Le menzioni nel manoscritto (come @${selectedEntity.name}) verranno convertite in testo normale.`, pt: `As menções no manuscrito (como @${selectedEntity.name}) serão convertidas em texto simples.` })}
                      </p>
                      <div className="flex justify-end gap-2 mt-1">
                        <button
                          onClick={() => setIsDeletingEntity(false)}
                          className="px-3 py-1 bg-white border border-red-200 text-stone-700 text-xs rounded-xl hover:bg-stone-50 cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          onClick={() => {
                            onDeleteEntity?.(selectedEntity.id);
                            setIsDeletingEntity(false);
                          }}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl cursor-pointer shadow-2xs"
                        >
                          {pickLocale(lang, { en: 'Yes, delete entity', es: 'Sí, eliminar entidad', fr: 'Oui, supprimer', it: 'Sì, elimina entità', pt: 'Sim, excluir entidade' })}
                        </button>
                      </div>
                    </div>
                  )}

                  <h1 className="text-3xl font-serif font-bold text-[#2C221E] tracking-tight">
                    {selectedEntity.name}
                  </h1>
                  {selectedEntity.tagline && (
                    <p className="text-xs font-medium text-[#8A6A1C] italic mt-0.5">
                      "{selectedEntity.tagline}"
                    </p>
                  )}

                  {selectedEntity.tags && selectedEntity.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {selectedEntity.tags.map((t, i) => (
                        <span key={i} className="text-[10px] font-bold bg-[#EFECE6] border border-[#E0DACF] text-[#6E635B] px-2 py-0.5 rounded-lg flex items-center gap-1">
                          🏷️ {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-xs text-[#6E635B] leading-relaxed">
                  {renderFormattedMarkdown(selectedEntity.description)}
                </div>

                {selectedEntity.standAbility && (
                  <div className="bg-[#FDF3D8] border border-[#EAD096] p-3 rounded-2xl flex items-center gap-3">
                    <Flame className="w-5 h-5 text-[#C86D51]" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider font-bold text-[#8A6A1C]">
                        Araki Stand / Sovereign Ability
                      </div>
                      <div className="text-xs font-bold text-[#2C221E]">
                        {selectedEntity.standAbility}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Profile Navigation Tabs */}
            <div className="bg-[#EFECE6] p-1.5 rounded-2xl border border-[#E0DACF] flex gap-1 text-xs font-medium text-[#6E635B] shadow-2xs overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveTab('biometrics')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'biometrics'
                  ? 'bg-[#FFFDFA] text-[#2C221E] font-bold shadow-2xs'
                  : 'hover:text-[#2C221E]'
                  }`}
              >
                <Activity className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                <span>{pickLocale(lang, { en: 'Biometrics & Gestures', es: 'Biometría y Gestos', fr: 'Biométrie & Gestes', it: 'Biometria e Gesti', pt: 'Biometria e Gestos' })}</span>
              </button>

              <button
                onClick={() => setActiveTab('psychology')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'psychology'
                  ? 'bg-[#FFFDFA] text-[#2C221E] font-bold shadow-2xs'
                  : 'hover:text-[#2C221E]'
                  }`}
              >
                <Brain className="w-3.5 h-3.5 text-[#5A4570] shrink-0" />
                <span>{pickLocale(lang, { en: 'Psychology & Traumas', es: 'Psicología y Traumas', fr: 'Psychologie & Traumas', it: 'Psicologia e Traumi', pt: 'Psicologia e Traumas' })}</span>
              </button>

              <button
                onClick={() => setActiveTab('skills')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'skills'
                  ? 'bg-[#FFFDFA] text-[#2C221E] font-bold shadow-2xs'
                  : 'hover:text-[#2C221E]'
                  }`}
              >
                <Zap className="w-3.5 h-3.5 text-[#8A6A1C] shrink-0" />
                <span>{pickLocale(lang, { en: 'Skills & Lore', es: 'Habilidades y Lore', fr: 'Compétences & Lore', it: 'Abilità e Lore', pt: 'Habilidades e Lore' })}</span>
              </button>

              <button
                onClick={() => setActiveTab('relationships')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'relationships'
                  ? 'bg-[#FFFDFA] text-[#2C221E] font-bold shadow-2xs'
                  : 'hover:text-[#2C221E]'
                  }`}
              >
                <Heart className="w-3.5 h-3.5 text-[#3B5B38] shrink-0" />
                <span>{pickLocale(lang, { en: 'Relationships', es: 'Relaciones', fr: 'Relations', it: 'Relazioni', pt: 'Relações' })} ({entityRelationships.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('gallery')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'gallery'
                  ? 'bg-[#FFFDFA] text-[#2C221E] font-bold shadow-2xs'
                  : 'hover:text-[#2C221E]'
                  }`}
              >
                <Images className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                <span>{t.gallery} ({selectedEntity.gallery?.length || 0})</span>
              </button>
            </div>

            {/* TAB 1: Biometrics & Gestures */}
            {activeTab === 'biometrics' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-100">
                <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
                  <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#C86D51]" /> Physical Telemetry
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Height</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.height || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Age</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.age || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Birth Date</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.birthDate || t.unknown}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Blood Type / Essence</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.bloodType || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Skin Tone</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.skinColor || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Eye Color</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.eyeColor || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Hair Color</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.hairColor || t.unspecified}
                      </div>
                    </div>

                    <div className="bg-[#F7F4EE] p-3 rounded-2xl border border-[#E0DACF]">
                      <div className="text-[10px] text-[#6E635B] font-medium">Origin Realm</div>
                      <div className="font-bold text-[#2C221E] text-sm mt-0.5">
                        {selectedEntity.biometrics?.origin || t.unspecified}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Habitual Gestures (Araki Style) */}
                <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
                  <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#8A6A1C]" /> Habitual Mannerisms & Gestures
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    {selectedEntity.biometrics?.habitualGestures && selectedEntity.biometrics.habitualGestures.length > 0 ? (
                      selectedEntity.biometrics.habitualGestures.map((gesture, i) => (
                        <div key={i} className="bg-[#FDF3D8] border border-[#F4E3B5] p-3 rounded-2xl text-[#8A6A1C] font-medium flex items-start gap-2">
                          <span>🖐️</span>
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

            {/* TAB 2: Araki Psychology & Traumas */}
            {activeTab === 'psychology' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-100">
                {/* Moral Scale Slider & Alignment */}
                <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
                  <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-[#3B5B38]" /> Moral Alignment Scale
                    </span>
                    <span className="text-xs bg-[#E2EADF] text-[#3B5B38] px-2.5 py-0.5 rounded-full font-bold">
                      {selectedEntity.psychology?.moralAlignment || 'Neutral Good'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex justify-between font-medium text-[#6E635B]">
                      <span>Lawful / Chaotic Index</span>
                      <span className="font-mono font-bold text-[#2C221E]">
                        {selectedEntity.psychology?.moralScore || 78}/100
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#EFECE6] rounded-full overflow-hidden p-0.5 border border-[#E0DACF]">
                      <div
                        className="h-full bg-[#3B5B38] rounded-full transition-all"
                        style={{ width: `${selectedEntity.psychology?.moralScore || 78}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="mt-2 bg-[#F7F4EE] p-4 rounded-2xl border border-[#E0DACF] text-xs">
                    <div className="font-bold text-[#2C221E] mb-1">Core Internal Motivation:</div>
                    <div className="text-[#6E635B] leading-relaxed">
                      {renderFormattedMarkdown(selectedEntity.psychology?.coreDrive || t.unspecified)}
                    </div>
                  </div>
                </div>

                {/* Traumas & Phobias */}
                <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
                  <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-[#5A4570]" /> Past Traumas & Phobias
                  </div>

                  <div className="bg-[#E8E1F0] p-4 rounded-2xl border border-[#D5CBE3] text-xs text-[#5A4570]">
                    <div className="font-bold mb-1">Foundational Trauma Summary:</div>
                    <div className="leading-relaxed">
                      {renderFormattedMarkdown(selectedEntity.psychology?.pastTrauma || t.unspecified)}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 text-xs">
                    <div className="font-bold text-[#6E635B]">Specific Phobias:</div>
                    {selectedEntity.psychology?.phobias && selectedEntity.psychology.phobias.length > 0 ? (
                      selectedEntity.psychology.phobias.map((phobia, i) => (
                        <span key={i} className="bg-[#F7F4EE] border border-[#E0DACF] text-[#2C221E] px-3 py-1.5 rounded-xl font-medium">
                          ⚠️ {phobia}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs italic text-[#9E9287]">{t.unspecified}</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Skills & Lore */}
            {activeTab === 'skills' && (
              <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4 animate-in fade-in duration-100">
                <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#8A6A1C]" /> {pickLocale(lang, { en: 'Combat & Tactical Skills', es: 'Habilidades y Destrezas', fr: 'Compétences', it: 'Abilità', pt: 'Habilidades' })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {selectedEntity.skills && selectedEntity.skills.length > 0 ? (
                    selectedEntity.skills.map((skill, i) => (
                      <div key={i} className="bg-[#FDF3D8] border border-[#F4E3B5] p-3 rounded-2xl text-[#8A6A1C] font-semibold flex items-center gap-2">
                        <span>⚔️</span>
                        <span>{skill}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs italic text-[#9E9287]">{t.unspecified}</p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: Relationship Graph */}
            {activeTab === 'relationships' && (
              <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-4 animate-in fade-in duration-100">
                <div className="font-serif font-bold text-base text-[#2C221E] border-b border-[#E8E2D5] pb-2 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#C86D51]" /> {pickLocale(lang, { en: 'Direct Links & Relationships', es: 'Vínculos y Relaciones Directas', fr: 'Liens et relations directs', it: 'Legami e relazioni dirette', pt: 'Vínculos e Relações Diretas' })}
                  </span>
                  <button
                    onClick={() => onSelectView('graph')}
                    className="bg-[#2C221E] text-white px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-[#C86D51] transition-colors shadow-2xs"
                  >
                    <span>{pickLocale(lang, { en: 'Open Graph Canvas', es: 'Abrir Grafo en Lienzo', fr: 'Ouvrir le graphe', it: 'Apri Grafo', pt: 'Abrir Grafo' })}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex flex-col gap-3 text-xs">
                  {entityRelationships.length > 0 ? (
                    entityRelationships.map((rel) => {
                      const isSource = rel.sourceEntityId === selectedEntity.id;
                      const otherEntityId = isSource ? rel.targetEntityId : rel.sourceEntityId;
                      const otherEntity = entities.find(e => e.id === otherEntityId);
                      const displayLabel = isSource ? rel.label : (rel.reverseLabel || rel.label);
                      const actObj = workspace.activeProject?.acts?.find(a => a.id === rel.actState || a.title === rel.actState);
                      const actDisplay = actObj?.title || (rel.actState && rel.actState !== 'All' ? rel.actState.replace(' State', '') : null);

                      return (
                        <div key={rel.id} className="p-3.5 bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
                          <div className="flex items-center gap-3">
                            {otherEntity?.avatar ? (
                              <img src={otherEntity.avatar} alt={otherEntity.name} className="w-9 h-9 rounded-xl object-cover border border-[#C86D51] shrink-0" />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-xs shrink-0">
                                {otherEntity?.name[0] || 'E'}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#2C221E] text-sm">{otherEntity?.name || 'Unknown Entity'}</span>
                                {actDisplay && (
                                  <span className="text-[9px] bg-[#EFECE6] border border-[#E0DACF] text-[#6E635B] px-1.5 py-0.2 rounded font-mono font-bold">
                                    ⏳ {actDisplay}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#6E635B] mt-0.5 flex items-center gap-1">
                                <span className="font-medium text-[#2C221E]">{displayLabel}</span>
                                {rel.reverseLabel && (
                                  <span className="text-[10px] text-[#A89B8D] font-mono">
                                    (⇄ {isSource ? rel.reverseLabel : rel.label})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span className="bg-[#F5EBE6] text-[#C86D51] px-2.5 py-1 rounded-full font-bold text-[10px] border border-[#ECCDC5] shrink-0">
                            {rel.category}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-[#9E9287] italic text-xs py-6 text-center bg-[#F7F4EE] rounded-2xl border border-[#E0DACF]">
                      No hay vínculos directos registrados aún para esta entidad.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: Image Gallery */}
            {activeTab === 'gallery' && (
              <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xs flex flex-col gap-5 animate-in fade-in duration-100">
                <input
                  ref={galleryFileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    handleAddPhotosToGallery(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E2D5]">
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#2C221E] flex items-center gap-2">
                      <Images className="w-5 h-5 text-[#C86D51]" />
                      {pickLocale(lang, { en: 'Visual Reference Gallery', es: 'Galería de Referencias Visuales', fr: 'Galerie de références visuelles', it: 'Galleria di riferimenti visivi', pt: 'Galeria de Referências Visuais' })}
                      <span className="text-xs font-normal text-[#8A7C72]">
                        ({selectedEntity.gallery?.length || 0})
                      </span>
                    </h3>
                    <p className="text-xs text-[#6E635B] mt-0.5">
                      {pickLocale(lang, { en: 'Save concept art, outfits, and reference photos. Upload files or paste directly with Ctrl + V.', es: 'Guarda conceptos de arte, vestuario y fotos de referencia. Puedes subir archivos o pegar directamente con Ctrl + V.', fr: 'Enregistrez des concepts, tenues et références. Importez ou collez avec Ctrl + V.', it: 'Salva concept art, costumi e foto di riferimento. Carica file o incolla con Ctrl + V.', pt: 'Salve artes conceituais, figurinos e fotos de referência. Envie ou cole com Ctrl + V.' })}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => galleryFileInputRef.current?.click()}
                    className="px-4 py-2 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{pickLocale(lang, { en: 'Upload Photos', es: 'Subir Fotos', fr: 'Importer photos', it: 'Carica foto', pt: 'Enviar fotos' })}</span>
                  </button>
                </div>

                {(!selectedEntity.gallery || selectedEntity.gallery.length === 0) ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center bg-[#F7F4EE] border-2 border-dashed border-[#E0DACF] rounded-2xl gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#F5EBE6] text-[#C86D51] flex items-center justify-center">
                      <Images className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-sm text-[#2C221E]">
                        {pickLocale(lang, { en: `No images in ${selectedEntity.name}'s gallery`, es: `Sin imágenes en la galería de ${selectedEntity.name}`, fr: `Aucune image dans la galerie de ${selectedEntity.name}`, it: `Nessuna immagine nella galleria di ${selectedEntity.name}`, pt: `Nenhuma imagem na galeria de ${selectedEntity.name}` })}
                      </h4>
                      <p className="text-xs text-[#6E635B] mt-1 max-w-sm">
                        {pickLocale(lang, { en: 'Add photos from your computer or copy an image and press Ctrl+V.', es: 'Agrega fotos desde tu equipo o copia una imagen y pulsa Ctrl+V para guardarla aquí.', fr: 'Ajoutez des photos ou collez une image avec Ctrl+V.', it: 'Aggiungi foto dal computer o premi Ctrl+V per incollare.', pt: 'Adicione fotos do seu computador ou pressione Ctrl+V para colar.' })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => galleryFileInputRef.current?.click()}
                      className="mt-1 px-4 py-2 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{pickLocale(lang, { en: 'Upload First Image', es: 'Subir Primera Imagen', fr: 'Importer la première image', it: 'Carica prima immagine', pt: 'Enviar primeira imagem' })}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {selectedEntity.gallery.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="group relative rounded-2xl overflow-hidden border border-[#E0DACF] bg-black/5 aspect-square shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <img
                          src={imgUrl}
                          alt={`${selectedEntity.name} - ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />

                        {/* Overlay interactivo */}
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-between text-white">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono bg-black/60 px-1.5 py-0.5 rounded font-bold">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryImage(idx)}
                              className="p-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white transition-colors cursor-pointer"
                              title={pickLocale(lang, { en: 'Remove photo from gallery', es: 'Eliminar foto de la galería', fr: 'Supprimer la photo de la galerie', it: 'Rimuovi foto dalla galleria', pt: 'Remover foto da galeria' })}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setCodexPreviewImage(imgUrl)}
                              className="p-1.5 rounded-lg bg-black/60 hover:bg-black text-white transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-medium"
                              title={pickLocale(lang, { en: 'Zoom image', es: 'Ver en grande con zoom de rueda', fr: 'Agrandir avec la molette', it: 'Ingrandisci con zoom', pt: 'Ampliar com zoom' })}
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>Zoom</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSetGalleryImageAsAvatar(imgUrl)}
                              className={`p-1.5 rounded-lg text-white transition-colors cursor-pointer text-[10px] font-bold ${selectedEntity.avatar === imgUrl
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-[#C86D51] hover:bg-[#b55b3f]'
                                }`}
                              title={selectedEntity.avatar === imgUrl
                                ? pickLocale(lang, { en: 'This photo is already the current avatar', es: 'Esta foto ya es el avatar actual', fr: 'Cette photo est déjà l’avatar actuel', it: 'Questa foto è già l’avatar attuale', pt: 'Esta foto já é o avatar atual' })
                                : pickLocale(lang, { en: 'Set as main profile photo', es: 'Establecer como foto de perfil principal', fr: 'Définir comme photo de profil principale', it: 'Imposta come foto profilo principale', pt: 'Definir como foto de perfil principal' })}
                            >
                              {selectedEntity.avatar === imgUrl ? '✓ Avatar' : 'Hacer Avatar'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-md mx-auto text-center py-20 text-stone-500">
            Selecciona una entidad en la barra lateral para ver su ficha completa.
          </div>
        )}
      </main>

      {/* Visor de Imagen con Zoom para World Codex */}
      <ImageViewerModal
        isOpen={Boolean(codexPreviewImage)}
        src={codexPreviewImage}
        onClose={() => setCodexPreviewImage(null)}
      />
    </div>
  );
};
