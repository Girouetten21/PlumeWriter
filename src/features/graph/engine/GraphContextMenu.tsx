import React from 'react';
import { Plus, StickyNote as StickyNoteIcon, Maximize2, Sparkles, Trash2, ExternalLink } from 'lucide-react';
import { ContextMenuState } from './graphEngineTypes';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface GraphContextMenuProps {
  state: ContextMenuState;
  onClose: () => void;
  onAddEntity: (canvasX: number, canvasY: number) => void;
  onAddSticky: (canvasX: number, canvasY: number) => void;
  onFitView: () => void;
  onAutoLayout: () => void;
  onOpenCodex?: (entityId: string) => void;
  onDeleteNode?: (nodeId: string) => void;
}

export const GraphContextMenu: React.FC<GraphContextMenuProps> = ({
  state,
  onClose,
  onAddEntity,
  onAddSticky,
  onFitView,
  onAutoLayout,
  onOpenCodex,
  onDeleteNode,
}) => {
  const { t, lang } = useTranslation();
  if (!state.isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: `${Math.min(state.x, window.innerWidth - 220)}px`,
        top: `${Math.min(state.y, window.innerHeight - 220)}px`,
      }}
      className="bg-[#FFFDFA] border border-[#E0DACF] rounded-2xl shadow-2xl p-1.5 z-50 w-54 flex flex-col gap-0.5 animate-in zoom-in-95 duration-100 select-none text-xs text-[#2C221E]"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {state.targetNodeId ? (
        // Context Menu when clicked ON a node
        <>
          <button
            type="button"
            onClick={() => {
              onOpenCodex?.(state.targetNodeId!);
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#F7F4EE] transition-colors cursor-pointer text-left font-medium"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#C86D51]" />
            <span>{t.openInCodex}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDeleteNode?.(state.targetNodeId!);
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-red-50 text-red-600 transition-colors cursor-pointer text-left font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{pickLocale(lang, { en: 'Remove from graph', es: 'Eliminar del grafo', fr: 'Retirer du graphe', it: 'Rimuovi dal grafo', pt: 'Remover do grafo' })}</span>
          </button>
        </>
      ) : (
        // Context Menu when clicked on empty CANVAS
        <>
          <button
            type="button"
            onClick={() => {
              onAddEntity(state.canvasX, state.canvasY);
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#F7F4EE] transition-colors cursor-pointer text-left font-bold text-[#C86D51]"
          >
            <Plus className="w-4 h-4" />
            <span>{pickLocale(lang, { en: 'Create New Entity', es: 'Crear Nueva Entidad', fr: 'Créer une entité', it: 'Crea Nuova Entità', pt: 'Criar Nova Entidade' })}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddSticky(state.canvasX, state.canvasY);
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#F7F4EE] transition-colors cursor-pointer text-left font-medium text-[#8A6A1C]"
          >
            <StickyNoteIcon className="w-3.5 h-3.5" />
            <span>+ {pickLocale(lang, { en: 'New Sticky Note', es: 'Nueva Nota Adhesiva', fr: 'Nouvelle note', it: 'Nuova nota', pt: 'Nova nota' })}</span>
          </button>

          <div className="h-px bg-[#EAE5DC] my-1" />

          <button
            type="button"
            onClick={() => {
              onAutoLayout();
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#F7F4EE] transition-colors cursor-pointer text-left font-medium"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C86D51]" />
            <span>{pickLocale(lang, { en: 'Auto-layout nodes', es: 'Auto-organizar distribución', fr: 'Disposition auto', it: 'Auto-disponi nodi', pt: 'Auto-organizar layout' })}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onFitView();
              onClose();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#F7F4EE] transition-colors cursor-pointer text-left font-medium"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#6E635B]" />
            <span>{pickLocale(lang, { en: 'Fit View', es: 'Encuadrar todo (Fit View)', fr: 'Tout ajuster (Fit View)', it: 'Adatta vista (Fit View)', pt: 'Ajustar visão (Fit View)' })}</span>
          </button>
        </>
      )}
    </div>
  );
};
