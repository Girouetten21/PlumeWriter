import {
  computeGeometry,
  getPageSize,
  DEFAULT_MARGINS,
  MARGIN_PRESETS,
} from '../features/writing/geometry';
import {
  makeBlock,
  ensureBlocks,
  countWords,
  applyBlockFormat,
  applyBlockAlignment,
} from '../features/writing/blocks';
import {
  paginateBlocks,
  buildPaginationOptions,
  LINE_HEIGHT_PX,
} from '../features/writing/pagination';
import {
  combineAllPagesIntoBlocks,
  extractMentionedEntityIds,
  detectMentions,
  escapeHtml,
} from '../features/writing/editorDomUtils';
import type { Entity } from '../types';

async function runPaginationVerification() {
  console.log('📄 Iniciando verificación del Motor de Hojas y Paginación (Writing Studio)...');

  // 1. Geometría milimétrica de hojas (Carta, A4, Orientación)
  console.log('1️⃣ Verificando geometría de hojas (Carta, A4, Landscape)...');
  const letterSize = getPageSize('letter');
  const letterGeo = computeGeometry(letterSize, 'portrait', DEFAULT_MARGINS);
  if (letterGeo.widthPx !== 816 || letterGeo.heightPx !== 1056) {
    throw new Error(`Geometría Letter incorrecta: ${letterGeo.widthPx}x${letterGeo.heightPx}`);
  }
  if (letterGeo.usableWidthPx !== 624 || letterGeo.usableHeightPx !== 864) {
    throw new Error(`Área útil Letter incorrecta: ${letterGeo.usableWidthPx}x${letterGeo.usableHeightPx}`);
  }

  const landscapeGeo = computeGeometry(letterSize, 'landscape', MARGIN_PRESETS.narrow);
  if (landscapeGeo.widthPx !== 1056 || landscapeGeo.heightPx !== 816) {
    throw new Error(`Geometría Landscape incorrecta: ${landscapeGeo.widthPx}x${landscapeGeo.heightPx}`);
  }
  console.log('   ✅ Geometría de hojas (Letter 816x1056px, área útil 624x864px, Landscape) validada.');

  // 2. Bloques, Formato Focalizado y Conteo de Palabras
  console.log('2️⃣ Verificando operaciones de bloques, formato focalizado y conteo...');
  const b1 = makeBlock('paragraph', 'El caballero caminó por el bosque sombrío.', 'left', 'b-1');
  const b2 = makeBlock('paragraph', 'La torre brillaba en el horizonte.', 'left', 'b-2');
  const bBreak = makeBlock('pageBreak', '', 'left', 'b-break');
  const blocks = [b1, bBreak, b2];

  const words = countWords(blocks);
  if (words !== 13) {
    throw new Error(`Conteo de palabras incorrecto: esperado 13, obtenido ${words}`);
  }

  // Formato H1 solo al bloque 1 (sin afectar al bloque 2)
  const formatted = applyBlockFormat(blocks, ['b-1'], 'heading1');
  if (formatted[0].type !== 'heading1' || formatted[2].type !== 'paragraph') {
    throw new Error('applyBlockFormat afectó bloques fuera de la selección');
  }
  // Toggle de H1 -> vuelve a paragraph
  const toggledBack = applyBlockFormat(formatted, ['b-1'], 'heading1');
  if (toggledBack[0].type !== 'paragraph') {
    throw new Error('Toggle de formato de bloque falló');
  }

  const aligned = applyBlockAlignment(blocks, ['b-2'], 'justify');
  if (aligned[2].align !== 'justify' || aligned[0].align !== 'left') {
    throw new Error('applyBlockAlignment falló');
  }
  console.log('   ✅ Bloques, formato focalizado y alineación verificados.');

  // 3. Paginación determinista, división de párrafos largos y saltos de página
  console.log('3️⃣ Verificando motor de paginación, saltos forzados y división de párrafos...');
  const pagOptions = buildPaginationOptions(letterGeo, null, LINE_HEIGHT_PX);

  // Salto de página manual (Ctrl+Enter) debe separar b1 y b2 en dos hojas distintas
  const pagesWithBreak = paginateBlocks(blocks, pagOptions);
  if (pagesWithBreak.length !== 2) {
    throw new Error(`Salto de página manual falló: esperado 2 hojas, obtenido ${pagesWithBreak.length}`);
  }
  if (pagesWithBreak[0].blocks[0].block.id !== 'b-1' || pagesWithBreak[1].blocks[0].block.id !== 'b-2') {
    throw new Error('Distribución de bloques tras pageBreak incorrecta');
  }

  // Párrafo extenso que excede la capacidad de 1 hoja (se divide en partIndex 0 y 1 y se recombina sin pérdida)
  const longParagraphText = Array.from(
    { length: 45 },
    (_, i) => `Línea narrativa número ${i + 1} del manuscrito épico con suficientes palabras para ocupar espacio.`
  ).join('\n');
  const longBlock = makeBlock('paragraph', longParagraphText, 'justify', 'b-long');
  const multiPages = paginateBlocks([longBlock], pagOptions);

  if (multiPages.length < 2) {
    throw new Error(`Párrafo largo de 45 líneas no se paginó en múltiples hojas (hojas: ${multiPages.length})`);
  }
  if (multiPages[0].blocks[0].partIndex !== 0 || multiPages[1].blocks[0].partIndex !== 1) {
    throw new Error('partIndex en bloque dividido es incorrecto');
  }
  if (multiPages[0].blocks[0].totalParts !== multiPages.length) {
    throw new Error('totalParts no coincide con el total de partes paginadas');
  }

  // Recombinación sin pérdida de texto ni saltos de línea (joinPrev)
  const rawEntries = multiPages.map((p) =>
    p.blocks.map((pb) => ({
      id: pb.block.id,
      type: pb.block.type,
      text: pb.text,
      partIndex: pb.partIndex,
      align: pb.block.align,
      joinPrev: pb.joinPrev,
    }))
  );
  const recombined = combineAllPagesIntoBlocks(rawEntries);
  if (recombined.length !== 1 || recombined[0].text !== longParagraphText) {
    throw new Error('La recombinación de bloques divididos entre páginas alteró el texto original');
  }
  console.log(`   ✅ Paginación multipágina (${multiPages.length} hojas) y recombinación 100% sin pérdida verificadas.`);

  // 4. Detección y renderizado de @Menciones
  console.log('4️⃣ Verificando detección de @Menciones en las hojas...');
  const sampleEntities: Entity[] = [
    { id: 'ent-1', name: 'Lyra Belacqua', type: 'character', description: '' },
    { id: 'ent-2', name: 'Lyra', type: 'character', description: '' },
    { id: 'ent-3', name: 'Aethelgard', type: 'location', description: '' },
  ];
  const sampleText = 'En @Aethelgard, @Lyra Belacqua habló con @Lyra.';
  const mentionedIds = extractMentionedEntityIds(sampleText, sampleEntities);
  if (mentionedIds.length !== 3 || !mentionedIds.includes('ent-1') || !mentionedIds.includes('ent-2') || !mentionedIds.includes('ent-3')) {
    throw new Error(`Detección de menciones falló: ${JSON.stringify(mentionedIds)}`);
  }
  const htmlMentions = detectMentions(escapeHtml(sampleText), sampleEntities);
  if (!htmlMentions.includes('data-entity-id="ent-1"') || !htmlMentions.includes('contenteditable="false"')) {
    throw new Error('Renderizado de chips @mention inmutables falló');
  }
  console.log('   ✅ Chips de @Menciones inmutables y priorización de nombres largos verificados.');

  console.log('🎉 ¡Todas las verificaciones del Motor de Hojas y Paginación pasaron con éxito!');
}

runPaginationVerification().catch((err) => {
  console.error('❌ Error en la verificación del motor de paginación:', err);
  process.exit(1);
});

