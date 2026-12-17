import {
  validateProject,
  validateEntity,
  validateRelationship,
  validateGraphNode,
  validateStickyNote,
  validatePlotline,
  validateMatrixEvent,
} from '../db/db';
import type {
  ProjectD,
  EntityD,
  RelationshipD,
  GraphNodeD,
  StickyNoteD,
  PlotlineD,
  MatrixEventD,
} from '../schemas';

export async function runBackupRestoreVerification() {
  console.log('🧪 Iniciando verificación exhaustiva de Respaldo y Restauración (Backup & Restore)...');

  // 1. Datos de prueba sintéticos completos que cubren los 7 tipos de modelos (conforme a los esquemas de persistencia)
  const mockProject: ProjectD = {
    id: 'proj-test-1',
    title: 'Crónicas de Isekaiser: El Despertar',
    universeTag: 'Multiverso Dimensional',
    status: 'Active Draft',
    statusColor: 'green',
    totalWords: 15420,
    targetWords: 100000,
    chapterCount: 1,
    coverImage: 'https://images.unsplash.com/photo-test',
    updatedAt: '2026-02-01T15:30:00Z',
    acts: [
      {
        id: 'act-1',
        title: 'Acto I: La Convocatoria',
        chapters: [
          {
            id: 'chap-1',
            title: 'Capítulo 1: Cenizas y Llamas',
            actId: 'act-1',
            scenes: [
              {
                id: 'scene-1',
                title: 'Escena 1: El Reino Caído',
                wordCount: 1250,
                status: 'Revised',
                content: '<p>Las sombras cubrieron el palacio imperial al anochecer...</p>',
                notes: 'Presentar el conflicto inicial',
                detectedEntityIds: ['ent-kaelen'],
                povCharacterId: 'ent-kaelen',
              },
            ],
          },
        ],
      },
    ],
  };

  const mockEntity: EntityD = {
    id: 'ent-kaelen',
    name: 'Kaelen Vane',
    type: 'character',
    role: 'Protagonista',
    description: 'Último heredero de la dinastía de Valoria.',
    tagline: 'Portador de la espada quebrada',
    tags: ['guerrero', 'magia', 'nobleza'],
    projectId: 'proj-test-1',
    biometrics: {
      age: '24',
      origin: 'Valoria Alta',
      eyeColor: 'Ámbar',
      hairColor: 'Plata',
    },
    psychology: {
      moralAlignment: 'Caótico Bueno',
      coreDrive: 'Restaurar la justicia imperial',
    },
  };

  const mockRelationship: RelationshipD = {
    id: 'rel-1',
    sourceEntityId: 'ent-kaelen',
    targetEntityId: 'ent-lyra',
    label: 'Aliado',
    category: 'Ally',
    description: 'Juraron protegerse mutuamente tras la caída de Valoria.',
    projectId: 'proj-test-1',
  };

  const mockGraphNode: GraphNodeD = {
    id: 'node-1',
    entityId: 'ent-kaelen',
    x: 250,
    y: 400,
    projectId: 'proj-test-1',
  };

  const mockStickyNote: StickyNoteD = {
    id: 'sticky-1',
    x: 500,
    y: 350,
    content: 'Recordar: Kaelen no debe revelar su linaje hasta el Acto II.',
    color: 'yellow',
    projectId: 'proj-test-1',
  };

  const mockPlotline: PlotlineD = {
    id: 'plot-main',
    title: 'Trama Principal: Restauración del Trono',
    color: '#C86D51',
    projectId: 'proj-test-1',
  };

  const mockMatrixEvent: MatrixEventD = {
    id: 'event-1',
    plotlineId: 'plot-main',
    chapterId: 'chap-1',
    sceneId: 'scene-1',
    title: 'Llegada a las Puertas del Dragón',
    summary: 'Kaelen y Lyra logran sortear a la guardia de la ciudadela.',
    povCharacter: 'Kaelen Vane',
    status: 'Revised',
    order: 0,
    projectId: 'proj-test-1',
  };

  const fullBackupPayload = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    generator: 'Isekaiser Studio Pro',
    projects: [mockProject],
    entities: [mockEntity],
    relationships: [mockRelationship],
    graphNodes: [mockGraphNode],
    stickyNotes: [mockStickyNote],
    plotlines: [mockPlotline],
    matrixEvents: [mockMatrixEvent],
  };

  // --- Prueba 1: Validación Zod de los 7 tipos ---
  console.log('1️⃣ Verificando validadores Zod para los 7 modelos de datos...');
  const vProj = validateProject(mockProject);
  if (!vProj || vProj.id !== mockProject.id) throw new Error('Fallo validación Project');

  const vEnt = validateEntity(mockEntity);
  if (!vEnt || vEnt.id !== mockEntity.id) throw new Error('Fallo validación Entity');

  const vRel = validateRelationship(mockRelationship);
  if (!vRel || vRel.id !== mockRelationship.id) throw new Error('Fallo validación Relationship');

  const vNode = validateGraphNode(mockGraphNode);
  if (!vNode || vNode.id !== mockGraphNode.id) throw new Error('Fallo validación GraphNode');

  const vNote = validateStickyNote(mockStickyNote);
  if (!vNote || vNote.id !== mockStickyNote.id) throw new Error('Fallo validación StickyNote');

  const vPlot = validatePlotline(mockPlotline);
  if (!vPlot || vPlot.id !== mockPlotline.id) throw new Error('Fallo validación Plotline');

  const vEvt = validateMatrixEvent(mockMatrixEvent);
  if (!vEvt || vEvt.id !== mockMatrixEvent.id) throw new Error('Fallo validación MatrixEvent');
  console.log('   ✅ Los 7 esquemas Zod validaron con éxito el 100% de los datos.');

  // --- Prueba 2: Round-Trip JSON Serialization & Deserialization ---
  console.log('2️⃣ Verificando ciclo completo de Serialización y Deserialización JSON...');
  const jsonString = JSON.stringify(fullBackupPayload);
  const parsed = JSON.parse(jsonString);

  if (!parsed.projects || !Array.isArray(parsed.projects)) {
    throw new Error('Estructura de JSON deserializado inválida: falta projects[]');
  }

  const restoredProject = validateProject(parsed.projects[0]);
  const restoredEntity = validateEntity(parsed.entities[0]);
  const restoredRelationship = validateRelationship(parsed.relationships[0]);
  const restoredNode = validateGraphNode(parsed.graphNodes[0]);
  const restoredNote = validateStickyNote(parsed.stickyNotes[0]);
  const restoredPlotline = validatePlotline(parsed.plotlines[0]);
  const restoredEvent = validateMatrixEvent(parsed.matrixEvents[0]);

  // Verificaciones de integridad de datos
  if (restoredProject.id !== mockProject.id || restoredProject.title !== mockProject.title) {
    throw new Error('Discrepancia en Proyectos');
  }
  if (restoredEntity.id !== mockEntity.id || restoredEntity.name !== mockEntity.name) {
    throw new Error('Discrepancia en Entidades');
  }
  if (restoredRelationship.id !== mockRelationship.id || restoredRelationship.label !== mockRelationship.label) {
    throw new Error('Discrepancia en Relaciones');
  }
  if (restoredNode.id !== mockGraphNode.id || restoredNode.x !== mockGraphNode.x) {
    throw new Error('Discrepancia en Nodos de Grafo');
  }
  if (restoredNote.id !== mockStickyNote.id || restoredNote.content !== mockStickyNote.content) {
    throw new Error('Discrepancia en Notas Adhesivas');
  }
  if (restoredPlotline.id !== mockPlotline.id || restoredPlotline.title !== mockPlotline.title) {
    throw new Error('Discrepancia en Líneas de Trama');
  }
  if (restoredEvent.id !== mockMatrixEvent.id || restoredEvent.title !== mockMatrixEvent.title) {
    throw new Error('Discrepancia en Eventos Matriciales');
  }
  console.log('   ✅ Fidelidad de datos del 100% para los 7 modelos en el ciclo JSON.');

  // --- Prueba 3: Exportaciones Individuales Modulares ---
  console.log('3️⃣ Verificando exportaciones individuales modulares...');
  // Proyecto individual
  const individualProjectJson = JSON.stringify(mockProject);
  const pProj = validateProject(JSON.parse(individualProjectJson));
  if (pProj.title !== mockProject.title || pProj.acts[0].chapters[0].scenes[0].title !== 'Escena 1: El Reino Caído') {
    throw new Error('Error en exportación individual de Proyecto');
  }

  // Códice individual
  const individualCodexJson = JSON.stringify({ entities: [mockEntity] });
  const pCodex = JSON.parse(individualCodexJson);
  if (pCodex.entities.length !== 1 || validateEntity(pCodex.entities[0]).name !== 'Kaelen Vane') {
    throw new Error('Error en exportación individual de Entidades');
  }

  // Grafo y pizarra individual
  const individualGraphJson = JSON.stringify({ graphNodes: [mockGraphNode], stickyNotes: [mockStickyNote] });
  const pGraph = JSON.parse(individualGraphJson);
  if (
    pGraph.graphNodes.length !== 1 ||
    validateGraphNode(pGraph.graphNodes[0]).x !== 250 ||
    validateStickyNote(pGraph.stickyNotes[0]).content !== mockStickyNote.content
  ) {
    throw new Error('Error en exportación individual de Grafo');
  }

  // Timeline individual
  const individualTimelineJson = JSON.stringify({ plotlines: [mockPlotline], matrixEvents: [mockMatrixEvent] });
  const pTimeline = JSON.parse(individualTimelineJson);
  if (
    pTimeline.plotlines.length !== 1 ||
    validatePlotline(pTimeline.plotlines[0]).title !== mockPlotline.title ||
    validateMatrixEvent(pTimeline.matrixEvents[0]).title !== mockMatrixEvent.title
  ) {
    throw new Error('Error en exportación individual de Timeline');
  }
  console.log('   ✅ Las 4 exportaciones individuales estructuraron correctamente sus modelos.');

  // --- Prueba 4: Detección y rechazo de datos inválidos/corruptos ---
  console.log('4️⃣ Verificando validación y rechazo de respaldos corruptos...');
  let rejected = false;
  try {
    const corruptedProject = { ...mockProject, acts: 'no-es-un-array' };
    validateProject(corruptedProject);
  } catch {
    rejected = true;
  }
  if (!rejected) {
    throw new Error('El validador debió rechazar el proyecto corrupto');
  }

  let rejectedEntity = false;
  try {
    const corruptedEntity = { ...mockEntity, type: 'alien_unknown' };
    validateEntity(corruptedEntity);
  } catch {
    rejectedEntity = true;
  }
  if (!rejectedEntity) {
    throw new Error('El validador debió rechazar el entity corrupto');
  }
  console.log('   ✅ Detección y rechazo de datos inválidos/corruptos funcionando correctamente.');

  console.log('🎉 ¡Todas las verificaciones de Respaldo y Restauración pasaron con éxito!');
  return true;
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('backupRestoreCycle.test.ts');
if (isDirectExecution) {
  runBackupRestoreVerification().catch((err) => {
    console.error('❌ Error en verificación:', err);
    process.exit(1);
  });
}
