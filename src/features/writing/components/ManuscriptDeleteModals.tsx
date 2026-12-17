import React from 'react';
import { AlertTriangle, StickyNote } from 'lucide-react';
import type { WritingStickyNote } from '../useWritingStickyNotes';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface DeletingTreeItem {
  type: 'act' | 'chapter' | 'scene';
  id: string;
  title: string;
  description: string;
}

interface ManuscriptDeleteModalsProps {
  deletingTreeItem: DeletingTreeItem | null;
  onCancelDeleteTreeItem: () => void;
  onConfirmDeleteTreeItem: () => void;
  deletingPageIndex: number | null;
  stickyNotes: WritingStickyNote[];
  keepNotesOnPageDelete: boolean;
  onToggleKeepNotes: (keep: boolean) => void;
  onCancelDeletePage: () => void;
  onConfirmDeletePage: () => void;
  cancelLabel: string;
}

export const ManuscriptDeleteModals: React.FC<ManuscriptDeleteModalsProps> = ({
  deletingTreeItem,
  onCancelDeleteTreeItem,
  onConfirmDeleteTreeItem,
  deletingPageIndex,
  stickyNotes,
  keepNotesOnPageDelete,
  onToggleKeepNotes,
  onCancelDeletePage,
  onConfirmDeletePage,
  cancelLabel,
}) => {
  const { t, lang } = useTranslation();
  const notesOnDeletingPage =
    deletingPageIndex !== null
      ? stickyNotes.filter((n) => (n.pageIndex ?? 0) === deletingPageIndex)
      : [];

  return (
    <>
      {deletingTreeItem && (
        <div className="fixed inset-0 bg-[#2C221E]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150 border-t-4 border-t-red-600">
            <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>
                {pickLocale(lang, { en: 'Delete', es: '¿Eliminar', fr: 'Supprimer', it: 'Eliminare', pt: 'Excluir' })}{' '}
                {deletingTreeItem.type === 'act'
                  ? pickLocale(lang, { en: 'Act', es: 'Acto', fr: 'l’acte', it: 'Atto', pt: 'Ato' })
                  : deletingTreeItem.type === 'chapter'
                    ? pickLocale(lang, { en: 'Chapter', es: 'Capítulo', fr: 'le chapitre', it: 'Capitolo', pt: 'Capítulo' })
                    : pickLocale(lang, { en: 'Scene', es: 'Escena', fr: 'la scène', it: 'Scena', pt: 'Cena' })}
                ?
              </span>
            </div>
            <p className="text-xs text-[#6E635B] leading-relaxed">
              {deletingTreeItem.description}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E2D5]">
              <button
                onClick={onCancelDeleteTreeItem}
                className="px-3 py-1.5 rounded-xl text-xs text-[#6E635B] hover:bg-[#F7F4EE] font-medium cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                onClick={onConfirmDeleteTreeItem}
                className="px-4 py-1.5 rounded-xl text-xs bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer shadow-sm transition-colors"
              >
                {pickLocale(lang, { en: 'Yes, delete', es: 'Sí, eliminar', fr: 'Oui, supprimer', it: 'Sì, elimina', pt: 'Sim, excluir' })}
              </button>
            </div>
          </div>
        </div>
      )}

      {deletingPageIndex !== null && (
        <div className="fixed inset-0 bg-[#2C221E]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150 border-t-4 border-t-red-600">
            <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{pickLocale(lang, { en: `Delete ${t.sheetLabel} ${deletingPageIndex + 1}?`, es: `¿Eliminar Hoja ${deletingPageIndex + 1}?`, fr: `Supprimer Feuille ${deletingPageIndex + 1} ?`, it: `Eliminare Foglio ${deletingPageIndex + 1}?`, pt: `Excluir Folha ${deletingPageIndex + 1}?` })}</span>
            </div>
            <p className="text-xs text-[#6E635B] leading-relaxed">
              {pickLocale(lang, { en: `All content and paragraphs on Sheet ${deletingPageIndex + 1} of this scene will be removed.`, es: `Se eliminará el contenido y los párrafos pertenecientes a la Hoja ${deletingPageIndex + 1} de la escena actual.`, fr: `Le contenu de la Feuille ${deletingPageIndex + 1} sera supprimé.`, it: `Il contenuto del Foglio ${deletingPageIndex + 1} verrà eliminato.`, pt: `O conteúdo da Folha ${deletingPageIndex + 1} será excluído.` })}
            </p>

            {notesOnDeletingPage.length > 0 && (
              <div className="flex flex-col gap-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <StickyNote className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {pickLocale(lang, { en: `This sheet has ${notesOnDeletingPage.length} sticky note(s)`, es: `Esta hoja tiene ${notesOnDeletingPage.length} nota(s) adhesiva(s)`, fr: `Cette feuille contient ${notesOnDeletingPage.length} note(s)`, it: `Questo foglio ha ${notesOnDeletingPage.length} nota/e`, pt: `Esta folha tem ${notesOnDeletingPage.length} nota(s)` })}
                  </span>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-[#2C221E] dark:text-[#EAE5DF] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={keepNotesOnPageDelete}
                    onChange={(e) => onToggleKeepNotes(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#C86D51] focus:ring-[#C86D51]"
                  />
                  <span>{pickLocale(lang, { en: 'Keep notes (move to "Unassigned")', es: 'Conservar notas (guardar en sección "Sin asignar")', fr: 'Conserver les notes (« Non assigné »)', it: 'Mantieni note ("Non assegnato")', pt: 'Manter notas ("Não atribuído")' })}</span>
                </label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E2D5]">
              <button
                onClick={onCancelDeletePage}
                className="px-3 py-1.5 rounded-xl text-xs text-[#6E635B] hover:bg-[#F7F4EE] font-medium cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                onClick={onConfirmDeletePage}
                className="px-4 py-1.5 rounded-xl text-xs bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer shadow-sm transition-colors"
              >
                {pickLocale(lang, { en: 'Yes, delete sheet', es: 'Sí, eliminar hoja', fr: 'Oui, supprimer', it: 'Sì, elimina foglio', pt: 'Sim, excluir folha' })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
