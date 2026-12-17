import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Layers,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { Entity, Project } from '../../types';
import {
  analyzeEntityCoverage,
  calculateEstimatedPages,
  calculateHierarchicalProgress,
  computeRealProjectStats,
  getLast30DaysWordTrend,
  getStreakInfo,
  type DailyWordRecord,
} from '../../services/telemetryService';
import { analyzeProjectContinuity } from '../../services/continuityService';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useTranslation, pickLocale } from '../../i18n/translations';

interface AnalyticsDashboardViewProps {
  project: Project;
  entities: Entity[];
}

export const AnalyticsDashboardView: React.FC<AnalyticsDashboardViewProps> = ({
  project,
  entities,
}) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const matrixEvents = useWorkspaceStore((s) => s.matrixEvents);

  const [hoveredBar, setHoveredBar] = useState<DailyWordRecord | null>(null);
  const [expandedActs, setExpandedActs] = useState<Record<string, boolean>>({});
  const [coverageFilter, setCoverageFilter] = useState<'all' | 'mentioned' | 'unmentioned'>('all');
  const [auditFilter, setAuditFilter] = useState<'all' | 'continuity' | 'editorial'>('all');

  // Estadísticas 100% reales calculadas desde las escenas del proyecto
  const realStats = useMemo(() => computeRealProjectStats(project), [project]);

  // Racha real
  const streakInfo = useMemo(() => getStreakInfo(), [realStats.totalWords]);

  // Tendencia real de los últimos 30 días para este proyecto
  const trendData = useMemo(
    () => getLast30DaysWordTrend(project.id),
    [project.id, realStats.totalWords]
  );

  const trendSummary = useMemo(() => {
    const total30DaysWords = trendData.reduce((acc, d) => acc + d.words, 0);
    const activeDays = trendData.filter((d) => d.words > 0);
    const bestDay = activeDays.reduce<DailyWordRecord | null>(
      (best, d) => (!best || d.words > best.words ? d : best),
      null
    );
    const maxDailyWords = Math.max(...trendData.map((d) => d.words), 100);
    return {
      total30DaysWords,
      activeDaysCount: activeDays.length,
      avgActiveDayWords: activeDays.length > 0 ? Math.round(total30DaysWords / activeDays.length) : 0,
      bestDay,
      maxDailyWords,
    };
  }, [trendData]);

  // Páginas estimadas
  const estimatedPages = useMemo(
    () => calculateEstimatedPages(realStats.totalWords),
    [realStats.totalWords]
  );

  // Progreso por Acto y Capítulo
  const actProgressList = useMemo(() => calculateHierarchicalProgress(project), [project]);

  // Distribución real por capítulo
  const maxChapterWords = useMemo(
    () => Math.max(...realStats.chapterBreakdown.map((c) => c.words), 1),
    [realStats.chapterBreakdown]
  );

  // Cobertura de entidades del Codex
  const coverageData = useMemo(
    () => analyzeEntityCoverage(project, entities),
    [project, entities]
  );

  // Auditoría de continuidad y estilo editorial
  const continuityReport = useMemo(
    () => analyzeProjectContinuity(project, entities, matrixEvents),
    [project, entities, matrixEvents]
  );

  const displayedAuditIssues = useMemo(() => {
    if (auditFilter === 'all') return continuityReport.issues;
    return continuityReport.issues.filter((issue) => issue.category === auditFilter);
  }, [continuityReport.issues, auditFilter]);

  const displayedEntities = useMemo(() => {
    if (coverageFilter === 'mentioned') return coverageData.mentionedEntities;
    if (coverageFilter === 'unmentioned') return coverageData.unmentionedEntities;
    return [...coverageData.mentionedEntities, ...coverageData.unmentionedEntities];
  }, [coverageData, coverageFilter]);

  const toggleActAccordion = (actId: string) => {
    setExpandedActs((prev) => ({ ...prev, [actId]: !prev[actId] }));
  };

  const finalPct = realStats.scenesCount > 0 ? Math.round((realStats.finalCount / realStats.scenesCount) * 100) : 0;
  const revisedPct = realStats.scenesCount > 0 ? Math.round((realStats.revisedCount / realStats.scenesCount) * 100) : 0;
  const draftPct = realStats.scenesCount > 0 ? Math.max(0, 100 - finalPct - revisedPct) : 0;

  return (
    <div className="w-full max-w-7xl mx-auto p-6 md:p-10 flex flex-col gap-8 font-sans">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-default pb-6">
        <div>
          <div className="flex items-center gap-2.5 text-xs text-accent font-semibold uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span>{t.analyticsTelemetryHeader}</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-ink-primary tracking-tight flex items-center gap-2 flex-wrap">
            <span>{t.analyticsOf}</span>
            <span className="italic text-accent">"{project.title}"</span>
          </h1>
          <p className="text-xs text-ink-secondary mt-1 max-w-2xl">
            {t.analyticsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/?tab=goals')}
          className="px-4 py-2.5 rounded-2xl bg-surface border border-border-default hover:border-accent text-xs font-bold text-ink-primary flex items-center gap-2 cursor-pointer transition-colors self-start md:self-auto shadow-2xs"
        >
          <span>🎯 {pickLocale(lang, { en: 'Manage goals in Goals & Milestones', es: 'Gestionar metas en Metas y Objetivos', fr: 'Gérer dans Objectifs & Jalons', it: 'Gestisci in Obiettivi e Traguardi', pt: 'Gerenciar em Metas e Objetivos' })}</span>
          <ExternalLink className="w-3.5 h-3.5 text-accent" />
        </button>
      </div>

      {/* Row 1: 4 KPIs 100% Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Palabras Reales del Manuscrito */}
        <div className="bg-surface border border-border-default rounded-3xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-secondary">{t.totalManuscriptWordsKpi}</span>
            <div className="w-8 h-8 rounded-xl bg-accent-subtle text-accent flex items-center justify-center font-bold">
              📚
            </div>
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-ink-primary">
              {realStats.totalWords.toLocaleString()}
            </div>
            <div className="text-[11px] text-ink-tertiary mt-1.5 flex flex-col gap-0.5">
              <span>{realStats.scenesCount} {pickLocale(lang, { en: 'scenes', es: 'escenas', fr: 'scènes', it: 'scene', pt: 'cenas' })} • {realStats.chaptersCount} {t.chapters.toLowerCase()}</span>
              <span>{pickLocale(lang, { en: 'Average', es: 'Promedio', fr: 'Moyenne', it: 'Media', pt: 'Média' })}: {realStats.avgWordsPerScene.toLocaleString()} {pickLocale(lang, { en: 'words/scene', es: 'pal/escena', fr: 'mots/scène', it: 'parole/scena', pt: 'pal/cena' })}</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Extensión Física y Lectura */}
        <div className="bg-surface border border-border-default rounded-3xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-secondary">{t.physicalExtensionKpi}</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold">
              📖
            </div>
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-ink-primary">
              ~{estimatedPages.paperbackPages}{' '}
              <span className="text-sm font-sans font-medium text-ink-secondary">{t.pagesAbbr}</span>
            </div>
            <div className="text-[11px] text-ink-tertiary mt-1.5 flex flex-col gap-0.5">
              <span>{estimatedPages.standardSheetPages} {t.sheetsDesc}</span>
              <span>{pickLocale(lang, { en: 'Reading', es: 'Lectura', fr: 'Lecture', it: 'Lettura', pt: 'Leitura' })}: ~{estimatedPages.readingTimeMinutes} {t.minutesAbbr}</span>
            </div>
          </div>
        </div>

        {/* KPI 3: Racha Real de Escritura */}
        <div className="bg-surface border border-border-default rounded-3xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-secondary">{t.streakKpi}</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                streakInfo.hasWrittenToday
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-surface-elevated text-ink-tertiary'
              }`}
            >
              {streakInfo.hasWrittenToday
                ? pickLocale(lang, { en: 'Active today', es: 'Activo hoy', fr: 'Actif aujourd’hui', it: 'Attivo oggi', pt: 'Ativo hoje' })
                : pickLocale(lang, { en: 'No activity today', es: 'Sin actividad hoy', fr: 'Aucune activité aujourd’hui', it: 'Nessuna attività oggi', pt: 'Sem atividade hoje' })}
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-serif font-bold text-ink-primary">
                {streakInfo.currentStreak}
              </span>
              <span className="text-xs font-medium text-ink-secondary">
                {streakInfo.currentStreak === 1 ? t.consecutiveDay : t.consecutiveDays}
              </span>
            </div>
            <div className="text-[11px] text-ink-secondary mt-1.5 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {t.personalBestStreak} <strong>{streakInfo.bestStreak} {t.consecutiveDays}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Estado Real del Manuscrito */}
        <div className="bg-surface border border-border-default rounded-3xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-secondary">{pickLocale(lang, { en: 'Manuscript Status', es: 'Estado del Manuscrito', fr: 'État du manuscrit', it: 'Stato del manoscritto', pt: 'Status do Manuscrito' })}</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold">
              ✅
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-ink-primary flex items-center justify-between mb-2">
              <span className="text-emerald-500">{realStats.finalCount} Final</span>
              <span className="text-amber-500">{realStats.revisedCount} Rev</span>
              <span className="text-ink-tertiary">{realStats.draftCount} Draft</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-elevated overflow-hidden flex">
              {finalPct > 0 && <div className="h-full bg-emerald-500" style={{ width: `${finalPct}%` }} />}
              {revisedPct > 0 && <div className="h-full bg-amber-500" style={{ width: `${revisedPct}%` }} />}
              {draftPct > 0 && <div className="h-full bg-ink-tertiary/40" style={{ width: `${draftPct}%` }} />}
            </div>
            <div className="text-[11px] text-ink-tertiary mt-1.5">
              {realStats.actsCount} {t.actsWord} • {realStats.chaptersCount} {t.chapters.toLowerCase()}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Tendencia Real de los Últimos 30 Días */}
      <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent-subtle text-accent flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-ink-primary">{t.wordTrend30Days}</h3>
              <p className="text-xs text-ink-secondary">{t.wordTrendSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-xl bg-app border border-border-default text-ink-secondary">
              Total 30d: <strong className="text-ink-primary">{trendSummary.total30DaysWords.toLocaleString()}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-app border border-border-default text-ink-secondary">
              {pickLocale(lang, { en: 'Active days', es: 'Días activos', fr: 'Jours actifs', it: 'Giorni attivi', pt: 'Dias ativos' })}: <strong className="text-ink-primary">{trendSummary.activeDaysCount}</strong>
            </span>
            {trendSummary.bestDay && (
              <span className="px-2.5 py-1 rounded-xl bg-app border border-border-default text-ink-secondary">
                {pickLocale(lang, { en: 'Best day', es: 'Mejor día', fr: 'Meilleur jour', it: 'Giorno migliore', pt: 'Melhor dia' })}: <strong className="text-accent">{trendSummary.bestDay.formattedDate} ({trendSummary.bestDay.words.toLocaleString()})</strong>
              </span>
            )}
            {hoveredBar && (
              <span className="px-2.5 py-1 rounded-xl bg-accent text-white font-semibold">
                {hoveredBar.formattedDate}: {hoveredBar.words.toLocaleString()} {t.targetWordsLabel}
              </span>
            )}
          </div>
        </div>

        {trendSummary.total30DaysWords === 0 ? (
          <div className="py-10 px-4 rounded-2xl bg-app border border-dashed border-border-default text-center flex flex-col items-center gap-3">
            <TrendingUp className="w-7 h-7 text-ink-tertiary opacity-60" />
            <p className="text-xs font-semibold text-ink-secondary max-w-md">
              {pickLocale(lang, {
                en: 'No daily activity recorded for this project yet — bars fill automatically as you write in Writing Studio.',
                es: 'Aún no hay actividad diaria registrada en este proyecto — las barras se llenarán automáticamente con tus sesiones reales en el Writing Studio.',
                fr: 'Aucune activité quotidienne enregistrée pour ce projet — les barres se rempliront automatiquement.',
                it: 'Nessuna attività giornaliera registrata — le barre si riempiranno automaticamente.',
                pt: 'Nenhuma atividade diária registrada — as barras serão preenchidas automaticamente.',
              })}
            </p>
            <button
              type="button"
              onClick={() => navigate(`/writing/${project.id}`)}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {pickLocale(lang, { en: 'Go to Writing Studio', es: 'Ir al Writing Studio', fr: 'Aller au Writing Studio', it: 'Vai al Writing Studio', pt: 'Ir para o Writing Studio' })}
            </button>
          </div>
        ) : (
          <>
            <div className="w-full h-44 flex items-end gap-1.5 pt-4 pb-2 px-1">
              {trendData.map((day) => {
                const heightPercent =
                  trendSummary.maxDailyWords > 0
                    ? Math.max(6, (day.words / trendSummary.maxDailyWords) * 100)
                    : 6;
                const isHovered = hoveredBar?.date === day.date;
                const hasWords = day.words > 0;

                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredBar(day)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer"
                  >
                    <div
                      className={`w-full rounded-t-md transition-all duration-200 ${
                        isHovered
                          ? 'bg-accent scale-y-105 shadow-xs'
                          : hasWords
                            ? 'bg-accent/75 hover:bg-accent'
                            : 'bg-surface-elevated hover:bg-border-default'
                      }`}
                      style={{ height: `${hasWords ? heightPercent : 4}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-ink-tertiary border-t border-border-subtle pt-2 px-1">
              <span>{t.daysAgo30}</span>
              <span>{t.today}</span>
            </div>
          </>
        )}
      </div>

      {/* Row 3: Ritmo y Extensión Real por Capítulo + Escenas Extremas */}
      <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-default pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent-subtle text-accent flex items-center justify-center">
              <BarChart2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-ink-primary">
                {pickLocale(lang, { en: 'Chapter Pacing & Length', es: 'Ritmo y Extensión Real por Capítulo', fr: 'Rythme & Longueur par chapitre', it: 'Ritmo e Lunghezza per Capitolo', pt: 'Ritmo e Extensão por Capítulo' })}
              </h3>
              <p className="text-xs text-ink-secondary">
                {pickLocale(lang, { en: 'Exact word distribution per chapter (click to open in editor)', es: 'Distribución exacta de palabras por capítulo (haz clic para abrir el capítulo en el editor)', fr: 'Répartition exacte des mots par chapitre', it: 'Distribuzione esatta delle parole per capitolo', pt: 'Distribuição exata de palavras por capítulo' })}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-ink-secondary">
            {realStats.chapterBreakdown.length} {pickLocale(lang, { en: 'chapters analyzed', es: 'capítulos analizados', fr: 'chapitres analysés', it: 'capitoli analizzati', pt: 'capítulos analisados' })}
          </span>
        </div>

        {realStats.chapterBreakdown.length === 0 ? (
          <div className="text-center py-8 text-xs text-ink-tertiary">{t.noActsRecorded}</div>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {realStats.chapterBreakdown.map((chap) => {
              const widthPct = Math.max(3, Math.round((chap.words / maxChapterWords) * 100));
              return (
                <button
                  key={chap.chapterId}
                  type="button"
                  onClick={() =>
                    navigate(
                      chap.firstSceneId
                        ? `/writing/${project.id}?sceneId=${chap.firstSceneId}`
                        : `/writing/${project.id}`
                    )
                  }
                  className="w-full text-left p-2.5 rounded-2xl bg-app hover:border-accent/60 border border-border-default transition-all cursor-pointer flex items-center gap-3"
                >
                  <div className="w-40 sm:w-52 shrink-0 min-w-0">
                    <div className="text-xs font-semibold text-ink-primary truncate">{chap.chapterTitle}</div>
                    <div className="text-[10px] text-ink-tertiary truncate">
                      {chap.actTitle} • {chap.scenesCount} esc.
                    </div>
                  </div>
                  <div className="flex-1 h-2.5 bg-surface-elevated rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-300"
                      style={{ width: `${chap.words > 0 ? widthPct : 0}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-ink-primary w-20 text-right shrink-0">
                    {chap.words.toLocaleString()} w
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {(realStats.longestScene || realStats.shortestScene) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border-subtle">
            {realStats.longestScene && (
              <div className="p-3.5 rounded-2xl bg-app border border-border-default flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-ink-tertiary tracking-wider">
                    {pickLocale(lang, { en: 'Longest Scene', es: 'Escena más extensa', fr: 'Scène la plus longue', it: 'Scena più lunga', pt: 'Cena mais longa' })}
                  </div>
                  <div className="text-xs font-bold text-ink-primary truncate mt-0.5">
                    {realStats.longestScene.title}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {realStats.longestScene.chapterTitle} • {realStats.longestScene.wordCount.toLocaleString()} {t.words}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/writing/${project.id}?sceneId=${realStats.longestScene!.id}`)}
                  className="p-2 rounded-xl bg-surface border border-border-default hover:border-accent text-ink-secondary hover:text-accent cursor-pointer shrink-0"
                  title={pickLocale(lang, { en: 'Open scene', es: 'Abrir escena', fr: 'Ouvrir la scène', it: 'Apri scena', pt: 'Abrir cena' })}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {realStats.shortestScene && (
              <div className="p-3.5 rounded-2xl bg-app border border-border-default flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-ink-tertiary tracking-wider">
                    {pickLocale(lang, { en: 'Shortest Scene', es: 'Escena más breve', fr: 'Scène la plus courte', it: 'Scena più breve', pt: 'Cena mais curta' })}
                  </div>
                  <div className="text-xs font-bold text-ink-primary truncate mt-0.5">
                    {realStats.shortestScene.title}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {realStats.shortestScene.chapterTitle} • {realStats.shortestScene.wordCount.toLocaleString()} {t.words}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/writing/${project.id}?sceneId=${realStats.shortestScene!.id}`)}
                  className="p-2 rounded-xl bg-surface border border-border-default hover:border-accent text-ink-secondary hover:text-accent cursor-pointer shrink-0"
                  title={pickLocale(lang, { en: 'Open scene', es: 'Abrir escena', fr: 'Ouvrir la scène', it: 'Apri scena', pt: 'Abrir cena' })}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Row 4: Dos Columnas de Detalle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Columna 1: Porcentaje de Finalización por Acto y Capítulo */}
        <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border-default pb-3">
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-accent" />
              <h3 className="font-serif font-bold text-base text-ink-primary">{t.actChapterProgress}</h3>
            </div>
            <span className="text-xs font-semibold text-ink-secondary">
              {actProgressList.length} {t.actsWord}
            </span>
          </div>

          {actProgressList.length === 0 ? (
            <div className="text-center py-8 text-xs text-ink-tertiary">{t.noActsRecorded}</div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {actProgressList.map((act) => {
                const isExpanded = !!expandedActs[act.actId];
                return (
                  <div
                    key={act.actId}
                    className="border border-border-default rounded-2xl overflow-hidden bg-app/70"
                  >
                    <button
                      type="button"
                      onClick={() => toggleActAccordion(act.actId)}
                      className="w-full p-4 flex items-center justify-between text-left cursor-pointer hover:bg-surface-hover transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-ink-secondary" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-ink-secondary" />
                        )}
                        <div>
                          <h4 className="font-semibold text-xs text-ink-primary">{act.actTitle}</h4>
                          <span className="text-[11px] text-ink-tertiary">
                            {act.totalWords.toLocaleString()} {t.words} • {act.chapters.length} cap.
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-20 h-2 bg-surface-elevated rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${act.completionPercentage}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-ink-primary min-w-8 text-right">
                          {act.completionPercentage}%
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-3 bg-surface border-t border-border-subtle space-y-2">
                        {act.chapters.map((chap) => (
                          <button
                            key={chap.chapterId}
                            type="button"
                            onClick={() =>
                              navigate(
                                chap.firstSceneId
                                  ? `/writing/${project.id}?sceneId=${chap.firstSceneId}`
                                  : `/writing/${project.id}`
                              )
                            }
                            className="w-full text-left p-3 rounded-xl bg-app border border-border-subtle hover:border-accent/60 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors"
                          >
                            <div>
                              <div className="font-semibold text-ink-primary flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-accent" />
                                <span>{chap.chapterTitle}</span>
                              </div>
                              <div className="text-[10px] text-ink-tertiary mt-0.5 flex items-center gap-2">
                                <span>{chap.totalWords.toLocaleString()} {t.words}</span>
                                <span>•</span>
                                <span className="text-emerald-500 font-medium">{chap.finalCount} Final</span>
                                <span>•</span>
                                <span className="text-amber-500 font-medium">{chap.revisedCount} Rev</span>
                                <span>•</span>
                                <span className="text-ink-tertiary font-medium">{chap.draftCount} Draft</span>
                              </div>
                            </div>
                            <span className="font-bold text-ink-primary">{chap.completionPercentage}%</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna 2: Reporte de Cobertura de Entidades del Codex */}
        <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border-default pb-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-accent" />
              <h3 className="font-serif font-bold text-base text-ink-primary">{t.codexCoverage}</h3>
            </div>
            <div className="text-xs font-semibold text-emerald-500 bg-emerald-500/15 px-2.5 py-0.5 rounded-full">
              {coverageData.coveragePercentage}% {t.introduced}
            </div>
          </div>

          {/* Filtros de cobertura */}
          <div className="flex items-center gap-1.5 text-xs flex-wrap">
            <button
              type="button"
              onClick={() => setCoverageFilter('all')}
              className={`px-3 py-1 rounded-xl font-medium transition-colors cursor-pointer ${
                coverageFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.allFilter} ({coverageData.mentionedEntities.length + coverageData.unmentionedEntities.length})
            </button>
            <button
              type="button"
              onClick={() => setCoverageFilter('mentioned')}
              className={`px-3 py-1 rounded-xl font-medium transition-colors cursor-pointer ${
                coverageFilter === 'mentioned'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.mentionedFilter} ({coverageData.mentionedEntities.length})
            </button>
            <button
              type="button"
              onClick={() => setCoverageFilter('unmentioned')}
              className={`px-3 py-1 rounded-xl font-medium transition-colors cursor-pointer ${
                coverageFilter === 'unmentioned'
                  ? 'bg-amber-600 text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.unmentionedFilter} ({coverageData.unmentionedEntities.length})
            </button>
          </div>

          {/* Lista de entidades (clic para ir al World Codex) */}
          <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
            {displayedEntities.length === 0 ? (
              <div className="text-center py-8 text-xs text-ink-tertiary">{t.noEntitiesInFilter}</div>
            ) : (
              displayedEntities.map((item) => (
                <button
                  key={item.entity.id}
                  type="button"
                  onClick={() => {
                    useWorkspaceStore.getState().setSelectedEntity(item.entity);
                    navigate('/codex');
                  }}
                  className="w-full text-left p-3 rounded-2xl border border-border-default bg-app/70 hover:border-accent/60 hover:bg-surface-elevated transition-all flex items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-surface border border-border-default flex items-center justify-center shrink-0 font-bold text-xs text-accent">
                      {item.entity.type === 'character' ? '👤' : item.entity.type === 'location' ? '📍' : '✨'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary truncate">{item.entity.name}</div>
                      <div className="text-[10px] text-ink-tertiary truncate">
                        {item.entity.role || item.entity.type} •{' '}
                        {item.entity.tagline || item.entity.description?.slice(0, 40) || t.noDescription}
                      </div>
                    </div>
                  </div>

                  {item.isMentioned ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold text-[10px] shrink-0">
                      {item.mentionCount} {item.mentionCount === 1 ? t.mentionSingular : t.mentionPlural}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-medium text-[10px] border border-amber-500/30 shrink-0">
                      {t.notYetAppeared}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row 5: Auditoría de Continuidad y Estilo Editorial */}
      <div className="bg-surface border border-border-default rounded-3xl p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-default pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-base text-ink-primary">
                  {pickLocale(lang, { en: 'Continuity & Editorial Style Audit', es: 'Auditoría de Continuidad & Estilo Editorial', fr: 'Audit de Continuité & Style éditorial', it: 'Audit di Continuità e Stile Editoriale', pt: 'Auditoria de Continuidade e Estilo Editorial' })}
                </h3>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                    continuityReport.score >= 85
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : continuityReport.score >= 60
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {pickLocale(lang, { en: 'Health', es: 'Salud', fr: 'Santé', it: 'Salute', pt: 'Saúde' })} {continuityReport.score}/100
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {pickLocale(lang, {
                  en: 'Offline detection of duplicate words, spacing, dashes, unused entities, and orphan events.',
                  es: 'Detección offline de palabras duplicadas, espaciado, guiones, cacofonías, entidades sin aparecer y eventos huérfanos.',
                  fr: 'Détection hors ligne des mots dupliqués, espacements, entités inutilisées et événements orphelins.',
                  it: 'Rilevamento offline di parole duplicate, spaziatura, entità inutilizzate ed eventi orfani.',
                  pt: 'Detecção offline de palavras duplicadas, espaçamento, entidades não usadas e eventos órfãos.',
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs flex-wrap">
            <button
              type="button"
              onClick={() => setAuditFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                auditFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.allFilter} ({continuityReport.issues.length})
            </button>
            <button
              type="button"
              onClick={() => setAuditFilter('continuity')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                auditFilter === 'continuity'
                  ? 'bg-accent text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {pickLocale(lang, { en: 'Continuity', es: 'Continuidad', fr: 'Continuité', it: 'Continuità', pt: 'Continuidade' })} ({continuityReport.continuityCount})
            </button>
            <button
              type="button"
              onClick={() => setAuditFilter('editorial')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                auditFilter === 'editorial'
                  ? 'bg-amber-600 text-white'
                  : 'bg-app text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {pickLocale(lang, { en: 'Spelling & Style', es: 'Ortografía y Estilo', fr: 'Orthographe & Style', it: 'Ortografia e Stile', pt: 'Ortografia e Estilo' })} ({continuityReport.editorialCount})
            </button>
          </div>
        </div>

        {displayedAuditIssues.length === 0 ? (
          <div className="text-center py-8 bg-app/50 rounded-2xl border border-dashed border-border-default flex flex-col items-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            <p className="text-xs font-semibold text-ink-primary">
              {pickLocale(lang, { en: 'No alerts detected in this category', es: 'No se detectaron alertas en esta categoría', fr: 'Aucune alerte détectée dans cette catégorie', it: 'Nessun avviso rilevato in questa categoria', pt: 'Nenhum alerta detectado nesta categoria' })}
            </p>
            <p className="text-[11px] text-ink-tertiary">
              {pickLocale(lang, { en: 'Your manuscript maintains continuity consistency and clean typography.', es: 'Tu manuscrito mantiene consistencia de continuidad y limpieza tipográfica.', fr: 'Votre manuscrit reste cohérent et propre.', it: 'Il manoscritto mantiene coerenza e pulizia tipografica.', pt: 'Seu manuscrito mantém consistência e limpeza tipográfica.' })}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
            {displayedAuditIssues.map((issue) => (
              <div
                key={issue.id}
                className="p-3.5 rounded-2xl border border-border-default bg-app/60 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      issue.severity === 'warning' ? 'text-amber-500' : 'text-accent'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-ink-primary">{issue.title}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface-elevated border border-border-default text-ink-tertiary uppercase font-semibold">
                        {issue.category === 'continuity'
                          ? pickLocale(lang, { en: 'Continuity', es: 'Continuidad', fr: 'Continuité', it: 'Continuità', pt: 'Continuidade' })
                          : pickLocale(lang, { en: 'Style', es: 'Estilo', fr: 'Style', it: 'Stile', pt: 'Estilo' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-secondary mt-1 leading-relaxed">
                      {issue.detail}
                    </p>
                  </div>
                </div>

                {issue.sceneId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/writing/${project.id}?sceneId=${issue.sceneId}`)}
                    className="p-1.5 rounded-lg bg-surface border border-border-default hover:border-accent text-ink-secondary hover:text-accent transition-colors shrink-0 cursor-pointer"
                    title={`Abrir "${issue.sceneTitle || 'escena'}" en Writing Studio`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
