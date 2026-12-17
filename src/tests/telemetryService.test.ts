import {
  calculateEstimatedPages,
  calculateHierarchicalProgress,
  analyzeEntityCoverage,
  computeRealProjectStats,
  getStreakInfo,
  getLast30DaysWordTrend,
} from '../services/telemetryService';
import type { Project, Entity } from '../types';

async function runTelemetryVerification() {
  console.log('🧪 Iniciando verificación del Servicio de Métricas y Telemetría...');

  // 1. Verificación de cálculo de páginas físicas y tiempo de lectura
  console.log('1️⃣ Verificando estimación de páginas y tiempo de lectura...');
  const wordCount = 50000;
  const pages = calculateEstimatedPages(wordCount);

  if (pages.paperbackPages !== 200) {
    throw new Error(`Páginas de libro de bolsillo incorrectas: esperado 200, obtenido ${pages.paperbackPages}`);
  }
  if (pages.standardSheetPages !== 100) {
    throw new Error(`Páginas A4/Letter incorrectas: esperado 100, obtenido ${pages.standardSheetPages}`);
  }
  if (pages.readingTimeMinutes !== 228) {
    throw new Error(`Tiempo de lectura incorrecto: esperado 228 min, obtenido ${pages.readingTimeMinutes}`);
  }
  console.log('   ✅ Estimación de páginas (Paperback: 200 págs, Standard: 100 págs, Lectura: 228 min) validada.');

  // 2. Verificación de progreso jerárquico por Acto y Capítulo
  console.log('2️⃣ Verificando cálculo de finalización por Acto y Capítulo...');
  const testProject: Project = {
    id: 'proj-1',
    title: 'Proyecto de Prueba',
    universeTag: 'Fantasía',
    status: 'Active Draft',
    statusColor: 'green',
    totalWords: 3500,
    targetWords: 10000,
    chapterCount: 1,
    coverImage: '',
    updatedAt: '',
    acts: [
      {
        id: 'act-1',
        title: 'Acto I: Inicio',
        chapters: [
          {
            id: 'chap-1',
            title: 'Capítulo 1',
            actId: 'act-1',
            scenes: [
              {
                id: 'sc-1',
                title: 'Escena 1',
                wordCount: 1500,
                status: 'Final', // 100%
                content: '<p>Kaelen miró el horizonte de Valoria.</p>',
                notes: '',
                detectedEntityIds: ['ent-kaelen'],
              },
              {
                id: 'sc-2',
                title: 'Escena 2',
                wordCount: 2000,
                status: 'Revised', // 65%
                content: '<p>Las sombras se acercaban.</p>',
                notes: '',
                detectedEntityIds: [],
              },
            ],
          },
        ],
      },
    ],
  };

  const progress = calculateHierarchicalProgress(testProject);
  if (progress.length !== 1) {
    throw new Error('Debería retornar 1 acto');
  }

  const act1 = progress[0];
  // Ponderación: (1.0 + 0.65) / 2 = 0.825 -> 83%
  if (act1.completionPercentage !== 83) {
    throw new Error(`Porcentaje de finalización de acto incorrecto: esperado 83%, obtenido ${act1.completionPercentage}%`);
  }
  console.log(`   ✅ Porcentaje ponderado de finalización validado: ${act1.completionPercentage}%.`);

  // 3. Verificación de Cobertura de Entidades del World Codex
  console.log('3️⃣ Verificando análisis de cobertura de entidades del Codex...');
  const testEntities: Entity[] = [
    {
      id: 'ent-kaelen',
      name: 'Kaelen',
      type: 'character',
      description: 'El protagonista',
    },
    {
      id: 'ent-valoria',
      name: 'Valoria',
      type: 'location',
      description: 'El reino principal',
    },
    {
      id: 'ent-maldor',
      name: 'Maldor',
      type: 'character',
      description: 'El hechicero oscuro que aún no ha aparecido',
    },
  ];

  const coverage = analyzeEntityCoverage(testProject, testEntities);

  if (coverage.mentionedEntities.length !== 2) {
    throw new Error(`Entidades mencionadas incorrectas: esperado 2 (Kaelen, Valoria), obtenido ${coverage.mentionedEntities.length}`);
  }

  if (coverage.unmentionedEntities.length !== 1 || coverage.unmentionedEntities[0].entity.name !== 'Maldor') {
    throw new Error(`Entidades no mencionadas incorrectas: esperado 1 (Maldor), obtenido ${coverage.unmentionedEntities.length}`);
  }

  // 2 de 3 = 67%
  if (coverage.coveragePercentage !== 67) {
    throw new Error(`Porcentaje de cobertura incorrecto: esperado 67%, obtenido ${coverage.coveragePercentage}%`);
  }
  console.log(`   ✅ Cobertura de entidades validada: ${coverage.coveragePercentage}% (2 mencionadas, 1 pendiente).`);

  // 4. Verificación de Tendencia real (sin datos falsos) y Estadísticas Reales
  console.log('4️⃣ Verificando generación de tendencia real de 30 días y computeRealProjectStats...');
  const trend = getLast30DaysWordTrend('proj-empty');
  if (trend.length !== 30) {
    throw new Error(`Historial de tendencia incorrecto: esperado 30 días, obtenido ${trend.length}`);
  }
  const hasFakeData = trend.some((d) => d.words !== 0);
  if (hasFakeData) {
    throw new Error('getLast30DaysWordTrend no debe generar datos simulados cuando no hay actividad registrada');
  }

  const realStats = computeRealProjectStats(testProject);
  if (realStats.totalWords !== 3500 || realStats.finalCount !== 1 || realStats.revisedCount !== 1 || realStats.draftCount !== 0) {
    throw new Error(`Estadísticas reales incorrectas: ${JSON.stringify(realStats)}`);
  }
  if (realStats.chapterBreakdown.length !== 1 || realStats.longestScene?.id !== 'sc-2') {
    throw new Error('Desglose de capítulos o escena más extensa incorrecto');
  }
  const streak = getStreakInfo();
  if (streak.currentStreak !== 0) {
    throw new Error(`La racha inicial sin actividad debe ser 0, obtenido ${streak.currentStreak}`);
  }
  console.log('   ✅ Tendencia real (sin simulación), racha inicial en 0 y computeRealProjectStats verificados.');

  console.log('🎉 ¡Todas las verificaciones del servicio de telemetría pasaron con éxito!');
}

runTelemetryVerification().catch((err) => {
  console.error('❌ Error en verificación:', err);
  process.exit(1);
});
