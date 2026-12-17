import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  GitBranch,
  Layers,
  ListTodo,
  MapPin,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import type { Entity, GoalCategory, Project, ProjectGoal } from '../../types';
import { computeRealProjectStats } from '../../services/telemetryService';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useTranslation, pickLocale } from '../../i18n/translations';
import { toast } from '../../stores/useToast';

interface ProjectGoalsViewProps {
  project: Project;
  entities: Entity[];
}

const DAILY_PACE_KEY = 'isekaiser.dailyPaceGoal';

const MANUSCRIPT_PRESETS = [
  { key: 'novella', words: 30000 },
  { key: 'standard', words: 80000 },
  { key: 'epic', words: 120000 },
  { key: 'saga', words: 200000 },
] as const;

const DAILY_PACE_OPTIONS = [300, 500, 1000, 1500, 2000];

export const ProjectGoalsView: React.FC<ProjectGoalsViewProps> = ({ project, entities }) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();

  const relationships = useWorkspaceStore((s) => s.relationships);
  const plotlines = useWorkspaceStore((s) => s.plotlines);
  const matrixEvents = useWorkspaceStore((s) => s.matrixEvents);

  // Meta del Manuscrito
  const [targetWordsInput, setTargetWordsInput] = useState<number>(project.targetWords || 80000);
  const [isEditingTarget, setIsEditingTarget] = useState(false);

  // Planificador de Ritmo Diario
  const [dailyPaceGoal, setDailyPaceGoal] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(DAILY_PACE_KEY));
      return saved > 0 ? saved : 500;
    } catch {
      return 500;
    }
  });

  useEffect(() => {
    setTargetWordsInput(project.targetWords || 80000);
  }, [project.id, project.targetWords]);

  const handleSaveTarget = (nextValue?: number) => {
    const val = nextValue ?? targetWordsInput;
    if (val > 0) {
      useWorkspaceStore.getState().updateProject({
        ...project,
        targetWords: val,
      });
      setTargetWordsInput(val);
      setIsEditingTarget(false);
      toast.success(`Meta del manuscrito fijada en ${val.toLocaleString()} palabras`, 'Meta Actualizada');
    }
  };

  const handleChangeDailyPace = (pace: number) => {
    setDailyPaceGoal(pace);
    try {
      localStorage.setItem(DAILY_PACE_KEY, String(pace));
    } catch {
      // ignorar
    }
  };

  // Estadísticas reales para Meta del Manuscrito y Salud del Worldbuilding
  const realStats = useMemo(() => computeRealProjectStats(project), [project]);
  const targetWords = project.targetWords || 80000;
  const manuscriptProgressPercent = Math.min(100, Math.round((realStats.totalWords / targetWords) * 100));
  const remainingWords = Math.max(0, targetWords - realStats.totalWords);
  const estimatedDaysRemaining = dailyPaceGoal > 0 ? Math.ceil(remainingWords / dailyPaceGoal) : 0;
  const projectedDateStr = useMemo(() => {
    if (remainingWords === 0) {
      return pickLocale(lang, { en: 'Goal reached!', es: '¡Meta alcanzada!', fr: 'Objectif atteint !', it: 'Obiettivo raggiunto!', pt: 'Meta alcançada!' });
    }
    const targetDate = new Date(Date.now() + estimatedDaysRemaining * 86400000);
    return targetDate.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  }, [remainingWords, estimatedDaysRemaining, lang]);

  // Salud del Worldbuilding (Checklist Automático del Universo)
  const worldbuildingHealth = useMemo(() => {
    const scopedEntities = entities.filter((e) => !e.projectId || e.projectId === project.id);
    const characters = scopedEntities.filter((e) => e.type === 'character');
    const arakiComplete = characters.filter(
      (c) => Boolean(c.biometrics?.origin || c.biometrics?.age || c.psychology?.coreDrive || c.standAbility)
    ).length;

    const placesAndFactions = scopedEntities.filter((e) => e.type === 'location' || e.type === 'faction');
    const magicAndArtifacts = scopedEntities.filter((e) => e.type === 'magic_system' || e.type === 'artifact');
    const scopedRels = relationships.filter((r) => !r.projectId || r.projectId === project.id);
    const scopedPlots = plotlines.filter((p) => !p.projectId || p.projectId === project.id);
    const scopedEvents = matrixEvents.filter((ev) => !ev.projectId || ev.projectId === project.id);

    return [
      {
        id: 'characters',
        title: pickLocale(lang, { en: 'Characters & Profiles', es: 'Personajes & Fichas Araki', fr: 'Personnages & Fiches', it: 'Personaggi e Schede', pt: 'Personagens & Fichas' }),
        metric: pickLocale(lang, {
          en: `${characters.length} characters (${arakiComplete} profiled)`,
          es: `${characters.length} personajes (${arakiComplete} con ficha)`,
          fr: `${characters.length} personnages (${arakiComplete} détaillés)`,
          it: `${characters.length} personaggi (${arakiComplete} con scheda)`,
          pt: `${characters.length} personagens (${arakiComplete} com ficha)`,
        }),
        ready: characters.length > 0 && arakiComplete > 0,
        icon: Users,
        actionLabel: pickLocale(lang, { en: 'Go to Codex', es: 'Ir al Codex', fr: 'Aller au Codex', it: 'Vai al Codex', pt: 'Ir ao Codex' }),
        onClick: () => navigate('/codex'),
      },
      {
        id: 'places',
        title: pickLocale(lang, { en: 'Locations & Factions', es: 'Lugares & Facciones', fr: 'Lieux & Factions', it: 'Luoghi e Fazioni', pt: 'Locais & Facções' }),
        metric: pickLocale(lang, {
          en: `${placesAndFactions.length} recorded`,
          es: `${placesAndFactions.length} registrados`,
          fr: `${placesAndFactions.length} enregistrés`,
          it: `${placesAndFactions.length} registrati`,
          pt: `${placesAndFactions.length} registrados`,
        }),
        ready: placesAndFactions.length > 0,
        icon: MapPin,
        actionLabel: pickLocale(lang, { en: 'Go to Codex', es: 'Ir al Codex', fr: 'Aller au Codex', it: 'Vai al Codex', pt: 'Ir ao Codex' }),
        onClick: () => navigate('/codex'),
      },
      {
        id: 'magic',
        title: pickLocale(lang, { en: 'Magic Systems & Artifacts', es: 'Sistemas de Magia & Artefactos', fr: 'Magie & Artefacts', it: 'Magia e Artefatti', pt: 'Magia & Artefatos' }),
        metric: pickLocale(lang, {
          en: `${magicAndArtifacts.length} defined`,
          es: `${magicAndArtifacts.length} definidos`,
          fr: `${magicAndArtifacts.length} définis`,
          it: `${magicAndArtifacts.length} definiti`,
          pt: `${magicAndArtifacts.length} definidos`,
        }),
        ready: magicAndArtifacts.length > 0,
        icon: Sparkles,
        actionLabel: pickLocale(lang, { en: 'Go to Codex', es: 'Ir al Codex', fr: 'Aller au Codex', it: 'Vai al Codex', pt: 'Ir ao Codex' }),
        onClick: () => navigate('/codex'),
      },
      {
        id: 'relations',
        title: pickLocale(lang, { en: 'Relationship Network', es: 'Red de Relaciones', fr: 'Réseau de Relations', it: 'Rete di Relazioni', pt: 'Rede de Relações' }),
        metric: pickLocale(lang, {
          en: `${scopedRels.length} narrative links`,
          es: `${scopedRels.length} vínculos narrativos`,
          fr: `${scopedRels.length} liens narratifs`,
          it: `${scopedRels.length} legami narrativi`,
          pt: `${scopedRels.length} vínculos narrativos`,
        }),
        ready: scopedRels.length > 0,
        icon: GitBranch,
        actionLabel: pickLocale(lang, { en: 'Open Graph', es: 'Abrir Grafo', fr: 'Ouvrir le Graphe', it: 'Apri Grafo', pt: 'Abrir Grafo' }),
        onClick: () => navigate('/graph'),
      },
      {
        id: 'timeline',
        title: pickLocale(lang, { en: 'Plotlines & Matrix Timeline', es: 'Tramas & Matrix Timeline', fr: 'Intrigues & Chronologie', it: 'Trame e Matrix Timeline', pt: 'Tramas & Linha do Tempo' }),
        metric: pickLocale(lang, {
          en: `${scopedPlots.length} plotlines • ${scopedEvents.length} events`,
          es: `${scopedPlots.length} tramas • ${scopedEvents.length} eventos`,
          fr: `${scopedPlots.length} intrigues • ${scopedEvents.length} événements`,
          it: `${scopedPlots.length} trame • ${scopedEvents.length} eventi`,
          pt: `${scopedPlots.length} tramas • ${scopedEvents.length} eventos`,
        }),
        ready: scopedPlots.length > 0 && scopedEvents.length > 0,
        icon: Layers,
        actionLabel: pickLocale(lang, { en: 'Open Timeline', es: 'Abrir Timeline', fr: 'Ouvrir Timeline', it: 'Apri Timeline', pt: 'Abrir Timeline' }),
        onClick: () => navigate(`/timeline/${project.id}`),
      },
      {
        id: 'scenes',
        title: pickLocale(lang, { en: 'Finalized Scenes', es: 'Escenas Finalizadas', fr: 'Scènes finalisées', it: 'Scene finalizzate', pt: 'Cenas Finalizadas' }),
        metric: pickLocale(lang, {
          en: `${realStats.finalCount} of ${realStats.scenesCount} scenes marked Final`,
          es: `${realStats.finalCount} de ${realStats.scenesCount} escenas en Final`,
          fr: `${realStats.finalCount} sur ${realStats.scenesCount} scènes finales`,
          it: `${realStats.finalCount} di ${realStats.scenesCount} scene finali`,
          pt: `${realStats.finalCount} de ${realStats.scenesCount} cenas finais`,
        }),
        ready: realStats.scenesCount > 0 && realStats.finalCount === realStats.scenesCount,
        icon: BookOpen,
        actionLabel: pickLocale(lang, { en: 'Write', es: 'Escribir', fr: 'Écrire', it: 'Scrivi', pt: 'Escrever' }),
        onClick: () => navigate(`/writing/${project.id}`),
      },
    ];
  }, [entities, relationships, plotlines, matrixEvents, project.id, realStats.finalCount, realStats.scenesCount, navigate, lang]);

  const readyWorldCount = worldbuildingHealth.filter((w) => w.ready).length;

  // Checklist de Metas del Proyecto
  const [goalsFilter, setGoalsFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [goalsCategoryFilter, setGoalsCategoryFilter] = useState<string>('all');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<GoalCategory>('writing');
  const [newGoalDueDate, setNewGoalDueDate] = useState('');
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  const currentGoals = useMemo<ProjectGoal[]>(() => project.goals || [], [project.goals]);
  const completedGoalsCount = useMemo(() => currentGoals.filter((g) => g.completed).length, [currentGoals]);
  const goalsProgressPercent =
    currentGoals.length > 0 ? Math.round((completedGoalsCount / currentGoals.length) * 100) : 0;

  const filteredGoals = useMemo(() => {
    return currentGoals.filter((g) => {
      if (goalsFilter === 'pending' && g.completed) return false;
      if (goalsFilter === 'completed' && !g.completed) return false;
      if (goalsCategoryFilter !== 'all' && g.category !== goalsCategoryFilter) return false;
      return true;
    });
  }, [currentGoals, goalsFilter, goalsCategoryFilter]);

  const handleToggleGoal = (goalId: string) => {
    const nextGoals = currentGoals.map((g) => {
      if (g.id === goalId) {
        const nextCompleted = !g.completed;
        if (nextCompleted) {
          toast.success(`Meta completada: "${g.title}"`, '¡Objetivo Logrado!');
        }
        return { ...g, completed: nextCompleted };
      }
      return g;
    });
    useWorkspaceStore.getState().updateProject({ ...project, goals: nextGoals });
  };

  const handleAddGoal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const newGoal: ProjectGoal = {
      id: `goal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: newGoalTitle.trim(),
      category: newGoalCategory,
      completed: false,
      dueDate: newGoalDueDate || undefined,
      createdAt: new Date().toISOString(),
    };
    useWorkspaceStore.getState().updateProject({
      ...project,
      goals: [...currentGoals, newGoal],
    });
    setNewGoalTitle('');
    setNewGoalDueDate('');
    setIsAddingGoal(false);
    toast.success(`Meta registrada: "${newGoal.title}"`, 'Checklist Actualizado');
  };

  const handleDeleteGoal = (goalId: string) => {
    const goalToDelete = currentGoals.find((g) => g.id === goalId);
    useWorkspaceStore.getState().updateProject({
      ...project,
      goals: currentGoals.filter((g) => g.id !== goalId),
    });
    toast.info('Meta eliminada', goalToDelete?.title);
  };

  const handleLoadSuggestedGoals = () => {
    const presets: Omit<ProjectGoal, 'id' | 'createdAt'>[] = [
      { title: pickLocale(lang, { en: 'Define rules for your world’s magic or technology system', es: 'Definir reglas del sistema de magia o tecnología del mundo', fr: 'Définir les règles du système de magie ou de technologie', it: 'Definire le regole del sistema magico o tecnologico', pt: 'Definir regras do sistema de magia ou tecnologia do mundo' }), category: 'lore', completed: false },
      { title: pickLocale(lang, { en: 'Complete protagonist profiles and character arcs in Codex', es: 'Completar fichas Araki y arcos de los protagonistas en Codex', fr: 'Compléter les fiches et arcs des protagonistes dans le Codex', it: 'Completare schede e archi dei protagonisti nel Codex', pt: 'Completar fichas e arcos dos protagonistas no Codex' }), category: 'characters', completed: false },
      { title: pickLocale(lang, { en: 'Map out character relationships and factions in the Graph', es: 'Trazar el mapa de relaciones y facciones en el Grafo', fr: 'Cartographier les relations et factions dans le Graphe', it: 'Tracciare la mappa di relazioni e fazioni nel Grafo', pt: 'Mapear relações e facções no Grafo' }), category: 'lore', completed: false },
      { title: pickLocale(lang, { en: 'Finish the first draft of Act I', es: 'Concluir el primer borrador del Acto I', fr: 'Terminer le premier jet de l’Acte I', it: 'Completare la prima bozza dell’Atto I', pt: 'Concluir o primeiro rascunho do Ato I' }), category: 'writing', completed: false },
      { title: pickLocale(lang, { en: 'Review event continuity in Matrix Timeline', es: 'Revisar continuidad de eventos en Matrix Timeline', fr: 'Vérifier la continuité des événements dans la Chronologie', it: 'Verificare la continuità degli eventi in Matrix Timeline', pt: 'Revisar continuidade de eventos na Matrix Timeline' }), category: 'revision', completed: false },
      { title: pickLocale(lang, { en: 'Reach 50% of the total manuscript word goal', es: 'Alcanzar el 50% de la meta total de palabras', fr: 'Atteindre 50 % de l’objectif total de mots', it: 'Raggiungere il 50% dell’obiettivo totale di parole', pt: 'Atingir 50% da meta total de palavras' }), category: 'milestone', completed: false },
    ];
    const newGoals: ProjectGoal[] = presets.map((p, idx) => ({
      ...p,
      id: `goal-${Date.now()}-${idx}`,
      createdAt: new Date().toISOString(),
    }));
    useWorkspaceStore.getState().updateProject({
      ...project,
      goals: [...currentGoals, ...newGoals],
    });
    toast.success(
      pickLocale(lang, { en: 'Suggested goals added to your project', es: 'Metas sugeridas cargadas en tu proyecto', fr: 'Objectifs suggérés ajoutés', it: 'Obiettivi suggeriti caricati', pt: 'Metas sugeridas carregadas' }),
      pickLocale(lang, { en: 'Checklist Updated', es: 'Checklist Actualizado', fr: 'Liste mise à jour', it: 'Checklist aggiornata', pt: 'Checklist Atualizado' })
    );
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="w-full max-w-7xl mx-auto p-6 md:p-10 flex flex-col gap-8 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-default pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-accent font-semibold uppercase tracking-wider mb-1">
            <Compass className="w-3.5 h-3.5" />
            <span>{pickLocale(lang, { en: 'Universe Planning & Milestones', es: 'Planificación de Universo y Objetivos', fr: 'Planification & Objectifs', it: 'Pianificazione e Obiettivi', pt: 'Planejamento e Objetivos' })}</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-ink-primary tracking-tight flex items-center gap-2 flex-wrap">
            <span>{pickLocale(lang, { en: 'Goals & Roadmap for', es: 'Metas y Hoja de Ruta de', fr: 'Objectifs & Feuille de route pour', it: 'Obiettivi e Roadmap di', pt: 'Metas e Roteiro de' })}</span>
            <span className="italic text-accent">&quot;{project.title}&quot;</span>
          </h1>
          <p className="text-xs text-ink-secondary mt-1 max-w-2xl">
            {pickLocale(lang, { en: 'Manage your manuscript word target, project daily pace, audit worldbuilding health, and organize milestone checklists.', es: 'Gestiona la meta total de palabras de tu manuscrito, proyecta tu ritmo diario, audita la salud de tu worldbuilding y organiza tu checklist de hitos.', fr: 'Gérez votre objectif de mots et votre feuille de route.', it: 'Gestisci l’obiettivo parole e la roadmap del progetto.', pt: 'Gerencie a meta de palavras e o checklist do projeto.' })}
          </p>
        </div>

        <div className="bg-surface border border-border-default rounded-2xl px-4 py-2.5 flex items-center gap-3 self-start md:self-auto shadow-2xs">
          <Award className="w-5 h-5 text-accent shrink-0" />
          <div className="text-xs">
            <div className="text-[10px] uppercase font-bold text-ink-tertiary tracking-wider">
              {pickLocale(lang, { en: 'Overall Goal Progress', es: 'Avance Global de Metas', fr: 'Progression globale', it: 'Avanzamento Globale', pt: 'Progresso Global' })}
            </div>
            <div className="font-bold text-ink-primary">
              {completedGoalsCount}/{currentGoals.length} {pickLocale(lang, { en: 'goals', es: 'objetivos', fr: 'objectifs', it: 'obiettivi', pt: 'metas' })} ({goalsProgressPercent}%)
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Meta del Manuscrito + Planificador de Ritmo Diario */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card A: Meta del Manuscrito */}
        <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-accent-subtle text-accent flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-base text-ink-primary">{t.targetGoal}</h2>
                <p className="text-xs text-ink-secondary">
                  {realStats.totalWords.toLocaleString()} / {targetWords.toLocaleString()} {t.targetWordsLabel}
                </p>
              </div>
            </div>

            {isEditingTarget ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={targetWordsInput}
                  onChange={(e) => setTargetWordsInput(Number(e.target.value))}
                  className="w-28 bg-app border border-border-default rounded-xl px-2.5 py-1.5 text-xs font-bold text-ink-primary focus:outline-hidden focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => handleSaveTarget()}
                  className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTarget(true)}
                className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-default hover:border-accent text-xs font-semibold text-ink-primary transition-colors cursor-pointer"
              >
                {t.edit}
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-ink-secondary">
              <span>{manuscriptProgressPercent}% {pickLocale(lang, { en: 'completed', es: 'completado', fr: 'terminé', it: 'completato', pt: 'concluído' })}</span>
              <span>
                {remainingWords === 0
                  ? pickLocale(lang, { en: 'Goal reached!', es: '¡Objetivo cumplido!', fr: 'Objectif atteint !', it: 'Obiettivo raggiunto!', pt: 'Objetivo cumprido!' })
                  : pickLocale(lang, {
                      en: `${remainingWords.toLocaleString()} words left`,
                      es: `Faltan ${remainingWords.toLocaleString()} palabras`,
                      fr: `${remainingWords.toLocaleString()} mots restants`,
                      it: `Mancano ${remainingWords.toLocaleString()} parole`,
                      pt: `Faltam ${remainingWords.toLocaleString()} palavras`,
                    })}
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden border border-border-subtle">
              <div
                className="h-full bg-accent rounded-full transition-all duration-500"
                style={{ width: `${manuscriptProgressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle">
            <span className="text-[11px] font-semibold text-ink-tertiary mr-1">{pickLocale(lang, { en: 'Presets:', es: 'Preajustes:', fr: 'Préréglages :', it: 'Preimpostati:', pt: 'Predefinições:' })}</span>
            {MANUSCRIPT_PRESETS.map((preset) => {
              const presetLabel =
                preset.key === 'novella'
                  ? pickLocale(lang, { en: 'Novella', es: 'Novela corta', fr: 'Novella', it: 'Romanzo breve', pt: 'Novela curta' })
                  : preset.key === 'standard'
                    ? pickLocale(lang, { en: 'Standard', es: 'Estándar', fr: 'Standard', it: 'Standard', pt: 'Padrão' })
                    : preset.key === 'epic'
                      ? pickLocale(lang, { en: 'Epic Fantasy', es: 'Fantasía épica', fr: 'Fantasy épique', it: 'Fantasy epico', pt: 'Fantasia épica' })
                      : 'Saga';
              return (
                <button
                  key={preset.words}
                  type="button"
                  onClick={() => handleSaveTarget(preset.words)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                    targetWords === preset.words
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface-elevated border-border-default text-ink-secondary hover:text-ink-primary hover:border-accent'
                  }`}
                >
                  {presetLabel} ({(preset.words / 1000).toFixed(0)}k)
                </button>
              );
            })}
          </div>
        </div>

        {/* Card B: Planificador de Ritmo Diario y Proyección */}
        <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-base text-ink-primary">
                  {pickLocale(lang, { en: 'Daily Pace Planner & Projection', es: 'Planificador de Ritmo & Fecha Proyectada', fr: 'Planificateur de rythme quotidien', it: 'Pianificatore Ritmo Giornaliero', pt: 'Planejador de Ritmo Diário' })}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {pickLocale(lang, { en: 'Estimate how many days you need based on your daily writing quota', es: 'Calcula cuántos días necesitas según tu cuota diaria de escritura', fr: 'Estimez le nombre de jours selon votre quota quotidien', it: 'Calcola i giorni necessari in base alla tua quota giornaliera', pt: 'Calcule quantos dias você precisa conforme sua meta diária' })}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-app border border-border-default">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-tertiary">
                {pickLocale(lang, { en: 'Estimated days left', es: 'Días restantes estimados', fr: 'Jours restants estimés', it: 'Giorni stimati rimanenti', pt: 'Dias restantes estimados' })}
              </div>
              <div className="text-2xl font-serif font-bold text-ink-primary mt-1">
                {remainingWords === 0 ? '0' : estimatedDaysRemaining}{' '}
                <span className="text-xs font-sans font-medium text-ink-secondary">
                  {estimatedDaysRemaining === 1
                    ? pickLocale(lang, { en: 'day', es: 'día', fr: 'jour', it: 'giorno', pt: 'dia' })
                    : pickLocale(lang, { en: 'days', es: 'días', fr: 'jours', it: 'giorni', pt: 'dias' })}
                </span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-app border border-border-default">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-tertiary">
                {pickLocale(lang, { en: 'Estimated completion', es: 'Fecha estimada de cierre', fr: 'Date de fin estimée', it: 'Data stimata di fine', pt: 'Previsão de conclusão' })}
              </div>
              <div className="text-base font-serif font-bold text-accent mt-2 truncate">
                {projectedDateStr}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle">
            <span className="text-[11px] font-semibold text-ink-tertiary mr-1">{pickLocale(lang, { en: 'Daily pace:', es: 'Ritmo diario:', fr: 'Rythme :', it: 'Ritmo:', pt: 'Ritmo diário:' })}</span>
            {DAILY_PACE_OPTIONS.map((pace) => (
              <button
                key={pace}
                type="button"
                onClick={() => handleChangeDailyPace(pace)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                  dailyPaceGoal === pace
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface-elevated border-border-default text-ink-secondary hover:text-ink-primary hover:border-accent'
                }`}
              >
                {pace.toLocaleString()} {pickLocale(lang, { en: 'w/day', es: 'pal/día', fr: 'm/jour', it: 'p/giorno', pt: 'pal/dia' })}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Salud del Worldbuilding (Checklist Automático del Universo) */}
      <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-default pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-subtle text-accent flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-ink-primary">
                {pickLocale(lang, { en: 'Worldbuilding Health (Universe Pillars)', es: 'Salud del Worldbuilding (Pilares del Universo)', fr: 'Santé du Worldbuilding', it: 'Salute del Worldbuilding', pt: 'Saúde do Worldbuilding' })}
              </h2>
              <p className="text-xs text-ink-secondary">
                {pickLocale(lang, { en: 'Live check of the essential structural elements of your world and story', es: 'Verificación en vivo de los elementos estructurales esenciales de tu mundo y saga', fr: 'Vérification en direct des éléments clés de votre univers', it: 'Verifica dal vivo degli elementi strutturali del tuo mondo', pt: 'Verificação ao vivo dos elementos essenciais do seu universo' })}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-surface-elevated border border-border-default text-ink-primary self-start sm:self-auto">
            {readyWorldCount}/{worldbuildingHealth.length} {pickLocale(lang, { en: 'active pillars', es: 'pilares activos', fr: 'piliers actifs', it: 'pilastri attivi', pt: 'pilares ativos' })}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {worldbuildingHealth.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                className="p-4 rounded-2xl bg-app border border-border-default flex items-start justify-between gap-3 transition-colors hover:border-accent/60"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      pillar.ready
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-surface-elevated text-ink-tertiary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-ink-primary truncate">{pillar.title}</span>
                      {pillar.ready && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-ink-secondary mt-0.5">{pillar.metric}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={pillar.onClick}
                  className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-default hover:border-accent text-[11px] font-semibold text-ink-primary flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <span>{pillar.actionLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 3: Metas del Proyecto & Checklist de Objetivos */}
      <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
        {/* Cabecera y Barra de Progreso */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-default pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-accent-subtle text-accent flex items-center justify-center font-bold shadow-2xs shrink-0">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-serif font-bold text-lg text-ink-primary">
                  {t.projectGoalsTitle}
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-surface-elevated text-ink-primary border border-border-default">
                  {completedGoalsCount}/{currentGoals.length} ({goalsProgressPercent}%)
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {t.projectGoalsSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            {currentGoals.length === 0 && (
              <button
                type="button"
                onClick={handleLoadSuggestedGoals}
                className="px-3.5 py-2 rounded-xl border border-border-default bg-surface-elevated hover:bg-surface-hover hover:border-accent text-xs font-semibold text-ink-primary transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Cargar metas predefinidas para tu novela"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>{t.loadPresetGoals}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddingGoal((v) => !v)}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addGoal}</span>
            </button>
          </div>
        </div>

        {/* Barra de Progreso Visual */}
        {currentGoals.length > 0 && (
          <div className="w-full flex flex-col gap-1.5 bg-app p-3.5 rounded-2xl border border-border-default">
            <div className="flex justify-between items-center text-xs font-semibold text-ink-secondary">
              <span>{pickLocale(lang, { en: 'Completion progress', es: 'Progreso de cumplimiento', fr: 'Progression', it: 'Progresso', pt: 'Progresso' })}</span>
              <span className="text-accent font-bold">{goalsProgressPercent}% {pickLocale(lang, { en: 'completed', es: 'completado', fr: 'terminé', it: 'completato', pt: 'concluído' })}</span>
            </div>
            <div className="w-full h-2.5 bg-surface-elevated rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#C86D51] to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${goalsProgressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Formulario de Nueva Meta */}
        {isAddingGoal && (
          <form
            onSubmit={handleAddGoal}
            className="flex flex-col md:flex-row items-center gap-2.5 bg-app p-3.5 rounded-2xl border border-border-default animate-in fade-in slide-in-from-top-2 duration-150"
          >
            <input
              type="text"
              autoFocus
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder={t.newGoalPlaceholder}
              className="flex-1 w-full bg-surface border border-border-default rounded-xl px-3.5 py-2 text-xs text-ink-primary placeholder-ink-tertiary outline-hidden focus:border-accent"
            />

            <select
              value={newGoalCategory}
              onChange={(e) => setNewGoalCategory(e.target.value as GoalCategory)}
              className="w-full md:w-auto bg-surface border border-border-default rounded-xl px-3 py-2 text-xs text-ink-primary font-medium outline-hidden focus:border-accent cursor-pointer"
            >
              <option value="writing">✍️ {t.categoryWriting}</option>
              <option value="characters">👥 {t.categoryCharacters}</option>
              <option value="lore">🌍 {t.categoryLore}</option>
              <option value="revision">🔍 {t.categoryRevision}</option>
              <option value="milestone">🏆 {t.categoryMilestone}</option>
            </select>

            <input
              type="date"
              value={newGoalDueDate}
              onChange={(e) => setNewGoalDueDate(e.target.value)}
              title={pickLocale(lang, { en: 'Optional due date', es: 'Fecha límite opcional', fr: 'Date limite optionnelle', it: 'Scadenza opzionale', pt: 'Data limite opcional' })}
              className="w-full md:w-auto bg-surface border border-border-default rounded-xl px-3 py-2 text-xs text-ink-primary outline-hidden focus:border-accent"
            />

            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsAddingGoal(false);
                  setNewGoalTitle('');
                  setNewGoalDueDate('');
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={!newGoalTitle.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
              >
                {t.save}
              </button>
            </div>
          </form>
        )}

        {/* Filtros de Estado y Categorías */}
        {currentGoals.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1 bg-app p-1 rounded-xl border border-border-default">
              <button
                type="button"
                onClick={() => setGoalsFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  goalsFilter === 'all'
                    ? 'bg-surface text-ink-primary shadow-2xs font-bold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t.filterAllGoals} ({currentGoals.length})
              </button>
              <button
                type="button"
                onClick={() => setGoalsFilter('pending')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  goalsFilter === 'pending'
                    ? 'bg-surface text-accent shadow-2xs font-bold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t.filterPendingGoals} ({currentGoals.length - completedGoalsCount})
              </button>
              <button
                type="button"
                onClick={() => setGoalsFilter('completed')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  goalsFilter === 'completed'
                    ? 'bg-surface text-emerald-500 shadow-2xs font-bold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t.filterCompletedGoals} ({completedGoalsCount})
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              <span className="text-[11px] text-ink-tertiary font-medium mr-1">{pickLocale(lang, { en: 'Category:', es: 'Categoría:', fr: 'Catégorie :', it: 'Categoria:', pt: 'Categoria:' })}</span>
              {(['all', 'writing', 'characters', 'lore', 'revision', 'milestone'] as const).map((cat) => {
                const isActive = goalsCategoryFilter === cat;
                const labels: Record<string, string> = {
                  all: t.filterAllGoals,
                  writing: t.categoryWriting,
                  characters: t.categoryCharacters,
                  lore: t.categoryLore,
                  revision: t.categoryRevision,
                  milestone: t.categoryMilestone,
                };
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGoalsCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                      isActive
                        ? 'bg-accent text-white border-accent shadow-2xs'
                        : 'bg-app text-ink-secondary hover:text-ink-primary border-border-default'
                    }`}
                  >
                    {labels[cat]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Lista de Metas */}
        <div className="flex flex-col gap-2">
          {filteredGoals.length === 0 ? (
            <div className="text-center py-10 bg-app rounded-2xl border border-dashed border-border-default flex flex-col items-center justify-center gap-2.5">
              <ListTodo className="w-8 h-8 text-ink-tertiary" />
              <p className="text-xs font-semibold text-ink-secondary">{t.noGoalsMessage}</p>
              <p className="text-[11px] text-ink-tertiary max-w-sm">{t.noGoalsSubmessage}</p>
              {currentGoals.length === 0 && (
                <button
                  type="button"
                  onClick={handleLoadSuggestedGoals}
                  className="mt-1 px-4 py-2 rounded-xl bg-surface-elevated border border-border-default hover:border-accent text-xs font-bold text-accent transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.loadPresetGoals}</span>
                </button>
              )}
            </div>
          ) : (
            filteredGoals.map((goal) => {
              const categoryDetails: Record<GoalCategory, { label: string; bg: string; text: string; icon: string }> = {
                writing: { label: t.categoryWriting, bg: 'bg-amber-500/15 border-amber-500/30', text: 'text-amber-500', icon: '✍️' },
                characters: { label: t.categoryCharacters, bg: 'bg-blue-500/15 border-blue-500/30', text: 'text-blue-400', icon: '👥' },
                lore: { label: t.categoryLore, bg: 'bg-emerald-500/15 border-emerald-500/30', text: 'text-emerald-400', icon: '🌍' },
                revision: { label: t.categoryRevision, bg: 'bg-purple-500/15 border-purple-500/30', text: 'text-purple-400', icon: '🔍' },
                milestone: { label: t.categoryMilestone, bg: 'bg-rose-500/15 border-rose-500/30', text: 'text-rose-400', icon: '🏆' },
              };
              const catInfo = categoryDetails[goal.category] || categoryDetails.writing;
              const isOverdue = Boolean(goal.dueDate && !goal.completed && goal.dueDate < todayIso);

              return (
                <div
                  key={goal.id}
                  className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                    goal.completed
                      ? 'bg-app/60 border-border-subtle opacity-75'
                      : 'bg-app border-border-default hover:border-accent/60 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => handleToggleGoal(goal.id)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                        goal.completed
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'border-2 border-border-default hover:border-accent text-transparent hover:text-accent/50'
                      }`}
                      title={goal.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border shrink-0 flex items-center gap-1 ${catInfo.bg} ${catInfo.text}`}
                    >
                      <span>{catInfo.icon}</span>
                      <span>{catInfo.label}</span>
                    </span>

                    <span
                      onClick={() => handleToggleGoal(goal.id)}
                      className={`text-xs font-medium cursor-pointer transition-colors truncate ${
                        goal.completed
                          ? 'line-through text-ink-tertiary'
                          : 'text-ink-primary hover:text-accent'
                      }`}
                    >
                      {goal.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {goal.dueDate && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border ${
                          isOverdue
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : 'bg-surface-elevated text-ink-secondary border-border-default'
                        }`}
                      >
                        {isOverdue
                          ? pickLocale(lang, { en: 'Overdue: ', es: 'Vencida: ', fr: 'En retard : ', it: 'Scaduta: ', pt: 'Atrasada: ' })
                          : pickLocale(lang, { en: 'Due: ', es: 'Meta: ', fr: 'Échéance : ', it: 'Scadenza: ', pt: 'Meta: ' })}
                        {goal.dueDate}
                      </span>
                    )}
                    <span className="text-[10px] text-ink-tertiary hidden sm:inline">
                      {new Date(goal.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="p-1.5 rounded-lg text-ink-tertiary hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                      title={pickLocale(lang, { en: 'Delete goal', es: 'Eliminar meta', fr: 'Supprimer l’objectif', it: 'Elimina obiettivo', pt: 'Excluir meta' })}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
