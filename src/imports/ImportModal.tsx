import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  FileCode,
  X,
  CheckCircle2,
  AlertCircle,
  FolderPlus,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Layers,
  ArrowRight
} from 'lucide-react';
import {
  parseFileToManuscript,
  createProjectFromImport,
  appendImportToProject,
  type ImportOptions,
} from './importPipeline';
import type { ParsedManuscript } from './markdownParser';
import { useWorkspace } from '../context/WorkspaceContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation, pickLocale } from '../i18n/translations';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose }) => {
  const { activeProject } = useWorkspace();
  const navigate = useNavigate();
  const { t, lang } = useTranslation();

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedManuscript | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Opciones de configuración
  const [importMode, setImportMode] = useState<'new_project' | 'append_to_current'>('new_project');
  const [projectTitle, setProjectTitle] = useState('');
  const [universeTag, setUniverseTag] = useState('Alta Fantasía');
  const [expandedActs, setExpandedActs] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessFile = async (file: File) => {
    setErrorMsg(null);
    setSelectedFile(file);
    setIsParsing(true);
    try {
      const parsed = await parseFileToManuscript(file);
      setParsedData(parsed);
      setProjectTitle(parsed.title);
      // Expandir primer acto por defecto
      if (parsed.acts[0]) {
        setExpandedActs({ [parsed.acts[0].id]: true });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al procesar el archivo');
      setParsedData(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedData) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const finalParsed: ParsedManuscript = {
        ...parsedData,
        title: projectTitle.trim() || parsedData.title,
      };

      if (importMode === 'new_project') {
        const newProj = await createProjectFromImport(finalParsed, { universeTag });
        onClose();
        navigate(`/writing/${newProj.id}`);
      } else {
        if (!activeProject) throw new Error('No hay proyecto activo para anexar');
        const updatedProj = await appendImportToProject(finalParsed, activeProject);
        onClose();
        navigate(`/writing/${updatedProj.id}`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al completar la importación');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleAct = (actId: string) => {
    setExpandedActs((prev) => ({ ...prev, [actId]: !prev[actId] }));
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setParsedData(null);
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans animate-in fade-in duration-150">
      <div className="bg-[#FFFDFA] border border-[#E0DACF] rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E0DACF] flex items-center justify-between bg-[#F7F4EE]/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C86D51]/15 text-[#C86D51] flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-[#2C221E]">
                {pickLocale(lang, { en: 'Manuscript Importer', es: 'Importador de Manuscrito', fr: 'Importateur de manuscrit', it: 'Importatore manoscritto', pt: 'Importador de Manuscrito' })}
              </h2>
              <p className="text-xs text-[#6E635B]">
                {pickLocale(lang, { en: 'Parses Markdown (.md) and Word (.docx) files into acts, chapters, and scenes', es: 'Analiza archivos Markdown (.md) y Word (.docx) convirtiéndolos en actos, capítulos y escenas', fr: 'Analyse les fichiers Markdown (.md) et Word (.docx) en actes, chapitres et scènes', it: 'Analizza file Markdown (.md) e Word (.docx) in atti, capitoli e scene', pt: 'Analisa arquivos Markdown (.md) e Word (.docx) em atos, capítulos e cenas' })}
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

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!parsedData ? (
            /* Drag and Drop Zone */
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-10 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-[#C86D51] bg-[#C86D51]/5 scale-[0.99]'
                  : 'border-[#E0DACF] bg-[#FAF8F5] hover:border-[#C86D51]/50 hover:bg-[#F7F4EE]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown,.txt,.docx"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#E0DACF] text-[#C86D51] flex items-center justify-center shadow-xs">
                {isParsing ? (
                  <div className="w-6 h-6 rounded-full border-2 border-[#C86D51] border-t-transparent animate-spin" />
                ) : (
                  <UploadCloud className="w-7 h-7" />
                )}
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm text-[#2C221E]">
                  {isParsing
                    ? 'Analizando estructura del manuscrito…'
                    : 'Arrastra y suelta tu manuscrito aquí'}
                </h3>
                <p className="text-xs text-[#6E635B] mt-1">
                  Formatos compatibles: <strong>Markdown (.md)</strong>, <strong>Microsoft Word (.docx)</strong> y texto plano (.txt)
                </p>
              </div>
              <button
                type="button"
                className="mt-2 px-4 py-2 bg-white border border-[#E0DACF] text-[#2C221E] rounded-xl text-xs font-semibold shadow-2xs hover:border-[#C86D51] transition-all"
              >
                Explorar archivos en mi equipo
              </button>
            </div>
          ) : (
            /* Previsualización del Manuscrito Analizado */
            <div className="space-y-4">
              {/* Resumen del archivo analizado */}
              <div className="bg-[#FAF8F5] border border-[#E0DACF] rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#E0DACF] text-[#3B5B38] flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-xs text-[#2C221E] truncate max-w-sm">
                      {selectedFile?.name}
                    </h4>
                    <p className="text-[11px] text-[#6E635B]">
                      {parsedData.totalWords.toLocaleString()} palabras • {parsedData.chapterCount} capítulos detectados
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetSelection}
                  className="text-xs text-[#C86D51] hover:underline font-medium cursor-pointer"
                >
                  Cambiar archivo
                </button>
              </div>

              {/* Opciones de destino */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-[#2C221E] uppercase tracking-wider block">
                  Destino de la importación
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`border rounded-2xl p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                      importMode === 'new_project'
                        ? 'border-[#C86D51] bg-[#C86D51]/5 shadow-xs'
                        : 'border-[#E0DACF] bg-white hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      value="new_project"
                      checked={importMode === 'new_project'}
                      onChange={() => setImportMode('new_project')}
                      className="mt-0.5 text-[#C86D51] focus:ring-[#C86D51]"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-[#2C221E]">
                        <FolderPlus className="w-3.5 h-3.5 text-[#C86D51]" />
                        <span>{pickLocale(lang, { en: 'Create New Project', es: 'Crear nuevo Proyecto', fr: 'Créer un nouveau projet', it: 'Crea nuovo Progetto', pt: 'Criar novo Projeto' })}</span>
                      </div>
                      <p className="text-[11px] text-[#6E635B] mt-0.5">
                        {pickLocale(lang, { en: 'Creates a new project on the dashboard with this manuscript.', es: 'Crea un proyecto independiente en el dashboard con este manuscrito.', fr: 'Crée un nouveau projet avec ce manuscrit.', it: 'Crea un nuovo progetto nella dashboard.', pt: 'Cria um novo projeto no painel com este manuscrito.' })}
                      </p>
                    </div>
                  </label>

                  <label
                    className={`border rounded-2xl p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                      importMode === 'append_to_current'
                        ? 'border-[#C86D51] bg-[#C86D51]/5 shadow-xs'
                        : 'border-[#E0DACF] bg-white hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      value="append_to_current"
                      checked={importMode === 'append_to_current'}
                      onChange={() => setImportMode('append_to_current')}
                      className="mt-0.5 text-[#C86D51] focus:ring-[#C86D51]"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-[#2C221E]">
                        <BookOpen className="w-3.5 h-3.5 text-[#3B5B38]" />
                        <span>{pickLocale(lang, { en: 'Append to Active Project', es: 'Anexar a proyecto activo', fr: 'Ajouter au projet actif', it: 'Aggiungi al progetto attivo', pt: 'Anexar ao projeto ativo' })}</span>
                      </div>
                      <p className="text-[11px] text-[#6E635B] mt-0.5 truncate max-w-[200px]">
                        {pickLocale(lang, { en: 'Add chapters to:', es: 'Añadir capítulos a:', fr: 'Ajouter des chapitres à :', it: 'Aggiungi capitoli a:', pt: 'Adicionar capítulos a:' })} <strong>{activeProject?.title}</strong>
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Campos para nuevo proyecto */}
              {importMode === 'new_project' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6E635B] mb-1 block">
                      Título del Proyecto
                    </label>
                    <input
                      type="text"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      className="w-full bg-white border border-[#E0DACF] rounded-xl px-3 py-2 text-xs text-[#2C221E] focus:outline-none focus:border-[#C86D51]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6E635B] mb-1 block">
                      Etiqueta de Universo / Género
                    </label>
                    <input
                      type="text"
                      value={universeTag}
                      onChange={(e) => setUniverseTag(e.target.value)}
                      placeholder="Ej: Alta Fantasía, Ciencia Ficción..."
                      className="w-full bg-white border border-[#E0DACF] rounded-xl px-3 py-2 text-xs text-[#2C221E] focus:outline-none focus:border-[#C86D51]"
                    />
                  </div>
                </div>
              )}

              {/* Árbol de Estructura Detectada */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#6E635B] uppercase tracking-wider block">
                  Estructura Detectada ({parsedData.acts.length} Actos)
                </label>
                <div className="bg-white border border-[#E0DACF] rounded-2xl max-h-56 overflow-y-auto p-2 space-y-1 text-xs">
                  {parsedData.acts.map((act) => {
                    const isExpanded = !!expandedActs[act.id];
                    return (
                      <div key={act.id} className="border border-[#E0DACF]/50 rounded-xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleAct(act.id)}
                          className="w-full px-3 py-2 bg-[#F7F4EE]/60 hover:bg-[#F7F4EE] flex items-center justify-between text-left cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-2 font-semibold text-[#2C221E]">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#6E635B]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#6E635B]" />
                            )}
                            <Layers className="w-3.5 h-3.5 text-[#C86D51]" />
                            <span>{act.title}</span>
                          </div>
                          <span className="text-[11px] text-[#9E9287]">
                            {act.chapters.length} cap.
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="px-3 py-1.5 bg-white space-y-1 text-[11px] text-[#6E635B]">
                            {act.chapters.map((chap) => (
                              <div key={chap.id} className="pl-4 py-1 border-l-2 border-[#E0DACF]">
                                <div className="font-medium text-[#2C221E] flex items-center justify-between">
                                  <span>📖 {chap.title}</span>
                                  <span className="text-[#9E9287]">{chap.scenes.length} escenas</span>
                                </div>
                                <div className="pl-3 text-[10px] text-[#9E9287] space-y-0.5 mt-0.5">
                                  {chap.scenes.map((sc) => (
                                    <div key={sc.id} className="flex justify-between">
                                      <span>• {sc.title}</span>
                                      <span>{sc.wordCount} palabras</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F7F4EE]/70 border-t border-[#E0DACF] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E635B] hover:text-[#2C221E] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            {t.cancel}
          </button>
          {parsedData && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmImport}
              className="px-5 py-2 bg-[#C86D51] hover:bg-[#B25C42] text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? pickLocale(lang, { en: 'Importing…', es: 'Importando…', fr: 'Importation…', it: 'Importazione…', pt: 'Importando…' }) : pickLocale(lang, { en: 'Complete Import', es: 'Completar Importación', fr: 'Terminer l’import', it: 'Completa Importazione', pt: 'Concluir Importação' })}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
