import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ViewType } from '../types';
import {
  BookOpen, Database, Download, FolderOpen, Sun, Moon, Settings,
  Upload, FileText, Share2, Layers, Globe, History, Archive, Palette, Check,
  Search, Replace, Save
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTheme } from '../stores/useTheme';
import { useTranslation, pickLocale } from '../i18n/translations';
import { importFromJsonFile } from '../lib/fileSystem';
import { toast } from '../stores/useToast';
import type { SettingsTab } from './SettingsModal';
import { SoundscapePopover } from '../features/writing/components/SoundscapePopover';
import { PlumeLogo } from './PlumeLogo';

// Lazy loading para modales secundarios pesados
const SettingsModal = lazy(() => import('./SettingsModal').then((m) => ({ default: m.SettingsModal })));
const SnapshotsModal = lazy(() => import('./SnapshotsModal').then((m) => ({ default: m.SnapshotsModal })));

export const TopBar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, lang } = useTranslation();
  const [showBackupMenu, setShowBackupMenu] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const backupMenuRef = useRef<HTMLDivElement>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab | undefined>(undefined);

  useEffect(() => {
    const handleOpenSettings = () => {
      setSettingsInitialTab('appearance');
      setIsSettingsOpen(true);
    };
    const handleOpenShortcuts = () => {
      setSettingsInitialTab('shortcuts');
      setIsSettingsOpen(true);
    };
    const handleOpenSnapshots = () => setIsSnapshotsModalOpen(true);
    const handleManualSave = () => {
      toast.success(t.manuscriptSavedFeedback || 'Manuscrito guardado correctamente', t.savedToastTitle);
    };

    window.addEventListener('isekaiser:open-settings', handleOpenSettings);
    window.addEventListener('isekaiser:open-shortcuts', handleOpenShortcuts);
    window.addEventListener('isekaiser:open-snapshots', handleOpenSnapshots);
    window.addEventListener('isekaiser:manual-save', handleManualSave);
    return () => {
      window.removeEventListener('isekaiser:open-settings', handleOpenSettings);
      window.removeEventListener('isekaiser:open-shortcuts', handleOpenShortcuts);
      window.removeEventListener('isekaiser:open-snapshots', handleOpenSnapshots);
      window.removeEventListener('isekaiser:manual-save', handleManualSave);
    };
  }, [t.manuscriptSavedFeedback, t.savedToastTitle]);
  const [isSnapshotsModalOpen, setIsSnapshotsModalOpen] = useState(false);
  const [pendingRestoreData, setPendingRestoreData] = useState<any | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    activeProject,
    backupNow,
    exportToJson,
    exportToZip,
    exportToFolder,
    restoreFromBackupData,
    exportIndividual,
    setIsCmdKOpen,
  } = useWorkspace();
  const { themeMode, setTheme } = useTheme();

  const availableThemes = [
    {
      mode: 'coffee' as const,
      label: t.themeCoffee,
      icon: '☕',
      previewBg: '#211D1A',
      previewBorder: '#3D352F',
    },
    {
      mode: 'dark' as const,
      label: t.themeDark,
      icon: '🌑',
      previewBg: '#121214',
      previewBorder: '#27272A',
    },
    {
      mode: 'light' as const,
      label: t.themeLight,
      icon: '☀️',
      previewBg: '#FDFBF7',
      previewBorder: '#E8E2D5',
    },
    {
      mode: 'sepia' as const,
      label: t.themeSepia,
      icon: '📜',
      previewBg: '#F6EEDF',
      previewBorder: '#E6D7C3',
    },
    {
      mode: 'nord' as const,
      label: t.themeNord,
      icon: '❄️',
      previewBg: '#2E3440',
      previewBorder: '#434C5E',
    },
    {
      mode: 'catppuccin' as const,
      label: t.themeCatppuccin,
      icon: '🌸',
      previewBg: '#1E1E2E',
      previewBorder: '#313244',
    },
    {
      mode: 'system' as const,
      label: t.themeSystem,
      icon: '💻',
      previewBg: 'linear-gradient(135deg, #FDFBF7 50%, #211D1A 50%)',
      previewBorder: '#E0DACF',
    },
  ];

  // Cerrar menús al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setShowThemeMenu(false);
      }
      if (backupMenuRef.current && !backupMenuRef.current.contains(target)) {
        setShowBackupMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be selected again
    e.target.value = '';

    setBackupMsg('Analizando respaldo…');
    try {
      const data = await importFromJsonFile(file);
      setBackupMsg(null);
      setPendingRestoreData(data);
    } catch (err: any) {
      setBackupMsg(`❌ ${err?.message || t.restoreError}`);
      setTimeout(() => setBackupMsg(null), 4000);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestoreData) return;
    setIsRestoring(true);
    try {
      await restoreFromBackupData(pendingRestoreData);
      setPendingRestoreData(null);
      setBackupMsg(`✅ ${t.restoreSuccess}`);
      toast.success(t.restoreSuccess, 'Restauración completada');
    } catch (err: any) {
      setBackupMsg(`❌ ${err?.message || t.restoreError}`);
      toast.error(err?.message || t.restoreError, 'Error al restaurar');
    } finally {
      setIsRestoring(false);
      setTimeout(() => setBackupMsg(null), 3500);
    }
  };

  const viewTabs: { id: ViewType; label: string; icon: string; path: string }[] = [
    { id: 'projects', label: t.dashboard, icon: '🏛️', path: '/' },
    { id: 'writing', label: t.writing, icon: '✍️', path: '/writing' },
    { id: 'codex', label: t.codex, icon: '🌍', path: '/codex' },
    { id: 'graph', label: t.graph, icon: '🕸️', path: '/graph' },
    { id: 'timeline', label: t.timeline, icon: '⏳', path: '/timeline' },
  ];

  // Atajo de teclado global Ctrl+, o Cmd+, para abrir configuración
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        setIsSettingsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cerrar menús con tecla Escape
  useEffect(() => {
    if (!showBackupMenu && !showThemeMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowBackupMenu(false);
        setShowThemeMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBackupMenu, showThemeMenu]);

  const currentView: ViewType =
    viewTabs.find((t) =>
      location.pathname === '/' || location.pathname.startsWith('/analytics')
        ? t.id === 'projects'
        : location.pathname.startsWith(t.path) && t.id !== 'projects'
    )?.id ?? 'projects';

  const handleSelectView = (view: ViewType) => {
    const tab = viewTabs.find((t) => t.id === view);
    const base = tab?.path ?? '/';
    navigate(view === 'writing' ? `${base}/${activeProject.id}` : base);
  };

  return (
    <header data-print-hide="true" className="w-full h-16 bg-surface-elevated border-b border-border-default px-3 md:px-6 lg:px-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sticky top-0 z-50 select-none shadow-xs font-sans">
      {/* Left: Brand + Proyecto activo */}
      <div className="flex items-center gap-3 md:gap-5 min-w-0">
        <div className="flex items-center gap-2.5 cursor-pointer shrink-0" onClick={() => navigate('/')}>
          <PlumeLogo className="w-8 h-8 shrink-0" />
          <span className="font-serif italic text-xl font-bold tracking-tight text-ink-primary hidden sm:inline">
            {t.brandTitle}
          </span>
        </div>

        <div className="h-6 w-px bg-border-default hidden md:block"></div>

        {/* Nombre del proyecto activo (solo informativo, sin selector) */}
        <div className="hidden md:flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 text-accent" />
          <span className="max-w-[140px] lg:max-w-[200px] truncate font-semibold text-sm text-ink-primary">
            {activeProject.title}
          </span>
        </div>
      </div>

      {/* Center: View Navigation Bar */}
      <nav
        role="tablist"
        aria-label="Vistas del estudio"
        className="bg-app p-1 rounded-full border border-border-default flex items-center gap-0.5 md:gap-1 overflow-x-auto no-scrollbar max-w-full text-xs font-sans text-ink-secondary shadow-2xs"
      >
        {viewTabs.map((tab) => {
          const isActive = currentView === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-label={tab.label}
              onClick={() => handleSelectView(tab.id)}
              title={tab.label}
              className={`px-3 py-1.5 rounded-full font-medium transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent outline-hidden ${
                isActive
                  ? 'bg-surface text-ink-primary shadow-sm font-semibold'
                  : 'hover:text-ink-primary hover:bg-surface-elevated/70'
              }`}
            >
              <span aria-hidden="true">{tab.icon}</span>
              <span className="hidden lg:inline">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Actions and Settings */}
      <div className="flex items-center gap-2 justify-self-end">
        {/* 1. Global Project Search (Ctrl + K) */}
        <button
          onClick={() => setIsCmdKOpen(true)}
          title={t.globalSearchTooltip}
          aria-label={t.globalSearchTooltip}
          className="p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {/* 1b. Global Find & Replace (Ctrl + Shift + H) */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('isekaiser:open-global-replace'))}
          title={t.globalFindReplaceTooltip}
          aria-label={t.globalFindReplaceTooltip}
          className="p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
        >
          <Replace className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {/* 1c. Quick Manual Save (Ctrl + S) */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('isekaiser:manual-save'))}
          title={t.quickSaveTooltip}
          aria-label={t.quickSaveTooltip}
          className="p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <div className="h-5 w-px bg-border-default/80 mx-0.5"></div>

        {/* Ambience (Soundscape) & Portal para Listen / Versions del Writing Studio */}
        <SoundscapePopover variant="icon" />
        <div id="topbar-writing-actions" className="flex items-center gap-2 empty:hidden" />

        <div className="h-5 w-px bg-border-default/80 mx-0.5"></div>

        {/* Backup / Export menu */}
        <div className="relative" ref={backupMenuRef}>
          <button
            onClick={() => setShowBackupMenu((v) => !v)}
            title={t.backupAndExport}
            aria-label={t.backupAndExport}
            aria-haspopup="menu"
            aria-expanded={showBackupMenu}
            className="p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {showBackupMenu && (
            <div
              role="menu"
              aria-label={t.backupAndExport}
              className="absolute right-0 mt-2 w-72 bg-surface border border-border-default rounded-2xl p-2 shadow-xl z-50 flex flex-col gap-1 font-sans text-xs animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="px-3 py-1.5 text-[10px] font-bold text-ink-tertiary uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-accent" /> {t.backupAndExport}
              </div>

              {/* Respaldo completo JSON */}
              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando respaldo completo…');
                  try {
                    await exportToJson();
                    setBackupMsg(`✅ ${t.exportSuccess}`);
                    toast.success(t.exportSuccess, 'Respaldo JSON generado');
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error al exportar'}`);
                    toast.error(err?.message || 'Error al exportar JSON');
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-hover text-left cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4 text-[#3B5B38] shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-ink-primary">{t.exportJson}</span>
                  <span className="text-[10px] text-ink-tertiary">{pickLocale(lang, { en: 'Projects, Codex, Graph & Timeline', es: 'Proyectos, codex, grafos y timeline', fr: 'Projets, Codex, Graphe & Chronologie', it: 'Progetti, Codex, Grafo e Timeline', pt: 'Projetos, Codex, Grafo e Linha do Tempo' })}</span>
                </div>
              </button>

              {/* Exportar paquete ZIP portable */}
              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Empaquetando archivo ZIP…');
                  try {
                    await exportToZip();
                    setBackupMsg('✅ Archivo ZIP exportado con éxito');
                    toast.success('Archivo ZIP exportado con imágenes y portadas', 'Paquete ZIP Generado');
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error al exportar ZIP'}`);
                    toast.error(err?.message || 'Error al exportar ZIP');
                  }
                  setTimeout(() => setBackupMsg(null), 3500);
                }}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-hover text-left cursor-pointer transition-colors"
              >
                <Archive className="w-4 h-4 text-[#8A6A1C] shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-ink-primary">{t.exportZip}</span>
                  <span className="text-[10px] text-ink-tertiary">{pickLocale(lang, { en: 'Full JSON + images and covers', es: 'JSON completo + imágenes y portadas', fr: 'JSON complet + images et couvertures', it: 'JSON completo + immagini e copertine', pt: 'JSON completo + imagens e capas' })}</span>
                </div>
              </button>

              {/* Restaurar respaldo JSON */}
              <button
                onClick={() => {
                  setShowBackupMenu(false);
                  fileInputRef.current?.click();
                }}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-hover text-left cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-accent shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-ink-primary">{t.restoreJson}</span>
                  <span className="text-[10px] text-ink-tertiary">{pickLocale(lang, { en: 'Import and validate a .json file', es: 'Importar y validar archivo .json', fr: 'Importer et valider un fichier .json', it: 'Importa e valida un file .json', pt: 'Importar e validar arquivo .json' })}</span>
                </div>
              </button>

              {/* Exportar a carpeta */}
              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando a carpeta…');
                  try {
                    await exportToFolder();
                    setBackupMsg('✅ Carpeta exportada');
                    toast.success('Archivos guardados en disco local', 'Carpeta Exportada');
                  } catch (err: any) {
                    const msg = err?.message;
                    setBackupMsg(msg?.includes('no está disponible') ? '⚠️ Usa export JSON en este navegador' : '❌ No se pudo exportar');
                    if (msg?.includes('no está disponible')) {
                      toast.warning('File System Access no disponible en este navegador, usa Exportar JSON', 'Aviso');
                    } else {
                      toast.error(msg || 'No se pudo exportar la carpeta');
                    }
                  }
                  setTimeout(() => setBackupMsg(null), 3500);
                }}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-hover text-left cursor-pointer transition-colors"
              >
                <FolderOpen className="w-4 h-4 text-[#8A6A1C] shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-ink-primary">{t.exportFolder}</span>
                  <span className="text-[10px] text-ink-tertiary">{pickLocale(lang, { en: 'Individual files on local disk', es: 'Archivos individuales en disco local', fr: 'Fichiers individuels sur disque local', it: 'File individuali su disco locale', pt: 'Arquivos individuais no disco local' })}</span>
                </div>
              </button>

              {/* Divisor: Exportación individual */}
              <div className="my-1 border-t border-border-default/60"></div>
              <div className="px-3 py-1 text-[10px] font-bold text-ink-tertiary uppercase tracking-wider">
                {t.individualExportHeader}
              </div>

              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando proyecto…');
                  try {
                    await exportIndividual('project');
                    setBackupMsg(`✅ ${t.exportSuccess}`);
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error'}`);
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-primary"
              >
                <FileText className="w-3.5 h-3.5 text-[#3B5B38]" />
                <span>{t.exportProjectItem}</span>
              </button>

              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando entidades…');
                  try {
                    await exportIndividual('entities');
                    setBackupMsg(`✅ ${t.exportSuccess}`);
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error'}`);
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-primary"
              >
                <Globe className="w-3.5 h-3.5 text-[#8A6A1C]" />
                <span>{t.exportEntitiesItem}</span>
              </button>

              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando grafo…');
                  try {
                    await exportIndividual('graph');
                    setBackupMsg(`✅ ${t.exportSuccess}`);
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error'}`);
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-primary"
              >
                <Share2 className="w-3.5 h-3.5 text-[#6366F1]" />
                <span>{t.exportGraphItem}</span>
              </button>

              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Exportando timeline…');
                  try {
                    await exportIndividual('timeline');
                    setBackupMsg(`✅ ${t.exportSuccess}`);
                  } catch (err: any) {
                    setBackupMsg(`❌ ${err?.message || 'Error'}`);
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-primary"
              >
                <Layers className="w-3.5 h-3.5 text-accent" />
                <span>{t.exportTimelineItem}</span>
              </button>

              {/* Divisor: Instantáneas en IndexedDB */}
              <div className="my-1 border-t border-border-default/60"></div>
              
              <button
                onClick={() => {
                  setShowBackupMenu(false);
                  setIsSnapshotsModalOpen(true);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-primary font-medium"
              >
                <History className="w-3.5 h-3.5 text-accent" />
                <span>{t.openSnapshotsExplorer}</span>
              </button>

              <button
                onClick={async () => {
                  setShowBackupMenu(false);
                  setBackupMsg('Creando instantánea…');
                  try {
                    await backupNow();
                    setBackupMsg('✅ Instantánea guardada en IndexedDB');
                    toast.success('Instantánea guardada en IndexedDB', 'Respaldo Local Creado');
                  } catch {
                    setBackupMsg('❌ Error al crear instantánea');
                    toast.error('No se pudo crear la instantánea local', 'Error de Respaldo');
                  }
                  setTimeout(() => setBackupMsg(null), 3000);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface-hover text-left cursor-pointer text-ink-secondary"
              >
                <Database className="w-3.5 h-3.5 text-ink-tertiary" />
                <span>{t.manualBackup}</span>
              </button>

              {backupMsg && (
                <div className="mt-1 px-2.5 py-2 rounded-lg bg-app text-[11px] text-ink-primary font-medium border border-border-default">
                  {backupMsg}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input oculto para restaurar archivos JSON */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleFileSelected}
        />

        {/* Theme Selector Dropdown */}
        <div className="relative" ref={themeMenuRef}>
          <button
            onClick={() => setShowThemeMenu((v) => !v)}
            title={t.globalTheme}
            aria-label={t.globalTheme}
            aria-haspopup="menu"
            aria-expanded={showThemeMenu}
            className={`p-2 rounded-xl border transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-accent outline-hidden ${
              showThemeMenu
                ? 'bg-app border-accent text-accent'
                : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
            }`}
          >
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {showThemeMenu && (
            <div
              role="menu"
              aria-label="Selector de temas"
              className="absolute right-0 mt-2 w-64 bg-surface border border-border-default rounded-2xl p-2 shadow-xl z-50 flex flex-col gap-1 font-sans text-xs animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="px-3 py-1.5 text-[10px] font-bold text-ink-tertiary uppercase tracking-wider flex items-center gap-1.5 border-b border-border-default/50 pb-2 mb-1">
                <Palette className="w-3.5 h-3.5 text-accent" />
                <span>{t.globalTheme}</span>
              </div>

              {availableThemes.map((thm) => {
                const isSelected = themeMode === thm.mode;
                return (
                  <button
                    key={thm.mode}
                    onClick={() => {
                      setTheme(thm.mode);
                      setShowThemeMenu(false);
                    }}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-accent/15 text-ink-primary font-bold border border-accent/40 shadow-2xs'
                        : 'text-ink-primary hover:bg-surface-hover hover:text-ink-primary'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base leading-none">{thm.icon}</span>
                      <span className="text-xs">{thm.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/20 shadow-2xs"
                        style={{
                          background: thm.previewBg,
                          borderColor: thm.previewBorder,
                        }}
                      />
                      {isSelected && <Check className="w-3.5 h-3.5 text-accent" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Settings Button */}
        <button
          onClick={() => {
            setSettingsInitialTab('appearance');
            setIsSettingsOpen(true);
          }}
          title={`${t.settings} (Ctrl+,)`}
          aria-label={`${t.settings} (Ctrl+,)`}
          className="p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
        >
          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Modales cargados diferidamente (Lazy) */}
      <Suspense fallback={null}>
        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            initialTab={settingsInitialTab}
          />
        )}
        {isSnapshotsModalOpen && (
          <SnapshotsModal isOpen={isSnapshotsModalOpen} onClose={() => setIsSnapshotsModalOpen(false)} />
        )}
      </Suspense>

      {/* Modal de Confirmación de Restauración */}
      {pendingRestoreData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs font-sans">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-confirm-title"
            className="bg-surface border border-border-default rounded-2xl w-full max-w-md shadow-2xl p-6 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="restore-confirm-title" className="font-serif font-bold text-lg text-ink-primary">
                  {t.restoreConfirmTitle}
                </h3>
                <p className="text-xs text-ink-secondary">
                  {pickLocale(lang, { en: 'Backup detected', es: 'Respaldo detectado', fr: 'Sauvegarde détectée', it: 'Backup rilevato', pt: 'Backup detectado' })} ({pendingRestoreData.version ? `v${pendingRestoreData.version}` : pickLocale(lang, { en: 'Compatible format', es: 'Formato compatible', fr: 'Format compatible', it: 'Formato compatibile', pt: 'Formato compatível' })})
                </p>
              </div>
            </div>

            <p className="text-xs text-ink-primary leading-relaxed">
              {t.restoreConfirmDesc}
            </p>

            {/* Resumen de elementos en el archivo */}
            <div className="bg-app border border-border-default rounded-xl p-3 text-xs text-ink-primary grid grid-cols-2 gap-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{t.projects}:</span>
                <span className="font-bold">{pendingRestoreData.projects?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Codex Entities', es: 'Entidades Codex', fr: 'Entités Codex', it: 'Entità Codex', pt: 'Entidades Codex' })}:</span>
                <span className="font-bold">{pendingRestoreData.entities?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Relationships', es: 'Relaciones', fr: 'Relations', it: 'Relazioni', pt: 'Relações' })}:</span>
                <span className="font-bold">{pendingRestoreData.relationships?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Graph Nodes', es: 'Nodos de Grafo', fr: 'Nœuds du Graphe', it: 'Nodi del Grafo', pt: 'Nós do Grafo' })}:</span>
                <span className="font-bold">{pendingRestoreData.graphNodes?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Sticky Notes', es: 'Notas Adhesivas', fr: 'Notes adhésives', it: 'Note adesive', pt: 'Notas Adesivas' })}:</span>
                <span className="font-bold">{pendingRestoreData.stickyNotes?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Plotlines', es: 'Líneas de Trama', fr: 'Intrigues', it: 'Trame', pt: 'Linhas de Trama' })}:</span>
                <span className="font-bold">{pendingRestoreData.plotlines?.length ?? 0}</span>
              </div>
              <div className="flex justify-between items-center px-1 col-span-2 border-t border-border-default/50 pt-1.5 mt-0.5">
                <span className="text-ink-secondary">{pickLocale(lang, { en: 'Matrix Events', es: 'Eventos Matriciales', fr: 'Événements de la Matrice', it: 'Eventi Matrice', pt: 'Eventos da Matriz' })}:</span>
                <span className="font-bold">{pendingRestoreData.matrixEvents?.length ?? 0}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setPendingRestoreData(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:bg-surface-hover border border-transparent transition-all cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={handleConfirmRestore}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white hover:bg-[#B25C42] shadow-sm transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRestoring ? 'Restaurando…' : 'Confirmar e Hidratar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
