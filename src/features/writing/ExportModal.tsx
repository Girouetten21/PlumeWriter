import React, { useState } from 'react';
import { Project, Scene, Chapter, Act } from '../../types';
import {
  ExportScope,
  ExportFormat,
  ExportOptions,
  handleExport,
} from './export';
import {
  X,
  Download,
  FileText,
  FileType,
  Printer,
  Sparkles,
  BookOpen,
  FolderTree,
  Film,
  CheckCircle2,
} from 'lucide-react';
import { toast } from '../../stores/useToast';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  activeScene?: Scene;
  activeChapter?: Chapter;
  activeAct?: Act;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  project,
  activeScene,
  activeChapter,
  activeAct,
}) => {
  const { t, lang } = useTranslation();
  const [scope, setScope] = useState<ExportScope>('scene');
  const [format, setFormat] = useState<ExportFormat>('word');
  const [authorName, setAuthorName] = useState<string>('Autor');
  const [options, setOptions] = useState<ExportOptions>({
    includeCover: true,
    includeActHeaders: true,
    includeChapterHeaders: true,
    includeSceneHeaders: true,
    pageBreakBetweenChapters: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  // Calcular estadísticas según el ámbito seleccionado
  const calculateStats = () => {
    let wordCount = 0;
    let sceneCount = 0;
    let chapterCount = 0;

    if (scope === 'scene' && activeScene) {
      wordCount = activeScene.wordCount || activeScene.content?.split(/\s+/).filter(Boolean).length || 0;
      sceneCount = 1;
      chapterCount = 1;
    } else if (scope === 'chapter' && activeChapter) {
      chapterCount = 1;
      sceneCount = activeChapter.scenes.length;
      wordCount = activeChapter.scenes.reduce(
        (acc, s) => acc + (s.wordCount || s.content?.split(/\s+/).filter(Boolean).length || 0),
        0
      );
    } else if (scope === 'act' && activeAct) {
      chapterCount = activeAct.chapters.length;
      activeAct.chapters.forEach((ch) => {
        sceneCount += ch.scenes.length;
        wordCount += ch.scenes.reduce(
          (acc, s) => acc + (s.wordCount || s.content?.split(/\s+/).filter(Boolean).length || 0),
          0
        );
      });
    } else {
      // project
      project.acts.forEach((act) => {
        chapterCount += act.chapters.length;
        act.chapters.forEach((ch) => {
          sceneCount += ch.scenes.length;
          wordCount += ch.scenes.reduce(
            (acc, s) => acc + (s.wordCount || s.content?.split(/\s+/).filter(Boolean).length || 0),
            0
          );
        });
      });
    }

    return { wordCount, sceneCount, chapterCount };
  };

  const stats = calculateStats();

  const handleDownload = () => {
    setIsExporting(true);
    try {
      handleExport({
        project,
        scope,
        format,
        options: {
          ...options,
          authorName,
        },
        activeScene,
        activeChapter,
        activeAct,
      });
      toast.success(
        `Manuscrito exportado con éxito (${scope.toUpperCase()}) en formato .${format.toUpperCase()}`,
        'Exportación completada'
      );
      setTimeout(() => {
        setIsExporting(false);
        onClose();
      }, 500);
    } catch (err: any) {
      console.error('Error al exportar:', err);
      toast.error(err?.message || 'Error al exportar el manuscrito', 'Fallo en exportación');
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#2C221E]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Cabecera del modal */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E8E2D5] bg-[#FAF7F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#C86D51]/10 flex items-center justify-center text-[#C86D51]">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-[#2C221E]">
                {pickLocale(lang, { en: 'Export Manuscript', es: 'Exportar Manuscrito', fr: 'Exporter le manuscrit', it: 'Esporta Manoscritto', pt: 'Exportar Manuscrito' })}
              </h2>
              <p className="text-xs text-[#6E635B]">
                {pickLocale(lang, { en: 'Generate your manuscript in Word, PDF, Markdown, or Plain Text', es: 'Genera tu manuscrito en Word, PDF, Markdown o Texto plano', fr: 'Générez votre manuscrit en Word, PDF, Markdown ou Texte brut', it: 'Genera il manoscritto in Word, PDF, Markdown o Testo semplice', pt: 'Gere seu manuscrito em Word, PDF, Markdown ou Texto simples' })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#9E9287] hover:text-[#2C221E] hover:bg-[#EAE4D8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo del modal */}
        <div className="p-6 flex flex-col gap-6 overflow-y-auto max-h-[75vh]">
          {/* 1. Selección de Ámbito (Scope) */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#2C221E] uppercase tracking-wider">
              {pickLocale(lang, { en: '1. Export Scope', es: '1. Alcance de Exportación', fr: '1. Portée de l’export', it: '1. Ambito esportazione', pt: '1. Escopo da exportação' })}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setScope('scene')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  scope === 'scene'
                    ? 'border-[#C86D51] bg-[#C86D51]/10 text-[#C86D51] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <Film className="w-4 h-4" />
                <span className="text-xs">{pickLocale(lang, { en: 'Current Scene', es: 'Escena Actual', fr: 'Scène actuelle', it: 'Scena corrente', pt: 'Cena atual' })}</span>
                <span className="text-[10px] opacity-75 truncate max-w-full">
                  {activeScene?.title || 'Escena'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScope('chapter')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  scope === 'chapter'
                    ? 'border-[#C86D51] bg-[#C86D51]/10 text-[#C86D51] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span className="text-xs">{pickLocale(lang, { en: 'Current Chapter', es: 'Capítulo Actual', fr: 'Chapitre actuel', it: 'Capitolo corrente', pt: 'Capítulo atual' })}</span>
                <span className="text-[10px] opacity-75 truncate max-w-full">
                  {activeChapter?.title || 'Capítulo'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScope('act')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  scope === 'act'
                    ? 'border-[#C86D51] bg-[#C86D51]/10 text-[#C86D51] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <FolderTree className="w-4 h-4" />
                <span className="text-xs">{pickLocale(lang, { en: 'Current Act', es: 'Acto Actual', fr: 'Acte actuel', it: 'Atto corrente', pt: 'Ato atual' })}</span>
                <span className="text-[10px] opacity-75 truncate max-w-full">
                  {activeAct?.title || 'Acto'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScope('project')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  scope === 'project'
                    ? 'border-[#C86D51] bg-[#C86D51]/10 text-[#C86D51] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span className="text-xs">Novela Completa</span>
                <span className="text-[10px] opacity-75 truncate max-w-full">
                  {project.title}
                </span>
              </button>
            </div>
          </div>

          {/* 2. Selección de Formato */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#2C221E] uppercase tracking-wider">
              2. Formato de Salida
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat('word')}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  format === 'word'
                    ? 'border-[#2B579A] bg-[#2B579A]/10 text-[#2B579A] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <FileType className="w-5 h-5 shrink-0 text-[#2B579A]" />
                <div>
                  <div className="text-xs font-bold">Word (.doc)</div>
                  <div className="text-[10px] opacity-75">Microsoft Word</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('pdf')}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  format === 'pdf'
                    ? 'border-[#D9381E] bg-[#D9381E]/10 text-[#D9381E] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <Printer className="w-5 h-5 shrink-0 text-[#D9381E]" />
                <div>
                  <div className="text-xs font-bold">PDF Imprimible</div>
                  <div className="text-[10px] opacity-75">Alta Fidelidad</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('markdown')}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  format === 'markdown'
                    ? 'border-[#7C3AED] bg-[#7C3AED]/10 text-[#7C3AED] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <FileText className="w-5 h-5 shrink-0 text-[#7C3AED]" />
                <div>
                  <div className="text-xs font-bold">Markdown (.md)</div>
                  <div className="text-[10px] opacity-75">Obsidian / Web</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('text')}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  format === 'text'
                    ? 'border-[#4B5563] bg-[#4B5563]/10 text-[#4B5563] font-semibold shadow-2xs'
                    : 'border-[#E8E2D5] hover:border-[#D5CCBE] bg-[#FFFDFA] text-[#6E635B]'
                }`}
              >
                <FileText className="w-5 h-5 shrink-0 text-[#4B5563]" />
                <div>
                  <div className="text-xs font-bold">Texto (.txt)</div>
                  <div className="text-[10px] opacity-75">Texto Plano</div>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Opciones y Metadatos */}
          <div className="flex flex-col gap-3 p-4 bg-[#FAF7F2] rounded-2xl border border-[#E8E2D5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E8E2D5]">
              <label className="text-xs font-medium text-[#2C221E]">
                Nombre del Autor / Firma:
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nombre del Autor"
                className="px-3 py-1.5 rounded-xl border border-[#E0DACF] bg-[#FFFDFA] text-xs text-[#2C221E] outline-none focus:border-[#C86D51] max-w-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#6E635B]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeCover}
                  onChange={(e) =>
                    setOptions({ ...options, includeCover: e.target.checked })
                  }
                  className="rounded text-[#C86D51] focus:ring-[#C86D51]"
                />
                <span>Incluir portada con título y autor</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeActHeaders}
                  onChange={(e) =>
                    setOptions({ ...options, includeActHeaders: e.target.checked })
                  }
                  className="rounded text-[#C86D51] focus:ring-[#C86D51]"
                />
                <span>Incluir títulos de Acto</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeChapterHeaders}
                  onChange={(e) =>
                    setOptions({ ...options, includeChapterHeaders: e.target.checked })
                  }
                  className="rounded text-[#C86D51] focus:ring-[#C86D51]"
                />
                <span>Incluir títulos de Capítulo</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeSceneHeaders}
                  onChange={(e) =>
                    setOptions({ ...options, includeSceneHeaders: e.target.checked })
                  }
                  className="rounded text-[#C86D51] focus:ring-[#C86D51]"
                />
                <span>Incluir subtítulos de Escena</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.pageBreakBetweenChapters}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      pageBreakBetweenChapters: e.target.checked,
                    })
                  }
                  className="rounded text-[#C86D51] focus:ring-[#C86D51]"
                />
                <span>Salto de página entre Capítulos</span>
              </label>
            </div>
          </div>

          {/* Resumen de estadísticas */}
          <div className="flex items-center justify-between text-xs text-[#6E635B] bg-[#FFFDFA] border border-[#E8E2D5] px-4 py-2.5 rounded-2xl">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {pickLocale(lang, { en: 'Ready to export', es: 'Listo para exportar', fr: 'Prêt à exporter', it: 'Pronto per esportare', pt: 'Pronto para exportar' })} <strong>{stats.wordCount.toLocaleString()}</strong> {pickLocale(lang, { en: 'words', es: 'palabras', fr: 'mots', it: 'parole', pt: 'palavras' })}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#9E9287]">
              <span>{stats.chapterCount} cap.</span>
              <span>•</span>
              <span>{stats.sceneCount} esc.</span>
            </div>
          </div>
        </div>

        {/* Pie del modal con botón de descarga */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E8E2D5] bg-[#FAF7F2]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-[#6E635B] hover:text-[#2C221E] transition-colors cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className="px-5 py-2.5 rounded-2xl bg-[#C86D51] hover:bg-[#B35D43] text-white text-xs font-semibold shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isExporting
              ? pickLocale(lang, { en: 'Generating file...', es: 'Generando archivo...', fr: 'Génération...', it: 'Generazione...', pt: 'Gerando arquivo...' })
              : `${pickLocale(lang, { en: 'Export', es: 'Exportar', fr: 'Exporter', it: 'Esporta', pt: 'Exportar' })} ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};
