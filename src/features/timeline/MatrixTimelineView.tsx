import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Project, Plotline, MatrixEvent, ViewType } from '../../types';
import {
  Calendar, Plus, ChevronRight, Edit3, Rows3, Columns3, GripVertical,
  Link2, Unlink, Trash2, ChevronDown, ChevronUp, FileText, Check, X, Palette, ExternalLink,
  Minimize2, Maximize2, Users, Filter
} from 'lucide-react';
import gsap from 'gsap';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface MatrixTimelineViewProps {
  project: Project;
  plotlines: Plotline[];
  matrixEvents: MatrixEvent[];
  onUpdateMatrixEvents: (events: MatrixEvent[]) => void;
  onUpdatePlotlines: (plotlines: Plotline[]) => void;
  onUpdateProject: (project: Project) => void;
  onSelectView: (view: ViewType) => void;
}

const PLOTLINE_COLORS = ['#C86D51', '#3B5B38', '#5A4570', '#8A6A1C', '#2E6E8A', '#A0522D', '#6E635B'];

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  Draft: { label: 'Draft', className: 'bg-[#FDF3D8] text-[#8A6A1C]' },
  Revised: { label: 'Revised', className: 'bg-[#E2EADF] text-[#3B5B38]' },
  Planned: { label: 'Planned', className: 'bg-[#EFECE6] text-[#6E635B]' },
  // Retrocompatibilidad: datos legacy sembrados con status 'Final'
  Final: { label: 'Final', className: 'bg-[#E4EEF4] text-[#2E6E8A]' },
};

const STATUS_OPTIONS: MatrixEvent['status'][] = ['Draft', 'Revised', 'Planned', 'Final'];

function statusStyle(status: string) {
  return STATUS_STYLES[status] ?? STATUS_STYLES.Planned;
}

// ---------------------------------------------------------------------------
// Constantes de dimensiones fijas (Plottr-style)
// ---------------------------------------------------------------------------
const PLOTLINE_COL_WIDTH = 220; // Ancho fijo para la columna de tramas
const CHAPTER_COL_WIDTH = 260;  // Ancho fijo para cada columna de capítulo (vista normal)
const COMPACT_CHAPTER_COL_WIDTH = 135; // Ancho compacto para vista panorámica / heatmap
const COLLAPSED_ACT_WIDTH = 80;  // Ancho fijo compacto para actos plegados (horizontal)

function getShortActTitle(title: string): string {
  // Extrae "Act I", "Acto 1", o los primeros caracteres legibles sin rotar texto
  const match = title.match(/^(Acto?\s+[IVXLCDM\d]+)/i);
  if (match) return match[1];
  const prefix = title.split(':')[0].trim();
  if (prefix.length <= 10) return prefix;
  return title.slice(0, 9) + '…';
}

// ---------------------------------------------------------------------------
// Indicador de Densidad Narrativa y Ritmo por Capítulo (Heatmap)
// ---------------------------------------------------------------------------
function getChapterDensity(eventCount: number) {
  if (eventCount === 0) {
    return {
      level: 0,
      label: 'Sin eventos',
      shortLabel: '0 ev',
      color: '#9E9287',
      bgClass: 'bg-[#EFECE6] text-[#9E9287] border-[#E0DACF]',
      desc: 'Capítulo pausado o sin desarrollo de tramas aún.'
    };
  }
  if (eventCount === 1) {
    return {
      level: 1,
      label: '1 evento (Pausado)',
      shortLabel: '1 ev',
      color: '#3B5B38',
      bgClass: 'bg-[#E2EADF] text-[#3B5B38] border-[#C3D4BF]',
      desc: 'Ritmo suave / exposición o transición.'
    };
  }
  if (eventCount <= 3) {
    return {
      level: 2,
      label: `${eventCount} eventos (Moderado)`,
      shortLabel: `${eventCount} ev`,
      color: '#8A6A1C',
      bgClass: 'bg-[#FDF3D8] text-[#8A6A1C] border-[#F1E0B3]',
      desc: 'Ritmo dinámico y balanceado de tramas.'
    };
  }
  return {
    level: 3,
    label: `${eventCount} eventos (Intenso / Clímax)`,
    shortLabel: `${eventCount} ev`,
    color: '#C86D51',
    bgClass: 'bg-[#F8E9E4] text-[#C86D51] border-[#ECC4B8]',
    desc: 'Alta convergencia de tramas o clímax narrativo.'
  };
}

const POV_PALETTE = ['#C86D51', '#2E6E8A', '#3B5B38', '#5A4570', '#8A6A1C', '#A0522D', '#D97736', '#4A7C59'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ---------------------------------------------------------------------------
// Utilidades de orden
// ---------------------------------------------------------------------------
function sortEvents(events: MatrixEvent[]): MatrixEvent[] {
  return [...events].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function reindexCell(events: MatrixEvent[], plotlineId: string, chapterId: string): MatrixEvent[] {
  const cell = events
    .filter((e) => e.plotlineId === plotlineId && e.chapterId === chapterId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const orderMap = new Map(cell.map((e, i) => [e.id, i]));
  return events.map((e) => (orderMap.has(e.id) ? { ...e, order: orderMap.get(e.id) } : e));
}

export const MatrixTimelineView: React.FC<MatrixTimelineViewProps> = ({
  project,
  plotlines,
  matrixEvents,
  onUpdateMatrixEvents,
  onUpdatePlotlines,
  onUpdateProject,
  onSelectView
}) => {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const [selectedEvent, setSelectedEvent] = useState<MatrixEvent | null>(null);

  // Estados para vista compacta (heatmap panorámico) y filtro/modal POV
  const [isCompactView, setIsCompactView] = useState(false);
  const [isPovModalOpen, setIsPovModalOpen] = useState(false);
  const [selectedPovFilter, setSelectedPovFilter] = useState<string | null>(null);

  const activeChapterWidth = isCompactView ? COMPACT_CHAPTER_COL_WIDTH : CHAPTER_COL_WIDTH;
  const activeInnerWidth = isCompactView ? COMPACT_CHAPTER_COL_WIDTH - 16 : 236;

  const handleNavigateToScene = (sceneId: string) => {
    navigate(`/writing/${project.id}?sceneId=${sceneId}`);
  };
  const [dragState, setDragState] = useState<{
    eventId: string;
    fromPlotlineId: string;
    fromChapterId: string;
  } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ plotlineId: string; chapterId: string } | null>(null);
  const [collapsedActs, setCollapsedActs] = useState<Set<string>>(new Set());

  // Gestión de nombres de tramas (editar / renombrar)
  const [editingPlotlineId, setEditingPlotlineId] = useState<string | null>(null);
  const [editingPlotlineTitle, setEditingPlotlineTitle] = useState<string>('');

  // Gestión de eliminación de tramas
  const [deletingPlotlineId, setDeletingPlotlineId] = useState<string | null>(null);

  // Selector de color para tramas
  const [colorPickerPlotlineId, setColorPickerPlotlineId] = useState<string | null>(null);

  // Rastrear actos recién expandidos para animación GSAP
  const [justExpandedActId, setJustExpandedActId] = useState<string | null>(null);
  const isAnimatingCollapseRef = useRef(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Chapters list extracted from active project
  const allChapters = useMemo(() => project.acts.flatMap(act => act.chapters), [project.acts]);

  // Estadísticas de distribución de personajes POV
  const povStats = useMemo(() => {
    const counts: Record<string, number> = {};
    const actBreakdown: Record<string, Record<string, number>> = {};
    let totalWithPov = 0;
    let unassignedCount = 0;

    for (const evt of matrixEvents) {
      const pov = evt.povCharacter?.trim();
      if (!pov) {
        unassignedCount++;
        continue;
      }
      totalWithPov++;
      counts[pov] = (counts[pov] || 0) + 1;

      const chap = allChapters.find((c) => c.id === evt.chapterId);
      if (chap) {
        const act = project.acts.find((a) => a.id === chap.actId);
        const actName = act ? act.title : 'Otros';
        if (!actBreakdown[pov]) actBreakdown[pov] = {};
        actBreakdown[pov][actName] = (actBreakdown[pov][actName] || 0) + 1;
      }
    }

    const characterList = Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: matrixEvents.length > 0 ? (count / matrixEvents.length) * 100 : 0,
        actCounts: actBreakdown[name] || {},
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalEvents: matrixEvents.length,
      totalWithPov,
      unassignedCount,
      characterList,
    };
  }, [matrixEvents, allChapters, project.acts]);

  // -------------------------------------------------------------------------
  // Animación GSAP al colapsar / expandir Actos
  // -------------------------------------------------------------------------
  const handleToggleActCollapse = (actId: string) => {
    if (isAnimatingCollapseRef.current) return;
    const isCurrentlyCollapsed = collapsedActs.has(actId);

    if (!isCurrentlyCollapsed) {
      // COLAPSAR: Animar el contenido de los capítulos cerrándose
      isAnimatingCollapseRef.current = true;
      const chapInners = gridRef.current?.querySelectorAll(`[data-act-chap-inner="${actId}"]`);

      if (chapInners && chapInners.length > 0) {
        gsap.to(chapInners, {
          opacity: 0,
          scaleX: 0.8,
          duration: 0.22,
          ease: 'power2.inOut',
          onComplete: () => {
            setCollapsedActs((prev) => {
              const next = new Set(prev);
              next.add(actId);
              return next;
            });
            isAnimatingCollapseRef.current = false;
          },
        });
      } else {
        setCollapsedActs((prev) => {
          const next = new Set(prev);
          next.add(actId);
          return next;
        });
        isAnimatingCollapseRef.current = false;
      }
    } else {
      // EXPANDIR: Mostrar capítulos y disparar animación de entrada
      setCollapsedActs((prev) => {
        const next = new Set(prev);
        next.delete(actId);
        return next;
      });
      setJustExpandedActId(actId);
    }
  };

  // Entrada animada al expandir un acto
  useEffect(() => {
    if (!justExpandedActId || !gridRef.current) return;
    const actId = justExpandedActId;
    const chapInners = gridRef.current.querySelectorAll(`[data-act-chap-inner="${actId}"]`);
    const cards = gridRef.current.querySelectorAll(`[data-act-card="${actId}"]`);

    if (chapInners.length > 0) {
      gsap.fromTo(
        chapInners,
        { opacity: 0, x: -16 },
        { opacity: 1, x: 0, duration: 0.32, stagger: 0.02, ease: 'power2.out' }
      );
    }
    if (cards.length > 0) {
      gsap.fromTo(
        cards,
        { y: 10, scale: 0.96 },
        { y: 0, scale: 1, duration: 0.3, stagger: 0.02, delay: 0.06, ease: 'power2.out' }
      );
    }
    setJustExpandedActId(null);
  }, [justExpandedActId]);

  // Entrada animada al colapsar un acto (riel comprimido)
  useEffect(() => {
    if (!gridRef.current) return;
    const rails = gridRef.current.querySelectorAll(`[data-act-collapsed-rail]`);
    if (rails.length > 0) {
      gsap.fromTo(
        rails,
        { opacity: 0, scaleX: 0.7 },
        { opacity: 1, scaleX: 1, duration: 0.22, ease: 'power2.out' }
      );
    }
  }, [collapsedActs]);

  // -------------------------------------------------------------------------
  // Animación GSAP de entrada de tarjetas (al montar / al cambiar de proyecto)
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!gridRef.current) return;
    const cards = Array.from(cardRefs.current.values());
    if (cards.length === 0) return;
    gsap.fromTo(
      cards,
      { y: 12, scale: 0.96 },
      { y: 0, scale: 1, duration: 0.4, stagger: 0.03, ease: 'power2.out' }
    );
  }, [project.id]);

  // -------------------------------------------------------------------------
  // Animación GSAP cuando cambian los capítulos
  // -------------------------------------------------------------------------
  const prevChapterCount = useRef(allChapters.length);
  useEffect(() => {
    if (!gridRef.current) return;
    const prev = prevChapterCount.current;
    const next = allChapters.length;
    prevChapterCount.current = next;
    if (next <= prev) return; // solo animar cuando hay columnas nuevas

    const headers = gridRef.current.querySelectorAll('th[data-chapter-col]');
    const newHeaders = Array.from(headers).slice(prev);
    if (newHeaders.length > 0) {
      gsap.fromTo(
        newHeaders,
        { opacity: 0, x: -16 },
        { opacity: 1, x: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out' }
      );
    }
  }, [allChapters.length]);

  // -------------------------------------------------------------------------
  // Animación GSAP de scroll suave al hacer clic en un capítulo del header
  // -------------------------------------------------------------------------
  const scrollToChapter = (chapterId: string) => {
    const el = gridRef.current?.querySelector(`[data-chapter-col="${chapterId}"]`);
    if (el && gridRef.current) {
      gsap.to(gridRef.current, {
        scrollLeft: (el as HTMLElement).offsetLeft - PLOTLINE_COL_WIDTH - 24,
        duration: 0.6,
        ease: 'power2.inOut',
      });
    }
  };

  // -------------------------------------------------------------------------
  // Drag & drop de tarjetas
  // -------------------------------------------------------------------------
  const handleDragStart = (evt: MatrixEvent, plotlineId: string, chapterId: string) => {
    setDragState({ eventId: evt.id, fromPlotlineId: plotlineId, fromChapterId: chapterId });
  };

  const handleDrop = (targetPlotlineId: string, targetChapterId: string) => {
    if (!dragState) return;
    const { eventId, fromPlotlineId, fromChapterId } = dragState;

    // Mover la tarjeta a la nueva celda (o reordenar dentro de la misma)
    let updated = matrixEvents.map((e) =>
      e.id === eventId
        ? { ...e, plotlineId: targetPlotlineId, chapterId: targetChapterId }
        : e
    );

    // Reindexar la celda de origen (si cambió) y la de destino
    if (fromPlotlineId !== targetPlotlineId || fromChapterId !== targetChapterId) {
      updated = reindexCell(updated, fromPlotlineId, fromChapterId);
    }
    updated = reindexCell(updated, targetPlotlineId, targetChapterId);

    onUpdateMatrixEvents(updated);
    setDragState(null);
    setDropTarget(null);
  };

  // -------------------------------------------------------------------------
  // Acciones de tarjetas
  // -------------------------------------------------------------------------
  const handleAddEventCell = (plotlineId: string, chapterId: string) => {
    const cellCount = matrixEvents.filter(
      (e) => e.plotlineId === plotlineId && e.chapterId === chapterId
    ).length;
    const newEvent: MatrixEvent = {
      id: `me-${Date.now()}`,
      plotlineId,
      chapterId,
      title: 'New Scene Outline',
      summary: 'Brief description of plot development in this chapter...',
      povCharacter: '',
      status: 'Planned',
      order: cellCount,
      projectId: project.id,
    };
    onUpdateMatrixEvents([...matrixEvents, newEvent]);
    setSelectedEvent(newEvent);
  };

  const handleDeleteEvent = (eventId: string) => {
    const evt = matrixEvents.find((e) => e.id === eventId);
    const remaining = matrixEvents.filter((e) => e.id !== eventId);
    if (evt) {
      onUpdateMatrixEvents(reindexCell(remaining, evt.plotlineId, evt.chapterId));
    } else {
      onUpdateMatrixEvents(remaining);
    }
    setSelectedEvent(null);
  };

  // -------------------------------------------------------------------------
  // Sincronización con escenas del manuscrito
  // -------------------------------------------------------------------------
  const linkToScene = (eventId: string, sceneId: string) => {
    onUpdateMatrixEvents(
      matrixEvents.map((e) => (e.id === eventId ? { ...e, sceneId } : e))
    );
    if (selectedEvent?.id === eventId) {
      setSelectedEvent((prev) => (prev ? { ...prev, sceneId } : null));
    }
  };

  const unlinkScene = (eventId: string) => {
    onUpdateMatrixEvents(
      matrixEvents.map((e) => {
        if (e.id === eventId) {
          const copy = { ...e };
          delete copy.sceneId;
          return copy;
        }
        return e;
      })
    );
    if (selectedEvent?.id === eventId) {
      setSelectedEvent((prev) => {
        if (!prev) return null;
        const copy = { ...prev };
        delete copy.sceneId;
        return copy;
      });
    }
  };

  const allScenes = useMemo(() => {
    const scenes: {
      id: string;
      title: string;
      chapterTitle: string;
      actTitle: string;
      chapterId: string;
      actId: string;
    }[] = [];
    for (const act of project.acts) {
      for (const chap of act.chapters) {
        for (const sc of chap.scenes) {
          scenes.push({
            id: sc.id,
            title: sc.title,
            chapterTitle: chap.title,
            actTitle: act.title,
            chapterId: chap.id,
            actId: act.id,
          });
        }
      }
    }
    return scenes;
  }, [project.acts]);

  const findScene = (sceneId?: string) =>
    sceneId ? allScenes.find((s) => s.id === sceneId) : undefined;

  // -------------------------------------------------------------------------
  // Gestión de Tramas (Añadir, Renombrar, Color, Eliminar)
  // -------------------------------------------------------------------------
  const handleAddPlotline = () => {
    const newId = `pl-${Date.now()}`;
    const newTitle = `New Plotline ${plotlines.length + 1}`;
    const newPlotline: Plotline = {
      id: newId,
      title: newTitle,
      color: PLOTLINE_COLORS[plotlines.length % PLOTLINE_COLORS.length],
      projectId: project.id,
    };
    onUpdatePlotlines([...plotlines, newPlotline]);
    // Activar inmediatamente la edición de nombre para comodidad del usuario
    setEditingPlotlineId(newId);
    setEditingPlotlineTitle(newTitle);
  };

  const handleStartRenamePlotline = (plotline: Plotline) => {
    setEditingPlotlineId(plotline.id);
    setEditingPlotlineTitle(plotline.title);
    setColorPickerPlotlineId(null);
  };

  const handleSavePlotlineTitle = (plotlineId: string) => {
    const trimmed = editingPlotlineTitle.trim();
    if (trimmed) {
      onUpdatePlotlines(
        plotlines.map((p) => (p.id === plotlineId ? { ...p, title: trimmed } : p))
      );
    }
    setEditingPlotlineId(null);
  };

  const handleChangePlotlineColor = (plotlineId: string, color: string) => {
    onUpdatePlotlines(
      plotlines.map((p) => (p.id === plotlineId ? { ...p, color } : p))
    );
    setColorPickerPlotlineId(null);
  };

  const handleConfirmDeletePlotline = (plotlineId: string) => {
    onUpdatePlotlines(plotlines.filter((p) => p.id !== plotlineId));
    onUpdateMatrixEvents(matrixEvents.filter((e) => e.plotlineId !== plotlineId));
    if (selectedEvent?.plotlineId === plotlineId) {
      setSelectedEvent(null);
    }
    setDeletingPlotlineId(null);
  };

  const handleAddChapterColumn = () => {
    if (project.acts.length === 0) return;
    const lastActIndex = project.acts.length - 1;
    const lastAct = project.acts[lastActIndex];
    const newChapterId = `chap-${Date.now()}`;
    const newChapter = {
      id: newChapterId,
      title: `Chapter ${lastAct.chapters.length + 1}`,
      actId: lastAct.id,
      scenes: [],
    };

    const updatedActs = project.acts.map((act, idx) =>
      idx === lastActIndex ? { ...act, chapters: [...act.chapters, newChapter] } : act
    );

    onUpdateProject({
      ...project,
      chapterCount: project.chapterCount + 1,
      acts: updatedActs,
    });
  };

  // Trama pendiente de eliminación
  const deletingPlotline = plotlines.find((p) => p.id === deletingPlotlineId);
  const deletingEventsCount = deletingPlotlineId
    ? matrixEvents.filter((e) => e.plotlineId === deletingPlotlineId).length
    : 0;

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="w-full h-[calc(100vh-4rem)] p-6 md:p-8 bg-[#F7F4EE] font-sans flex flex-col gap-4 overflow-hidden select-none">
      {/* Matrix Header */}
      <div className="flex items-center justify-between border-b border-[#E0DACF] pb-3 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C86D51] uppercase tracking-wider mb-0.5">
            <Calendar className="w-4 h-4" /> Plottr-Style Structural Grid
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#2C221E]">
            Matrix Plot Timeline: {project.title}
          </h1>
          <p className="text-xs text-[#6E635B] mt-0.5">
            Estructura narrativa multidimensional con columnas de tamaño fijo y soporte de actos colapsables.
          </p>
        </div>

        <button
          onClick={() => onSelectView('writing')}
          className="bg-[#2C221E] hover:bg-[#C86D51] text-white rounded-xl px-4 py-2 text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <span>Jump to Manuscript Editor</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Two-Dimensional Grid Matrix Card */}
      <div className="flex-1 min-h-0 bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl shadow-sm p-4 relative flex flex-col overflow-hidden">
        {/* Matrix toolbar: add rows / columns / view modes */}
        <div className="flex items-center justify-between gap-2 mb-3 text-xs flex-shrink-0 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleAddPlotline}
              className="px-3 py-1.5 rounded-xl bg-[#2C221E] hover:bg-[#C86D51] text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Rows3 className="w-3.5 h-3.5" /> {pickLocale(lang, { en: 'Add Plotline (row)', es: 'Añadir Trama (fila)', fr: 'Ajouter intrigue', it: 'Aggiungi trama', pt: 'Adicionar trama' })}
            </button>
            <button
              onClick={handleAddChapterColumn}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDFA] border border-[#E0DACF] hover:border-[#C86D51] text-[#6E635B] hover:text-[#2C221E] font-medium flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Columns3 className="w-3.5 h-3.5" /> {pickLocale(lang, { en: 'Add Chapter (column)', es: 'Añadir Capítulo (columna)', fr: 'Ajouter chapitre', it: 'Aggiungi capitolo', pt: 'Adicionar capítulo' })}
            </button>

            <div className="h-4 w-[1px] bg-[#E0DACF] mx-1 hidden sm:block" />

            {/* Toggle Vista Compacta / Heatmap */}
            <button
              onClick={() => setIsCompactView((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                isCompactView
                  ? 'bg-[#C86D51] text-white border-[#C86D51]'
                  : 'bg-[#FFFDFA] border-[#E0DACF] hover:border-[#C86D51] text-[#6E635B] hover:text-[#2C221E]'
              }`}
              title={isCompactView ? 'Volver a vista detallada' : 'Activar vista compacta tipo mapa de calor para visualizar el ritmo y densidad de eventos'}
            >
              {isCompactView ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              <span>{isCompactView ? pickLocale(lang, { en: 'Detailed View', es: 'Vista Detallada', fr: 'Vue détaillée', it: 'Vista dettagliata', pt: 'Visão detalhada' }) : pickLocale(lang, { en: 'Compact View / Heatmap', es: 'Vista Compacta / Heatmap', fr: 'Vue compacte / Heatmap', it: 'Vista compatta / Heatmap', pt: 'Visão compacta / Heatmap' })}</span>
            </button>

            {/* Botón Modal de Distribución POV */}
            <button
              onClick={() => setIsPovModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDFA] border border-[#E0DACF] hover:border-[#2E6E8A] text-[#2E6E8A] hover:bg-[#E4EEF4] font-medium flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              title={pickLocale(lang, { en: 'View POV character distribution metrics', es: 'Ver gráfico y métricas de distribución de personajes POV', fr: 'Voir les métriques de distribution POV', it: 'Vedi metriche distribuzione POV', pt: 'Ver métricas de distribuição POV' })}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{pickLocale(lang, { en: 'POV Distribution', es: 'Distribución POV', fr: 'Répartition POV', it: 'Distribuzione POV', pt: 'Distribuição POV' })}</span>
              {povStats.characterList.length > 0 && (
                <span className="bg-[#2E6E8A]/10 text-[#2E6E8A] px-1.5 py-0.2 rounded-full text-[10px] font-bold">
                  {povStats.characterList.length}
                </span>
              )}
            </button>

            {/* Filtro activo de POV */}
            {selectedPovFilter && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F8E9E4] border border-[#ECC4B8] text-[#C86D51] text-xs font-semibold animate-in fade-in">
                <Filter className="w-3 h-3" />
                <span>POV: {selectedPovFilter}</span>
                <button
                  onClick={() => setSelectedPovFilter(null)}
                  className="hover:bg-[#C86D51]/10 rounded-md p-0.5 cursor-pointer ml-1 text-[#C86D51]"
                  title={pickLocale(lang, { en: 'Clear POV filter', es: 'Quitar filtro de POV', fr: 'Effacer le filtre POV', it: 'Rimuovi filtro POV', pt: 'Remover filtro POV' })}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <span className="text-[10px] text-[#9E9287] hidden lg:flex items-center gap-1">
            <GripVertical className="w-3 h-3" /> Arrastra las tarjetas para moverlas. Haz clic en un Acto para acoplarlo.
          </span>
        </div>

        {/* Scroll Container: Único contenedor con scroll vertical y horizontal */}
        <div
          ref={gridRef}
          className="flex-1 min-h-0 w-full overflow-auto rounded-2xl border border-[#E0DACF]/70 bg-[#FFFDFA]"
        >
          <table className="table-fixed w-max border-collapse bg-[#FFFDFA]">
            {/* Definición exacta de anchos para cada columna (W3C standard table-fixed) */}
            <colgroup>
              <col style={{ width: `${PLOTLINE_COL_WIDTH}px`, minWidth: `${PLOTLINE_COL_WIDTH}px`, maxWidth: `${PLOTLINE_COL_WIDTH}px` }} />
              {project.acts.flatMap((act) => {
                const isCollapsed = collapsedActs.has(act.id);
                if (isCollapsed) {
                  return [
                    <col
                      key={`col-act-${act.id}`}
                      style={{ width: `${COLLAPSED_ACT_WIDTH}px`, minWidth: `${COLLAPSED_ACT_WIDTH}px`, maxWidth: `${COLLAPSED_ACT_WIDTH}px` }}
                    />
                  ];
                }
                return act.chapters.map((chap) => (
                  <col
                    key={`col-chap-${chap.id}`}
                    style={{ width: `${activeChapterWidth}px`, minWidth: `${activeChapterWidth}px`, maxWidth: `${activeChapterWidth}px` }}
                  />
                ));
              })}
            </colgroup>

            <thead>
              {/* Fila 1: Bloques de Actos (jerárquicos, colapsables) */}
              <tr className="h-[44px]">
                {/* Top-Left Header Cell: Abarca las 2 filas del encabezado y es fija vertical y horizontalmente */}
                <th
                  rowSpan={2}
                  style={{ width: `${PLOTLINE_COL_WIDTH}px`, minWidth: `${PLOTLINE_COL_WIDTH}px`, maxWidth: `${PLOTLINE_COL_WIDTH}px` }}
                  className="p-3.5 bg-[#EFECE6] border-b border-r border-[#E0DACF] text-left text-xs font-serif font-bold text-[#2C221E] sticky top-0 left-0 z-30 align-middle"
                >
                  <div className="flex items-center justify-between">
                    <span>{pickLocale(lang, { en: 'Plotlines \\ Timeline', es: 'Tramas \\ Timeline', fr: 'Intrigues \\ Timeline', it: 'Trame \\ Timeline', pt: 'Tramas \\ Timeline' })}</span>
                    <span className="text-[10px] font-sans font-normal text-[#9E9287]">
                      {plotlines.length}
                    </span>
                  </div>
                </th>

                {/* Act Block Headers */}
                {project.acts.map((act, actIdx) => {
                  const isCollapsed = collapsedActs.has(act.id);
                  const isLastAct = actIdx === project.acts.length - 1;
                  const verticalBorder = !isLastAct
                    ? 'border-r-2 border-r-[#6E635B] dark:border-r-[#6E635B]'
                    : 'border-r border-[#E0DACF]';

                  return (
                    <th
                      key={act.id}
                      colSpan={isCollapsed ? 1 : act.chapters.length}
                      onClick={() => handleToggleActCollapse(act.id)}
                      data-act-header={act.id}
                      style={
                        isCollapsed
                          ? { width: `${COLLAPSED_ACT_WIDTH}px`, minWidth: `${COLLAPSED_ACT_WIDTH}px`, maxWidth: `${COLLAPSED_ACT_WIDTH}px` }
                          : undefined
                      }
                      className={`p-2.5 bg-[#E8E2D5] border-b border-[#E0DACF] ${verticalBorder} text-center text-xs font-serif font-bold text-[#2C221E] sticky top-0 z-20 cursor-pointer hover:bg-[#DED7C9] transition-colors select-none ${
                        isCollapsed ? 'bg-[#E2DDD2]' : ''
                      }`}
                      title={isCollapsed ? `Haz clic para expandir ${act.title} (${act.chapters.length} capítulos)` : `Haz clic para colapsar ${act.title}`}
                    >
                      {isCollapsed ? (
                        <div
                          data-act-collapsed-rail={act.id}
                          className="flex items-center justify-center gap-1.5 w-full h-6"
                        >
                          <ChevronRight className="w-3.5 h-3.5 text-[#C86D51] flex-shrink-0" />
                          <span className="font-serif font-bold text-xs text-[#2C221E] truncate">
                            {getShortActTitle(act.title)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5 h-6">
                          <ChevronDown className="w-3.5 h-3.5 text-[#C86D51]" />
                          <span className="truncate">{act.title}</span>
                          <span className="text-[10px] font-sans font-normal text-[#6E635B] flex-shrink-0">
                            {act.chapters.length} ch
                          </span>
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>

              {/* Fila 2: Capítulos con Indicador de Densidad Narrativa */}
              <tr className="h-[52px]">
                {project.acts.map((act, actIdx) => {
                  const isCollapsed = collapsedActs.has(act.id);
                  const isLastAct = actIdx === project.acts.length - 1;
                  const verticalBorder = !isLastAct
                    ? 'border-r-2 border-r-[#6E635B] dark:border-r-[#6E635B]'
                    : 'border-r border-[#E0DACF]';

                  if (isCollapsed) {
                    return (
                      <th
                        key={`collapsed-chap-${act.id}`}
                        onClick={() => handleToggleActCollapse(act.id)}
                        style={{ width: `${COLLAPSED_ACT_WIDTH}px`, minWidth: `${COLLAPSED_ACT_WIDTH}px`, maxWidth: `${COLLAPSED_ACT_WIDTH}px` }}
                        className={`p-2.5 bg-[#E8E2D5] border-b border-[#E0DACF] ${verticalBorder} text-center text-xs font-serif font-bold sticky top-[44px] z-20 cursor-pointer hover:bg-[#DED7C9] transition-colors`}
                        title={`Expandir ${act.title} (${act.chapters.length} capítulos)`}
                      >
                        <div data-act-collapsed-rail={act.id} className="w-full h-8 mx-auto overflow-hidden flex flex-col justify-center">
                          <div className="font-bold text-xs text-[#C86D51] flex items-center justify-center gap-1 leading-tight">
                            <Plus className="w-3 h-3 flex-shrink-0" />
                            <span>Plegado</span>
                          </div>
                          <div className="text-[10px] font-sans font-normal text-[#6E635B] leading-tight">
                            {act.chapters.length} Capítulos
                          </div>
                        </div>
                      </th>
                    );
                  }

                  return act.chapters.map((chap, chapIdx) => {
                    const isLastChapOfAct = chapIdx === act.chapters.length - 1;
                    const borderR = isLastChapOfAct ? verticalBorder : 'border-r border-[#E0DACF]';
                    const chapterEvents = matrixEvents.filter((e) => e.chapterId === chap.id);
                    const density = getChapterDensity(chapterEvents.length);

                    return (
                      <th
                        key={chap.id}
                        data-chapter-col={chap.id}
                        onClick={() => scrollToChapter(chap.id)}
                        style={{ width: `${activeChapterWidth}px`, minWidth: `${activeChapterWidth}px`, maxWidth: `${activeChapterWidth}px` }}
                        className={`p-2.5 bg-[#EFECE6] border-b border-[#E0DACF] ${borderR} text-center text-xs font-serif font-bold text-[#2C221E] sticky top-[44px] z-20 cursor-pointer hover:bg-[#E8E2D5] transition-colors`}
                        title={`${chap.title} • ${density.label}: ${density.desc}`}
                      >
                        <div data-act-chap-inner={act.id} style={{ width: `${activeInnerWidth}px` }} className="h-8 mx-auto overflow-hidden flex flex-col justify-center">
                          <div className="font-bold text-[#2C221E] truncate leading-tight text-center">{chap.title}</div>
                          <div className="flex items-center justify-center gap-1.5 mt-0.5 leading-tight">
                            {!isCompactView && (
                              <>
                                <span className="text-[10px] font-sans font-normal text-[#6E635B] truncate">
                                  {chap.scenes.length} sc
                                </span>
                                <span className="text-[10px] text-[#C8BFB2]">•</span>
                              </>
                            )}
                            <span
                              className={`text-[9px] font-medium px-1.5 py-0.2 rounded-full border flex items-center gap-1 ${density.bgClass}`}
                              title={`${density.label}: ${density.desc}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: density.color }} />
                              <span>{density.shortLabel}</span>
                            </span>
                          </div>
                        </div>
                      </th>
                    );
                  });
                })}
              </tr>
            </thead>

            <tbody>
              {plotlines.map((plotline) => (
                <tr key={plotline.id} className="border-b border-[#E8E2D5]">
                  {/* Plotline Row Sticky Header */}
                  <td
                    style={{ width: `${PLOTLINE_COL_WIDTH}px`, minWidth: `${PLOTLINE_COL_WIDTH}px`, maxWidth: `${PLOTLINE_COL_WIDTH}px` }}
                    className="p-3 bg-[#EFECE6] border-r border-b border-[#E0DACF] text-xs font-bold text-[#2C221E] sticky left-0 z-10 relative group/row align-middle"
                  >
                    <div className={`${isCompactView ? 'min-h-[60px]' : 'min-h-[120px]'} flex items-center w-full`}>
                      {editingPlotlineId === plotline.id ? (
                        /* Modo de edición de nombre de trama */
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                          type="text"
                          value={editingPlotlineTitle}
                          onChange={(e) => setEditingPlotlineTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSavePlotlineTitle(plotline.id);
                            if (e.key === 'Escape') setEditingPlotlineId(null);
                          }}
                          onBlur={() => handleSavePlotlineTitle(plotline.id)}
                          autoFocus
                          onFocus={(e) => e.target.select()}
                          className="flex-1 min-w-0 bg-[#FFFDFA] border border-[#C86D51] text-[#2C221E] font-serif text-xs px-2 py-1 rounded-lg outline-none ring-2 ring-[#C86D51]/20 shadow-xs"
                          placeholder={pickLocale(lang, { en: 'Plotline name...', es: 'Nombre de la trama...', fr: 'Nom de l’intrigue...', it: 'Nome della trama...', pt: 'Nome da trama...' })}
                        />
                        <button
                          onClick={() => handleSavePlotlineTitle(plotline.id)}
                          className="p-1 rounded-lg bg-[#2C221E] text-white hover:bg-[#C86D51] transition-colors cursor-pointer"
                          title={pickLocale(lang, { en: 'Save name', es: 'Guardar nombre', fr: 'Enregistrer le nom', it: 'Salva nome', pt: 'Salvar nome' })}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      /* Modo normal: visualización con acciones al pasar el cursor */
                      <div className="flex items-center justify-between gap-1 w-full">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {/* Color Dot (abre selector al hacer clic) */}
                          <div className="relative flex-shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setColorPickerPlotlineId(
                                  colorPickerPlotlineId === plotline.id ? null : plotline.id
                                );
                              }}
                              className="w-3.5 h-3.5 rounded-full flex-shrink-0 cursor-pointer ring-1 ring-black/10 hover:scale-125 transition-transform"
                              style={{ backgroundColor: plotline.color }}
                              title={pickLocale(lang, { en: 'Change plotline color', es: 'Cambiar color de trama', fr: 'Changer la couleur de l’intrigue', it: 'Cambia colore trama', pt: 'Alterar cor da trama' })}
                            />

                            {/* Mini paleta de colores */}
                            {colorPickerPlotlineId === plotline.id && (
                              <div className="absolute left-0 top-6 z-50 bg-[#FFFDFA] border border-[#E0DACF] shadow-lg rounded-xl p-2 flex items-center gap-1.5 animate-in fade-in zoom-in-95">
                                {PLOTLINE_COLORS.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => handleChangePlotlineColor(plotline.id, c)}
                                    className={`w-4 h-4 rounded-full transition-transform hover:scale-125 cursor-pointer ring-1 ring-black/10 ${
                                      plotline.color === c ? 'scale-125 ring-2 ring-[#2C221E]' : ''
                                    }`}
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Título de la trama (doble clic para renombrar) */}
                          <span
                            onDoubleClick={() => handleStartRenamePlotline(plotline)}
                            className="font-serif text-sm text-[#2C221E] truncate cursor-pointer hover:text-[#C86D51] transition-colors flex-1"
                            title={`${plotline.title} (${pickLocale(lang, { en: 'double-click to rename', es: 'doble clic para renombrar', fr: 'double-cliquez pour renommer', it: 'doppio clic per rinominare', pt: 'duplo clique para renomear' })})`}
                          >
                            {plotline.title}
                          </span>
                        </div>

                        {/* Botones de acción (renombrar y eliminar) */}
                        <div className="flex items-center gap-0.5 opacity-0 group-hover/row:opacity-100 transition-opacity flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartRenamePlotline(plotline)}
                            className="p-1 rounded-md text-[#6E635B] hover:text-[#2C221E] hover:bg-[#E0DACF]/60 transition-colors cursor-pointer"
                            title={pickLocale(lang, { en: 'Rename plotline', es: 'Renombrar trama', fr: 'Renommer l’intrigue', it: 'Rinomina trama', pt: 'Renomear trama' })}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPlotlineId(plotline.id)}
                            className="p-1 rounded-md text-[#9E9287] hover:text-[#C86D51] hover:bg-[#E0DACF]/60 transition-colors cursor-pointer"
                            title={pickLocale(lang, { en: 'Delete plotline', es: 'Eliminar trama', fr: 'Supprimer l’intrigue', it: 'Elimina trama', pt: 'Excluir trama' })}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                    </div>
                  </td>

                  {/* Event Card Grid Cells */}
                  {project.acts.map((act, actIdx) => {
                    const isCollapsed = collapsedActs.has(act.id);
                    const isLastAct = actIdx === project.acts.length - 1;
                    const actDividerClass = !isLastAct
                      ? 'border-r-2 border-r-[#6E635B] dark:border-r-[#6E635B]'
                      : 'border-r border-[#E8E2D5]';

                    if (isCollapsed) {
                      // Acto colapsado: pestaña compacta horizontal (80px) con diseño de fichas apiladas
                      const actEvents = matrixEvents.filter(
                        (e) =>
                          e.plotlineId === plotline.id &&
                          act.chapters.some((c) => c.id === e.chapterId)
                      );
                      const matchingActEvents = actEvents.filter((e) =>
                        !selectedPovFilter || (e.povCharacter && e.povCharacter.toLowerCase().trim() === selectedPovFilter.toLowerCase().trim())
                      );
                      const isActMatch = !selectedPovFilter || matchingActEvents.length > 0;

                      const tooltipText = actEvents.length > 0
                        ? `${actEvents.length} escena(s) en ${act.title}:\n` +
                          actEvents.map((e, idx) => `  ${idx + 1}. ${e.title} [${e.povCharacter || 'Sin POV'}]`).join('\n') +
                          '\n(Clic para expandir acto)'
                        : `${act.title}: Sin escenas en esta trama (Clic para expandir)`;

                      return (
                        <td
                          key={`collapsed-cell-${act.id}`}
                          onClick={() => handleToggleActCollapse(act.id)}
                          style={{ width: `${COLLAPSED_ACT_WIDTH}px`, minWidth: `${COLLAPSED_ACT_WIDTH}px`, maxWidth: `${COLLAPSED_ACT_WIDTH}px` }}
                          className={`p-2 border-b border-[#E8E2D5] ${actDividerClass} align-middle text-center bg-[#F7F4EE]/60 hover:bg-[#FDF3D8]/40 transition-colors cursor-pointer select-none group/collapsed-cell ${
                            selectedPovFilter && !isActMatch ? 'opacity-10' : ''
                          }`}
                          title={tooltipText}
                        >
                          <div data-act-collapsed-rail={act.id} className={`${isCompactView ? 'min-h-[60px]' : 'min-h-[116px]'} flex flex-col items-center justify-center py-1`}>
                            {actEvents.length > 0 ? (
                              /* Fichas apiladas de manuscrito */
                              <div className="relative w-14 h-11 flex items-center justify-center">
                                {/* Hoja trasera 2 */}
                                <div className="absolute inset-x-1 bottom-0.5 h-8.5 rounded-xl bg-[#E8E2D5] border border-[#D8D0C2] transform rotate-3 transition-transform group-hover/collapsed-cell:rotate-6 opacity-70" />
                                {/* Hoja trasera 1 */}
                                <div className="absolute inset-x-0.5 bottom-1 h-8.5 rounded-xl bg-[#EFECE6] border border-[#E0DACF] transform -rotate-2 transition-transform group-hover/collapsed-cell:-rotate-4 opacity-85" />
                                {/* Hoja frontal */}
                                <div
                                  className="relative w-full h-8.5 rounded-xl bg-[#FFFDFA] border border-[#E0DACF] group-hover/collapsed-cell:border-[#C86D51] shadow-2xs flex items-center justify-center gap-1 transition-all group-hover/collapsed-cell:scale-105"
                                  style={{ borderLeftColor: plotline.color, borderLeftWidth: '3.5px' }}
                                >
                                  <span className="font-serif font-bold text-xs text-[#2C221E]">
                                    {actEvents.length}
                                  </span>
                                  <span className="text-[9px] text-[#6E635B] font-medium">esc</span>
                                </div>
                              </div>
                            ) : (
                              /* Ranura vacía sin tarjetas */
                              <div className="h-10 flex items-center justify-center text-[#C8BFB2] group-hover/collapsed-cell:text-[#9E9287]">
                                <span className="text-xs font-mono">—</span>
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    }

                    // Acto expandido: columnas de capítulos
                    return act.chapters.map((chap, chapIdx) => {
                      const isLastChapOfAct = chapIdx === act.chapters.length - 1;
                      const borderR = isLastChapOfAct ? actDividerClass : 'border-r border-[#E8E2D5]';
                      const matchingEvents = sortEvents(
                        matrixEvents.filter(
                          (e) => e.plotlineId === plotline.id && e.chapterId === chap.id
                        )
                      );
                      const isDropTarget =
                        dropTarget?.plotlineId === plotline.id && dropTarget?.chapterId === chap.id;

                      return (
                        <td
                          key={chap.id}
                          data-chapter-col={chap.id}
                          style={{ width: `${activeChapterWidth}px`, minWidth: `${activeChapterWidth}px`, maxWidth: `${activeChapterWidth}px` }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropTarget({ plotlineId: plotline.id, chapterId: chap.id });
                          }}
                          onDragLeave={() => setDropTarget(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDrop(plotline.id, chap.id);
                          }}
                          className={`p-2.5 ${borderR} border-b border-[#E8E2D5] align-top transition-colors ${
                            isDropTarget
                              ? 'bg-[#FDF3D8]/60 ring-2 ring-inset ring-[#C86D51]/40'
                              : 'bg-[#FFFDFA] hover:bg-[#FDF3D8]/20'
                          }`}
                        >
                          <div
                            data-act-chap-inner={act.id}
                            style={{ width: `${activeInnerWidth}px` }}
                            className={`flex flex-col gap-2 ${isCompactView ? 'min-h-[60px]' : 'min-h-[116px]'} h-full overflow-hidden`}
                          >
                            {matchingEvents.map((evt) => {
                              const linkedScene = findScene(evt.sceneId);
                              const isMatch = !selectedPovFilter || (evt.povCharacter && evt.povCharacter.toLowerCase().trim() === selectedPovFilter.toLowerCase().trim());

                              if (isCompactView) {
                                return (
                                  <div
                                    key={evt.id}
                                    data-act-card={act.id}
                                    ref={(el) => {
                                      if (el) cardRefs.current.set(evt.id, el);
                                      else cardRefs.current.delete(evt.id);
                                    }}
                                    draggable
                                    onDragStart={() => handleDragStart(evt, plotline.id, chap.id)}
                                    onDragEnd={() => {
                                      setDragState(null);
                                      setDropTarget(null);
                                    }}
                                    onClick={() => setSelectedEvent(evt)}
                                    className={`bg-[#FFFDFA] p-1.5 rounded-xl transition-all cursor-grab active:cursor-grabbing flex flex-col gap-1 group border-l-4 ${
                                      dragState?.eventId === evt.id ? 'opacity-40 scale-95' : ''
                                    } ${
                                      selectedPovFilter && !isMatch
                                        ? 'opacity-15 hover:opacity-50 border border-[#E8E2D5]'
                                        : selectedPovFilter && isMatch
                                        ? 'border-2 border-[#C86D51] ring-2 ring-[#C86D51]/30 shadow-md'
                                        : 'border border-[#E8E2D5] hover:border-[#C86D51] shadow-2xs hover:shadow-md'
                                    }`}
                                    style={{
                                      borderLeftColor: plotline.color,
                                      opacity: selectedPovFilter ? (isMatch ? 1 : 0.15) : undefined,
                                    }}
                                    title={`${evt.title} [${evt.povCharacter || 'Sin POV'}] - ${evt.status}`}
                                  >
                                    <div className="flex items-center justify-between text-[9px] font-medium text-[#6E635B] gap-1">
                                      <span className="bg-[#E2EADF] text-[#3B5B38] px-1 py-0.2 rounded-md font-bold truncate max-w-[65px]">
                                        {evt.povCharacter || 'Sin POV'}
                                      </span>
                                      <span className={`font-mono text-[8px] px-1 rounded-sm shrink-0 ${statusStyle(evt.status).className}`}>
                                        {evt.status.slice(0, 1)}
                                      </span>
                                    </div>
                                    <div className="font-bold text-[10px] text-[#2C221E] group-hover:text-[#C86D51] transition-colors leading-tight truncate">
                                      {evt.title}
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={evt.id}
                                  data-act-card={act.id}
                                  ref={(el) => {
                                    if (el) cardRefs.current.set(evt.id, el);
                                    else cardRefs.current.delete(evt.id);
                                  }}
                                  draggable
                                  onDragStart={() => handleDragStart(evt, plotline.id, chap.id)}
                                  onDragEnd={() => {
                                    setDragState(null);
                                    setDropTarget(null);
                                  }}
                                  onClick={() => setSelectedEvent(evt)}
                                  className={`bg-[#FFFDFA] p-3 rounded-2xl transition-all cursor-grab active:cursor-grabbing flex flex-col gap-1.5 group border-l-4 ${
                                    dragState?.eventId === evt.id ? 'opacity-40 scale-95' : ''
                                  } ${
                                    selectedPovFilter && !isMatch
                                      ? 'opacity-15 hover:opacity-50 border border-[#E8E2D5]'
                                      : selectedPovFilter && isMatch
                                      ? 'border-2 border-[#C86D51] ring-2 ring-[#C86D51]/30 shadow-md'
                                      : 'border border-[#E8E2D5] hover:border-[#C86D51] shadow-2xs hover:shadow-md'
                                  }`}
                                  style={{
                                    borderLeftColor: plotline.color,
                                    opacity: selectedPovFilter ? (isMatch ? 1 : 0.15) : undefined,
                                  }}
                                >
                                  <div className="flex items-center justify-between text-[10px] font-medium text-[#6E635B]">
                                    <span className="flex items-center gap-1">
                                      <GripVertical className="w-3 h-3 text-[#C8BFB2] group-hover:text-[#C86D51] transition-colors" />
                                      <span className="bg-[#E2EADF] text-[#3B5B38] px-1.5 py-0.5 rounded-md font-bold">
                                        {evt.povCharacter || 'Sin POV'}
                                      </span>
                                    </span>
                                    <span className={`font-mono px-1 rounded-sm ${statusStyle(evt.status).className}`}>
                                      [{evt.status}]
                                    </span>
                                  </div>

                                  <div className="font-bold text-xs text-[#2C221E] group-hover:text-[#C86D51] transition-colors leading-snug">
                                    {evt.title}
                                  </div>

                                  <p className="text-[10px] text-[#6E635B] line-clamp-2 leading-tight">
                                    {evt.summary}
                                  </p>

                                  {linkedScene && (
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleNavigateToScene(linkedScene.id);
                                      }}
                                      className="flex items-center justify-between gap-1 text-[9px] text-[#2E6E8A] hover:text-white bg-[#E4EEF4] hover:bg-[#2E6E8A] px-2 py-0.5 rounded-md mt-0.5 transition-colors cursor-pointer group/link"
                                      title={`Ir al Writing Studio en "${linkedScene.title}"`}
                                    >
                                      <span className="flex items-center gap-1 truncate">
                                        <Link2 className="w-2.5 h-2.5" />
                                        <span className="truncate">{linkedScene.title}</span>
                                      </span>
                                      <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover/link:opacity-100 shrink-0" />
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {matchingEvents.length === 0 ? (
                              /* Celda vacía */
                              <button
                                type="button"
                                onClick={() => handleAddEventCell(plotline.id, chap.id)}
                                className={`w-full border border-dashed border-[#E0DACF] hover:border-[#C86D51] rounded-xl text-[10px] text-[#9E9287] hover:text-[#C86D51] transition-all flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 focus:opacity-100 bg-[#FFFDFA]/40 hover:bg-[#FDF3D8]/20 select-none group/add-slot ${
                                  isCompactView ? 'h-[50px]' : 'h-full min-h-[116px] flex-col gap-1.5'
                                }`}
                                title={pickLocale(lang, { en: 'Add event card', es: 'Añadir tarjeta de evento', fr: 'Ajouter une carte', it: 'Aggiungi scheda evento', pt: 'Adicionar cartão de evento' })}
                              >
                                {isCompactView ? (
                                  <Plus className="w-3.5 h-3.5" />
                                ) : (
                                  <>
                                    <div className="w-7 h-7 rounded-full bg-[#EFECE6] group-hover/add-slot:bg-[#C86D51]/10 text-[#9E9287] group-hover/add-slot:text-[#C86D51] flex items-center justify-center transition-colors">
                                      <Plus className="w-3.5 h-3.5" />
                                    </div>
                                    <span className="font-medium">Add Card</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              /* Celda con tarjetas: botón compacto de añadir al pie */
                              <button
                                type="button"
                                onClick={() => handleAddEventCell(plotline.id, chap.id)}
                                className="w-full py-1 border border-dashed border-[#E0DACF] hover:border-[#C86D51] rounded-xl text-[10px] text-[#9E9287] hover:text-[#C86D51] transition-all flex items-center justify-center gap-1 cursor-pointer opacity-0 hover:opacity-100 focus:opacity-100 flex-shrink-0"
                              >
                                <Plus className="w-3 h-3" /> Add Card
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    });
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de confirmación para eliminar Trama / Fila */}
      {deletingPlotline && (
        <div className="fixed inset-0 bg-[#2C221E]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-md w-full flex flex-col gap-4 font-sans animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#C86D51]/10 text-[#C86D51] flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-lg text-[#2C221E]">{pickLocale(lang, { en: 'Delete Plotline?', es: '¿Eliminar Trama?', fr: 'Supprimer l’intrigue ?', it: 'Eliminare trama?', pt: 'Excluir trama?' })}</h3>
                <p className="text-xs text-[#6E635B]">
                  {pickLocale(lang, { en: 'Are you sure you want to delete', es: '¿Estás seguro de que deseas eliminar la trama', fr: 'Supprimer l’intrigue', it: 'Eliminare la trama', pt: 'Tem certeza que deseja excluir' })} <strong>&quot;{deletingPlotline.title}&quot;</strong>?
                </p>
              </div>
            </div>

            {deletingEventsCount > 0 && (
              <div className="bg-[#FDF3D8] border border-[#E0DACF] rounded-xl p-3 text-xs text-[#8A6A1C] flex items-center gap-2">
                <span>⚠️</span>
                <span>
                  <strong>{deletingEventsCount}</strong> {pickLocale(lang, { en: 'associated event card(s) will also be deleted.', es: 'tarjeta(s) de eventos asociadas a esta trama se eliminarán.', fr: 'carte(s) associée(s) seront supprimées.', it: 'scheda/e associate verranno eliminate.', pt: 'cartão(ões) associados serão excluídos.' })}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E2D5]">
              <button
                type="button"
                onClick={() => setDeletingPlotlineId(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#6E635B] hover:bg-[#EFECE6] transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDeletePlotline(deletingPlotline.id)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-[#C86D51] hover:bg-[#b05c42] text-white transition-colors cursor-pointer shadow-xs"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Matrix Event Detail Drawer Modal */}
      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          allScenes={allScenes}
          linkedScene={findScene(selectedEvent.sceneId)}
          onClose={() => setSelectedEvent(null)}
          onUpdate={(updated) => {
            setSelectedEvent(updated);
            onUpdateMatrixEvents(matrixEvents.map((m) => (m.id === updated.id ? updated : m)));
          }}
          onLinkScene={linkToScene}
          onUnlinkScene={unlinkScene}
          onDelete={handleDeleteEvent}
          onNavigateToScene={handleNavigateToScene}
        />
      )}

      {/* Modal de Distribución POV */}
      {isPovModalOpen && (
        <PovDistributionModal
          stats={povStats}
          acts={project.acts.map((a) => ({ id: a.id, title: a.title }))}
          selectedPovFilter={selectedPovFilter}
          onSelectPovFilter={(pov) => setSelectedPovFilter(pov)}
          onClose={() => setIsPovModalOpen(false)}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Modal de detalle de evento (edición + vínculo a escena)
// ---------------------------------------------------------------------------
interface EventDetailModalProps {
  event: MatrixEvent;
  allScenes: { id: string; title: string; chapterTitle: string; actTitle: string; chapterId: string; actId: string }[];
  linkedScene?: { id: string; title: string; chapterTitle: string; actTitle: string; chapterId: string; actId: string };
  onClose: () => void;
  onUpdate: (updated: MatrixEvent) => void;
  onLinkScene: (eventId: string, sceneId: string) => void;
  onUnlinkScene: (eventId: string) => void;
  onDelete: (eventId: string) => void;
  onNavigateToScene: (sceneId: string) => void;
}

const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  allScenes,
  linkedScene,
  onClose,
  onUpdate,
  onLinkScene,
  onUnlinkScene,
  onDelete,
  onNavigateToScene,
}) => {
  const { t, lang } = useTranslation();
  const [showScenePicker, setShowScenePicker] = useState(false);

  // Escenas que corresponden al capítulo de esta tarjeta
  const chapterScenes = useMemo(
    () => allScenes.filter((s) => s.chapterId === event.chapterId),
    [allScenes, event.chapterId]
  );
  // Escena de destino: la vinculada expresamente o la primera del capítulo
  const targetScene = linkedScene || chapterScenes[0];

  const handleGoToWritingStudio = (sceneId: string) => {
    // Si no estaba vinculada formalmente pero hay una escena destino, vincularla
    if (!event.sceneId && sceneId) {
      onLinkScene(event.id, sceneId);
      onUpdate({ ...event, sceneId });
    } else {
      onUpdate(event);
    }
    onClose();
    onNavigateToScene(sceneId);
  };

  return (
    <div className="fixed inset-0 bg-[#2C221E]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col gap-4 font-sans animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-[#E8E2D5] pb-3">
          <div className="flex items-center gap-2 font-serif font-bold text-[#2C221E] text-lg">
            <Edit3 className="w-4 h-4 text-[#C86D51]" /> {pickLocale(lang, { en: 'Event Card Details', es: 'Detalles de Tarjeta de Evento', fr: 'Détails de l’événement', it: 'Dettagli Scheda Evento', pt: 'Detalhes do Cartão de Evento' })}
          </div>
          <button
            onClick={onClose}
            className="text-[#9E9287] hover:text-[#2C221E] text-xs font-bold"
          >
            ✕ {t.close}
          </button>
        </div>

        <div className="flex flex-col gap-3 text-xs">
          <div>
            <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Event Title', es: 'Título del Evento', fr: 'Titre de l’événement', it: 'Titolo Evento', pt: 'Título do Evento' })}</label>
            <input
              type="text"
              value={event.title}
              onChange={(e) => onUpdate({ ...event, title: e.target.value })}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2.5 font-semibold text-[#2C221E] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'POV Character', es: 'Personaje POV', fr: 'Personnage POV', it: 'Personaggio POV', pt: 'Personagem POV' })}</label>
            <input
              type="text"
              value={event.povCharacter}
              onChange={(e) => onUpdate({ ...event, povCharacter: e.target.value })}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2.5 text-[#2C221E] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Status', es: 'Estado', fr: 'Statut', it: 'Stato', pt: 'Status' })}</label>
            <div className="flex gap-2">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => onUpdate({ ...event, status: s })}
                  className={`px-3 py-1.5 rounded-xl border font-medium transition-all cursor-pointer ${
                    event.status === s
                      ? 'bg-[#2C221E] text-white border-[#2C221E]'
                      : 'bg-[#FFFDFA] border-[#E0DACF] text-[#6E635B] hover:border-[#C86D51]'
                  }`}
                >
                  {STATUS_STYLES[s].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Narrative Summary', es: 'Resumen Narrativo', fr: 'Résumé narratif', it: 'Riassunto Narrativo', pt: 'Resumo Narrativo' })}</label>
            <textarea
              value={event.summary}
              onChange={(e) => onUpdate({ ...event, summary: e.target.value })}
              rows={4}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2.5 text-[#2C221E] focus:outline-hidden resize-none"
            ></textarea>
          </div>

          {/* Vínculo a escena del manuscrito */}
          <div className="border border-[#E8E2D5] rounded-2xl p-3 bg-[#F7F4EE]">
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-[#6E635B] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#2E6E8A]" /> {pickLocale(lang, { en: 'Linked Scene', es: 'Escena Vinculada', fr: 'Scène liée', it: 'Scena Collegata', pt: 'Cena Vinculada' })}
              </label>
              {linkedScene && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlinkScene(event.id);
                    const copy = { ...event };
                    delete copy.sceneId;
                    onUpdate(copy);
                  }}
                  className="text-[10px] text-[#C86D51] hover:text-[#2C221E] flex items-center gap-1 cursor-pointer transition-colors"
                  title={pickLocale(lang, { en: 'Unlink this scene from the card', es: 'Desvincular esta escena de la tarjeta', fr: 'Dissocier cette scène', it: 'Scollega questa scena', pt: 'Desvincular esta cena' })}
                >
                  <Unlink className="w-3 h-3" /> {pickLocale(lang, { en: 'Unlink', es: 'Desvincular', fr: 'Dissocier', it: 'Scollega', pt: 'Desvincular' })}
                </button>
              )}
            </div>

            {linkedScene ? (
              <div className="flex items-center justify-between gap-3 text-[11px] text-[#2C221E] bg-[#E4EEF4] border border-[#C5DCF0] rounded-xl p-2.5 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#2E6E8A] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-xs text-[#2C221E] truncate">{linkedScene.title}</span>
                    <span className="text-[10px] text-[#6E635B] truncate">
                      {linkedScene.actTitle} • {linkedScene.chapterTitle}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleGoToWritingStudio(linkedScene.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2E6E8A] hover:bg-[#235870] text-white rounded-lg font-semibold text-xs shadow-xs transition-all cursor-pointer hover:scale-102 active:scale-98 shrink-0"
                  title={pickLocale(lang, { en: 'Open this scene in Writing Studio', es: 'Abrir esta escena en el Writing Studio', fr: 'Ouvrir dans le Writing Studio', it: 'Apri in Writing Studio', pt: 'Abrir no Writing Studio' })}
                >
                  <span>{pickLocale(lang, { en: 'Go to Scene', es: 'Ir a Escena', fr: 'Aller à la scène', it: 'Vai alla scena', pt: 'Ir para Cena' })}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="relative">
                  <button
                    onClick={() => setShowScenePicker((v) => !v)}
                    className="w-full text-left bg-[#FFFDFA] border border-[#E0DACF] rounded-xl px-3 py-2 text-[11px] text-[#6E635B] hover:border-[#C86D51] transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <span>{pickLocale(lang, { en: 'Select a scene from the manuscript…', es: 'Selecciona una escena del manuscrito…', fr: 'Sélectionnez une scène…', it: 'Seleziona una scena…', pt: 'Selecione uma cena do manuscrito…' })}</span>
                    {showScenePicker ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {showScenePicker && (
                    <div className="absolute z-10 mt-1 w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl shadow-lg max-h-48 overflow-auto">
                      {allScenes.length === 0 && (
                        <div className="p-3 text-[11px] text-[#9E9287]">
                          {pickLocale(lang, { en: 'No scenes in the manuscript.', es: 'No hay escenas en el manuscrito.', fr: 'Aucune scène dans le manuscrit.', it: 'Nessuna scena nel manoscritto.', pt: 'Nenhuma cena no manuscrito.' })}
                        </div>
                      )}
                      {allScenes.map((sc) => (
                        <button
                          key={sc.id}
                          onClick={() => {
                            onLinkScene(event.id, sc.id);
                            setShowScenePicker(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F4EE] text-[11px] flex flex-col cursor-pointer"
                        >
                          <span className="font-semibold text-[#2C221E]">{sc.title}</span>
                          <span className="text-[10px] text-[#9E9287]">
                            {sc.actTitle} • {sc.chapterTitle}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Atajo si el capítulo ya cuenta con una escena */}
                {chapterScenes.length > 0 && (
                  <div className="p-2.5 bg-[#FDF3D8] border border-[#E0DACF] rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs">💡</span>
                      <div className="text-[10px] text-[#8A6A1C] truncate">
                        {pickLocale(lang, { en: 'Scene in this chapter:', es: 'Escena de este capítulo:', fr: 'Scène de ce chapitre :', it: 'Scena di questo capitolo:', pt: 'Cena deste capítulo:' })} <strong>{chapterScenes[0].title}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleGoToWritingStudio(chapterScenes[0].id)}
                      className="px-2.5 py-1 bg-[#8A6A1C] hover:bg-[#725716] text-white rounded-lg text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs transition-transform hover:scale-102"
                      title={pickLocale(lang, { en: 'Link to this scene and open in Writing Studio', es: 'Vincular a esta escena y abrir en el Writing Studio', fr: 'Lier et ouvrir dans le Writing Studio', it: 'Collega e apri in Writing Studio', pt: 'Vincular e abrir no Writing Studio' })}
                    >
                      <span>{pickLocale(lang, { en: 'Link & Go', es: 'Vincular e Ir', fr: 'Lier et ouvrir', it: 'Collega e vai', pt: 'Vincular e Ir' })}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-[#E8E2D5] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDelete(event.id)}
            className="text-[#C86D51] hover:text-[#2C221E] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> {t.delete}
          </button>

          <div className="flex items-center gap-2">
            {targetScene && (
              <button
                type="button"
                onClick={() => handleGoToWritingStudio(targetScene.id)}
                className="bg-[#E4EEF4] hover:bg-[#D5E7F2] text-[#2E6E8A] border border-[#B8D7E8] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs hover:scale-102 active:scale-98"
                title={pickLocale(lang, { en: `Open scene "${targetScene.title}" in Writing Studio`, es: `Abrir la escena "${targetScene.title}" en el Writing Studio`, fr: `Ouvrir la scène « ${targetScene.title} » dans le Writing Studio`, it: `Apri la scena "${targetScene.title}" in Writing Studio`, pt: `Abrir a cena "${targetScene.title}" no Writing Studio` })}
              >
                <FileText className="w-3.5 h-3.5 text-[#2E6E8A]" />
                <span>{pickLocale(lang, { en: 'Go to Writing Studio', es: 'Ir al Writing Studio', fr: 'Ouvrir Writing Studio', it: 'Vai a Writing Studio', pt: 'Ir para o Writing Studio' })}</span>
                <ExternalLink className="w-3 h-3 text-[#2E6E8A]" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="bg-[#2C221E] text-white px-5 py-2 rounded-xl text-xs font-medium hover:bg-[#C86D51] transition-colors cursor-pointer"
            >
              {pickLocale(lang, { en: 'Save & Close', es: 'Guardar y Cerrar', fr: 'Enregistrer et fermer', it: 'Salva e chiudi', pt: 'Salvar e Fechar' })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Modal de Distribución de Personajes POV
// ---------------------------------------------------------------------------
interface PovCharacterStat {
  name: string;
  count: number;
  percentage: number;
  actCounts: Record<string, number>;
}

interface PovDistributionModalProps {
  stats: {
    totalEvents: number;
    totalWithPov: number;
    unassignedCount: number;
    characterList: PovCharacterStat[];
  };
  acts: { id: string; title: string }[];
  selectedPovFilter: string | null;
  onSelectPovFilter: (pov: string | null) => void;
  onClose: () => void;
}

const PovDistributionModal: React.FC<PovDistributionModalProps> = ({
  stats,
  acts,
  selectedPovFilter,
  onSelectPovFilter,
  onClose,
}) => {
  const { t, lang } = useTranslation();
  return (
    <div className="fixed inset-0 bg-[#2C221E]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-2xl w-full flex flex-col gap-5 font-sans animate-in zoom-in-95 duration-150 max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8E2D5] pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E4EEF4] text-[#2E6E8A] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-[#2C221E] text-lg leading-tight">
                {pickLocale(lang, { en: 'POV Character Distribution', es: 'Distribución de Personajes POV', fr: 'Répartition des personnages POV', it: 'Distribuzione Personaggi POV', pt: 'Distribuição de Personagens POV' })}
              </h2>
              <p className="text-[11px] text-[#6E635B] mt-0.5">
                {pickLocale(lang, { en: 'Narrative voice share across acts and chapters', es: 'Cuota de voz narrativa y presencia en actos y capítulos', fr: 'Part de voix narrative dans les actes et chapitres', it: 'Quota di voce narrativa in atti e capitoli', pt: 'Presença narrativa em atos e capítulos' })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#9E9287] hover:text-[#2C221E] text-xs font-bold px-2 py-1 rounded-lg hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            ✕ {t.close}
          </button>
        </div>

        {/* Resumen Métrico (KPIs) */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 flex flex-col">
            <span className="text-[10px] uppercase font-bold text-[#6E635B] tracking-wider">
              {pickLocale(lang, { en: 'Total Events', es: 'Total Eventos', fr: 'Total événements', it: 'Totale Eventi', pt: 'Total de Eventos' })}
            </span>
            <span className="text-xl font-serif font-bold text-[#2C221E] mt-1">{stats.totalEvents}</span>
            <span className="text-[10px] text-[#9E9287]">
              {pickLocale(lang, { en: 'In timeline matrix', es: 'En la matriz del timeline', fr: 'Dans la matrice', it: 'Nella matrice timeline', pt: 'Na matriz da linha do tempo' })}
            </span>
          </div>
          <div className="bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 flex flex-col">
            <span className="text-[10px] uppercase font-bold text-[#3B5B38] tracking-wider">
              {pickLocale(lang, { en: 'POV Characters', es: 'Personajes POV', fr: 'Personnages POV', it: 'Personaggi POV', pt: 'Personagens POV' })}
            </span>
            <span className="text-xl font-serif font-bold text-[#3B5B38] mt-1">{stats.characterList.length}</span>
            <span className="text-[10px] text-[#9E9287]">
              {pickLocale(lang, { en: 'Active voices', es: 'Voces activas', fr: 'Voix actives', it: 'Voci attive', pt: 'Vozes ativas' })}
            </span>
          </div>
          <div className="bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 flex flex-col">
            <span className="text-[10px] uppercase font-bold text-[#8A6A1C] tracking-wider">
              {pickLocale(lang, { en: 'Unassigned', es: 'Sin Asignar', fr: 'Non assigné', it: 'Non assegnato', pt: 'Não atribuído' })}
            </span>
            <span className="text-xl font-serif font-bold text-[#8A6A1C] mt-1">{stats.unassignedCount}</span>
            <span className="text-[10px] text-[#9E9287]">
              {pickLocale(lang, { en: 'No POV specified', es: 'Sin POV especificado', fr: 'Aucun POV spécifié', it: 'Nessun POV specificato', pt: 'Sem POV especificado' })}
            </span>
          </div>
        </div>

        {/* Lista de distribución con barras de progreso */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-3">
          {stats.characterList.length === 0 ? (
            <div className="p-8 text-center bg-[#F7F4EE] border border-dashed border-[#E0DACF] rounded-2xl text-xs text-[#9E9287] flex flex-col items-center gap-2">
              <Users className="w-8 h-8 text-[#C8BFB2]" />
              <p className="font-medium text-[#6E635B]">
                {pickLocale(lang, { en: 'No POV characters defined in cards', es: 'No hay personajes POV definidos en las tarjetas', fr: 'Aucun personnage POV défini', it: 'Nessun personaggio POV definito', pt: 'Nenhum personagem POV definido' })}
              </p>
              <p className="text-[11px] max-w-sm">
                {pickLocale(lang, { en: 'Edit matrix cards and enter character names in the "POV Character" field to generate the breakdown.', es: 'Edita las tarjetas de la matriz e introduce el nombre de los personajes en el campo "POV Character" para generar el desglose gráfico.', fr: 'Modifiez les cartes et saisissez un personnage dans « POV Character ».', it: 'Modifica le schede e inserisci il nome in "POV Character".', pt: 'Edite os cartões e informe o nome em "POV Character".' })}
              </p>
            </div>
          ) : (
            stats.characterList.map((char, index) => {
              const color = POV_PALETTE[index % POV_PALETTE.length];
              const isSelected = selectedPovFilter?.toLowerCase().trim() === char.name.toLowerCase().trim();

              return (
                <div
                  key={char.name}
                  className={`bg-[#FFFDFA] border rounded-2xl p-3.5 transition-all flex flex-col gap-2.5 ${
                    isSelected
                      ? 'border-[#C86D51] ring-2 ring-[#C86D51]/20 shadow-xs'
                      : 'border-[#E8E2D5] hover:border-[#C86D51]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-serif font-bold text-xs shrink-0 shadow-2xs"
                        style={{ backgroundColor: color }}
                      >
                        {getInitials(char.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-serif font-bold text-sm text-[#2C221E] truncate">
                          {char.name}
                        </div>
                        <div className="text-[11px] text-[#6E635B]">
                          {char.count} {pickLocale(lang, { en: char.count === 1 ? 'event' : 'events', es: char.count === 1 ? 'evento' : 'eventos', fr: 'év.', it: 'ev.', pt: 'ev.' })} • <strong className="text-[#2C221E]">{char.percentage.toFixed(0)}%</strong> {pickLocale(lang, { en: 'of narrative', es: 'de la narrativa', fr: 'du récit', it: 'della narrativa', pt: 'da narrativa' })}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          onSelectPovFilter(null);
                        } else {
                          onSelectPovFilter(char.name);
                          onClose();
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? 'bg-[#C86D51] text-white shadow-xs'
                          : 'bg-[#F7F4EE] border border-[#E0DACF] text-[#6E635B] hover:text-[#2C221E] hover:border-[#C86D51]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{pickLocale(lang, { en: 'Active Filter', es: 'Filtro Activo', fr: 'Filtre actif', it: 'Filtro attivo', pt: 'Filtro ativo' })}</span>
                        </>
                      ) : (
                        <>
                          <Filter className="w-3.5 h-3.5" />
                          <span>{pickLocale(lang, { en: 'Highlight in Grid', es: 'Resaltar en Grid', fr: 'Surligner', it: 'Evidenzia', pt: 'Destacar' })}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Barra de progreso */}
                  <div className="w-full bg-[#EFECE6] h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(char.percentage, 4)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>

                  {/* Desglose por Actos */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[10px] font-medium text-[#9E9287]">
                      {pickLocale(lang, { en: 'Presence by act:', es: 'Presencia por actos:', fr: 'Présence par acte :', it: 'Presenza per atto:', pt: 'Presença por ato:' })}
                    </span>
                    {acts.map((act) => {
                      const countInAct = char.actCounts[act.title] || 0;
                      return (
                        <span
                          key={act.id}
                          className={`text-[10px] px-2 py-0.5 rounded-lg border font-medium ${
                            countInAct > 0
                              ? 'bg-[#EFECE6] text-[#2C221E] border-[#E0DACF]'
                              : 'bg-transparent text-[#B5ABA1] border-dashed border-[#E8E2D5]'
                          }`}
                        >
                          {act.title}: <strong>{countInAct}</strong>
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#E8E2D5] flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-[#9E9287]">
            💡 {pickLocale(lang, { en: 'Selecting "Highlight in Grid" dims other scenes so you can trace the character’s arc.', es: 'Al seleccionar "Resaltar en Grid", la matriz atenuará las demás escenas para que puedas seguir la trayectoria del personaje.', fr: 'Sélectionner « Surligner » atténue les autres scènes pour suivre le parcours du personnage.', it: 'Selezionando "Evidenzia", la matrice attenua le altre scene per seguire l’arco del personaggio.', pt: 'Ao selecionar "Destacar", a matriz atenua as demais cenas para acompanhar o arco do personagem.' })}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#2C221E] text-white px-5 py-2 rounded-xl text-xs font-medium hover:bg-[#C86D51] transition-colors cursor-pointer shrink-0"
          >
            {pickLocale(lang, { en: 'OK', es: 'Aceptar', fr: 'OK', it: 'OK', pt: 'OK' })}
          </button>
        </div>
      </div>
    </div>
  );
};