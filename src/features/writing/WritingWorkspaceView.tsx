import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Project, Entity, EntityType, Scene, Chapter, Act, ViewType, LayoutConfig, PageOrientation, Margins, Block, BlockAlign } from '../../types';
import {
  FolderTree, Plus, FileText, ChevronRight, ChevronDown, ChevronUp, Sparkles,
  StickyNote, Eye, Bold, Italic, Underline, Strikethrough, Heading1, Heading2, Quote, AtSign,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, Scissors, FilePlus2, Pilcrow,
  RotateCw, RotateCcw, ArrowUp, ArrowDown, ChevronsUpDown, Maximize2, Minimize2, LayoutGrid,
  CheckCircle2, Clock, Target, Bookmark, ExternalLink, UserCheck,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
  Download, FileDown, Trash2, Edit2, AlertTriangle, Sliders, Palette, Type, Timer, Flame,
  Play, Pause, Shield, MapPin, User, Check, X, Globe, MoreHorizontal, UploadCloud,
  ZoomIn, Search, Replace, EyeOff, Crosshair, History
} from 'lucide-react';
import { WritingStickyNotes, COLOR_CONFIGS } from './WritingStickyNotes';
import { useWritingStickyNotes } from './useWritingStickyNotes';
import { TiptapEditor } from './TiptapEditor';
import { PaginatedEditor, PaperTheme, EditorialFont, CanvasSpread, EditorHandle, EditorFormatState } from './PaginatedEditor';
import { PagesThumbnailPanel } from './PagesThumbnailPanel';
import type { PageLayout } from './pagination';
import { ExportModal } from './ExportModal';
import { ImportModal } from '../../imports/ImportModal';
import { PAGE_SIZES, DEFAULT_PAGE_SIZE_ID, DEFAULT_MARGINS, MARGIN_PRESETS, getPageSize, computeGeometry } from './geometry';
import { ensureBlocks, countWords, blocksToText, updateBlock, makeBlock, insertBlockAfter } from './blocks';
import { extractRangeSelectedText, extractRangeBlockIds } from './editorDomUtils';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useSettingsStore } from '../../stores/useSettings';
import { EntityModal } from '../../components/EntityModal';
import { EntityQuickViewModal } from '../../components/EntityQuickViewModal';
import { ImageViewerModal } from '../../components/ImageViewerModal';
import { recordWritingActivity } from '../../services/telemetryService';
import { useTranslation, pickLocale } from '../../i18n/translations';
import { ManuscriptDeleteModals } from './components/ManuscriptDeleteModals';
import { SceneSearchBar } from './components/SceneSearchBar';
import { WritingToolbar } from './components/WritingToolbar';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { SceneVersionsModal } from './components/SceneVersionsModal';
import { TtsReaderPopover } from './components/TtsReaderPopover';
import { getSceneVersions } from './sceneVersions';
import { normalizeQuotedText } from './sceneComments';
import { useSceneComments } from './useSceneComments';
import { useIsTablet } from '../../hooks/useIsTablet';
import gsap from 'gsap';

function findSceneHierarchy(sceneId: string, acts: Act[]) {
  for (const act of acts) {
    for (const chap of act.chapters) {
      for (const sc of chap.scenes) {
        if (sc.id === sceneId) {
          return { scene: sc, chapter: chap, act };
        }
      }
    }
  }
  return null;
}

interface WritingWorkspaceViewProps {
  project: Project;
  entities: Entity[];
  onUpdateProject: (updatedProject: Project) => void;
  onSelectEntityForCodex: (entity: Entity) => void;
  onSelectView: (view: ViewType) => void;
  isFocusMode?: boolean;
  initialSceneId?: string;
}

export const WritingWorkspaceView: React.FC<WritingWorkspaceViewProps> = ({
  project,
  entities,
  onUpdateProject,
  onSelectEntityForCodex,
  onSelectView,
  isFocusMode = false,
  initialSceneId,
}) => {
  // Localizar la escena inicial según initialSceneId, localStorage o la primera del proyecto
  const initialLoc = useMemo(() => {
    if (initialSceneId) {
      const found = findSceneHierarchy(initialSceneId, project.acts);
      if (found) return found;
    }
    const saved = localStorage.getItem(`isekaiser.activeSceneId.${project.id}`);
    if (saved) {
      const found = findSceneHierarchy(saved, project.acts);
      if (found) return found;
    }
    const firstAct = project.acts[0];
    const firstChapter = firstAct?.chapters[0];
    const firstScene = firstChapter?.scenes[0];
    if (firstAct && firstChapter && firstScene) {
      return { scene: firstScene, chapter: firstChapter, act: firstAct };
    }
    return null;
  }, [initialSceneId, project.acts, project.id]);

  const [activeSceneId, setActiveSceneId] = useState<string>(initialLoc?.scene.id || '');
  const [expandedActIds, setExpandedActIds] = useState<string[]>(initialLoc?.act ? [initialLoc.act.id] : []);
  const [expandedChapIds, setExpandedChapIds] = useState<string[]>(initialLoc?.chapter ? [initialLoc.chapter.id] : []);
  const mainContainerRef = useRef<HTMLElement | null>(null);
  const [topbarActionsTarget, setTopbarActionsTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setTopbarActionsTarget(document.getElementById('topbar-writing-actions'));
  }, []);

  // Vista activa del panel izquierdo: árbol de manuscrito o miniaturas de páginas
  type LeftPanelView = 'manuscript' | 'pages';
  const [leftPanelView, setLeftPanelView] = useState<LeftPanelView>(() => {
    return (localStorage.getItem('isekaiser.leftPanelView') as LeftPanelView) || 'manuscript';
  });
  useEffect(() => {
    localStorage.setItem('isekaiser.leftPanelView', leftPanelView);
  }, [leftPanelView]);

  // Vista activa del panel derecho: Entidades de la hoja, Sticky Notes o Comentarios de revisión
  type RightPanelView = 'entities' | 'notes' | 'comments';
  const [rightPanelView, setRightPanelView] = useState<RightPanelView>(() => {
    const saved = localStorage.getItem('isekaiser.rightPanelView');
    if (saved === 'entities' || saved === 'notes' || saved === 'comments') return saved;
    return 'entities';
  });
  useEffect(() => {
    localStorage.setItem('isekaiser.rightPanelView', rightPanelView);
  }, [rightPanelView]);

  const { t, lang, language } = useTranslation();

  // Páginas del editor (para el panel de miniaturas)
  const [editorPages, setEditorPages] = useState<PageLayout[]>([]);
  // Refs para las transiciones GSAP del Modo Enfoque/Fullscreen
  const leftPanelRef = useRef<HTMLElement | null>(null);
  const rightPanelRef = useRef<HTMLElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  // ---------------------------------------------------------------------------
  // REDIMENSIONADO DE PANELES (drag en los bordes)
  // ---------------------------------------------------------------------------
  // Anchos de los paneles laterales (persistidos en localStorage).
  const [leftWidth, setLeftWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('isekaiser.leftPanelWidth'));
    return saved >= 200 && saved <= 420 ? saved : 288; // w-72
  });
  const [rightWidth, setRightWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('isekaiser.rightPanelWidth'));
    return saved >= 220 && saved <= 480 ? saved : 320; // w-80
  });

  useEffect(() => {
    localStorage.setItem('isekaiser.leftPanelWidth', String(leftWidth));
  }, [leftWidth]);
  useEffect(() => {
    localStorage.setItem('isekaiser.rightPanelWidth', String(rightWidth));
  }, [rightWidth]);

  // Estado de arrastre activo: 'left' | 'right' | null
  const [dragging, setDragging] = useState<'left' | 'right' | null>(null);

  // Visibilidad individual de cada panel (ocultar/mostrar con botón)
  const isTablet = useIsTablet();
  const [leftVisible, setLeftVisible] = useState<boolean>(() => {
    return localStorage.getItem('isekaiser.leftPanelVisible') !== 'false';
  });
  const [rightVisible, setRightVisible] = useState<boolean>(() => {
    return localStorage.getItem('isekaiser.rightPanelVisible') !== 'false';
  });

  useEffect(() => {
    if (isTablet) {
      setLeftVisible(false);
      setRightVisible(false);
    }
  }, [isTablet]);

  useEffect(() => {
    localStorage.setItem('isekaiser.leftPanelVisible', String(leftVisible));
  }, [leftVisible]);
  useEffect(() => {
    localStorage.setItem('isekaiser.rightPanelVisible', String(rightVisible));
  }, [rightVisible]);

  const startDrag = (side: 'left' | 'right') => (e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(side);
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: MouseEvent) => {
      const container = document.querySelector('[data-writing-workspace]') as HTMLElement | null;
      if (!container) return;
      const rect = container.getBoundingClientRect();

      if (dragging === 'left') {
        // El panel izquierdo va desde el borde izquierdo hasta el cursor
        const width = e.clientX - rect.left;
        setLeftWidth(Math.min(Math.max(width, 200), 420));
      } else {
        // El panel derecho va desde el cursor hasta el borde derecho
        const width = rect.right - e.clientX;
        setRightWidth(Math.min(Math.max(width, 220), 480));
      }
    };

    const handleUp = () => setDragging(null);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    document.body.style.cursor = dragging === 'left' ? 'col-resize' : 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragging]);

  // Transiciones de visibilidad de paneles cuando cambia isFocusMode
  useEffect(() => {
    if (isFocusMode) {
      setLeftVisible(false);
      setRightVisible(false);
    }
  }, [isFocusMode]);

  // Hover Popover entity state
  // (removed @mention popover — writing is now direct on the paper sheet)

  // Find currently active scene, chapter, and act objects
  let currentScene: Scene | undefined;
  let currentChapter: Chapter | undefined;
  let currentAct: Act | undefined;
  let currentChapterTitle = '';
  let currentActTitle = '';

  for (const act of project.acts) {
    for (const chap of act.chapters) {
      for (const sc of chap.scenes) {
        if (sc.id === activeSceneId) {
          currentScene = sc;
          currentChapter = chap;
          currentAct = act;
          currentChapterTitle = chap.title;
          currentActTitle = act.title;
          break;
        }
      }
      if (currentScene) break;
    }
    if (currentScene) break;
  }

  // Fallback si ninguna escena coincide
  if (!currentScene) {
    const fAct = project.acts[0];
    const fChap = fAct?.chapters[0];
    const fScene = fChap?.scenes[0];
    if (fScene) {
      currentScene = fScene;
      currentChapter = fChap;
      currentAct = fAct;
      currentChapterTitle = fChap?.title || '';
      currentActTitle = fAct?.title || '';
    }
  }

  // Ref para controlar que initialSceneId solo se procese una vez al llegar
  const lastHandledInitialSceneIdRef = useRef<string | null>(null);

  // Reaccionar cuando initialSceneId se recibe por parámetro (p. ej. redirigido desde Matrix Timeline)
  useEffect(() => {
    if (!initialSceneId || lastHandledInitialSceneIdRef.current === initialSceneId) return;
    lastHandledInitialSceneIdRef.current = initialSceneId;

    const loc = findSceneHierarchy(initialSceneId, project.acts);
    if (loc) {
      if (activeSceneId !== loc.scene.id) {
        setActiveSceneId(loc.scene.id);
      }
      setExpandedActIds((prev) => Array.from(new Set([...prev, loc.act.id])));
      setExpandedChapIds((prev) => Array.from(new Set([...prev, loc.chapter.id])));

      requestAnimationFrame(() => {
        if (mainContainerRef.current) {
          mainContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
        if (editorRef.current?.focusStart) {
          editorRef.current.focusStart();
        } else {
          editorRef.current?.scrollToPage(0);
        }
      });
    }
  }, [initialSceneId, project.acts]);

  // Persistir la escena activa por proyecto en localStorage para mantenerla entre navegaciones
  useEffect(() => {
    if (activeSceneId && project.id) {
      localStorage.setItem(`isekaiser.activeSceneId.${project.id}`, activeSceneId);
    }
  }, [activeSceneId, project.id]);

  // Configuración de maquetación (tamaño, orientación, márgenes) — persistida
  const [layout, setLayout] = useState<LayoutConfig>(() => {
    const saved = localStorage.getItem('isekaiser.layout');
    if (saved) {
      try {
        return JSON.parse(saved) as LayoutConfig;
      } catch {
        // ignorar
      }
    }
    const defaultPageSize = useSettingsStore.getState().settings.defaultPageSize || DEFAULT_PAGE_SIZE_ID;
    return {
      pageSizeId: defaultPageSize,
      orientation: 'portrait',
      margins: { ...DEFAULT_MARGINS },
      columns: 1,
    };
  });

  // Al cambiar la configuración, guardar preferencia
  useEffect(() => {
    localStorage.setItem('isekaiser.layout', JSON.stringify(layout));
  }, [layout]);

  // Suscripción reactiva a las configuraciones globales (Fase 5)
  const globalDefaultPaper = useSettingsStore((s) => s.settings.defaultPaperTheme);
  const globalDefaultFont = useSettingsStore((s) => s.settings.defaultEditorialFont);
  const globalDefaultPageSize = useSettingsStore((s) => s.settings.defaultPageSize);
  const customPaperTextColor = useSettingsStore((s) => s.settings.customPaperTextColor);

  // Sincronizar reactivamente cuando el usuario aplica cambios en el Modal de Configuración
  useEffect(() => {
    if (globalDefaultPaper && globalDefaultPaper !== paperTheme) {
      setPaperTheme(globalDefaultPaper);
    }
  }, [globalDefaultPaper]);

  useEffect(() => {
    if (globalDefaultFont && globalDefaultFont !== fontFamily) {
      setFontFamily(globalDefaultFont);
    }
  }, [globalDefaultFont]);

  useEffect(() => {
    if (globalDefaultPageSize && globalDefaultPageSize !== layout.pageSizeId) {
      setLayout((prev) => ({ ...prev, pageSizeId: globalDefaultPageSize }));
    }
  }, [globalDefaultPageSize]);

  const setPageSize = (id: string) => {
    setLayout((prev) => ({ ...prev, pageSizeId: id }));
    if (id === 'letter' || id === 'a4') {
      useSettingsStore.getState().updateSettings({ defaultPageSize: id });
    }
  };
  const setOrientation = (orientation: PageOrientation) => setLayout({ ...layout, orientation });
  const setMargins = (margins: Margins) => setLayout({ ...layout, margins });

  // Vista del lienzo (Diseño de impresión / Web continuo)
  const [canvasView, setCanvasView] = useState<'print' | 'web'>('print');
  const [hideWhiteSpace, setHideWhiteSpace] = useState(false);

  // Paleta de papel y tipografía editorial
  const [paperTheme, setPaperTheme] = useState<PaperTheme>(() => {
    const saved = localStorage.getItem('isekaiser.paperTheme') as PaperTheme;
    if (saved === 'dark' || saved === 'sepia' || saved === 'emerald' || saved === 'obsidian') {
      return saved;
    }
    return useSettingsStore.getState().settings.defaultPaperTheme || 'sepia';
  });
  const [fontFamily, setFontFamily] = useState<EditorialFont>(() => {
    const saved = localStorage.getItem('isekaiser.fontFamily') as EditorialFont;
    if (saved) return saved;
    return useSettingsStore.getState().settings.defaultEditorialFont || 'lora';
  });

  const handleSetPaperTheme = (theme: PaperTheme) => {
    setPaperTheme(theme);
    useSettingsStore.getState().updateSettings({ defaultPaperTheme: theme });
  };

  const handleSetFontFamily = (font: EditorialFont) => {
    setFontFamily(font);
    useSettingsStore.getState().updateSettings({ defaultEditorialFont: font });
  };

  useEffect(() => {
    localStorage.setItem('isekaiser.paperTheme', paperTheme);
  }, [paperTheme]);

  useEffect(() => {
    localStorage.setItem('isekaiser.fontFamily', fontFamily);
  }, [fontFamily]);

  // Modo Máquina de Escribir (Typewriter Scroll)
  const settingsTypewriter = useSettingsStore((s) => s.settings.typewriterMode);
  const [isTypewriterMode, setIsTypewriterMode] = useState<boolean>(() => {
    const fromStore = useSettingsStore.getState().settings.typewriterMode;
    if (typeof fromStore === 'boolean') return fromStore;
    return localStorage.getItem('isekaiser.typewriterMode') === 'true';
  });

  useEffect(() => {
    if (typeof settingsTypewriter === 'boolean' && settingsTypewriter !== isTypewriterMode) {
      setIsTypewriterMode(settingsTypewriter);
    }
  }, [settingsTypewriter]);

  const handleToggleTypewriter = () => {
    setIsTypewriterMode((prev) => {
      const next = !prev;
      useSettingsStore.getState().updateSettings({ typewriterMode: next });
      localStorage.setItem('isekaiser.typewriterMode', String(next));
      return next;
    });
  };

  // Vista en Doble Página (Facing Pages / 2-Page Spread)
  const [canvasSpread, setCanvasSpread] = useState<CanvasSpread>(() => {
    return (localStorage.getItem('isekaiser.canvasSpread') as CanvasSpread) || 'single';
  });

  useEffect(() => {
    localStorage.setItem('isekaiser.canvasSpread', canvasSpread);
  }, [canvasSpread]);

  // Tipografía, tamaño e interlineado
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>(() => {
    return (localStorage.getItem('isekaiser.fontSize') as 'sm' | 'base' | 'lg') || 'base';
  });
  const [lineSpacing, setLineSpacing] = useState<'1.0' | '1.5' | '2.0'>(() => {
    return (localStorage.getItem('isekaiser.lineSpacing') as '1.0' | '1.5' | '2.0') || '1.5';
  });

  useEffect(() => {
    localStorage.setItem('isekaiser.fontSize', fontSize);
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('isekaiser.lineSpacing', lineSpacing);
  }, [lineSpacing]);

  // Estado de colapso de la barra de control
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState<boolean>(false);

  // Selección activa de texto para conteo en vivo
  const [selectionStats, setSelectionStats] = useState<{ words: number; chars: number; text: string }>({
    words: 0,
    chars: 0,
    text: '',
  });

  // Modo Editor (resaltado inline y hover popover de comentarios) y selección subrayada capturada
  const [reviewMode, setReviewMode] = useState<boolean>(() => {
    return localStorage.getItem('isekaiser.reviewMode') === 'true';
  });
  useEffect(() => {
    localStorage.setItem('isekaiser.reviewMode', String(reviewMode));
  }, [reviewMode]);

  const [capturedSelection, setCapturedSelection] = useState<{
    text: string;
    blockId?: string;
    blockIds?: string[];
  } | null>(null);
  const [commentComposerFocusTick, setCommentComposerFocusTick] = useState(0);
  const [focusedCommentId, setFocusedCommentId] = useState<string | null>(null);
  const focusedCommentTimerRef = useRef<number | null>(null);

  const handleFocusComment = useCallback((commentId: string) => {
    if (focusedCommentTimerRef.current) {
      window.clearTimeout(focusedCommentTimerRef.current);
    }
    setFocusedCommentId(commentId);
    focusedCommentTimerRef.current = window.setTimeout(() => {
      setFocusedCommentId(null);
      focusedCommentTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (focusedCommentTimerRef.current) {
        window.clearTimeout(focusedCommentTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setCapturedSelection(null);
    setFocusedCommentId(null);
  }, [currentScene?.id]);

  // Modal de Exportación e Importación
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isVersionsModalOpen, setIsVersionsModalOpen] = useState(false);
  const [sceneVersionsCount, setSceneVersionsCount] = useState(0);

  useEffect(() => {
    if (!project.id || !currentScene?.id) {
      setSceneVersionsCount(0);
      return;
    }
    setSceneVersionsCount(getSceneVersions(project.id, currentScene.id).length);
  }, [project.id, currentScene?.id]);

  // Metas de Sesión y Writing Sprints
  const settingsSessionGoal = useSettingsStore((s) => s.settings.sessionWordGoal);
  const [sessionGoal, setSessionGoal] = useState<number>(() => {
    const savedStore = useSettingsStore.getState().settings.sessionWordGoal;
    if (savedStore && savedStore > 0) return savedStore;
    const saved = Number(localStorage.getItem('isekaiser.sessionGoal'));
    return saved > 0 ? saved : 500;
  });

  useEffect(() => {
    if (settingsSessionGoal && settingsSessionGoal !== sessionGoal) {
      setSessionGoal(settingsSessionGoal);
    }
  }, [settingsSessionGoal]);

  const handleSetSessionGoal = (val: number) => {
    setSessionGoal(val);
    useSettingsStore.getState().updateSettings({ sessionWordGoal: val });
    localStorage.setItem('isekaiser.sessionGoal', String(val));
  };

  const [sessionStartWords] = useState<number>(project.totalWords || 0);
  const settingsSprintDuration = useSettingsStore((s) => s.settings.defaultSprintDuration);
  const [sprintDuration, setSprintDuration] = useState<number>(() => {
    const savedStore = useSettingsStore.getState().settings.defaultSprintDuration;
    return savedStore && savedStore > 0 ? savedStore : 1500;
  });
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState<number>(() => {
    const savedStore = useSettingsStore.getState().settings.defaultSprintDuration;
    return savedStore && savedStore > 0 ? savedStore : 1500;
  });
  const [isSprintRunning, setIsSprintRunning] = useState<boolean>(false);

  useEffect(() => {
    if (settingsSprintDuration && !isSprintRunning) {
      setSprintDuration(settingsSprintDuration);
      setSprintSecondsLeft(settingsSprintDuration);
    }
  }, [settingsSprintDuration, isSprintRunning]);

  // Countdown timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isSprintRunning && sprintSecondsLeft > 0) {
      interval = setInterval(() => {
        setSprintSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsSprintRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSprintRunning, sprintSecondsLeft]);

  const startSprint = (durationSeconds: number) => {
    setSprintDuration(durationSeconds);
    setSprintSecondsLeft(durationSeconds);
    setIsSprintRunning(true);
  };

  const pauseSprint = () => {
    setIsSprintRunning(false);
  };

  const resumeSprint = () => {
    if (sprintSecondsLeft > 0) {
      setIsSprintRunning(true);
    }
  };

  const resetSprint = () => {
    setIsSprintRunning(false);
    setSprintSecondsLeft(sprintDuration);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const sessionWordsWritten = Math.max(0, project.totalWords - sessionStartWords);
  const sessionProgress = Math.min(100, Math.round((sessionWordsWritten / (sessionGoal || 1)) * 100));

  // Registrar actividad de escritura en telemetría para racha y analítica
  const lastRecordedWordsRef = useRef<number>(project.totalWords);
  useEffect(() => {
    if (project.totalWords > lastRecordedWordsRef.current) {
      const diff = project.totalWords - lastRecordedWordsRef.current;
      recordWritingActivity(diff, project.id);
      lastRecordedWordsRef.current = project.totalWords;
    }
  }, [project.totalWords, project.id]);

  // Creación rápida de Lore (Quick Lore Capture)
  const createStoreEntity = useWorkspaceStore((s) => s.createEntity);

  const handleQuickCreateEntity = async (name: string, type: EntityType) => {
    if (!name.trim()) return;
    const newEntity: Entity = {
      id: `ent-${Date.now()}`,
      name: name.trim(),
      type,
      role: 'Supporting',
      description: 'Entidad capturada rápidamente desde el Writing Studio.',
      projectId: project.id,
    };
    await createStoreEntity(newEntity);
    if (anchorBlockId) {
      handleAddManualEntity(newEntity.id);
    }
  };

  // Floating Modal para New Lore Entity (compartido con World Codex)
  const [isCreateLoreModalOpen, setIsCreateLoreModalOpen] = useState<boolean>(false);
  // Modal de vistazo rápido de Entidad
  const [quickViewEntity, setQuickViewEntity] = useState<Entity | null>(null);
  const [quickViewImage, setQuickViewImage] = useState<string | null>(null);

  const toggleAct = (actId: string) => {
    setExpandedActIds(prev =>
      prev.includes(actId) ? prev.filter(id => id !== actId) : [...prev, actId]
    );
  };

  const toggleChap = (chapId: string) => {
    setExpandedChapIds(prev =>
      prev.includes(chapId) ? prev.filter(id => id !== chapId) : [...prev, chapId]
    );
  };

  // Content change handler — recibe bloques del editor paginado
  const handleContentChange = (newBlocks: Block[]) => {
    if (!currentScene) return;

    const words = countWords(newBlocks);
    const content = blocksToText(newBlocks);

    const updatedActs = project.acts.map(act => ({
      ...act,
      chapters: act.chapters.map(chap => ({
        ...chap,
        scenes: chap.scenes.map(sc =>
          sc.id === currentScene?.id
            ? { ...sc, content, wordCount: words, blocks: newBlocks }
            : sc
        )
      }))
    }));

    let newTotalWords = 0;
    updatedActs.forEach(a => a.chapters.forEach(c => c.scenes.forEach(s => {
      newTotalWords += s.wordCount;
    })));

    onUpdateProject({
      ...project,
      totalWords: newTotalWords,
      acts: updatedActs
    });
  };

  // Scene Notes change handler
  const handleNotesChange = (newNotes: string) => {
    if (!currentScene) return;

    const updatedActs = project.acts.map(act => ({
      ...act,
      chapters: act.chapters.map(chap => ({
        ...chap,
        scenes: chap.scenes.map(sc =>
          sc.id === currentScene?.id
            ? { ...sc, notes: newNotes }
            : sc
        )
      }))
    }));

    onUpdateProject({
      ...project,
      acts: updatedActs
    });
  };

  // Aplica un patch parcial a la escena actual (p. ej. notas, anotaciones por página).
  const updateScenePartial = (patch: Partial<Scene>) => {
    if (!currentScene) return;

    const updatedActs = project.acts.map(act => ({
      ...act,
      chapters: act.chapters.map(chap => ({
        ...chap,
        scenes: chap.scenes.map(sc =>
          sc.id === currentScene?.id
            ? { ...sc, ...patch }
            : sc
        )
      }))
    }));

    onUpdateProject({
      ...project,
      acts: updatedActs
    });
  };

  // Add new scene
  const handleAddScene = (chapId: string) => {
    const newSceneId = `sc-${Date.now()}`;
    const newScene: Scene = {
      id: newSceneId,
      title: 'New Scene',
      wordCount: 0,
      status: 'Draft',
      content: 'Begin writing your scene here...',
      notes: 'Notes for this scene...',
      detectedEntityIds: ['ent-1']
    };

    const updatedActs = project.acts.map(act => ({
      ...act,
      chapters: act.chapters.map(chap =>
        chap.id === chapId
          ? { ...chap, scenes: [...chap.scenes, newScene] }
          : chap
      )
    }));

    onUpdateProject({
      ...project,
      acts: updatedActs
    });

    setActiveSceneId(newSceneId);
  };

  // Add new chapter to an act
  const handleAddChapter = (actId: string) => {
    const act = project.acts.find((a) => a.id === actId);
    if (!act) return;

    const newChapterId = `chap-${Date.now()}`;
    const newChapter = {
      id: newChapterId,
      title: `Chapter ${act.chapters.length + 1}`,
      actId,
      scenes: [],
    };

    const updatedActs = project.acts.map((a) =>
      a.id === actId
        ? { ...a, chapters: [...a.chapters, newChapter] }
        : a
    );

    onUpdateProject({
      ...project,
      chapterCount: project.chapterCount + 1,
      acts: updatedActs,
    });

    // Expandir el acto y el nuevo capítulo
    if (!expandedActIds.includes(actId)) {
      setExpandedActIds([...expandedActIds, actId]);
    }
    setExpandedChapIds([...expandedChapIds, newChapterId]);
  };

  // Add new act
  const handleAddAct = () => {
    const newActId = `act-${Date.now()}`;
    const newChapterId = `chap-${Date.now()}`;
    const newSceneId = `sc-${Date.now()}`;
    const newScene: Scene = {
      id: newSceneId,
      title: 'Scene 1',
      wordCount: 0,
      status: 'Draft',
      content: 'Begin writing your scene here...',
      notes: 'Notes for this scene...',
      detectedEntityIds: []
    };
    const newChapter = {
      id: newChapterId,
      title: 'Chapter 1',
      actId: newActId,
      scenes: [newScene],
    };
    const newAct = {
      id: newActId,
      title: `Act ${project.acts.length + 1}`,
      chapters: [newChapter],
    };

    onUpdateProject({
      ...project,
      chapterCount: project.chapterCount + 1,
      acts: [...project.acts, newAct],
    });

    setExpandedActIds(prev => [...prev, newActId]);
    setExpandedChapIds(prev => [...prev, newChapterId]);
    setActiveSceneId(newSceneId);
  };

  // Estados para renombrado y eliminación en el árbol del manuscrito
  const [editingTreeItem, setEditingTreeItem] = useState<{
    type: 'act' | 'chapter' | 'scene';
    id: string;
    title: string;
  } | null>(null);

  const [deletingTreeItem, setDeletingTreeItem] = useState<{
    type: 'act' | 'chapter' | 'scene';
    id: string;
    title: string;
    description: string;
  } | null>(null);

  const [activeStatusMenuSceneId, setActiveStatusMenuSceneId] = useState<string | null>(null);

  // Guardar renombrado de Act / Chapter / Scene
  const handleSaveRename = () => {
    if (!editingTreeItem || !editingTreeItem.title.trim()) {
      setEditingTreeItem(null);
      return;
    }
    const { type, id, title } = editingTreeItem;
    const trimmedTitle = title.trim();

    if (type === 'act') {
      const updatedActs = project.acts.map(a => a.id === id ? { ...a, title: trimmedTitle } : a);
      onUpdateProject({ ...project, acts: updatedActs });
    } else if (type === 'chapter') {
      const updatedActs = project.acts.map(a => ({
        ...a,
        chapters: a.chapters.map(c => c.id === id ? { ...c, title: trimmedTitle } : c)
      }));
      onUpdateProject({ ...project, acts: updatedActs });
    } else if (type === 'scene') {
      const updatedActs = project.acts.map(a => ({
        ...a,
        chapters: a.chapters.map(c => ({
          ...c,
          scenes: c.scenes.map(s => s.id === id ? { ...s, title: trimmedTitle } : s)
        }))
      }));
      onUpdateProject({ ...project, acts: updatedActs });
    }
    setEditingTreeItem(null);
  };

  // Confirmar eliminación de Act / Chapter / Scene
  const handleConfirmDelete = () => {
    if (!deletingTreeItem) return;
    const { type, id } = deletingTreeItem;

    if (type === 'act') {
      const updatedActs = project.acts.filter(a => a.id !== id);
      const totalWords = updatedActs.reduce((acc, a) =>
        acc + a.chapters.reduce((cAcc, c) => cAcc + c.scenes.reduce((sAcc, s) => sAcc + (s.wordCount || 0), 0), 0), 0);
      const chapterCount = updatedActs.reduce((acc, a) => acc + a.chapters.length, 0);

      let nextActiveSceneId = activeSceneId;
      if (project.acts.find(a => a.id === id)?.chapters.some(c => c.scenes.some(s => s.id === activeSceneId))) {
        nextActiveSceneId = updatedActs[0]?.chapters[0]?.scenes[0]?.id || '';
      }
      onUpdateProject({ ...project, acts: updatedActs, totalWords, chapterCount });
      setActiveSceneId(nextActiveSceneId);
    } else if (type === 'chapter') {
      const updatedActs = project.acts.map(a => ({
        ...a,
        chapters: a.chapters.filter(c => c.id !== id)
      }));
      const totalWords = updatedActs.reduce((acc, a) =>
        acc + a.chapters.reduce((cAcc, c) => cAcc + c.scenes.reduce((sAcc, s) => sAcc + (s.wordCount || 0), 0), 0), 0);
      const chapterCount = updatedActs.reduce((acc, a) => acc + a.chapters.length, 0);

      let nextActiveSceneId = activeSceneId;
      const actContainingChap = project.acts.find(a => a.chapters.some(c => c.id === id));
      if (actContainingChap?.chapters.find(c => c.id === id)?.scenes.some(s => s.id === activeSceneId)) {
        nextActiveSceneId = updatedActs[0]?.chapters[0]?.scenes[0]?.id || '';
      }
      onUpdateProject({ ...project, acts: updatedActs, totalWords, chapterCount });
      setActiveSceneId(nextActiveSceneId);
    } else if (type === 'scene') {
      const updatedActs = project.acts.map(a => ({
        ...a,
        chapters: a.chapters.map(c => ({
          ...c,
          scenes: c.scenes.filter(s => s.id !== id)
        }))
      }));
      const totalWords = updatedActs.reduce((acc, a) =>
        acc + a.chapters.reduce((cAcc, c) => cAcc + c.scenes.reduce((sAcc, s) => sAcc + (s.wordCount || 0), 0), 0), 0);

      let nextActiveSceneId = activeSceneId;
      if (activeSceneId === id) {
        for (const a of updatedActs) {
          for (const c of a.chapters) {
            if (c.scenes.length > 0) {
              nextActiveSceneId = c.scenes[0].id;
              break;
            }
          }
          if (nextActiveSceneId !== id) break;
        }
        if (nextActiveSceneId === id) nextActiveSceneId = '';
      }
      onUpdateProject({ ...project, acts: updatedActs, totalWords });
      setActiveSceneId(nextActiveSceneId);
    }
    setDeletingTreeItem(null);
  };

  // Cambiar estado de una escena ([Draft], [Revised], [Final])
  const handleChangeSceneStatus = (sceneId: string, status: 'Draft' | 'Revised' | 'Final') => {
    const updatedActs = project.acts.map(a => ({
      ...a,
      chapters: a.chapters.map(c => ({
        ...c,
        scenes: c.scenes.map(s => s.id === sceneId ? { ...s, status } : s)
      }))
    }));
    onUpdateProject({ ...project, acts: updatedActs });
    setActiveStatusMenuSceneId(null);
  };

  // Bloque activo en el editor para aplicar formato desde la barra
  const [activeBlockId, setActiveBlockId] = useState<string | undefined>(undefined);

  // Ref imperativo al PaginatedEditor para comunicación directa (formateo, undo/redo)
  const editorRef = useRef<EditorHandle>(null);

  const currentBlocks = useMemo(() => {
    return ensureBlocks(currentScene?.content ?? '', currentScene?.blocks, currentScene?.id);
  }, [currentScene?.id, currentScene?.content, currentScene?.blocks]);

  // ---------------------------------------------------------------------------
  // FASE 7: MULTIMEDIA STICKY NOTES SYSTEM
  // ---------------------------------------------------------------------------
  const {
    notes: stickyNotes,
    isVisible: stickyNotesVisible,
    toggleVisibility: toggleStickyNotesVisibility,
    addNote: addStickyNote,
    updateNote: updateStickyNote,
    deleteNote: deleteStickyNote,
    reconcileWithPageCount,
    handlePageDeleted,
    handlePageReordered,
  } = useWritingStickyNotes(project.id, currentScene?.id);

  const {
    comments: sceneComments,
    pendingCount: pendingCommentsCount,
    addComment: addSceneCommentItem,
    toggleResolved: toggleSceneCommentResolvedItem,
    deleteComment: deleteSceneCommentItem,
  } = useSceneComments(project.id, currentScene?.id);

  const activeBlockSnippet = useMemo(() => {
    if (!activeBlockId) return '';
    const activeBlock = currentBlocks.find((b) => b.id === activeBlockId);
    if (!activeBlock?.text) return '';
    const plain = activeBlock.text
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');
    return normalizeQuotedText(plain);
  }, [activeBlockId, currentBlocks]);

  // Mapa bloque -> número de hoja (1-based) para mostrar ubicación en los comentarios
  const blockPageMap = useMemo(() => {
    const map: Record<string, number> = {};
    editorPages.forEach((page, pageIdx) => {
      page.blocks.forEach((pb) => {
        if (!(pb.block.id in map)) {
          map[pb.block.id] = pageIdx + 1;
        }
      });
    });
    return map;
  }, [editorPages]);

  const [scrollY, setScrollY] = useState(0);

  // Auto-reconciliación de Sticky Notes al reducir hojas (ej: borrado con Backspace)
  useEffect(() => {
    if (editorPages.length > 0) {
      reconcileWithPageCount(editorPages.length);
    }
  }, [editorPages.length, reconcileWithPageCount]);

  // ---------------------------------------------------------------------------
  // FASE 7: MODO PÁRRAFO FOCUS (Atenuación suave de bloques inactivos)
  // ---------------------------------------------------------------------------
  const settingsParagraphFocus = useSettingsStore((s) => s.settings.paragraphFocusMode);
  const [isParagraphFocus, setIsParagraphFocus] = useState<boolean>(() => {
    const fromStore = useSettingsStore.getState().settings.paragraphFocusMode;
    if (typeof fromStore === 'boolean') return fromStore;
    return localStorage.getItem('isekaiser.isParagraphFocus') === 'true';
  });

  useEffect(() => {
    if (typeof settingsParagraphFocus === 'boolean' && settingsParagraphFocus !== isParagraphFocus) {
      setIsParagraphFocus(settingsParagraphFocus);
    }
  }, [settingsParagraphFocus]);

  const handleToggleParagraphFocus = () => {
    setIsParagraphFocus((prev) => {
      const next = !prev;
      useSettingsStore.getState().updateSettings({ paragraphFocusMode: next });
      localStorage.setItem('isekaiser.isParagraphFocus', String(next));
      return next;
    });
  };

  // ---------------------------------------------------------------------------
  // FASE 7: ZOOM DEL LIENZO (75%, 90%, 100%, 115%, 125%)
  // ---------------------------------------------------------------------------
  const [canvasZoom, setCanvasZoom] = useState<number>(1.0);

  const pageSize = getPageSize(layout.pageSizeId);
  const margins = layout.margins ?? DEFAULT_MARGINS;
  const geo = useMemo(() => computeGeometry(pageSize, layout.orientation, margins), [pageSize, layout.orientation, margins]);
  const scaledOuterHeight = Math.round(geo.heightPx * (canvasZoom || 1.0));

  const handleCreateStickyNote = (targetPageIndex?: number | 'unassigned') => {
    const pIdx = targetPageIndex === 'unassigned' ? undefined : (targetPageIndex ?? activePageInfo?.pageIndex ?? 0);
    const ws = document.querySelector('[data-writing-workspace]') as HTMLElement | null;
    const wsWidth = ws?.clientWidth || window.innerWidth;
    const startX = leftVisible ? Math.min(wsWidth - 320, leftWidth + 30 + (stickyNotes.length % 5) * 24) : (50 + (stickyNotes.length % 5) * 24);
    const startY = 60 + (stickyNotes.length % 5) * 32;
    addStickyNote({
      pageIndex: pIdx,
      x: startX,
      y: startY,
    });
  };

  // ---------------------------------------------------------------------------
  // FASE 7: MODO ZEN (Colapso y restauración instantánea de paneles)
  // ---------------------------------------------------------------------------
  const settingsZenMode = useSettingsStore((s) => s.settings.zenMode);
  const isZenMode = !leftVisible && !rightVisible;

  useEffect(() => {
    if (typeof settingsZenMode === 'boolean' && settingsZenMode !== isZenMode) {
      if (settingsZenMode) {
        setLeftVisible(false);
        setRightVisible(false);
      } else {
        setLeftVisible(true);
        setRightVisible(true);
      }
    }
  }, [settingsZenMode]);

  const handleToggleZenMode = () => {
    if (isZenMode) {
      setLeftVisible(true);
      setRightVisible(true);
      useSettingsStore.getState().updateSettings({ zenMode: false });
    } else {
      setLeftVisible(false);
      setRightVisible(false);
      useSettingsStore.getState().updateSettings({ zenMode: true });
    }
  };

  // ---------------------------------------------------------------------------
  // FASE 7: BUSCAR Y REEMPLAZAR EN ESCENA (Ctrl+F)
  // ---------------------------------------------------------------------------
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [searchMatchIndex, setSearchMatchIndex] = useState(0);
  const [isCaseSensitive, setIsCaseSensitive] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSearchOpen((prev) => {
          const next = !prev;
          if (next) {
            setTimeout(() => searchInputRef.current?.focus(), 50);
          }
          return next;
        });
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const startEl =
            range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
          const isInEditor = Boolean(
            startEl?.closest?.('[contenteditable]') || (startEl as HTMLElement | null)?.isContentEditable
          );
          const text = extractRangeSelectedText(sel);
          if (isInEditor && text) {
            const blockIds = extractRangeBlockIds(sel);
            const blockId = blockIds[0] || startEl?.closest?.('[data-block-id]')?.getAttribute('data-block-id') || undefined;
            setCapturedSelection({ text, blockId, blockIds: blockIds.length > 0 ? blockIds : undefined });
          }
        }
        setRightPanelView('comments');
        setRightVisible(true);
        if (isTablet) setLeftVisible(false);
        setCommentComposerFocusTick((n) => n + 1);
      } else if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, isTablet]);

  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const matches: { blockId: string; blockIdx: number; start: number; end: number }[] = [];
    const query = isCaseSensitive ? searchQuery : searchQuery.toLowerCase();

    currentBlocks.forEach((block, bIdx) => {
      const text = isCaseSensitive ? block.text : block.text.toLowerCase();
      let pos = 0;
      while ((pos = text.indexOf(query, pos)) !== -1) {
        matches.push({
          blockId: block.id,
          blockIdx: bIdx,
          start: pos,
          end: pos + query.length,
        });
        pos += query.length;
      }
    });
    return matches;
  }, [currentBlocks, searchQuery, isCaseSensitive]);

  const handleNextSearchMatch = () => {
    if (searchMatches.length === 0) return;
    const nextIdx = (searchMatchIndex + 1) % searchMatches.length;
    setSearchMatchIndex(nextIdx);
    const target = searchMatches[nextIdx];
    setActiveBlockId(target.blockId);
    const targetEl = document.querySelector(`[data-block-id="${target.blockId}"]`);
    if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handlePrevSearchMatch = () => {
    if (searchMatches.length === 0) return;
    const prevIdx = (searchMatchIndex - 1 + searchMatches.length) % searchMatches.length;
    setSearchMatchIndex(prevIdx);
    const target = searchMatches[prevIdx];
    setActiveBlockId(target.blockId);
    const targetEl = document.querySelector(`[data-block-id="${target.blockId}"]`);
    if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleReplaceCurrent = () => {
    if (searchMatches.length === 0 || !searchQuery) return;
    const match = searchMatches[searchMatchIndex] || searchMatches[0];
    const block = currentBlocks[match.blockIdx];
    if (!block) return;

    const before = block.text.slice(0, match.start);
    const after = block.text.slice(match.end);
    const newText = before + replaceQuery + after;

    const updated = [...currentBlocks];
    updated[match.blockIdx] = { ...block, text: newText };
    handleContentChange(updated);
  };

  const handleReplaceAll = () => {
    if (!searchQuery) return;
    const escapeRegex = (s: string) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(escapeRegex(searchQuery), isCaseSensitive ? 'g' : 'gi');
    const updated = currentBlocks.map((b) => ({
      ...b,
      text: b.text.replace(regex, replaceQuery),
    }));
    handleContentChange(updated);
  };

  const handlePagesChange = useCallback((newPages: PageLayout[]) => {
    setEditorPages((prev) => {
      if (prev === newPages) return prev;
      if (
        prev.length === newPages.length &&
        prev.every(
          (p, idx) =>
            p.pageNumber === newPages[idx]?.pageNumber &&
            p.blocks.length === newPages[idx]?.blocks.length
        )
      ) {
        return prev;
      }
      return newPages;
    });
  }, []);

  // ---------------------------------------------------------------------------
  // MANIPULACIÓN DE HOJAS / PÁGINAS (Reordenar y Eliminar)
  // ---------------------------------------------------------------------------
  const [deletingPageIndex, setDeletingPageIndex] = useState<number | null>(null);
  const [keepNotesOnPageDelete, setKeepNotesOnPageDelete] = useState<boolean>(true);

  // Reordenar páginas (mover bloques de fromIndex a toIndex arbitrario)
  const handlePageReorder = (fromIndex: number, toIndex: number) => {
    if (!editorPages || editorPages.length <= 1) return;
    if (fromIndex === toIndex) return;
    if (fromIndex < 0 || fromIndex >= editorPages.length) return;
    if (toIndex < 0 || toIndex >= editorPages.length) return;

    // Sincronizar las notas de la página reordenada
    handlePageReordered(fromIndex, toIndex);

    // Extraer los bloques concretos de cada hoja
    const concretePageBlocksList: Block[][] = editorPages.map((page) => {
      const cleanBlocks: Block[] = [];
      for (const pb of page.blocks) {
        if (pb.block.type === 'pageBreak') continue;
        cleanBlocks.push({
          ...pb.block,
          id: pb.totalParts > 1 ? `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` : pb.block.id,
          text: pb.text,
        });
      }
      return cleanBlocks.length > 0 ? cleanBlocks : [makeBlock('paragraph', '')];
    });

    // Mover la página origen a la posición destino
    const reorderedList = [...concretePageBlocksList];
    const [movedPage] = reorderedList.splice(fromIndex, 1);
    reorderedList.splice(toIndex, 0, movedPage);

    // Reconstruir con saltos de página explícitos para evitar que el texto se mezcle
    const finalBlocks: Block[] = [];
    reorderedList.forEach((pageBlocks, idx) => {
      if (idx > 0) {
        finalBlocks.push(makeBlock('pageBreak', ''));
      }
      finalBlocks.push(...pageBlocks);
    });

    handleContentChange(finalBlocks);
    setTimeout(() => {
      editorRef.current?.scrollToPage(toIndex);
    }, 60);
  };

  const handlePageMove = (pageIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? pageIndex - 1 : pageIndex + 1;
    handlePageReorder(pageIndex, targetIndex);
  };

  // Añadir una nueva hoja limpia y vacía
  const handleAddNewPage = (afterPageIndex?: number) => {
    const newPb = makeBlock('pageBreak', '');
    const newPara = makeBlock('paragraph', '');

    let updated: Block[];
    let targetPageNumber = editorPages.length;

    if (afterPageIndex !== undefined && editorPages[afterPageIndex]) {
      const targetPage = editorPages[afterPageIndex];
      const lastBlockOfPage = targetPage.blocks[targetPage.blocks.length - 1];
      const targetId = lastBlockOfPage?.block.id || currentBlocks[currentBlocks.length - 1]?.id;
      updated = insertBlockAfter(insertBlockAfter(currentBlocks, targetId, newPb), newPb.id, newPara);
      targetPageNumber = afterPageIndex + 1;
    } else {
      updated = [...currentBlocks, newPb, newPara];
    }

    handleContentChange(updated);
    setActiveBlockId(newPara.id);

    setTimeout(() => {
      editorRef.current?.scrollToPage(targetPageNumber);
    }, 80);
  };

  const handleConfirmDeletePage = () => {
    if (deletingPageIndex === null || !editorPages[deletingPageIndex]) return;

    if (editorPages.length <= 1) {
      const cleanBlock = makeBlock('paragraph', '');
      handleContentChange([cleanBlock]);
      setDeletingPageIndex(null);
      return;
    }

    const concretePageBlocksList: Block[][] = editorPages.map((page) => {
      const cleanBlocks: Block[] = [];
      for (const pb of page.blocks) {
        if (pb.block.type === 'pageBreak') continue;
        cleanBlocks.push({
          ...pb.block,
          id: pb.totalParts > 1 ? `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` : pb.block.id,
          text: pb.text,
        });
      }
      return cleanBlocks.length > 0 ? cleanBlocks : [makeBlock('paragraph', '')];
    });

    concretePageBlocksList.splice(deletingPageIndex, 1);

    const finalBlocks: Block[] = [];
    concretePageBlocksList.forEach((pageBlocks, idx) => {
      if (idx > 0) {
        finalBlocks.push(makeBlock('pageBreak', ''));
      }
      finalBlocks.push(...pageBlocks);
    });

    // Sincronizar las Sticky Notes (reubicarlas o eliminarlas según la preferencia elegida)
    handlePageDeleted(deletingPageIndex, keepNotesOnPageDelete);

    const targetPage = Math.max(0, deletingPageIndex - 1);
    setDeletingPageIndex(null);
    handleContentChange(finalBlocks.length > 0 ? finalBlocks : [makeBlock('paragraph', '')]);

    setTimeout(() => {
      editorRef.current?.scrollToPage(targetPage);
    }, 80);
  };

  // ---------------------------------------------------------------------------
  // INSPECTOR CONTEXTUAL POR PÁGINA/HOJA
  // ---------------------------------------------------------------------------
  const [activePageInfo, setActivePageInfo] = useState<{
    pageIndex: number;
    mentionedEntityIds: string[];
    anchorBlockId: string | null;
  } | null>(null);

  const handleActivePageChange = useCallback((info: {
    pageIndex: number;
    mentionedEntityIds: string[];
    anchorBlockId: string | null;
  }) => {
    setActivePageInfo((prev) => {
      if (
        prev &&
        prev.pageIndex === info.pageIndex &&
        prev.anchorBlockId === info.anchorBlockId &&
        prev.mentionedEntityIds.length === info.mentionedEntityIds.length &&
        prev.mentionedEntityIds.every((id, i) => id === info.mentionedEntityIds[i])
      ) {
        return prev;
      }
      return info;
    });
  }, []);

  // Entidades detectadas (@menciones) en la HOJA activa (no en toda la escena).
  const mentionedEntities = (activePageInfo?.mentionedEntityIds ?? [])
    .map((id) => entities.find((e) => e.id === id))
    .filter((e): e is Entity => !!e);

  const mentionedSet = new Set(mentionedEntities.map((e) => e.id));

  // Entidades agregadas manualmente a la hoja activa (ancla al primer bloque visible).
  // Si una entidad manual ya fue mencionada en el texto, se excluye de las manuales automáticamente.
  const anchorBlockId = activePageInfo?.anchorBlockId ?? null;
  const rawManualEntityIds = anchorBlockId
    ? (currentScene?.pageManualEntities?.[anchorBlockId] ?? [])
    : [];

  const manualEntityIds = rawManualEntityIds.filter((id) => !mentionedSet.has(id));

  const manualEntities = manualEntityIds
    .map((id) => entities.find((e) => e.id === id))
    .filter((e): e is Entity => !!e);

  // Entidades presentes en la hoja: mencionadas + manuales (sin duplicar).
  const pageEntities = [...mentionedEntities, ...manualEntities];

  // Si una entidad manual pasa a ser mencionada en el texto de la hoja,
  // se limpia de la lista manual persistida para que su estado sea puramente una mención del texto.
  useEffect(() => {
    if (!currentScene || !anchorBlockId) return;
    const currentManuals = currentScene.pageManualEntities?.[anchorBlockId];
    if (!currentManuals || currentManuals.length === 0) return;

    const mentionedIds = activePageInfo?.mentionedEntityIds ?? [];
    const filtered = currentManuals.filter((id) => !mentionedIds.includes(id));

    if (filtered.length !== currentManuals.length) {
      const pageManualEntities = {
        ...(currentScene.pageManualEntities ?? {}),
        [anchorBlockId]: filtered,
      };
      updateScenePartial({ pageManualEntities });
    }
  }, [activePageInfo?.mentionedEntityIds, anchorBlockId, currentScene]);

  // Agrega manualmente una entidad del Codex a la hoja activa.
  const handleAddManualEntity = (entityId: string) => {
    if (!currentScene || !anchorBlockId) return;
    if (rawManualEntityIds.includes(entityId)) return;
    const current = currentScene.pageManualEntities?.[anchorBlockId] ?? [];
    const pageManualEntities = {
      ...(currentScene.pageManualEntities ?? {}),
      [anchorBlockId]: [...current, entityId],
    };
    updateScenePartial({ pageManualEntities });
  };

  // Quita una entidad manual de la hoja activa.
  const handleRemoveManualEntity = (entityId: string) => {
    if (!currentScene || !anchorBlockId) return;
    const current = currentScene.pageManualEntities?.[anchorBlockId] ?? [];
    const pageManualEntities = {
      ...(currentScene.pageManualEntities ?? {}),
      [anchorBlockId]: current.filter((id) => id !== entityId),
    };
    updateScenePartial({ pageManualEntities });
  };

  // Entidades disponibles del Codex que aún no están en la hoja activa.
  const availableToAdd = entities.filter(
    (e) => !pageEntities.some((p) => p.id === e.id)
  );

  const [formatState, setFormatState] = useState<EditorFormatState>({
    isBold: false,
    isItalic: false,
    isUnderline: false,
    isStrike: false,
    fontSizePx: 16,
    blockType: 'paragraph',
    align: 'left',
  });

  const handleSelectFontSize = (size: number) => {
    setFormatState((prev) => ({ ...prev, fontSizePx: size }));
    editorRef.current?.applyInlineFontSize(size);
  };

  const handleIncreaseFontSize = () => {
    editorRef.current?.increaseFontSize();
  };

  const handleDecreaseFontSize = () => {
    editorRef.current?.decreaseFontSize();
  };

  /**
   * Aplica formato de bloque via ref imperativo.
   */
  const handleFormatBlock = (type: Block['type']) => {
    if (!editorRef.current) return;
    editorRef.current.applyBlockFormat(type);
  };

  const handleInlineFormat = (cmd: string) => {
    try {
      const activeSheet = document.querySelector('.scene-paper-sheet [contenteditable="true"]') as HTMLElement | null;
      if (activeSheet && document.activeElement !== activeSheet && !activeSheet.contains(document.activeElement)) {
        activeSheet.focus();
      }
      document.execCommand(cmd, false);
      if (activeSheet) {
        activeSheet.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } catch (err) {
      console.error('Error ejecutando formato en línea:', err);
    }
  };

  /** Aplica alineación via ref imperativo. */
  const handleAlignBlock = (align: BlockAlign) => {
    if (!editorRef.current) return;
    editorRef.current.applyAlignment(align);
  };

  const handleInsertPageBreak = () => {
    handleAddNewPage(activePageInfo?.pageIndex);
  };

  const handleToggleExpandAll = () => {
    if (expandedActIds.length === project.acts.length) {
      setExpandedActIds([]);
      setExpandedChapIds([]);
    } else {
      setExpandedActIds(project.acts.map((a) => a.id));
      setExpandedChapIds(project.acts.flatMap((a) => a.chapters.map((c) => c.id)));
    }
  };

  const handleMoveScene = (chapId: string, sceneIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? sceneIndex - 1 : sceneIndex + 1;
    const updatedActs = project.acts.map((act) => ({
      ...act,
      chapters: act.chapters.map((chap) => {
        if (chap.id !== chapId) return chap;
        if (targetIndex < 0 || targetIndex >= chap.scenes.length) return chap;
        const newScenes = [...chap.scenes];
        const [moved] = newScenes.splice(sceneIndex, 1);
        newScenes.splice(targetIndex, 0, moved);
        return { ...chap, scenes: newScenes };
      }),
    }));
    onUpdateProject({ ...project, acts: updatedActs });
  };

  const handleMoveChapter = (actId: string, chapIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? chapIndex - 1 : chapIndex + 1;
    const updatedActs = project.acts.map((act) => {
      if (act.id !== actId) return act;
      if (targetIndex < 0 || targetIndex >= act.chapters.length) return act;
      const newChapters = [...act.chapters];
      const [moved] = newChapters.splice(chapIndex, 1);
      newChapters.splice(targetIndex, 0, moved);
      return { ...act, chapters: newChapters };
    });
    onUpdateProject({ ...project, acts: updatedActs });
  };

  return (
    <div data-writing-workspace className="w-full h-[calc(100vh-4rem)] flex overflow-hidden bg-[#F7F4EE] font-sans relative">
      {/* Backdrop clicable en Modo Tablet cuando algún drawer está abierto */}
      {isTablet && (leftVisible || rightVisible) && (
        <div
          data-print-hide="true"
          className="fixed inset-0 top-16 bg-black/40 backdrop-blur-[1px] z-30"
          onClick={() => {
            setLeftVisible(false);
            setRightVisible(false);
          }}
        />
      )}

      {/* 1. LEFT PANEL (Manuscript Tree) */}
      <aside
        ref={leftPanelRef}
        className={`${isTablet ? 'absolute inset-y-0 left-0 z-40 shadow-2xl max-w-[85vw]' : 'relative z-30'} bg-[#EFECE6] border-r border-[#E0DACF] flex flex-col justify-between flex-shrink-0 select-none overflow-hidden`}
        style={{
          width: leftVisible ? leftWidth : 0,
          padding: leftVisible ? '1rem' : 0,
          opacity: leftVisible ? 1 : 0,
          overflow: leftVisible ? 'auto' : 'hidden',
          pointerEvents: isTablet && !leftVisible ? 'none' : undefined,
          transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1), padding 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.25s ease',
        }}
      >
        <div className="flex flex-col gap-3 flex-1 min-h-0">
          {/* Header con tabs de vista: Manuscrito / Páginas */}
          <div className="flex flex-col gap-2 border-b border-[#E0DACF] pb-3">
            <div className="flex items-center justify-between">
              {/* Tabs Manuscrito vs Páginas */}
              <div className="flex items-center bg-[#EFECE6] dark:bg-[#1B1714] p-1 rounded-xl border border-[#E0DACF] dark:border-[#3A332C] shadow-2xs">
                <button
                  onClick={() => setLeftPanelView('manuscript')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${leftPanelView === 'manuscript'
                    ? 'bg-[#FFFDFA] dark:bg-[#2C2621] text-[#2C221E] dark:text-white shadow-xs font-bold'
                    : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#E8E2D5] dark:hover:bg-[#241F1B]'
                    }`}
                  title={pickLocale(lang, { en: 'Manuscript View (Acts, Chapters, Scenes)', es: 'Vista de Manuscrito (Actos, Capítulos, Escenas)', fr: 'Vue Manuscrit (Actes, Chapitres, Scènes)', it: 'Vista Manoscritto (Atti, Capitoli, Scene)', pt: 'Visão de Manuscrito (Atos, Capítulos, Cenas)' })}
                >
                  <FolderTree className={`w-3.5 h-3.5 ${leftPanelView === 'manuscript' ? 'text-[#C86D51]' : 'text-[#8A7C72]'}`} />
                  <span>{t.manuscriptTree}</span>
                </button>
                <button
                  onClick={() => setLeftPanelView('pages')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${leftPanelView === 'pages'
                    ? 'bg-[#FFFDFA] dark:bg-[#2C2621] text-[#2C221E] dark:text-white shadow-xs font-bold'
                    : 'text-[#6E635B] dark:text-[#A89E92] hover:text-[#2C221E] dark:hover:text-[#EDE6DC] hover:bg-[#E8E2D5] dark:hover:bg-[#241F1B]'
                    }`}
                  title={pickLocale(lang, { en: 'Pages View (Sheet thumbnails)', es: 'Vista de Páginas (Miniaturas de hojas)', fr: 'Vue Pages (Miniatures)', it: 'Vista Pagine (Miniature)', pt: 'Visão de Páginas (Miniaturas)' })}
                >
                  <LayoutGrid className={`w-3.5 h-3.5 ${leftPanelView === 'pages' ? 'text-[#C86D51]' : 'text-[#8A7C72]'}`} />
                  <span>{t.pagesThumbnailTab}</span>
                  {editorPages.length > 0 && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-mono font-bold bg-[#C86D51] text-white shadow-2xs">
                      {editorPages.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1">
                {leftPanelView === 'manuscript' && (
                  <button
                    onClick={handleToggleExpandAll}
                    title={expandedActIds.length === project.acts.length
                      ? pickLocale(lang, { en: 'Collapse all acts', es: 'Contraer todos los actos', fr: 'Replier tous les actes', it: 'Comprimi tutti gli atti', pt: 'Recolher todos os atos' })
                      : pickLocale(lang, { en: 'Expand all acts', es: 'Expandir todos los actos', fr: 'Déplier tous les actes', it: 'Espandi tutti gli atti', pt: 'Expandir todos os atos' })}
                    className="p-1.5 rounded-lg hover:bg-[#E0DACF] text-[#6E635B] hover:text-[#C86D51] transition-colors cursor-pointer"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setLeftVisible(false)}
                  title={pickLocale(lang, { en: 'Hide panel', es: 'Ocultar panel', fr: 'Masquer le panneau', it: 'Nascondi pannello', pt: 'Ocultar painel' })}
                  aria-label={pickLocale(lang, { en: 'Hide side panel', es: 'Ocultar panel lateral', fr: 'Masquer le panneau latéral', it: 'Nascondi pannello laterale', pt: 'Ocultar painel lateral' })}
                  className="p-1.5 rounded-lg hover:bg-[#E0DACF] text-[#6E635B] hover:text-[#C86D51] transition-colors cursor-pointer"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Contenido: Árbol de manuscrito o Miniaturas de páginas */}
          {leftPanelView === 'manuscript' ? (
            /* Tree Structure */
            <div className="flex flex-col gap-2 text-xs overflow-y-auto flex-1 pr-0.5 pb-2">
              {project.acts.map((act) => {
                const isActExpanded = expandedActIds.includes(act.id);
                const isEditingAct = editingTreeItem?.type === 'act' && editingTreeItem.id === act.id;

                return (
                  <div key={act.id} className="flex flex-col gap-1">
                    {/* Act Header */}
                    <div className="flex items-center justify-between p-2 rounded-xl hover:bg-[#FFFDFA] text-[#2C221E] font-bold text-left transition-colors group">
                      {isEditingAct ? (
                        <div className="flex items-center gap-1 flex-1">
                          <input
                            autoFocus
                            type="text"
                            value={editingTreeItem.title}
                            onChange={(e) => setEditingTreeItem({ ...editingTreeItem, title: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename();
                              if (e.key === 'Escape') setEditingTreeItem(null);
                            }}
                            className="bg-[#F7F4EE] border border-[#C86D51] rounded-lg px-2 py-1 text-xs text-[#2C221E] flex-1 font-serif focus:outline-none"
                          />
                          <button
                            onClick={handleSaveRename}
                            className="p-1 hover:bg-[#E2EADF] text-[#3B5B38] rounded-md cursor-pointer"
                            title={t.save}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingTreeItem(null)}
                            className="p-1 hover:bg-red-50 text-red-600 rounded-md cursor-pointer"
                            title={t.cancel}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => toggleAct(act.id)}
                            className="flex items-center gap-1.5 truncate flex-1 text-left cursor-pointer"
                          >
                            {isActExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#9E9287] shrink-0" />
                            )}
                            <span className="truncate text-xs font-serif">{act.title}</span>
                          </button>

                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setEditingTreeItem({ type: 'act', id: act.id, title: act.title })}
                              className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                              title={pickLocale(lang, { en: 'Rename Act', es: 'Renombrar Acto', fr: 'Renommer l’acte', it: 'Rinomina Atto', pt: 'Renomear Ato' })}
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => {
                                const chapCount = act.chapters.length;
                                const sceneCount = act.chapters.reduce((acc, c) => acc + c.scenes.length, 0);
                                setDeletingTreeItem({
                                  type: 'act',
                                  id: act.id,
                                  title: act.title,
                                  description: pickLocale(lang, {
                                    en: `This act and its ${chapCount} chapter(s) and ${sceneCount} scene(s) will be deleted.`,
                                    es: `Se eliminará este acto con sus ${chapCount} capítulos y ${sceneCount} escenas asociadas.`,
                                    fr: `Cet acte et ses ${chapCount} chapitre(s) et ${sceneCount} scène(s) seront supprimés.`,
                                    it: `Questo atto e i suoi ${chapCount} capitoli e ${sceneCount} scene verranno eliminati.`,
                                    pt: `Este ato e seus ${chapCount} capítulo(s) e ${sceneCount} cena(s) serão excluídos.`,
                                  }),
                                });
                              }}
                              className="p-1 rounded-md hover:bg-red-50 text-[#9E9287] hover:text-red-600 transition-colors cursor-pointer"
                              title={pickLocale(lang, { en: 'Delete Act', es: 'Eliminar Acto', fr: 'Supprimer l’acte', it: 'Elimina Atto', pt: 'Excluir Ato' })}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleAddChapter(act.id)}
                              className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#C86D51] transition-colors cursor-pointer"
                              title={pickLocale(lang, { en: 'Add Chapter', es: 'Añadir Capítulo', fr: 'Ajouter un chapitre', it: 'Aggiungi Capitolo', pt: 'Adicionar Capítulo' })}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Chapters */}
                    {isActExpanded && (
                      <div className="pl-3 flex flex-col gap-1 border-l border-[#E0DACF] ml-2">
                        {act.chapters.map((chap, chapIdx) => {
                          const isChapExpanded = expandedChapIds.includes(chap.id);
                          const isEditingChap = editingTreeItem?.type === 'chapter' && editingTreeItem.id === chap.id;

                          return (
                            <div key={chap.id} className="flex flex-col gap-1">
                              <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-[#FFFDFA] text-[#2C221E] font-semibold text-xs transition-colors group">
                                {isEditingChap ? (
                                  <div className="flex items-center gap-1 flex-1">
                                    <input
                                      autoFocus
                                      type="text"
                                      value={editingTreeItem.title}
                                      onChange={(e) => setEditingTreeItem({ ...editingTreeItem, title: e.target.value })}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSaveRename();
                                        if (e.key === 'Escape') setEditingTreeItem(null);
                                      }}
                                      className="bg-[#F7F4EE] border border-[#3B5B38] rounded-lg px-2 py-0.5 text-xs text-[#2C221E] flex-1 focus:outline-none"
                                    />
                                    <button
                                      onClick={handleSaveRename}
                                      className="p-1 hover:bg-[#E2EADF] text-[#3B5B38] rounded-md cursor-pointer"
                                      title={t.save}
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => setEditingTreeItem(null)}
                                      className="p-1 hover:bg-red-50 text-red-600 rounded-md cursor-pointer"
                                      title={t.cancel}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => toggleChap(chap.id)}
                                      className="flex items-center gap-1.5 truncate flex-1 text-left cursor-pointer"
                                    >
                                      {isChapExpanded ? (
                                        <ChevronDown className="w-3 h-3 text-[#3B5B38] shrink-0" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[#9E9287] shrink-0" />
                                      )}
                                      <span className="truncate">{chap.title}</span>
                                    </button>

                                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                      {chapIdx > 0 && (
                                        <button
                                          onClick={() => handleMoveChapter(act.id, chapIdx, 'up')}
                                          className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                          title={pickLocale(lang, { en: 'Move Chapter Up', es: 'Mover Capítulo Arriba', fr: 'Monter le chapitre', it: 'Sposta Capitolo Su', pt: 'Mover Capítulo para Cima' })}
                                        >
                                          <ArrowUp className="w-3 h-3" />
                                        </button>
                                      )}
                                      {chapIdx < act.chapters.length - 1 && (
                                        <button
                                          onClick={() => handleMoveChapter(act.id, chapIdx, 'down')}
                                          className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                          title={pickLocale(lang, { en: 'Move Chapter Down', es: 'Mover Capítulo Abajo', fr: 'Descendre le chapitre', it: 'Sposta Capitolo Giù', pt: 'Mover Capítulo para Baixo' })}
                                        >
                                          <ArrowDown className="w-3 h-3" />
                                        </button>
                                      )}
                                      <button
                                        onClick={() => setEditingTreeItem({ type: 'chapter', id: chap.id, title: chap.title })}
                                        className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                        title={pickLocale(lang, { en: 'Rename Chapter', es: 'Renombrar Capítulo', fr: 'Renommer le chapitre', it: 'Rinomina Capitolo', pt: 'Renomear Capítulo' })}
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setDeletingTreeItem({
                                            type: 'chapter',
                                            id: chap.id,
                                            title: chap.title,
                                            description: pickLocale(lang, {
                                              en: `This chapter and its ${chap.scenes.length} scene(s) will be deleted.`,
                                              es: `Se eliminará este capítulo con sus ${chap.scenes.length} escenas asociadas.`,
                                              fr: `Ce chapitre et ses ${chap.scenes.length} scène(s) seront supprimés.`,
                                              it: `Questo capitolo e le sue ${chap.scenes.length} scene verranno eliminati.`,
                                              pt: `Este capítulo e suas ${chap.scenes.length} cena(s) serão excluídos.`,
                                            }),
                                          });
                                        }}
                                        className="p-1 rounded-md hover:bg-red-50 text-[#9E9287] hover:text-red-600 transition-colors cursor-pointer"
                                        title={pickLocale(lang, { en: 'Delete Chapter', es: 'Eliminar Capítulo', fr: 'Supprimer le chapitre', it: 'Elimina Capitolo', pt: 'Excluir Capítulo' })}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleAddScene(chap.id)}
                                        className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#C86D51] transition-colors cursor-pointer"
                                        title={pickLocale(lang, { en: 'Add Scene', es: 'Añadir Escena', fr: 'Ajouter une scène', it: 'Aggiungi Scena', pt: 'Adicionar Cena' })}
                                      >
                                        <Plus className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>

                              {/* Scenes */}
                              {isChapExpanded && (
                                <div className="pl-3 flex flex-col gap-1">
                                  {chap.scenes.map((scene, sceneIdx) => {
                                    const isActive = scene.id === currentScene?.id;
                                    const isEditingScene = editingTreeItem?.type === 'scene' && editingTreeItem.id === scene.id;
                                    const isStatusMenuOpen = activeStatusMenuSceneId === scene.id;

                                    return (
                                      <div
                                        key={scene.id}
                                        className={`flex items-center justify-between p-2 rounded-xl text-left text-xs transition-all border group relative ${isActive
                                          ? 'bg-[#FFFDFA] text-[#2C221E] font-bold border-[#E8E2D5] shadow-2xs'
                                          : 'border-transparent hover:bg-[#FFFDFA]/60 text-[#6E635B]'
                                          }`}
                                      >
                                        {isEditingScene ? (
                                          <div className="flex items-center gap-1 flex-1">
                                            <input
                                              autoFocus
                                              type="text"
                                              value={editingTreeItem.title}
                                              onChange={(e) => setEditingTreeItem({ ...editingTreeItem, title: e.target.value })}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleSaveRename();
                                                if (e.key === 'Escape') setEditingTreeItem(null);
                                              }}
                                              className="bg-[#F7F4EE] border border-[#C86D51] rounded-lg px-2 py-0.5 text-xs text-[#2C221E] flex-1 focus:outline-none"
                                            />
                                            <button
                                              onClick={handleSaveRename}
                                              className="p-1 hover:bg-[#E2EADF] text-[#3B5B38] rounded-md cursor-pointer"
                                              title={t.save}
                                            >
                                              <Check className="w-3 h-3" />
                                            </button>
                                            <button
                                              onClick={() => setEditingTreeItem(null)}
                                              className="p-1 hover:bg-red-50 text-red-600 rounded-md cursor-pointer"
                                              title={t.cancel}
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ) : (
                                          <>
                                            <button
                                              onClick={() => setActiveSceneId(scene.id)}
                                              className="flex items-center gap-2 truncate flex-1 text-left cursor-pointer"
                                            >
                                              <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#C86D51]' : 'text-[#9E9287]'}`} />
                                              <span className="truncate">{scene.title}</span>
                                            </button>

                                            <div className="flex items-center gap-1 shrink-0">
                                              {/* Botones de acción en hover */}
                                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {sceneIdx > 0 && (
                                                  <button
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleMoveScene(chap.id, sceneIdx, 'up');
                                                    }}
                                                    className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                                    title={pickLocale(lang, { en: 'Move Scene Up', es: 'Mover Escena Arriba', fr: 'Monter la scène', it: 'Sposta Scena Su', pt: 'Mover Cena para Cima' })}
                                                  >
                                                    <ArrowUp className="w-3 h-3" />
                                                  </button>
                                                )}
                                                {sceneIdx < chap.scenes.length - 1 && (
                                                  <button
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleMoveScene(chap.id, sceneIdx, 'down');
                                                    }}
                                                    className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                                    title={pickLocale(lang, { en: 'Move Scene Down', es: 'Mover Escena Abajo', fr: 'Descendre la scène', it: 'Sposta Scena Giù', pt: 'Mover Cena para Baixo' })}
                                                  >
                                                    <ArrowDown className="w-3 h-3" />
                                                  </button>
                                                )}
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingTreeItem({ type: 'scene', id: scene.id, title: scene.title });
                                                  }}
                                                  className="p-1 rounded-md hover:bg-[#EFECE6] text-[#9E9287] hover:text-[#2C221E] transition-colors cursor-pointer"
                                                  title={pickLocale(lang, { en: 'Rename Scene', es: 'Renombrar Escena', fr: 'Renommer la scène', it: 'Rinomina Scena', pt: 'Renomear Cena' })}
                                                >
                                                  <Edit2 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDeletingTreeItem({
                                                      type: 'scene',
                                                      id: scene.id,
                                                      title: scene.title,
                                                      description: pickLocale(lang, {
                                                        en: `Are you sure you want to delete the scene "${scene.title}"?`,
                                                        es: `¿Estás seguro de eliminar la escena "${scene.title}"?`,
                                                        fr: `Voulez-vous vraiment supprimer la scène « ${scene.title} » ?`,
                                                        it: `Sei sicuro di voler eliminare la scena "${scene.title}"?`,
                                                        pt: `Tem certeza de que deseja excluir a cena "${scene.title}"?`,
                                                      }),
                                                    });
                                                  }}
                                                  className="p-1 rounded-md hover:bg-red-50 text-[#9E9287] hover:text-red-600 transition-colors cursor-pointer"
                                                  title={pickLocale(lang, { en: 'Delete Scene', es: 'Eliminar Escena', fr: 'Supprimer la scène', it: 'Elimina Scena', pt: 'Excluir Cena' })}
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>

                                              {/* Badge de Estado Interactivo */}
                                              <div className="relative">
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveStatusMenuSceneId(isStatusMenuOpen ? null : scene.id);
                                                  }}
                                                  title={pickLocale(lang, { en: 'Change scene status', es: 'Cambiar estado de la escena', fr: 'Changer le statut de la scène', it: 'Cambia stato scena', pt: 'Alterar status da cena' })}
                                                  className={`text-[9px] px-1.5 py-0.5 rounded-md font-mono cursor-pointer transition-all hover:scale-105 ${scene.status === 'Final'
                                                    ? 'bg-[#E2EADF] text-[#3B5B38] hover:bg-[#d5e2d1]'
                                                    : scene.status === 'Revised'
                                                      ? 'bg-[#FDF3D8] text-[#8A6A1C] hover:bg-[#f9e9be]'
                                                      : 'bg-[#E8E1F0] text-[#5A4570] hover:bg-[#ded4e9]'
                                                    }`}
                                                >
                                                  [{scene.status}]
                                                </button>

                                                {/* Menú de selección de estado */}
                                                {isStatusMenuOpen && (
                                                  <div className="absolute right-0 top-full mt-1 bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-1 shadow-lg z-30 flex flex-col gap-0.5 w-24 animate-in fade-in zoom-in-95 duration-100">
                                                    {(['Draft', 'Revised', 'Final'] as const).map((st) => (
                                                      <button
                                                        key={st}
                                                        onClick={(e) => {
                                                          e.stopPropagation();
                                                          handleChangeSceneStatus(scene.id, st);
                                                        }}
                                                        className={`w-full text-left px-2 py-1 rounded-lg text-[10px] font-mono font-semibold transition-colors cursor-pointer flex items-center justify-between ${scene.status === st ? 'bg-[#F7F4EE] text-[#2C221E]' : 'text-[#6E635B] hover:bg-[#F7F4EE]'
                                                          }`}
                                                      >
                                                        <span>{st}</span>
                                                        {scene.status === st && <Check className="w-2.5 h-2.5 text-[#C86D51]" />}
                                                      </button>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add Act button */}
              <button
                onClick={handleAddAct}
                className="w-full py-1.5 border border-dashed border-[#E0DACF] hover:border-[#C86D51] rounded-xl text-[10px] text-[#9E9287] hover:text-[#C86D51] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> {t.addActBtn}
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col">
              <PagesThumbnailPanel
                pages={editorPages}
                activePageIndex={activePageInfo?.pageIndex ?? 0}
                paperTheme={paperTheme}
                sceneName={currentScene?.title || 'Sin Título'}
                totalScenePages={editorPages.length}
                onPageClick={(pageIdx) => {
                  editorRef.current?.scrollToPage(pageIdx);
                }}
                onPageReorder={handlePageReorder}
                onPageMove={handlePageMove}
                onPageDelete={(pageIdx) => setDeletingPageIndex(pageIdx)}
                onAddNewPage={() => handleAddNewPage()}
              />
            </div>
          )}
        </div>

        <ManuscriptDeleteModals
          deletingTreeItem={deletingTreeItem}
          onCancelDeleteTreeItem={() => setDeletingTreeItem(null)}
          onConfirmDeleteTreeItem={handleConfirmDelete}
          deletingPageIndex={deletingPageIndex}
          stickyNotes={stickyNotes}
          keepNotesOnPageDelete={keepNotesOnPageDelete}
          onToggleKeepNotes={setKeepNotesOnPageDelete}
          onCancelDeletePage={() => setDeletingPageIndex(null)}
          onConfirmDeletePage={handleConfirmDeletePage}
          cancelLabel={t.cancel}
        />

        {/* Left Panel Footer stats */}
        <div className="pt-3 border-t border-[#E0DACF] text-[11px] text-[#6E635B] flex flex-col gap-1">
          <div className="flex justify-between font-mono">
            <span>{t.totalManuscript}</span>
            <span className="font-bold text-[#2C221E]">{project.totalWords.toLocaleString()} w</span>
          </div>
          <div className="text-[10px] text-[#9E9287]">
            {t.savedAutoWarmSession}
          </div>
        </div>
      </aside>

      {/* Divisor de arrastre (panel izquierdo) */}
      {leftVisible ? (
        !isTablet && (
          <div
            onMouseDown={startDrag('left')}
            className="w-1.5 flex-shrink-0 cursor-col-resize bg-transparent hover:bg-[#C86D51]/40 active:bg-[#C86D51]/60 transition-colors relative z-30"
            title={pickLocale(lang, { en: 'Drag to resize', es: 'Arrastra para redimensionar', fr: 'Glisser pour redimensionner', it: 'Trascina per ridimensionare', pt: 'Arraste para redimensionar' })}
          ></div>
        )
      ) : (
        <button
          data-print-hide="true"
          onClick={() => {
            setLeftVisible(true);
            if (isTablet) setRightVisible(false);
          }}
          title={pickLocale(lang, { en: 'Show manuscript panel', es: 'Mostrar panel del manuscrito', fr: 'Afficher le panneau du manuscrit', it: 'Mostra pannello manoscritto', pt: 'Mostrar painel do manuscrito' })}
          aria-label={pickLocale(lang, { en: 'Show manuscript panel', es: 'Mostrar panel del manuscrito', fr: 'Afficher le panneau du manuscrit', it: 'Mostra pannello manoscritto', pt: 'Mostrar painel do manuscrito' })}
          className={`${isTablet ? 'w-8 py-4 p-2.5' : 'w-6 py-3'} flex-shrink-0 self-center bg-[#EFECE6] border border-[#E0DACF] rounded-r-xl text-[#6E635B] hover:text-[#C86D51] hover:bg-[#E0DACF] transition-colors cursor-pointer flex items-center justify-center relative z-30`}
        >
          <PanelLeftOpen className="w-3.5 h-3.5" />
        </button>
      )}

      {/* 2. CENTER PANEL (Focused Editor Canvas - Flex 1) */}
      <main
        ref={mainContainerRef}
        onScroll={(e) => setScrollY(e.currentTarget.scrollTop)}
        className="flex-1 flex flex-col overflow-y-auto items-center px-4 md:px-6 pb-8 bg-[var(--bg-desk)] relative transition-colors duration-200"
      >
        <WritingToolbar
          toolbarRef={toolbarRef}
          isToolbarCollapsed={isToolbarCollapsed}
          onSetToolbarCollapsed={setIsToolbarCollapsed}
          editorRef={editorRef}
          fontFamily={fontFamily}
          onSetFontFamily={handleSetFontFamily}
          formatState={formatState}
          onSelectFontSize={handleSelectFontSize}
          onIncreaseFontSize={handleIncreaseFontSize}
          onDecreaseFontSize={handleDecreaseFontSize}
          onInlineFormat={handleInlineFormat}
          onFormatBlock={handleFormatBlock}
          onInsertPageBreak={handleInsertPageBreak}
          onAlignBlock={handleAlignBlock}
          lineSpacing={lineSpacing}
          onSetLineSpacing={setLineSpacing}
          canvasSpread={canvasSpread}
          onSetCanvasSpread={setCanvasSpread}
          layout={layout}
          onSetPageSize={setPageSize}
          canvasZoom={canvasZoom}
          onSetCanvasZoom={setCanvasZoom}
          selectionStats={selectionStats}
          isSearchOpen={isSearchOpen}
          onToggleSearch={() => {
            setIsSearchOpen((v) => !v);
            if (!isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
          }}
          isParagraphFocus={isParagraphFocus}
          onToggleParagraphFocus={handleToggleParagraphFocus}
          isTypewriterMode={isTypewriterMode}
          onToggleTypewriter={handleToggleTypewriter}
          isZenMode={isZenMode}
          onToggleZenMode={handleToggleZenMode}
          currentSceneWordCount={currentScene?.wordCount || 0}
          isSprintRunning={isSprintRunning}
          sprintSecondsLeft={sprintSecondsLeft}
          sprintDuration={sprintDuration}
          sessionWordsWritten={sessionWordsWritten}
          sessionGoal={sessionGoal}
          sessionProgress={sessionProgress}
          onSetSessionGoal={handleSetSessionGoal}
          onStartSprint={startSprint}
          onPauseSprint={pauseSprint}
          onResumeSprint={resumeSprint}
          onResetSprint={resetSprint}
          formatTime={formatTime}
          t={t}
        />

        {/* Controles Listen (TTS) y Versiones montados en la barra superior derecha (TopBar) */}
        {topbarActionsTarget && currentScene && createPortal(
          <>
            <TtsReaderPopover
              sceneId={currentScene.id}
              blocks={currentBlocks}
              activeBlockId={activeBlockId}
              lang={language}
              variant="icon"
            />
            <button
              type="button"
              onClick={() => setIsVersionsModalOpen(true)}
              title={`${t.versionsModalTitle} (${t.versionsBtn})`}
              aria-label={t.versionsModalTitle}
              className="relative p-2 rounded-xl border transition-all cursor-pointer bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent focus-visible:ring-2 focus-visible:ring-accent outline-hidden"
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              {sceneVersionsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-accent text-white text-[9px] font-mono font-bold flex items-center justify-center leading-none">
                  {sceneVersionsCount}
                </span>
              )}
            </button>
          </>,
          topbarActionsTarget
        )}

        {/* Full-width Workspace Canvas */}
        <div className="w-full flex-1 flex flex-col items-center relative min-h-0">
          {/* Scene Search Bar (Centered Container) */}
          <div data-print-hide="true" className={`w-full max-w-5xl flex flex-col ${isSearchOpen ? 'mb-4' : ''}`}>
            <SceneSearchBar
              isOpen={isSearchOpen}
              searchInputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchQueryChange={(val) => {
                setSearchQuery(val);
                setSearchMatchIndex(0);
              }}
              replaceQuery={replaceQuery}
              onReplaceQueryChange={setReplaceQuery}
              searchMatchesCount={searchMatches.length}
              searchMatchIndex={searchMatchIndex}
              isCaseSensitive={isCaseSensitive}
              onToggleCaseSensitive={() => setIsCaseSensitive(!isCaseSensitive)}
              onPrevMatch={handlePrevSearchMatch}
              onNextMatch={handleNextSearchMatch}
              onReplaceCurrent={handleReplaceCurrent}
              onReplaceAll={handleReplaceAll}
              onClose={() => setIsSearchOpen(false)}
              t={t}
            />
          </div>

          {/* Editor de escena (hoja de papel con paginación estilo Word y Sticky Notes de ancho completo del escritorio) */}
          <div className={`w-full flex justify-center py-2 ${isParagraphFocus ? 'paragraph-focus-mode' : ''}`}>
            {/* Hoja de Manuscrito con Zoom Transform */}
            <div
              data-print-canvas="true"
              className="w-full flex justify-center transition-transform duration-200"
              style={{
                transform: canvasZoom !== 1.0 ? `scale(${canvasZoom})` : undefined,
                transformOrigin: 'top center',
              }}
            >
              <PaginatedEditor
                ref={editorRef}
                sceneId={activeSceneId}
                blocks={currentBlocks}
                entities={entities}
                layout={layout}
                onChange={handleContentChange}
                canvasView={canvasView}
                canvasSpread={canvasSpread}
                paperTheme={paperTheme}
                customTextColor={customPaperTextColor}
                fontFamily={fontFamily}
                fontSize={fontSize}
                lineSpacing={lineSpacing}
                isTypewriterMode={isTypewriterMode}
                hideWhiteSpace={hideWhiteSpace}
                activeBlockId={activeBlockId}
                onActiveBlockChange={setActiveBlockId}
                onSelectionStatsChange={setSelectionStats}
                onFormatStateChange={setFormatState}
                onActivePageChange={handleActivePageChange}
                onPagesChange={handlePagesChange}
                comments={sceneComments}
                reviewMode={reviewMode}
                onSelectionCaptured={(sel) => {
                  if (sel.text.trim()) {
                    setCapturedSelection(sel);
                  }
                }}
                onCommentSelection={(sel) => {
                  setCapturedSelection(sel);
                  setRightPanelView('comments');
                  setRightVisible(true);
                  if (isTablet) setLeftVisible(false);
                  setCommentComposerFocusTick((n) => n + 1);
                }}
                onResolveComment={toggleSceneCommentResolvedItem}
                focusedCommentId={focusedCommentId}
                onOpenCommentsPanel={() => {
                  setRightPanelView('comments');
                  setRightVisible(true);
                  if (isTablet) setLeftVisible(false);
                }}
                onCreateEntity={handleQuickCreateEntity}
                onMentionClick={(entity) => {
                  setQuickViewEntity(entity);
                }}
                onOpenCodex={(entity) => {
                  onSelectEntityForCodex(entity);
                  onSelectView('codex');
                }}
              />
            </div>
          </div>

          {/* Footnote hint (Centered Container) */}
          <div data-print-hide="true" className="w-full max-w-5xl pt-4 border-t border-[#E8E2D5] mt-4">
            <p className="text-[11px] font-sans text-[#9E9287] flex items-center gap-1.5">
              <AtSign className="w-3 h-3 text-[#C86D51]" />
              {pickLocale(lang, {
                en: <>Write directly on the sheet. Use <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">@Name</code> to tag Codex entities. Type <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">-- </code> for an automatic em-dash (<code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">—</code>).</>,
                es: <>Escribe directo en la hoja. Usa <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">@Nombre</code> para etiquetar entidades del codex. Escribe <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">-- </code> para raya de diálogo automática (<code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">—</code>).</>,
                fr: <>Écrivez directement sur la feuille. Utilisez <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">@Nom</code> pour mentionner une entité du Codex. Tapez <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">-- </code> pour un tiret cadratin (<code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">—</code>).</>,
                it: <>Scrivi direttamente sul foglio. Usa <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">@Nome</code> per taggare entità del Codex. Digita <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">-- </code> per il trattino lungo (<code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">—</code>).</>,
                pt: <>Escreva diretamente na folha. Use <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">@Nome</code> para marcar entidades do Codex. Digite <code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">-- </code> para travessão automático (<code className="bg-[#F7F4EE] dark:bg-[#2C2621] px-1 rounded">—</code>).</>,
              })}
            </p>
          </div>
        </div>
      </main>

      {/* Divisor de arrastre (panel derecho) */}
      {rightVisible ? (
        !isTablet && (
          <div
            onMouseDown={startDrag('right')}
            className="w-1.5 flex-shrink-0 cursor-col-resize bg-transparent hover:bg-[#C86D51]/40 active:bg-[#C86D51]/60 transition-colors relative z-30"
            title={pickLocale(lang, { en: 'Drag to resize', es: 'Arrastra para redimensionar', fr: 'Glisser pour redimensionner', it: 'Trascina per ridimensionare', pt: 'Arraste para redimensionar' })}
          ></div>
        )
      ) : (
        <button
          data-print-hide="true"
          onClick={() => {
            setRightVisible(true);
            if (isTablet) setLeftVisible(false);
          }}
          title={pickLocale(lang, { en: 'Show inspector panel', es: 'Mostrar panel del inspector', fr: 'Afficher le panneau d’inspecteur', it: 'Mostra pannello ispettore', pt: 'Mostrar painel do inspetor' })}
          aria-label={pickLocale(lang, { en: 'Show inspector panel', es: 'Mostrar panel del inspector', fr: 'Afficher le panneau d’inspecteur', it: 'Mostra pannello ispettore', pt: 'Mostrar painel do inspetor' })}
          className={`${isTablet ? 'w-8 py-4 p-2.5' : 'w-6 py-3'} flex-shrink-0 self-center bg-[#EFECE6] border border-[#E0DACF] rounded-l-xl text-[#6E635B] hover:text-[#C86D51] hover:bg-[#E0DACF] transition-colors cursor-pointer flex items-center justify-center relative z-30`}
        >
          <PanelRightOpen className="w-3.5 h-3.5" />
        </button>
      )}

      <RightInspectorPanel
        rightPanelRef={rightPanelRef}
        rightVisible={rightVisible}
        rightWidth={rightWidth}
        isTablet={isTablet}
        onHidePanel={() => setRightVisible(false)}
        rightPanelView={rightPanelView}
        onChangeRightPanelView={setRightPanelView}
        activePageInfo={activePageInfo}
        pageEntities={pageEntities}
        manualEntities={manualEntities}
        availableToAdd={availableToAdd}
        onAddManualEntity={handleAddManualEntity}
        onRemoveManualEntity={handleRemoveManualEntity}
        onOpenCreateLoreModal={() => setIsCreateLoreModalOpen(true)}
        onQuickViewEntity={setQuickViewEntity}
        stickyNotes={stickyNotes}
        stickyNotesVisible={stickyNotesVisible}
        onToggleStickyNotesVisibility={toggleStickyNotesVisibility}
        onCreateStickyNote={handleCreateStickyNote}
        onUpdateStickyNote={updateStickyNote}
        onDeleteStickyNote={deleteStickyNote}
        editorPagesCount={editorPages.length}
        comments={sceneComments}
        pendingCommentsCount={pendingCommentsCount}
        activeBlockId={activeBlockId}
        activeBlockSnippet={activeBlockSnippet}
        selectedText={selectionStats.text}
        reviewMode={reviewMode}
        onToggleReviewMode={() => setReviewMode((v) => !v)}
        capturedSelection={capturedSelection}
        onClearCapturedSelection={() => setCapturedSelection(null)}
        commentComposerFocusTick={commentComposerFocusTick}
        onFocusComment={handleFocusComment}
        blockPageMap={blockPageMap}
        currentActTitle={currentActTitle}
        currentChapterTitle={currentChapterTitle}
        currentSceneTitle={currentScene?.title || ''}
        onAddComment={addSceneCommentItem}
        onToggleCommentResolved={toggleSceneCommentResolvedItem}
        onDeleteComment={deleteSceneCommentItem}
        t={t}
      />

      {/* Sticky Notes Workspace Overlay Layer — Aislado de los menús laterales */}
      <div
        data-sticky-canvas="true"
        className="absolute inset-0 pointer-events-none z-20 overflow-hidden"
      >
        <WritingStickyNotes
          notes={stickyNotes}
          isVisible={stickyNotesVisible}
          scrollY={scrollY}
          sheetHeight={scaledOuterHeight}
          totalPages={editorPages.length}
          entities={entities}
          onSelectEntity={(ent) => setQuickViewEntity(ent)}
          onUpdateNote={updateStickyNote}
          onDeleteNote={deleteStickyNote}
          onAddNote={() => handleCreateStickyNote()}
        />
      </div>

      {/* Modal flotante de New Lore Entity */}
      <EntityModal
        isOpen={isCreateLoreModalOpen}
        onClose={() => setIsCreateLoreModalOpen(false)}
        onSuccess={(newEnt) => {
          if (anchorBlockId) {
            handleAddManualEntity(newEnt.id);
          }
        }}
      />

      {/* Modal de vistazo rápido de Entidad (Quick View) */}
      <EntityQuickViewModal
        isOpen={Boolean(quickViewEntity)}
        entity={quickViewEntity}
        onClose={() => setQuickViewEntity(null)}
        onOpenCodex={(ent) => {
          onSelectEntityForCodex(ent);
          onSelectView('codex');
          setQuickViewEntity(null);
        }}
        onPreviewImage={(url) => setQuickViewImage(url)}
        allEntities={entities}
        acts={project.acts}
        onSelectEntity={(ent) => setQuickViewEntity(ent)}
      />

      {/* Visor de imágenes con zoom por rueda de ratón */}
      <ImageViewerModal
        isOpen={Boolean(quickViewImage)}
        src={quickViewImage}
        onClose={() => setQuickViewImage(null)}
      />

      {/* Modal de Exportación Profesional (Word, PDF, Markdown, TXT) */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        project={project}
        activeScene={currentScene}
        activeChapter={currentChapter}
        activeAct={currentAct}
      />

      {/* Modal de Importación de Manuscrito (Word .docx, Markdown .md) */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />

      {/* Modal de Historial de Versiones de Escena */}
      {currentScene && (
        <SceneVersionsModal
          isOpen={isVersionsModalOpen}
          onClose={() => setIsVersionsModalOpen(false)}
          projectId={project.id}
          sceneId={currentScene.id}
          sceneTitle={currentScene.title}
          currentBlocks={currentBlocks}
          onRestoreBlocks={handleContentChange}
          onVersionsChanged={setSceneVersionsCount}
        />
      )}
    </div>
  );
};
