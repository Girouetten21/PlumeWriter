import React, { useState, useEffect } from 'react';
import {
  History,
  X,
  Plus,
  Trash2,
  RotateCcw,
  Clock,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Users,
  Share2,
  Layers,
  FileText
} from 'lucide-react';
import {
  getSnapshotsList,
  createManualSnapshot,
  restoreSnapshotPoint,
  deleteSnapshotPoint,
} from '../services/snapshotService';
import type { Snapshot } from '../db/db';
import { useTranslation, pickLocale } from '../i18n/translations';

interface SnapshotsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SnapshotsModal: React.FC<SnapshotsModalProps> = ({ isOpen, onClose }) => {
  const { t, lang } = useTranslation();
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [snapshotToRestore, setSnapshotToRestore] = useState<Snapshot | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  // Cargar snapshots al abrir el modal
  const loadSnapshots = async () => {
    setIsLoading(true);
    try {
      const list = await getSnapshotsList();
      setSnapshots(list);
    } catch (err) {
      console.error('Error al cargar lista de instantáneas:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSnapshots();
      setStatusMsg(null);
      setSnapshotToRestore(null);
    }
  }, [isOpen]);

  // Cerrar con tecla Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreateSnapshot = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    try {
      await createManualSnapshot(newLabel);
      setNewLabel('');
      setStatusMsg({ type: 'success', text: 'Instantánea creada con éxito en IndexedDB' });
      await loadSnapshots();
    } catch {
      setStatusMsg({ type: 'error', text: 'No se pudo crear la instantánea' });
    } finally {
      setIsLoading(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleConfirmRestore = async () => {
    if (!snapshotToRestore) return;
    setIsRestoring(true);
    try {
      await restoreSnapshotPoint(snapshotToRestore);
      setStatusMsg({
        type: 'success',
        text: `Restaurado con éxito a "${snapshotToRestore.label}"`,
      });
      setSnapshotToRestore(null);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch {
      setStatusMsg({ type: 'error', text: 'Error al restaurar el punto seleccionado' });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleDeleteSnapshot = async (id: string, label: string) => {
    try {
      await deleteSnapshotPoint(id);
      setSnapshots((prev) => prev.filter((s) => s.id !== id));
      setStatusMsg({ type: 'info', text: `Instantánea "${label}" eliminada` });
      setTimeout(() => setStatusMsg(null), 3000);
    } catch {
      setStatusMsg({ type: 'error', text: 'No se pudo eliminar la instantánea' });
    }
  };

  const formatRelativeTime = (timestamp: number) => {
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return 'hace unos segundos';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `hace ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `hace ${diffHours} h`;
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="snapshots-modal-title"
        className="bg-[#FFFDFA] border border-[#E0DACF] rounded-3xl w-full max-w-2xl max-h-[88vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E0DACF] flex items-center justify-between bg-[#F7F4EE]/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C86D51]/15 text-[#C86D51] flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="snapshots-modal-title" className="font-serif font-bold text-lg text-[#2C221E]">
                  {pickLocale(lang, { en: 'Snapshots Explorer', es: 'Explorador de Instantáneas', fr: 'Explorateur d’instantanés', it: 'Esplora Istantanee', pt: 'Explorador de Snapshots' })}
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#6E635B] border border-[#E0DACF]">
                  {snapshots.length} / 12
                </span>
              </div>
              <p className="text-xs text-[#6E635B]">
                {pickLocale(lang, { en: 'Periodic recovery points saved locally in IndexedDB', es: 'Puntos de recuperación periódicos guardados localmente en IndexedDB', fr: 'Points de restauration locaux dans IndexedDB', it: 'Punti di ripristino locali in IndexedDB', pt: 'Pontos de recuperação locais no IndexedDB' })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#6E635B] hover:text-[#2C221E] hover:bg-[#EFECE6] transition-colors cursor-pointer"
            title={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notificaciones */}
        {statusMsg && (
          <div
            className={`px-6 py-2.5 text-xs font-medium flex items-center gap-2 transition-all ${
              statusMsg.type === 'success'
                ? 'bg-[#3B5B38]/15 text-[#3B5B38] border-b border-[#3B5B38]/20'
                : statusMsg.type === 'error'
                ? 'bg-rose-50 text-rose-700 border-b border-rose-200'
                : 'bg-[#F7F4EE] text-[#6E635B] border-b border-[#E0DACF]'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : statusMsg.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <History className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Formulario de Nueva Instantánea Manual */}
        <form
          onSubmit={handleCreateSnapshot}
          className="px-6 py-3.5 bg-[#FAF8F5] border-b border-[#E0DACF] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder={pickLocale(lang, { en: 'Optional label (e.g., Before the final act)...', es: 'Etiqueta opcional (ej: Antes de la batalla final)...', fr: 'Libellé optionnel...', it: 'Etichetta opzionale...', pt: 'Rótulo opcional...' })}
            className="flex-1 bg-white border border-[#E0DACF] rounded-xl px-3.5 py-2 text-xs text-[#2C221E] placeholder-[#9E9287] focus:outline-none focus:border-[#C86D51] focus:ring-1 focus:ring-[#C86D51]"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 bg-[#C86D51] hover:bg-[#B25C42] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{pickLocale(lang, { en: 'Create snapshot', es: 'Crear instantánea', fr: 'Créer instantané', it: 'Crea istantanea', pt: 'Criar snapshot' })}</span>
          </button>
        </form>

        {/* Lista de Instantáneas */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {isLoading && snapshots.length === 0 ? (
            <div className="text-center py-12 text-xs text-[#9E9287]">
              {pickLocale(lang, { en: 'Loading restore points…', es: 'Cargando puntos de restauración…', fr: 'Chargement des points de restauration…', it: 'Caricamento punti di ripristino…', pt: 'Carregando pontos de restauração…' })}
            </div>
          ) : snapshots.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-[#E0DACF] rounded-2xl p-6">
              <History className="w-8 h-8 text-[#9E9287] mx-auto mb-2 opacity-50" />
              <p className="font-serif font-bold text-sm text-[#2C221E]">
                {pickLocale(lang, { en: 'No snapshots saved yet', es: 'No hay instantáneas guardadas todavía', fr: 'Aucun instantané enregistré', it: 'Nessuna istantanea salvata', pt: 'Nenhum snapshot salvo ainda' })}
              </p>
              <p className="text-xs text-[#6E635B] mt-1 max-w-sm mx-auto">
                {pickLocale(lang, { en: 'Automatic snapshots are captured every 30 minutes while you write, or you can create one right now.', es: 'El sistema crea instantáneas periódicas automáticas cada 30 minutos mientras escribes, o puedes crear una ahora mismo.', fr: 'Des instantanés automatiques sont créés toutes les 30 minutes.', it: 'Le istantanee automatiche vengono create ogni 30 minuti.', pt: 'Snapshots automáticos são criados a cada 30 minutos.' })}
              </p>
              <button
                type="button"
                onClick={() => handleCreateSnapshot()}
                className="mt-4 px-4 py-2 bg-[#FFFDFA] border border-[#E0DACF] hover:border-[#C86D51] text-[#2C221E] rounded-xl text-xs font-semibold shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#C86D51]" />
                <span>{pickLocale(lang, { en: 'Create first snapshot', es: 'Crear la primera instantánea', fr: 'Créer le premier instantané', it: 'Crea prima istantanea', pt: 'Criar primeiro snapshot' })}</span>
              </button>
            </div>
          ) : (
            snapshots.map((snap) => {
              const isAuto = snap.label.toLowerCase().includes('periódica') || snap.label.toLowerCase().includes('auto');
              const d = snap.data;
              const pCount = d.projects?.length || 0;
              const eCount = d.entities?.length || 0;
              const nCount = d.graphNodes?.length || 0;
              const mCount = d.matrixEvents?.length || 0;

              return (
                <div
                  key={snap.id}
                  className="bg-white border border-[#E0DACF] hover:border-[#C86D51]/50 rounded-2xl p-4 transition-all shadow-2xs hover:shadow-xs flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isAuto ? 'bg-blue-50 text-blue-600' : 'bg-[#C86D51]/10 text-[#C86D51]'
                        }`}
                      >
                        {isAuto ? <Clock className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-xs text-[#2C221E] truncate">
                          {snap.label}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#9E9287]">
                          <span>{new Date(snap.createdAt).toLocaleString()}</span>
                          <span>•</span>
                          <span className="font-medium text-[#6E635B]">
                            {formatRelativeTime(snap.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSnapshotToRestore(snap)}
                        className="px-3 py-1.5 rounded-xl bg-[#F7F4EE] hover:bg-[#C86D51] text-[#2C221E] hover:text-white border border-[#E0DACF] text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                        title={pickLocale(lang, { en: 'Restore database to this snapshot', es: 'Restaurar base de datos a este punto', fr: 'Restaurer la base à cet instantané', it: 'Ripristina il database a questo punto', pt: 'Restaurar banco de dados para este ponto' })}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{pickLocale(lang, { en: 'Restore', es: 'Restaurar', fr: 'Restaurer', it: 'Ripristina', pt: 'Restaurar' })}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnapshot(snap.id, snap.label)}
                        className="p-1.5 rounded-xl text-[#9E9287] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title={pickLocale(lang, { en: 'Delete snapshot', es: 'Eliminar instantánea', fr: 'Supprimer l’instantané', it: 'Elimina istantanea', pt: 'Excluir snapshot' })}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Resumen de elementos de la instantánea */}
                  <div className="flex items-center gap-3 text-[11px] text-[#6E635B] bg-[#F7F4EE]/50 px-2.5 py-1.5 rounded-xl border border-[#E0DACF]/50">
                    <span className="flex items-center gap-1">
                      <FolderOpen className="w-3 h-3 text-[#3B5B38]" /> {pCount} {t.projects}
                    </span>
                    <span className="text-[#E0DACF]">•</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#8A6A1C]" /> {eCount} {pickLocale(lang, { en: 'Entities', es: 'Entidades', fr: 'Entités', it: 'Entità', pt: 'Entidades' })}
                    </span>
                    <span className="text-[#E0DACF]">•</span>
                    <span className="flex items-center gap-1">
                      <Share2 className="w-3 h-3 text-[#6366F1]" /> {nCount} {pickLocale(lang, { en: 'Nodes', es: 'Nodos', fr: 'Nœuds', it: 'Nodi', pt: 'Nós' })}
                    </span>
                    <span className="text-[#E0DACF]">•</span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-[#C86D51]" /> {mCount} {pickLocale(lang, { en: 'Events', es: 'Eventos', fr: 'Événements', it: 'Eventi', pt: 'Eventos' })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F7F4EE]/70 border-t border-[#E0DACF] flex items-center justify-between text-xs text-[#6E635B]">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#3B5B38]" /> {pickLocale(lang, { en: 'Periodic auto-snapshot active (every 30 min)', es: 'Auto-guardado periódico activo (cada 30 min)', fr: 'Instantanés auto actifs (30 min)', it: 'Salvataggio automatico ogni 30 min', pt: 'Auto-snapshot ativo (30 min)' })}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white border border-[#E0DACF] text-xs font-semibold text-[#2C221E] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>

      {/* Sub-modal de Confirmación de Restauración de Snapshot */}
      {snapshotToRestore && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans animate-in fade-in duration-100">
          <div className="bg-[#FFFDFA] border border-[#E0DACF] rounded-2xl w-full max-w-md shadow-2xl p-6 flex flex-col gap-4 animate-in zoom-in-95 duration-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C86D51]/15 text-[#C86D51] flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-[#2C221E]">
                  {pickLocale(lang, { en: 'Restore to this point?', es: '¿Restaurar a este punto?', fr: 'Restaurer ce point ?', it: 'Ripristinare questo punto?', pt: 'Restaurar este ponto?' })}
                </h3>
                <p className="text-xs text-[#6E635B]">
                  <strong className="text-[#2C221E]">{snapshotToRestore.label}</strong>
                </p>
              </div>
            </div>

            <p className="text-xs text-[#4A3E39] leading-relaxed">
              {pickLocale(lang, { en: `Your current local database will be replaced by this snapshot (${new Date(snapshotToRestore.createdAt).toLocaleString()}). Any unsaved changes will be lost.`, es: `La base de datos actual será reemplazada por los datos capturados en esta instantánea (${new Date(snapshotToRestore.createdAt).toLocaleString()}). Cualquier cambio no guardado en la sesión actual se perderá.`, fr: `La base actuelle sera remplacée par cet instantané (${new Date(snapshotToRestore.createdAt).toLocaleString()}).`, it: `Il database attuale verrà sostituito da questa istantanea (${new Date(snapshotToRestore.createdAt).toLocaleString()}).`, pt: `O banco atual será substituído por este snapshot (${new Date(snapshotToRestore.createdAt).toLocaleString()}).` })}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setSnapshotToRestore(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E635B] hover:text-[#2C221E] hover:bg-[#F7F4EE] transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={handleConfirmRestore}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#C86D51] text-white hover:bg-[#B25C42] shadow-sm transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRestoring ? 'Restaurando…' : 'Sí, Restaurar Ahora'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
