import assert from 'node:assert/strict';
import {
  replaceInProjectManuscript,
  searchProjectManuscript,
} from '../features/writing/globalSearch';
import { analyzeProjectContinuity } from '../services/continuityService';
import type { Entity, MatrixEvent, Project } from '../types';

export async function runBlock4Verification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Bloque 4 (Búsqueda Global y Continuidad/Estilo)...');

  const sampleProject: Project = {
    id: 'proj-b4',
    title: 'La Espada del Alba',
    universeTag: 'Fantasía',
    status: 'Active Draft',
    statusColor: 'green',
    totalWords: 60,
    targetWords: 50000,
    chapterCount: 1,
    coverImage: '',
    updatedAt: '2026-11-27T12:00:00Z',
    acts: [
      {
        id: 'act-1',
        title: 'Acto I',
        chapters: [
          {
            id: 'chap-1',
            title: 'Capítulo 1',
            actId: 'act-1',
            scenes: [
              {
                id: 'sc-1',
                title: 'El Juramento',
                wordCount: 30,
                status: 'Draft',
                content:
                  'Kaelen miró a Kaelen el el espejo -- y @Kaelen sostuvo  su espada  . espada espada espada espada espada',
                notes: '',
                detectedEntityIds: ['ent-kaelen'],
              },
            ],
          },
        ],
      },
    ],
  };

  // 1. Búsqueda global respetando @menciones
  const rawMatches = searchProjectManuscript(sampleProject, 'Kaelen', {
    protectMentions: true,
    caseSensitive: true,
  });
  assert.equal(rawMatches.length, 2, 'Debe encontrar 2 "Kaelen" y excluir "@Kaelen"');

  const wholeMatches = searchProjectManuscript(sampleProject, 'espada', {
    wholeWord: true,
  });
  assert.equal(wholeMatches.length, 6, 'Debe encontrar las 6 ocurrencias de "espada"');

  // 2. Reemplazo global sin romper @menciones y recalculando wordCount
  const replaced = replaceInProjectManuscript(sampleProject, 'Kaelen', 'Lyra', {
    protectMentions: true,
  });
  assert.equal(replaced.replacementsCount, 2, 'Solo 2 ocurrencias de texto plano deben reemplazarse');
  assert.equal(replaced.affectedScenesCount, 1);
  const updatedText = replaced.project.acts[0].chapters[0].scenes[0].content;
  assert.ok(updatedText.includes('@Kaelen'), 'La mención @Kaelen debe permanecer intacta');
  assert.ok(updatedText.includes('Lyra miró a Lyra'), 'El texto plano debe actualizarse a Lyra');
  assert.ok(replaced.project.totalWords > 0, 'totalWords debe recalcularse');
  console.log('   ✅ Motor de Buscar y Reemplazar Global (con protección de @menciones) verificado.');

  // 3. Auditoría de Continuidad y Estilo Editorial
  const entities: Entity[] = [
    {
      id: 'ent-kaelen',
      name: 'Kaelen',
      type: 'character',
      role: 'Protagonist',
      description: 'Héroe',
      projectId: 'proj-b4',
    },
    {
      id: 'ent-malakor',
      name: 'Malakor',
      type: 'character',
      role: 'Antagonist',
      description: 'Villano ausente',
      projectId: 'proj-b4',
    },
  ];
  const matrixEvents: MatrixEvent[] = [
    {
      id: 'ev-1',
      plotlineId: 'plot-1',
      chapterId: 'chap-missing',
      title: 'Asedio perdido',
      summary: '',
      povCharacter: 'Kaelen',
      status: 'Draft',
      projectId: 'proj-b4',
    },
  ];

  const report = analyzeProjectContinuity(sampleProject, entities, matrixEvents);
  assert.ok(report.issues.some((i) => i.id === 'stub-sc-1'), 'Debe detectar escena < 50 palabras');
  assert.ok(report.issues.some((i) => i.id === 'dup-sc-1'), 'Debe detectar palabra duplicada ("el el")');
  assert.ok(report.issues.some((i) => i.id === 'spacing-sc-1'), 'Debe detectar espacios dobles/antes de punto');
  assert.ok(report.issues.some((i) => i.id === 'hyphen-sc-1'), 'Debe detectar "--" sin convertir');
  assert.ok(report.issues.some((i) => i.id === 'repeat-sc-1'), 'Debe detectar palabra repetida en exceso');
  assert.ok(report.issues.some((i) => i.id === 'unmentioned-ent-malakor'), 'Debe detectar antagonista sin menciones');
  assert.ok(report.issues.some((i) => i.id === 'orphan-event-ev-1'), 'Debe detectar evento huérfano en Timeline');
  assert.ok(report.score < 100 && report.score >= 0, 'El puntaje de salud debe calcularse entre 0 y 100');
  console.log(`   ✅ Auditoría de Continuidad y Estilo Editorial verificada (${report.issues.length} hallazgos, score ${report.score}/100).`);

  console.log('🎉 ¡Todas las pruebas del Bloque 4 pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('block4Features.test.ts');
if (isDirectExecution) {
  runBlock4Verification().catch((err) => {
    console.error('❌ Error en verificación del Bloque 4:', err);
    process.exit(1);
  });
}
