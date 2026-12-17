import React, { useState, useEffect } from 'react';
import { Entity, Relationship, Act } from '../../../types';
import { X, HeartHandshake, Trash2, ArrowRightLeft, Check } from 'lucide-react';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface RelationshipEditorModalProps {
  relationship: Relationship | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (rel: Relationship) => void;
  onDelete?: (relId: string) => void;
  entities: Entity[];
  acts?: Act[];
}

const CATEGORIES: Array<{
  id: 'Ally' | 'Enemy' | 'Rival' | 'Mentor' | 'Romantic' | 'Family' | 'Other';
  color: string;
  bg: string;
  text: string;
}> = [
  { id: 'Ally', color: '#4D8055', bg: 'bg-[#EBF3EC]', text: 'text-[#2E5E35]' },
  { id: 'Enemy', color: '#C85151', bg: 'bg-[#FDF0F0]', text: 'text-[#992626]' },
  { id: 'Rival', color: '#D97724', bg: 'bg-[#FDF4EB]', text: 'text-[#8F480F]' },
  { id: 'Mentor', color: '#7F52A3', bg: 'bg-[#F4EEF8]', text: 'text-[#582F7A]' },
  { id: 'Romantic', color: '#D14B7A', bg: 'bg-[#FDF0F5]', text: 'text-[#8A254B]' },
  { id: 'Family', color: '#3A70B2', bg: 'bg-[#EDF4FD]', text: 'text-[#1F4C82]' },
  { id: 'Other', color: '#8C7E72', bg: 'bg-[#F5F2EC]', text: 'text-[#5E5247]' },
];

export const RelationshipEditorModal: React.FC<RelationshipEditorModalProps> = ({
  relationship,
  isOpen,
  onClose,
  onSave,
  onDelete,
  entities,
  acts = [],
}) => {
  const { t, lang } = useTranslation();

  const [category, setCategory] = useState<'Ally' | 'Enemy' | 'Rival' | 'Mentor' | 'Romantic' | 'Family' | 'Other'>(
    relationship?.category || 'Ally'
  );
  const [label, setLabel] = useState(relationship?.label || '');
  const [reverseLabel, setReverseLabel] = useState(relationship?.reverseLabel || '');
  const [actState, setActState] = useState(relationship?.actState || 'All');
  const [description, setDescription] = useState(relationship?.description || '');

  useEffect(() => {
    if (isOpen && relationship) {
      setCategory(relationship.category || 'Ally');
      setLabel(relationship.label || '');
      setReverseLabel(relationship.reverseLabel || '');
      setActState(relationship.actState || 'All');
      setDescription(relationship.description || '');
    }
  }, [isOpen, relationship]);

  if (!isOpen || !relationship) return null;

  const sourceEntity = entities.find((e) => e.id === relationship.sourceEntityId);
  const targetEntity = entities.find((e) => e.id === relationship.targetEntityId);

  const categoryLabels: Record<typeof CATEGORIES[number]['id'], string> = {
    Ally: pickLocale(lang, { en: 'Ally', es: 'Aliado', fr: 'Allié', it: 'Alleato', pt: 'Aliado' }),
    Enemy: pickLocale(lang, { en: 'Enemy', es: 'Enemigo', fr: 'Ennemi', it: 'Nemico', pt: 'Inimigo' }),
    Rival: pickLocale(lang, { en: 'Rival', es: 'Rival', fr: 'Rival', it: 'Rivale', pt: 'Rival' }),
    Mentor: 'Mentor',
    Romantic: pickLocale(lang, { en: 'Romantic', es: 'Romántico', fr: 'Romantique', it: 'Romantico', pt: 'Romântico' }),
    Family: pickLocale(lang, { en: 'Family', es: 'Familiar', fr: 'Famille', it: 'Famiglia', pt: 'Família' }),
    Other: pickLocale(lang, { en: 'Other / Neutral', es: 'Otro / Neutral', fr: 'Autre / Neutre', it: 'Altro / Neutrale', pt: 'Outro / Neutro' }),
  };

  const handleSave = () => {
    onSave({
      ...relationship,
      category,
      label: label.trim() || category,
      reverseLabel: reverseLabel.trim() || undefined,
      actState: actState || 'All',
      description: description.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-[#FFFDFA] border border-[#E0DACF] rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 text-[#2C221E] font-sans"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE5DC] bg-[#FBF9F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#F5EBE6] text-[#C86D51] flex items-center justify-center border border-[#ECCDC5]">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-sm text-[#2C221E]">
                {pickLocale(lang, { en: 'Edit Narrative Relationship', es: 'Editar Relación Narrativa', fr: 'Modifier la relation', it: 'Modifica Relazione', pt: 'Editar Relação Narrativa' })}
              </h2>
              <p className="text-[11px] text-[#8C7E72]">
                {pickLocale(lang, { en: 'Dynamic link across Graph & Codex', es: 'Vínculo dinámico en el grafo y códice', fr: 'Lien dynamique dans le graphe et le codex', it: 'Legame dinamico tra Grafo e Codex', pt: 'Vínculo dinâmico no grafo e codex' })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#EAE5DC] text-[#8C7E72] hover:text-[#2C221E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5 overflow-y-auto max-h-[70vh]">
          {/* Source & Target Nodes Display */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F7F4EE] border border-[#E8E2D5]">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {sourceEntity?.avatar ? (
                <img
                  src={sourceEntity.avatar}
                  alt={sourceEntity.name}
                  className="w-8 h-8 rounded-lg object-cover border border-[#D5CDBD] shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#EAE5DC] text-[#6E635B] flex items-center justify-center font-bold text-xs shrink-0">
                  {sourceEntity?.name ? sourceEntity.name[0] : '?'}
                </div>
              )}
              <div className="truncate min-w-0">
                <span className="text-[9px] font-mono text-[#8C7E72] uppercase block">{pickLocale(lang, { en: 'Source', es: 'Origen', fr: 'Origine', it: 'Origine', pt: 'Origem' })}</span>
                <span className="font-serif font-bold text-xs text-[#2C221E] truncate block">
                  {sourceEntity?.name || pickLocale(lang, { en: 'Entity 1', es: 'Entidad 1', fr: 'Entité 1', it: 'Entità 1', pt: 'Entidade 1' })}
                </span>
              </div>
            </div>

            <div className="p-1.5 rounded-full bg-[#FFFDFA] border border-[#E0DACF] text-[#8C7E72] shrink-0 shadow-2xs">
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </div>

            <div className="flex items-center gap-2 min-w-0 flex-1 justify-end text-right">
              <div className="truncate min-w-0">
                <span className="text-[9px] font-mono text-[#8C7E72] uppercase block">{pickLocale(lang, { en: 'Target', es: 'Destino', fr: 'Cible', it: 'Destinazione', pt: 'Destino' })}</span>
                <span className="font-serif font-bold text-xs text-[#2C221E] truncate block">
                  {targetEntity?.name || pickLocale(lang, { en: 'Entity 2', es: 'Entidad 2', fr: 'Entité 2', it: 'Entità 2', pt: 'Entidade 2' })}
                </span>
              </div>
              {targetEntity?.avatar ? (
                <img
                  src={targetEntity.avatar}
                  alt={targetEntity.name}
                  className="w-8 h-8 rounded-lg object-cover border border-[#D5CDBD] shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#EAE5DC] text-[#6E635B] flex items-center justify-center font-bold text-xs shrink-0">
                  {targetEntity?.name ? targetEntity.name[0] : '?'}
                </div>
              )}
            </div>
          </div>

          {/* Category Chips */}
          <div>
            <label className="text-xs font-bold text-[#6E635B] block mb-2">
              {pickLocale(lang, { en: 'Link Type / Nature', es: 'Tipo / Naturaleza del Vínculo', fr: 'Type / Nature du lien', it: 'Tipo / Natura del Legame', pt: 'Tipo / Natureza do Vínculo' })}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? `${cat.bg} ${cat.text} border-current ring-2 ring-current/25 shadow-xs scale-[1.02]`
                        : 'bg-[#FFFDFA] border-[#E0DACF] text-[#6E635B] hover:bg-[#F7F4EE]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{categoryLabels[cat.id]}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 ml-auto" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Labels (Direct and Reciprocal) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#6E635B] block mb-1">
                {pickLocale(lang, { en: 'Direct Label', es: 'Etiqueta Directa', fr: 'Libellé direct', it: 'Etichetta Diretta', pt: 'Rótulo Direto' })} ({sourceEntity?.name || 'A'} → {targetEntity?.name || 'B'})
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={pickLocale(lang, { en: 'e.g., Mentor, Older Brother, Ally...', es: 'Ej: Mentor, Hermano Mayor, Aliado...', fr: 'Ex. : Mentor, Allié...', it: 'Es. Mentore, Alleato...', pt: 'Ex.: Mentor, Aliado...' })}
                className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl px-3 py-2 text-xs text-[#2C221E] focus:outline-none focus:border-[#C86D51]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#6E635B] block mb-1">
                {pickLocale(lang, { en: 'Reciprocal Label', es: 'Etiqueta Recíproca', fr: 'Libellé réciproque', it: 'Etichetta Reciproca', pt: 'Rótulo Recíproco' })} ({targetEntity?.name || 'B'} → {sourceEntity?.name || 'A'})
              </label>
              <input
                type="text"
                value={reverseLabel}
                onChange={(e) => setReverseLabel(e.target.value)}
                placeholder={pickLocale(lang, { en: 'e.g., Apprentice, Younger Sibling...', es: 'Ej: Discípulo, Hermano Menor...', fr: 'Ex. : Apprenti, Cadet...', it: 'Es. Apprendista, Fratello minore...', pt: 'Ex.: Aprendiz, Irmão Mais Novo...' })}
                className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl px-3 py-2 text-xs text-[#2C221E] focus:outline-none focus:border-[#C86D51]"
              />
            </div>
          </div>

          {/* Act / Timeline Select */}
          <div>
            <label className="text-[11px] font-bold text-[#6E635B] block mb-1">
              {pickLocale(lang, { en: 'Timeline / Narrative Act', es: 'Línea Temporal / Acto Narrativo', fr: 'Chronologie / Acte narratif', it: 'Linea Temporale / Atto Narrativo', pt: 'Linha do Tempo / Ato Narrativo' })}
            </label>
            <select
              value={actState}
              onChange={(e) => setActState(e.target.value)}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl px-3 py-2 text-xs font-semibold text-[#2C221E] focus:outline-none focus:border-[#C86D51] cursor-pointer"
            >
              <option value="All">{pickLocale(lang, { en: 'All Acts (Constant / Global Link)', es: 'Todos los Actos (Vínculo Constante / Global)', fr: 'Tous les actes (Lien global)', it: 'Tutti gli Atti (Legame Globale)', pt: 'Todos os Atos (Vínculo Global)' })}</option>
              {acts.map((act, idx) => (
                <option key={act.id} value={act.id}>
                  {act.title ? `${act.title} (${pickLocale(lang, { en: 'Act', es: 'Acto', fr: 'Acte', it: 'Atto', pt: 'Ato' })} ${idx + 1})` : `${pickLocale(lang, { en: 'Act', es: 'Acto', fr: 'Acte', it: 'Atto', pt: 'Ato' })} ${idx + 1}`}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-[#A89B8D] mt-1 italic">
              {pickLocale(lang, { en: 'Tie this relationship to a specific Act to reflect how it evolves across the story.', es: 'Vincula la relación a un Acto específico para reflejar cómo evoluciona en la trama.', fr: 'Liez cette relation à un Acte spécifique.', it: 'Collega la relazione a un Atto specifico.', pt: 'Vincule a relação a um Ato específico.' })}
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="text-[11px] font-bold text-[#6E635B] block mb-1">
              {pickLocale(lang, { en: 'Narrative Context or Description', es: 'Contexto o Descripción Narrativa', fr: 'Contexte ou description narrative', it: 'Contesto o Descrizione Narrativa', pt: 'Contexto ou Descrição Narrativa' })}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={pickLocale(lang, { en: 'Describe how they met, sources of conflict, or special dynamics...', es: 'Detalla cómo se conocieron, motivos de conflicto o dinámicas especiales...', fr: 'Détaillez comment ils se sont rencontrés...', it: 'Descrivi come si sono conosciuti...', pt: 'Detalhe como se conheceram...' })}
              rows={3}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-3 text-xs text-[#2C221E] resize-none focus:outline-none focus:border-[#C86D51]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#EAE5DC] bg-[#FBF9F5]">
          {onDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete(relationship.id);
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{pickLocale(lang, { en: 'Delete Link', es: 'Eliminar Vínculo', fr: 'Supprimer le lien', it: 'Elimina legame', pt: 'Excluir vínculo' })}</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-[#6E635B] hover:bg-[#EAE5DC] rounded-xl transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-bold text-white bg-[#C86D51] hover:bg-[#B3593D] rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
