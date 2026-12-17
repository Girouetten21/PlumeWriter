import type { Project, Entity } from '../types';

/**
 * SERVICIO DE TELEMETRÍA Y ANALÍTICA NARRATIVA — Isekaiser
 * =============================================================================
 * Cálculos reales de productividad, rachas, tendencias temporales y cobertura de lore.
 */

export interface DailyWordRecord {
  date: string; // YYYY-MM-DD
  words: number;
  formattedDate: string; // ej: "15 Oct"
  dayOfWeek: string; // ej: "Lun"
}

export interface StreakInfo {
  currentStreak: number;
  bestStreak: number;
  hasWrittenToday: boolean;
  lastActiveDate: string;
}

export interface EntityCoverageItem {
  entity: Entity;
  mentionCount: number;
  appearsInScenes: { sceneId: string; sceneTitle: string; chapterTitle: string }[];
  isMentioned: boolean;
}

export interface ChapterProgressInfo {
  chapterId: string;
  chapterTitle: string;
  actTitle: string;
  totalWords: number;
  scenesCount: number;
  draftCount: number;
  revisedCount: number;
  finalCount: number;
  completionPercentage: number;
  firstSceneId?: string;
}

export interface ActProgressInfo {
  actId: string;
  actTitle: string;
  totalWords: number;
  completionPercentage: number;
  chapters: ChapterProgressInfo[];
}

export interface RealSceneRef {
  id: string;
  title: string;
  chapterTitle: string;
  wordCount: number;
}

export interface RealProjectStats {
  totalWords: number;
  actsCount: number;
  chaptersCount: number;
  scenesCount: number;
  draftCount: number;
  revisedCount: number;
  finalCount: number;
  avgWordsPerScene: number;
  longestScene: RealSceneRef | null;
  shortestScene: RealSceneRef | null;
  chapterBreakdown: {
    chapterId: string;
    chapterTitle: string;
    actTitle: string;
    words: number;
    scenesCount: number;
    firstSceneId?: string;
  }[];
}

const STREAK_KEY = 'isekaiser.telemetry.streak';
const DAILY_WORDS_KEY = 'isekaiser.telemetry.dailyWords';

function getProjectDailyKey(projectId: string): string {
  return `${DAILY_WORDS_KEY}.${projectId}`;
}

/** Obtiene la fecha local en formato YYYY-MM-DD */
function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getSafeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Obtiene los datos reales de racha (0 días si nunca se ha registrado actividad) */
export function getStreakInfo(): StreakInfo {
  const storage = getSafeStorage();
  if (!storage) {
    return { currentStreak: 0, bestStreak: 0, hasWrittenToday: false, lastActiveDate: '' };
  }

  try {
    const raw = storage.getItem(STREAK_KEY);
    if (!raw) {
      return { currentStreak: 0, bestStreak: 0, hasWrittenToday: false, lastActiveDate: '' };
    }
    const parsed = JSON.parse(raw);
    const today = getLocalDateKey();
    const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));

    const lastDate = typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : '';
    const hasWrittenToday = lastDate !== '' && lastDate === today;

    let currentStreak = typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0;
    if (!lastDate || (lastDate !== today && lastDate !== yesterday)) {
      currentStreak = 0;
    }

    return {
      currentStreak,
      bestStreak: Math.max(typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0, currentStreak),
      hasWrittenToday,
      lastActiveDate: lastDate,
    };
  } catch {
    return { currentStreak: 0, bestStreak: 0, hasWrittenToday: false, lastActiveDate: '' };
  }
}

/** Registra palabras escritas hoy y actualiza la racha y el historial diario */
export function recordWritingActivity(wordsWritten: number, projectId?: string): void {
  if (wordsWritten <= 0) return;
  const storage = getSafeStorage();
  if (!storage) return;

  const today = getLocalDateKey();
  const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));

  // 1. Actualizar racha
  const streakInfo = getStreakInfo();
  let nextStreak = streakInfo.currentStreak;

  if (streakInfo.lastActiveDate === today) {
    nextStreak = Math.max(1, nextStreak);
  } else if (streakInfo.lastActiveDate === yesterday) {
    nextStreak += 1;
  } else {
    nextStreak = 1;
  }

  const bestStreak = Math.max(streakInfo.bestStreak, nextStreak);
  try {
    storage.setItem(
      STREAK_KEY,
      JSON.stringify({
        currentStreak: nextStreak,
        bestStreak,
        lastActiveDate: today,
      })
    );
  } catch {
    // ignorar errores de localStorage
  }

  // 2. Actualizar registro global y por proyecto de palabras por día
  const keysToUpdate = projectId ? [DAILY_WORDS_KEY, getProjectDailyKey(projectId)] : [DAILY_WORDS_KEY];
  for (const key of keysToUpdate) {
    try {
      const rawDaily = storage.getItem(key);
      const dailyMap: Record<string, number> = rawDaily ? JSON.parse(rawDaily) : {};
      dailyMap[today] = (dailyMap[today] || 0) + wordsWritten;
      storage.setItem(key, JSON.stringify(dailyMap));
    } catch {
      // ignorar errores de localStorage
    }
  }
}

/** Obtiene la tendencia real de palabras de los últimos 30 días (0 si no hay actividad registrada) */
export function getLast30DaysWordTrend(projectIdOrLegacy?: string | number): DailyWordRecord[] {
  const result: DailyWordRecord[] = [];
  const daysToShow = 30;
  const storage = getSafeStorage();

  let dailyMap: Record<string, number> = {};
  if (storage) {
    try {
      const projectKey =
        typeof projectIdOrLegacy === 'string' && projectIdOrLegacy.length > 0
          ? getProjectDailyKey(projectIdOrLegacy)
          : null;
      const rawProject = projectKey ? storage.getItem(projectKey) : null;
      const rawGlobal = storage.getItem(DAILY_WORDS_KEY);

      if (rawProject) {
        dailyMap = JSON.parse(rawProject);
      } else if (!projectKey && rawGlobal) {
        dailyMap = JSON.parse(rawGlobal);
      }
    } catch {
      dailyMap = {};
    }
  }

  for (let i = daysToShow - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const dateKey = getLocalDateKey(d);
    const words = Math.max(0, Number(dailyMap[dateKey] || 0));

    const formattedDate = d.toLocaleDateString([], { day: 'numeric', month: 'short' });
    const dayOfWeek = d.toLocaleDateString([], { weekday: 'narrow' });

    result.push({
      date: dateKey,
      words,
      formattedDate,
      dayOfWeek,
    });
  }

  return result;
}

/** Calcula estadísticas reales agregadas directamente desde actos, capítulos y escenas */
export function computeRealProjectStats(project: Project): RealProjectStats {
  let totalWords = 0;
  let chaptersCount = 0;
  let scenesCount = 0;
  let draftCount = 0;
  let revisedCount = 0;
  let finalCount = 0;
  let longestScene: RealSceneRef | null = null;
  let shortestNonEmpty: RealSceneRef | null = null;
  let shortestAny: RealSceneRef | null = null;

  const chapterBreakdown: RealProjectStats['chapterBreakdown'] = [];
  const acts = project.acts || [];

  for (const act of acts) {
    for (const chap of act.chapters || []) {
      chaptersCount++;
      let chapWords = 0;
      const scenes = chap.scenes || [];

      for (const sc of scenes) {
        scenesCount++;
        const rawText = sc.blocks?.length
          ? sc.blocks.map((b) => b.text).join(' ')
          : (sc.content || '').replace(/<[^>]+>/g, ' ');
        const countedTextWords = rawText.trim() ? rawText.trim().split(/\s+/).filter(Boolean).length : 0;
        const wc = typeof sc.wordCount === 'number' && sc.wordCount > 0 ? sc.wordCount : countedTextWords;

        totalWords += wc;
        chapWords += wc;

        if (sc.status === 'Final') finalCount++;
        else if (sc.status === 'Revised') revisedCount++;
        else draftCount++;

        const sceneRef: RealSceneRef = {
          id: sc.id,
          title: sc.title,
          chapterTitle: chap.title,
          wordCount: wc,
        };

        if (!longestScene || wc > longestScene.wordCount) {
          longestScene = sceneRef;
        }
        if (!shortestAny || wc < shortestAny.wordCount) {
          shortestAny = sceneRef;
        }
        if (wc > 0 && (!shortestNonEmpty || wc < shortestNonEmpty.wordCount)) {
          shortestNonEmpty = sceneRef;
        }
      }

      chapterBreakdown.push({
        chapterId: chap.id,
        chapterTitle: chap.title,
        actTitle: act.title,
        words: chapWords,
        scenesCount: scenes.length,
        firstSceneId: scenes[0]?.id,
      });
    }
  }

  return {
    totalWords,
    actsCount: acts.length,
    chaptersCount,
    scenesCount,
    draftCount,
    revisedCount,
    finalCount,
    avgWordsPerScene: scenesCount > 0 ? Math.round(totalWords / scenesCount) : 0,
    longestScene,
    shortestScene: shortestNonEmpty ?? shortestAny,
    chapterBreakdown,
  };
}

/** Calcula páginas estimadas de manuscrito (formato paperback vs formato estándar A4) */
export function calculateEstimatedPages(totalWords: number) {
  if (totalWords <= 0) {
    return {
      paperbackPages: 0,
      standardSheetPages: 0,
      readingTimeMinutes: 0,
    };
  }

  const paperbackPages = Math.ceil(totalWords / 250);
  const standardSheetPages = Math.ceil(totalWords / 500);
  const readingTimeMinutes = Math.ceil(totalWords / 220);

  return {
    paperbackPages,
    standardSheetPages,
    readingTimeMinutes,
  };
}

/** Calcula el desglose de progreso y finalización por Acto y Capítulo */
export function calculateHierarchicalProgress(project: Project): ActProgressInfo[] {
  if (!project.acts || project.acts.length === 0) return [];

  return project.acts.map((act) => {
    let actWords = 0;
    let actWeightedScore = 0;
    let actTotalScenes = 0;

    const chaptersInfo: ChapterProgressInfo[] = (act.chapters || []).map((chap) => {
      let chapWords = 0;
      let draftCount = 0;
      let revisedCount = 0;
      let finalCount = 0;

      const scenes = chap.scenes || [];
      scenes.forEach((sc) => {
        chapWords += sc.wordCount || 0;
        if (sc.status === 'Final') finalCount++;
        else if (sc.status === 'Revised') revisedCount++;
        else draftCount++;
      });

      const totalScenes = scenes.length;
      const weightedSum =
        totalScenes > 0
          ? (finalCount * 1.0 + revisedCount * 0.65 + draftCount * 0.3) / totalScenes
          : 0;

      const completionPercentage = Math.round(weightedSum * 100);

      actWords += chapWords;
      actWeightedScore += weightedSum * totalScenes;
      actTotalScenes += totalScenes;

      return {
        chapterId: chap.id,
        chapterTitle: chap.title,
        actTitle: act.title,
        totalWords: chapWords,
        scenesCount: totalScenes,
        draftCount,
        revisedCount,
        finalCount,
        completionPercentage,
        firstSceneId: scenes[0]?.id,
      };
    });

    const actCompletion =
      actTotalScenes > 0 ? Math.round((actWeightedScore / actTotalScenes) * 100) : 0;

    return {
      actId: act.id,
      actTitle: act.title,
      totalWords: actWords,
      completionPercentage: actCompletion,
      chapters: chaptersInfo,
    };
  });
}

/** Analiza la cobertura real de menciones de entidades del World Codex en el manuscrito */
export function analyzeEntityCoverage(project: Project, entities: Entity[]): {
  mentionedEntities: EntityCoverageItem[];
  unmentionedEntities: EntityCoverageItem[];
  coveragePercentage: number;
} {
  const relevantEntities = entities.filter(
    (e) => !e.projectId || e.projectId === project.id
  );

  if (relevantEntities.length === 0) {
    return { mentionedEntities: [], unmentionedEntities: [], coveragePercentage: 0 };
  }

  interface SceneText {
    sceneId: string;
    sceneTitle: string;
    chapterTitle: string;
    rawText: string;
    detectedIds: string[];
  }

  const allSceneTexts: SceneText[] = [];

  (project.acts || []).forEach((act) => {
    (act.chapters || []).forEach((chap) => {
      (chap.scenes || []).forEach((sc) => {
        const blockText = sc.blocks?.length
          ? sc.blocks.map((b) => b.text).join(' ')
          : (sc.content || '').replace(/<[^>]+>/g, ' ');
        const plainText = blockText.toLowerCase();
        const manualIds = Object.values(sc.pageManualEntities ?? {}).flat();
        const detectedIds = Array.from(new Set([...(sc.detectedEntityIds || []), ...manualIds]));

        allSceneTexts.push({
          sceneId: sc.id,
          sceneTitle: sc.title,
          chapterTitle: chap.title,
          rawText: plainText,
          detectedIds,
        });
      });
    });
  });

  const items: EntityCoverageItem[] = relevantEntities.map((entity) => {
    const entNameLower = entity.name.toLowerCase().trim();
    let mentionCount = 0;
    const appearsInScenes: { sceneId: string; sceneTitle: string; chapterTitle: string }[] = [];

    allSceneTexts.forEach((st) => {
      const isExplicitlyDetected = st.detectedIds.includes(entity.id);

      let nameOccurrences = 0;
      if (entNameLower.length >= 3) {
        const escaped = entNameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
        const matches = st.rawText.match(regex);
        nameOccurrences = matches ? matches.length : 0;
      }

      if (isExplicitlyDetected || nameOccurrences > 0) {
        mentionCount += Math.max(1, nameOccurrences);
        appearsInScenes.push({
          sceneId: st.sceneId,
          sceneTitle: st.sceneTitle,
          chapterTitle: st.chapterTitle,
        });
      }
    });

    return {
      entity,
      mentionCount,
      appearsInScenes,
      isMentioned: mentionCount > 0,
    };
  });

  const mentionedEntities = items
    .filter((i) => i.isMentioned)
    .sort((a, b) => b.mentionCount - a.mentionCount);

  const unmentionedEntities = items
    .filter((i) => !i.isMentioned)
    .sort((a, b) => a.entity.name.localeCompare(b.entity.name));

  const coveragePercentage =
    relevantEntities.length > 0
      ? Math.round((mentionedEntities.length / relevantEntities.length) * 100)
      : 0;

  return {
    mentionedEntities,
    unmentionedEntities,
    coveragePercentage,
  };
}
