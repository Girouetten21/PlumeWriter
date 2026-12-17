import React, { useState } from 'react';
import {
  Search, ZoomIn, ZoomOut, Maximize2, Plus, StickyNote as StickyNoteIcon,
  Sparkles, Filter, RotateCcw, Map, Download, ChevronDown, Check, X
} from 'lucide-react';
import { Act } from '../../../types';
import { AutoLayoutType } from './graphEngineTypes';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface GraphToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterAct: string;
  onFilterActChange: (act: string) => void;
  filterType: string;
  onFilterTypeChange: (type: string) => void;
  filterCategory: string;
  onFilterCategoryChange: (cat: string) => void;
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitView: () => void;
  onApplyLayout: (type: AutoLayoutType) => void;
  isMinimapOpen: boolean;
  onToggleMinimap: () => void;
  onAddEntity: () => void;
  onAddStickyNote: () => void;
  onExport: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  acts?: Act[];
}

export const GraphToolbar: React.FC<GraphToolbarProps> = ({
  searchQuery,
  onSearchChange,
  filterAct,
  onFilterActChange,
  filterType,
  onFilterTypeChange,
  filterCategory,
  onFilterCategoryChange,
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitView,
  onApplyLayout,
  isMinimapOpen,
  onToggleMinimap,
  onAddEntity,
  onAddStickyNote,
  onExport,
  hasActiveFilters,
  onClearFilters,
  acts = [],
}) => {
  const { t, lang } = useTranslation();
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);

  const actOptions = [
    { id: 'all', label: pickLocale(lang, { en: 'All Acts', es: 'Todos los Actos', fr: 'Tous les actes', it: 'Tutti gli atti', pt: 'Todos os atos' }) },
    ...acts.map((a, i) => ({ id: a.id, label: a.title ? `${a.title}` : `Act ${i + 1}` })),
    // Legacy support
    ...(acts.length === 0
      ? [
          { id: 'Act 1 State', label: 'Act 1' },
          { id: 'Act 2 State', label: 'Act 2' },
          { id: 'Act 3 State', label: 'Act 3' },
        ]
      : []),
  ];

  const typeOptions = [
    { id: 'all', label: pickLocale(lang, { en: 'All Types', es: 'Todos los Tipos', fr: 'Tous les types', it: 'Tutti i tipi', pt: 'Todos os tipos' }) },
    { id: 'character', label: `👤 ${t.entityCharacter}` },
    { id: 'location', label: `📍 ${t.entityLocation}` },
    { id: 'artifact', label: `🛡️ ${t.entityArtifact}` },
    { id: 'faction', label: `⚔️ ${t.entityFaction}` },
    { id: 'magic_system', label: `✨ ${t.entityMagic}` },
  ];

  const categoryOptions = [
    { id: 'all', label: pickLocale(lang, { en: 'All Relationships', es: 'Todas las Relaciones', fr: 'Toutes les relations', it: 'Tutte le relazioni', pt: 'Todas as relações' }) },
    { id: 'Ally', label: pickLocale(lang, { en: '🟢 Allies', es: '🟢 Aliados', fr: '🟢 Alliés', it: '🟢 Alleati', pt: '🟢 Aliados' }) },
    { id: 'Enemy', label: pickLocale(lang, { en: '🔴 Enemies', es: '🔴 Enemigos', fr: '🔴 Ennemis', it: '🔴 Nemici', pt: '🔴 Inimigos' }) },
    { id: 'Rival', label: pickLocale(lang, { en: '🟠 Rivals', es: '🟠 Rivales', fr: '🟠 Rivaux', it: '🟠 Rivali', pt: '🟠 Rivais' }) },
    { id: 'Mentor', label: pickLocale(lang, { en: '🟣 Mentors', es: '🟣 Mentores', fr: '🟣 Mentors', it: '🟣 Mentori', pt: '🟣 Mentores' }) },
    { id: 'Romantic', label: pickLocale(lang, { en: '🌸 Romantic', es: '🌸 Románticas', fr: '🌸 Romantique', it: '🌸 Romantico', pt: '🌸 Românticas' }) },
    { id: 'Family', label: pickLocale(lang, { en: '🔵 Family', es: '🔵 Familiares', fr: '🔵 Famille', it: '🔵 Famiglia', pt: '🔵 Familiares' }) },
  ];

  return (
    <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none select-none">
      
      {/* Left Filter & Search Bar */}
      <div className="flex items-center gap-1.5 bg-[#FFFDFA]/95 dark:bg-[#241F1B]/95 backdrop-blur-md border border-[#E0DACF] dark:border-[#3A332C] rounded-2xl p-1.5 shadow-lg pointer-events-auto max-w-full overflow-x-auto">
        {/* Search Input */}
        <div className="relative min-w-[160px] md:min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#A89B8D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={pickLocale(lang, { en: 'Search & highlight entity...', es: 'Buscar y resaltar entidad...', fr: 'Rechercher et surligner...', it: 'Cerca ed evidenzia entità...', pt: 'Buscar e destacar entidade...' })}
            className="w-full bg-[#F7F4EE] dark:bg-[#1B1714] border border-[#E0DACF] dark:border-[#3A332C] rounded-xl pl-8 pr-7 py-1 text-xs text-[#2C221E] dark:text-[#EDE6DC] placeholder:text-[#A89B8D] focus:outline-none focus:border-[#C86D51] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A89B8D] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="h-4 w-px bg-[#E0DACF] dark:bg-[#3A332C] mx-0.5" />

        {/* Act Filter */}
        <select
          value={filterAct}
          onChange={(e) => onFilterActChange(e.target.value)}
          className="bg-[#F7F4EE] dark:bg-[#1B1714] border border-[#E0DACF] dark:border-[#3A332C] rounded-xl px-2 py-1 text-[11px] font-semibold text-[#2C221E] dark:text-[#EDE6DC] focus:outline-none focus:border-[#C86D51] cursor-pointer"
        >
          {actOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        {/* Entity Type Filter */}
        <select
          value={filterType}
          onChange={(e) => onFilterTypeChange(e.target.value)}
          className="bg-[#F7F4EE] dark:bg-[#1B1714] border border-[#E0DACF] dark:border-[#3A332C] rounded-xl px-2 py-1 text-[11px] font-semibold text-[#2C221E] dark:text-[#EDE6DC] focus:outline-none focus:border-[#C86D51] cursor-pointer"
        >
          {typeOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        {/* Category Filter */}
        <select
          value={filterCategory}
          onChange={(e) => onFilterCategoryChange(e.target.value)}
          className="bg-[#F7F4EE] dark:bg-[#1B1714] border border-[#E0DACF] dark:border-[#3A332C] rounded-xl px-2 py-1 text-[11px] font-semibold text-[#2C221E] dark:text-[#EDE6DC] focus:outline-none focus:border-[#C86D51] cursor-pointer"
        >
          {categoryOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="p-1 bg-[#F5EBE6] dark:bg-[#382822] hover:bg-[#EBDDD6] dark:hover:bg-[#45322B] text-[#C86D51] border border-[#ECCDC5] dark:border-[#5C3D32] rounded-xl transition-colors cursor-pointer"
            title={pickLocale(lang, { en: 'Reset filters', es: 'Restablecer filtros', fr: 'Réinitialiser les filtres', it: 'Ripristina filtri', pt: 'Redefinir filtros' })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Right Canvas Actions & Tools */}
      <div className="flex items-center gap-1.5 bg-[#FFFDFA]/95 dark:bg-[#241F1B]/95 backdrop-blur-md border border-[#E0DACF] dark:border-[#3A332C] rounded-2xl p-1.5 shadow-lg pointer-events-auto">
        
        {/* Auto Layout Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setLayoutMenuOpen(!layoutMenuOpen)}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#F7F4EE] dark:bg-[#1B1714] hover:bg-[#EFECE6] dark:hover:bg-[#2C2621] border border-[#E0DACF] dark:border-[#3A332C] rounded-xl text-xs font-semibold text-[#2C221E] dark:text-[#EDE6DC] transition-colors cursor-pointer"
            title="Organizar grafo automáticamente"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C86D51]" />
            <span className="hidden sm:inline">Auto-layout</span>
            <ChevronDown className={`w-3 h-3 text-[#A89B8D] transition-transform ${layoutMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {layoutMenuOpen && (
            <div className="absolute top-full right-0 mt-1 bg-[#FFFDFA] dark:bg-[#241F1B] border border-[#E0DACF] dark:border-[#3A332C] rounded-2xl shadow-xl p-1.5 z-50 w-48 flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => {
                  onApplyLayout('force');
                  setLayoutMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-[#2C221E] dark:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] cursor-pointer text-left font-medium"
              >
                <span>⚡</span>
                <div>
                  <div className="font-semibold">Fuerza Dirigida</div>
                  <div className="text-[10px] text-[#A89B8D]">Equilibrio orgánico de resortes</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyLayout('circular');
                  setLayoutMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-[#2C221E] dark:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] cursor-pointer text-left font-medium"
              >
                <span>⭕</span>
                <div>
                  <div className="font-semibold">Circular / Radial</div>
                  <div className="text-[10px] text-[#A89B8D]">Agrupado por categorías</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyLayout('hierarchy');
                  setLayoutMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-[#2C221E] dark:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] cursor-pointer text-left font-medium"
              >
                <span>🌲</span>
                <div>
                  <div className="font-semibold">Jerárquico</div>
                  <div className="text-[10px] text-[#A89B8D]">Árbol de arriba hacia abajo</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyLayout('grid');
                  setLayoutMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-[#2C221E] dark:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] cursor-pointer text-left font-medium"
              >
                <span>🔲</span>
                <div>
                  <div className="font-semibold">Cuadrícula</div>
                  <div className="text-[10px] text-[#A89B8D]">Alineación limpia en rejilla</div>
                </div>
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-[#E0DACF] dark:bg-[#3A332C] mx-0.5" />

        {/* Zoom Controls */}
        <button
          type="button"
          onClick={onZoomOut}
          className="p-1.5 rounded-xl text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
          title="Alejar zoom"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] font-mono font-bold text-[#6E635B] dark:text-[#A89E92] min-w-[34px] text-center">
          {Math.round(zoomLevel * 100)}%
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          className="p-1.5 rounded-xl text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
          title={pickLocale(lang, { en: 'Zoom in', es: 'Acercar zoom', fr: 'Zoom avant', it: 'Ingrandisci', pt: 'Aumentar zoom' })}
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onFitView}
          className="p-1.5 rounded-xl text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
          title={pickLocale(lang, { en: 'Fit entire graph in view', es: 'Encuadrar todo el grafo (Fit View)', fr: 'Ajuster tout le graphe', it: 'Adatta tutto il grafo', pt: 'Ajustar todo o grafo' })}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#E0DACF] dark:bg-[#3A332C] mx-0.5" />

        {/* Minimap Toggle */}
        <button
          type="button"
          onClick={onToggleMinimap}
          className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
            isMinimapOpen ? 'bg-[#2C221E] dark:bg-[#C86D51] text-white shadow-2xs' : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621]'
          }`}
          title={pickLocale(lang, { en: 'Show / Hide Minimap', es: 'Mostrar/Ocultar Minimapa', fr: 'Afficher / Masquer la minicarte', it: 'Mostra / Nascondi Minimappa', pt: 'Mostrar / Ocultar Minimapa' })}
        >
          <Map className="w-3.5 h-3.5" />
        </button>

        {/* Export Button */}
        <button
          type="button"
          onClick={onExport}
          className="p-1.5 rounded-xl text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#F7F4EE] dark:hover:bg-[#2C2621] transition-colors cursor-pointer"
          title={pickLocale(lang, { en: 'Export graph as SVG', es: 'Exportar grafo como imagen SVG / PNG', fr: 'Exporter le graphe en SVG', it: 'Esporta grafo come SVG', pt: 'Exportar grafo como SVG' })}
        >
          <Download className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#E0DACF] dark:bg-[#3A332C] mx-0.5" />

        {/* Add Sticky Note */}
        <button
          type="button"
          onClick={onAddStickyNote}
          className="flex items-center gap-1 px-2.5 py-1 bg-[#FDF3D8] dark:bg-[#382F1D] hover:bg-[#F4E3B5] dark:hover:bg-[#483B25] border border-[#E6C762] dark:border-[#5A4A28] text-[#8A6A1C] dark:text-[#E5BE72] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          title={pickLocale(lang, { en: 'Create new sticky note', es: 'Crear nueva nota adhesiva', fr: 'Nouvelle note', it: 'Nuova nota', pt: 'Nova nota' })}
        >
          <StickyNoteIcon className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{pickLocale(lang, { en: 'Note', es: 'Nota', fr: 'Note', it: 'Nota', pt: 'Nota' })}</span>
        </button>

        {/* Add Entity */}
        <button
          type="button"
          onClick={onAddEntity}
          className="flex items-center gap-1 px-2.5 py-1 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
          title={pickLocale(lang, { en: 'Create new entity in Codex & graph', es: 'Crear nueva entidad en Códice y grafo', fr: 'Créer une entité', it: 'Crea nuova entità', pt: 'Criar nova entidade' })}
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{pickLocale(lang, { en: 'Entity', es: 'Entidad', fr: 'Entité', it: 'Entità', pt: 'Entidade' })}</span>
        </button>
      </div>
    </div>
  );
};
