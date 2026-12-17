import React, { useState, useRef, useEffect } from 'react';
import { Project, ViewType } from '../../types';
import {
  Plus,
  BookOpen,
  Sparkles,
  TrendingUp,
  Layers,
  CheckCircle2,
  ArrowRight,
  UploadCloud,
  Zap,
  PenLine,
  BarChart3,
  Check,
  Edit3,
  Upload,
  X,
} from 'lucide-react';
import { ImportModal } from '../../imports/ImportModal';
import { useTranslation, pickLocale } from '../../i18n/translations';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import gsap from 'gsap';

interface ProjectsDashboardViewProps {
  projects: Project[];
  activeProjectId?: string;
  onActivateProject: (project: Project) => void;
  onSelectProject: (project: Project) => void;
  onSelectView: (view: ViewType) => void;
  onOpenCreateModal: () => void;
  onOpenAnalytics?: () => void;
}

export const ProjectsDashboardView: React.FC<ProjectsDashboardViewProps> = ({
  projects,
  activeProjectId,
  onActivateProject,
  onSelectProject,
  onSelectView,
  onOpenCreateModal,
  onOpenAnalytics,
}) => {
  const { t, lang } = useTranslation();
  const updateProjectInStore = useWorkspaceStore((s) => s.updateProject);
  const [filterTag, setFilterTag] = useState<string>('All');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [recentlyActivated, setRecentlyActivated] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUniverseTag, setEditUniverseTag] = useState('');
  const [editTargetWords, setEditTargetWords] = useState(60000);
  const [editCoverImage, setEditCoverImage] = useState('./images/cover.jpg');
  const editCoverInputRef = useRef<HTMLInputElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const openEditProject = (proj: Project) => {
    setEditingProject(proj);
    setEditTitle(proj.title);
    setEditUniverseTag(proj.universeTag);
    setEditTargetWords(proj.targetWords || 60000);
    setEditCoverImage(proj.coverImage || './images/cover.jpg');
  };

  const handleSaveProjectEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editTitle.trim()) return;
    void updateProjectInStore({
      ...editingProject,
      title: editTitle.trim(),
      universeTag: editUniverseTag.trim() || editingProject.universeTag,
      targetWords: Number(editTargetWords) || editingProject.targetWords,
      coverImage: editCoverImage.trim() || './images/cover.jpg',
      updatedAt: 'Just now',
    });
    setEditingProject(null);
  };

  const handleEditCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditCoverImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleActivate = (project: Project) => {
    onActivateProject(project);
    setRecentlyActivated(project.title);
    setTimeout(() => {
      setRecentlyActivated((prev) => (prev === project.title ? null : prev));
    }, 3500);
  };

  // Micro-interacción GSAP: entrada escalonada y suave de las tarjetas de proyecto
  useEffect(() => {
    if (!gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('[data-project-card]');
    if (cards.length === 0) return;

    // Animación de entrada limpia: fade + slide sutil con easing suave
    gsap.fromTo(
      cards,
      { opacity: 0, y: 18, scale: 0.985, filter: 'blur(2px)' },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.6,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'filter',
      }
    );
  }, [filterTag, projects.length]);

  // Micro-interacción GSAP: hover suave en las tarjetas (elevación + sombra)
  useEffect(() => {
    if (!gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('[data-project-card]');

    const onEnter = (e: Event) => {
      const el = e.currentTarget as HTMLElement;
      gsap.to(el, { y: -6, scale: 1.015, duration: 0.35, ease: 'power2.out' });
    };
    const onLeave = (e: Event) => {
      const el = e.currentTarget as HTMLElement;
      gsap.to(el, { y: 0, scale: 1, duration: 0.35, ease: 'power2.out' });
    };

    cards.forEach((card) => {
      card.addEventListener('mouseenter', onEnter);
      card.addEventListener('mouseleave', onLeave);
    });

    return () => {
      cards.forEach((card) => {
        card.removeEventListener('mouseenter', onEnter);
        card.removeEventListener('mouseleave', onLeave);
      });
    };
  }, [filterTag, projects.length]);

  const allTags = ['All', ...Array.from(new Set(projects.map((p) => p.universeTag)))];

  const filteredProjects = filterTag === 'All'
    ? projects
    : projects.filter((p) => p.universeTag === filterTag);

  const totalWordsSum = projects.reduce((acc, p) => acc + p.totalWords, 0);
  const totalTargetSum = projects.reduce((acc, p) => acc + p.targetWords, 0);
  const overallProgress = totalTargetSum > 0 ? Math.round((totalWordsSum / totalTargetSum) * 100) : 0;

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] p-6 md:p-10 max-w-7xl mx-auto flex flex-col gap-8 font-sans">
      {/* Header & Quick Telemetry Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E0DACF] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C86D51] uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" /> {t.multiUniverseEngine}
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#2C221E] tracking-tight">
            {t.projectsTab || 'Universos y Proyectos'}
          </h1>
          <p className="text-sm text-[#6E635B] mt-1">
            {t.dashboardSubtitle}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-3 self-start md:self-auto">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="bg-[#FFFDFA] hover:bg-[#F7F4EE] border border-[#E0DACF] hover:border-[#C86D51] text-[#2C221E] rounded-2xl px-4 py-2.5 shadow-2xs hover:shadow-xs transition-all font-medium text-sm flex items-center gap-2 cursor-pointer"
            title={pickLocale(lang, { en: 'Import manuscript from Markdown (.md) or Word (.docx)', es: 'Importar manuscrito desde Markdown (.md) o Word (.docx)', fr: 'Importer un manuscrit depuis Markdown (.md) ou Word (.docx)', it: 'Importa manoscritto da Markdown (.md) o Word (.docx)', pt: 'Importar manuscrito de Markdown (.md) ou Word (.docx)' })}
          >
            <UploadCloud className="w-4 h-4 text-[#C86D51]" />
            <span>{t.importManuscriptBtn}</span>
          </button>

          <button
            onClick={onOpenCreateModal}
            className="bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-2xl px-5 py-2.5 shadow-sm hover:shadow-md transition-all font-medium text-sm flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.createUniverseBtn}</span>
          </button>
        </div>
      </div>

      {/* Telemetry Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FDF3D8] text-[#8A6A1C] flex items-center justify-center font-bold text-xl">
            📚
          </div>
          <div>
            <div className="text-xs text-[#6E635B] font-medium">{t.availableUniversesKpi}</div>
            <div className="text-xl font-bold font-serif text-[#2C221E]">{projects.length} {t.projects}</div>
          </div>
        </div>

        <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E2EADF] text-[#3B5B38] flex items-center justify-center font-bold text-xl">
            ✍️
          </div>
          <div>
            <div className="text-xs text-[#6E635B] font-medium">{t.totalManuscriptWordsKpi}</div>
            <div className="text-xl font-bold font-serif text-[#2C221E]">{totalWordsSum.toLocaleString()}</div>
          </div>
        </div>

        <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-bold text-xl">
            📈
          </div>
          <div>
            <div className="text-xs text-[#6E635B] font-medium">{t.overallProgressKpi}</div>
            <div className="text-xl font-bold font-serif text-[#2C221E]">{overallProgress}% {t.targetGoalSuffix}</div>
          </div>
        </div>

        <div className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F5EBE6] text-[#C86D51] flex items-center justify-center font-bold text-xl">
            ☕
          </div>
          <div>
            <div className="text-xs text-[#6E635B] font-medium">{t.creativeEnvironmentKpi}</div>
            <div className="text-sm font-bold font-serif text-[#2C221E]">Local-First Studio</div>
          </div>
        </div>
      </div>

      {/* Filter Tag Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-[#6E635B] font-medium flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-[#C86D51]" /> {t.filterBySaga}
        </span>
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setFilterTag(tag)}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer font-medium ${filterTag === tag
                ? 'bg-[#2C221E] text-white shadow-2xs'
                : 'bg-[#EFECE6] text-[#6E635B] hover:bg-[#E0DACF] hover:text-[#2C221E]'
              }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Workspace Grid */}
      <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredProjects.map((project) => {
          const target = project.targetWords || 1;
          const pct = Math.round((project.totalWords / target) * 100);
          const isActive = project.id === activeProjectId;
          const resolvedCover = project.coverImage || './images/cover.jpg';

          return (
            <div
              key={project.id}
              data-project-card
              onClick={() => {
                if (!isActive) handleActivate(project);
              }}
              className={`bg-[#FFFDFA] rounded-3xl p-6 shadow-sm transition-all duration-300 flex flex-col justify-between min-h-88 relative overflow-hidden group will-change-transform ${isActive
                  ? 'border-2 border-[#C86D51] ring-4 ring-[#C86D51]/15 shadow-md'
                  : 'border border-[#E8E2D5] hover:border-[#C86D51]/60 hover:shadow-lg cursor-pointer'
                }`}
            >
              {/* Background cover watermark */}
              <div
                className="absolute inset-0 opacity-5 group-hover:opacity-10 transition-opacity bg-cover bg-center pointer-events-none"
                style={{ backgroundImage: `url(${resolvedCover})` }}
              ></div>

              {/* Top Half */}
              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-12 h-16 rounded-xl overflow-hidden border border-[#E8E2D5] shadow-xs flex-shrink-0 bg-[#EFECE6]">
                    <img src={resolvedCover} alt={project.title} className="w-full h-full object-cover" />
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditProject(project);
                        }}
                        title={pickLocale(lang, { en: 'Edit Universe (Title & Cover)', es: 'Editar Universo (Título y Portada)', fr: 'Modifier l’univers', it: 'Modifica Universo', pt: 'Editar Universo' })}
                        className="p-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer shadow-2xs"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>

                      {/* Active Universe Badge */}
                      {isActive ? (
                        <span className="bg-[#E2EADF] text-[#3B5B38] text-[10px] font-bold px-2.5 py-1 rounded-full border border-[#C5D8BF] flex items-center gap-1.5 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                          {t.activeUniverse || 'Universo Activo'}
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleActivate(project);
                          }}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--accent-primary)] hover:text-white hover:border-[var(--accent-primary)] text-[var(--text-secondary)] transition-all cursor-pointer flex items-center gap-1 shadow-2xs group/pill"
                          title={pickLocale(lang, { en: 'Activate universe', es: 'Activar universo', fr: 'Activer l’univers', it: 'Attiva universo', pt: 'Ativar universo' })}
                        >
                          <Zap className="w-3 h-3 text-[var(--accent-primary)] group-hover/pill:text-white" />
                          <span>{t.activateUniverse || 'Activar'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="bg-[#EFECE6] text-[#2C221E] text-[10px] font-semibold px-2 py-0.5 rounded-full border border-[#E0DACF]">
                        [ {project.universeTag} ]
                      </span>

                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${project.statusColor === 'green'
                          ? 'bg-[#E2EADF] text-[#3B5B38]'
                          : project.statusColor === 'yellow'
                            ? 'bg-[#FDF3D8] text-[#8A6A1C]'
                            : 'bg-[#E8E1F0] text-[#5A4570]'
                        }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {project.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className={`text-xl font-serif font-bold transition-colors leading-snug ${isActive ? 'text-[#C86D51]' : 'text-[#2C221E] group-hover:text-[#C86D51]'
                    }`}>
                    {project.title}
                  </h3>
                  <div className="text-xs text-[#6E635B] mt-1 flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#C86D51]" />
                    <span>{project.totalWords.toLocaleString()} {t.words}</span>
                    <span>•</span>
                    <span>{project.chapterCount} {t.chapters}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Half */}
              <div className="relative z-10 flex flex-col gap-3 pt-4 border-t border-[#E8E2D5]">
                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-[11px] font-medium mb-1 text-[#6E635B]">
                    <span>{t.progress} ({project.totalWords.toLocaleString()} / {project.targetWords.toLocaleString()})</span>
                    <span className="font-mono font-bold text-[#2C221E]">{pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#EFECE6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C86D51] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                {isActive ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-[#E2EADF] text-[#3B5B38] border border-[#C5D8BF] rounded-xl text-xs py-2.5 px-3 font-semibold flex items-center justify-center gap-1.5 shadow-2xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{t.activeUniverse || 'Universo Activo'}</span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProject(project);
                        onSelectView('writing');
                      }}
                      className="bg-[var(--accent-primary)] hover:opacity-90 text-[var(--accent-foreground)] rounded-xl text-xs py-2.5 px-3.5 font-medium flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      title={t.openWritingStudio || 'Abrir Writing Studio'}
                    >
                      <span>{t.write || 'Escribir'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActivate(project);
                      }}
                      className="flex-1 bg-[var(--bg-surface-elevated)] hover:bg-[var(--accent-primary)] hover:text-white text-[var(--text-primary)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] rounded-xl text-xs py-2.5 px-4 font-semibold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] outline-hidden group/act"
                    >
                      <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)] group-hover/act:text-white transition-colors" aria-hidden="true" />
                      <span>{t.activateUniverse || 'Activar Universo'}</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActivate(project);
                        onSelectProject(project);
                        onSelectView('writing');
                      }}
                      aria-label={pickLocale(lang, { en: 'Activate and open in Writing Studio', es: 'Activar y abrir en Writing Studio', fr: 'Activer et ouvrir dans le Writing Studio', it: 'Attiva e apri in Writing Studio', pt: 'Ativar e abrir no Writing Studio' })}
                      className="bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-xl text-xs py-2.5 px-3 font-medium flex items-center justify-center gap-1 shadow-2xs transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] outline-hidden"
                      title={pickLocale(lang, { en: 'Activate and open in Writing Studio', es: 'Activar y abrir en Writing Studio', fr: 'Activer et ouvrir dans le Writing Studio', it: 'Attiva e apri in Writing Studio', pt: 'Ativar e abrir no Writing Studio' })}
                    >
                      <PenLine className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Add New Universe Card Slot */}
        <button
          onClick={onOpenCreateModal}
          className="bg-[#FFFDFA]/60 border-2 border-dashed border-[#E0DACF] hover:border-[#C86D51] rounded-3xl p-6 min-h-88 flex flex-col items-center justify-center gap-3 text-[#6E635B] hover:text-[#C86D51] hover:bg-[#FDF3D8]/30 transition-all cursor-pointer group"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] group-hover:bg-[#FDF3D8] flex items-center justify-center transition-colors">
            <Plus className="w-6 h-6 text-[#C86D51]" />
          </div>
          <div className="font-serif font-bold text-lg text-[#2C221E] group-hover:text-[#C86D51]">
            {t.createNewUniverseCardTitle}
          </div>
          <p className="text-xs text-[#9E9287] max-w-xs text-center">
            {t.createNewUniverseCardDesc}
          </p>
        </button>
      </div>

      {/* Floating Activation Toast */}
      {recentlyActivated && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2C221E] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-[#443731] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
            <Check className="w-4 h-4" />
          </div>
          <div className="text-xs">
            <div className="font-semibold text-white">
              {t.universeActivated || 'Universo activado con éxito'}
            </div>
            <div className="text-[#BDB3A7] truncate max-w-xs">
              {recentlyActivated} {t.activeUniverseToastDesc}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Importación de Manuscrito */}
      <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />

      {/* Modal de Edición de Universo (Título y Portada) */}
      {editingProject && (
        <div
          className="fixed inset-0 bg-[#2C221E]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={() => setEditingProject(null)}
        >
          <div
            className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-md w-full flex flex-col gap-5 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E8E2D5] pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-[#F5EBE6] rounded-xl text-[#C86D51]">
                  <Edit3 className="w-4 h-4" />
                </div>
                <h2 className="font-serif font-bold text-lg text-[#2C221E]">
                  {pickLocale(lang, { en: 'Edit Universe', es: 'Editar Universo', fr: 'Modifier l’univers', it: 'Modifica Universo', pt: 'Editar Universo' })}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="p-1 rounded-xl text-[#6E635B] hover:bg-[#EFECE6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProjectEdit} className="flex flex-col gap-4 text-xs">
              <div>
                <label className="font-bold text-[#6E635B] mb-1 block">
                  {pickLocale(lang, { en: 'Universe Title', es: 'Título del Universo', fr: 'Titre de l’univers', it: 'Titolo Universo', pt: 'Título do Universo' })}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 font-serif font-bold text-sm text-[#2C221E] focus:outline-hidden focus:border-[#C86D51]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">
                    {pickLocale(lang, { en: 'Genre / Tag', es: 'Género / Etiqueta', fr: 'Genre / Tag', it: 'Genere / Tag', pt: 'Gênero / Tag' })}
                  </label>
                  <input
                    type="text"
                    value={editUniverseTag}
                    onChange={(e) => setEditUniverseTag(e.target.value)}
                    className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">
                    {pickLocale(lang, { en: 'Target Words', es: 'Meta de Palabras', fr: 'Objectif de mots', it: 'Obiettivo parole', pt: 'Meta de palavras' })}
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    value={editTargetWords}
                    onChange={(e) => setEditTargetWords(Number(e.target.value))}
                    className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#6E635B] mb-1 block">
                  {pickLocale(lang, { en: 'Cover Image', es: 'Imagen de Portada', fr: 'Image de couverture', it: 'Immagine di copertina', pt: 'Imagem de Capa' })}
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-20 rounded-xl overflow-hidden border border-[#E0DACF] bg-[#EFECE6] shrink-0">
                    <img
                      src={editCoverImage || './images/cover.jpg'}
                      alt={editTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <input
                      type="text"
                      value={editCoverImage}
                      onChange={(e) => setEditCoverImage(e.target.value)}
                      placeholder="./images/cover.jpg"
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2 text-[#2C221E] focus:outline-hidden"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        ref={editCoverInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleEditCoverFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => editCoverInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-[#EFECE6] hover:bg-[#E0DACF] text-[#2C221E] font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#C86D51]" />
                        <span>{pickLocale(lang, { en: 'Upload File', es: 'Subir Archivo', fr: 'Importer', it: 'Carica file', pt: 'Enviar arquivo' })}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditCoverImage('./images/cover.jpg')}
                        className="px-3 py-1.5 rounded-xl border border-[#E0DACF] text-[#6E635B] hover:text-[#2C221E] cursor-pointer"
                      >
                        Default
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E2D5]">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-4 py-2 rounded-xl text-[#6E635B] hover:bg-[#EFECE6] font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="bg-[#C86D51] hover:bg-[#b55b3f] text-white px-5 py-2 rounded-xl font-medium shadow-xs cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};