import assert from 'node:assert/strict';
import { applyCommentHighlights } from '../features/writing/editorDomUtils';
import {
  addSceneComment,
  clearMemorySceneCommentsForTest,
  deleteSceneComment,
  filterSceneComments,
  getSceneComments,
  normalizeQuotedText,
  toggleSceneCommentResolved,
} from '../features/writing/sceneComments';

export async function runSceneCommentsVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Comentarios de Revisión por Escena...');

  const projectId = 'proj-test-comments';
  const sceneId = 'scene-test-comments';
  clearMemorySceneCommentsForTest(projectId, sceneId);

  // 1. Normalización y recorte de citas largas (máximo 2000 caracteres)
  const longText = '   Kaelen   observó   ' + 'a'.repeat(2100);
  const normalized = normalizeQuotedText(longText);
  assert.ok(normalized.length <= 2000, `La cita normalizada no debe exceder 2000 chars (recibido ${normalized.length})`);
  assert.ok(normalized.startsWith('Kaelen observó '), 'Debe colapsar espacios repetidos en la cita');
  assert.ok(normalized.endsWith('…'), 'Debe agregar elipsis cuando se recorta texto largo');

  // 2. Creación y ordenamiento inicial (pendientes primero)
  addSceneComment(projectId, sceneId, {
    blockId: 'blk-1',
    quotedText: 'El portal brilló con intensidad.',
    body: 'Confirmar color del aura mágica respecto al capítulo 1.',
    category: 'continuity',
  });
  addSceneComment(projectId, sceneId, {
    blockId: 'blk-2',
    quotedText: 'Diálogo veloz entre guardias.',
    body: 'Pulir ritmo de réplicas.',
    category: 'pacing',
  });

  const list = getSceneComments(projectId, sceneId);
  assert.equal(list.length, 2, 'Deben existir 2 comentarios guardados en la escena');
  assert.ok(list.every((c) => !c.resolved), 'Los comentarios nuevos deben iniciar sin resolver');
  assert.equal(filterSceneComments(list, 'pending').length, 2, 'Filtro pending debe devolver 2');

  // 3. Resolver y reabrir comentarios
  const firstId = list[0].id;
  const afterResolve = toggleSceneCommentResolved(projectId, sceneId, firstId);
  assert.equal(filterSceneComments(afterResolve, 'resolved').length, 1, 'Debe haber 1 comentario resuelto');
  assert.equal(filterSceneComments(afterResolve, 'pending').length, 1, 'Debe quedar 1 comentario pendiente');
  assert.equal(afterResolve[0].resolved, false, 'Pendientes deben ordenarse antes que resueltos');

  const afterReopen = toggleSceneCommentResolved(projectId, sceneId, firstId);
  assert.equal(filterSceneComments(afterReopen, 'pending').length, 2, 'Al reabrir vuelven 2 pendientes');

  // 4. Eliminar comentario
  const afterDelete = deleteSceneComment(projectId, sceneId, firstId);
  assert.equal(afterDelete.length, 1, 'Después de eliminar debe quedar 1 comentario');

  // 5. Resaltado inline seguro (sin corromper @menciones ni mostrar comentarios resueltos)
  const sampleHtml =
    '<span class="mention" contenteditable="false" data-entity-id="ent-1">@Kaelen</span> caminó por el puente bajo la lluvia.';
  const highlightedHtml = applyCommentHighlights(
    sampleHtml,
    [
      {
        id: 'cmt-active',
        sceneId,
        blockId: 'blk-highlight',
        quotedText: 'bajo la lluvia',
        body: 'Reforzar sensación de frío',
        category: 'style',
        resolved: false,
        createdAt: Date.now(),
      },
      {
        id: 'cmt-resolved',
        sceneId,
        blockId: 'blk-highlight',
        quotedText: 'puente',
        body: 'Ya revisado',
        category: 'continuity',
        resolved: true,
        createdAt: Date.now(),
      },
    ],
    'blk-highlight',
  );
  assert.ok(
    highlightedHtml.includes('<span class="mention" contenteditable="false" data-entity-id="ent-1">@Kaelen</span>'),
    'Debe preservar intactas las etiquetas @mención',
  );
  assert.ok(
    highlightedHtml.includes('<mark class="comment-highlight" data-comment-id="cmt-active" data-comment-category="style">bajo la lluvia</mark>'),
    'Debe envolver la frase comentada activa en <mark class="comment-highlight">',
  );
  assert.ok(
    !highlightedHtml.includes('cmt-resolved'),
    'No debe resaltar comentarios marcados como resueltos',
  );

  const focusedOnlyHtml = applyCommentHighlights(
    sampleHtml,
    [
      {
        id: 'cmt-focus',
        sceneId,
        blockId: 'blk-highlight',
        quotedText: 'puente',
        body: 'Flash temporal',
        category: 'pacing',
        resolved: false,
        createdAt: Date.now(),
      },
      {
        id: 'cmt-other',
        sceneId,
        blockId: 'blk-highlight',
        quotedText: 'lluvia',
        body: 'No debe mostrarse con reviewMode=false',
        category: 'style',
        resolved: false,
        createdAt: Date.now(),
      },
    ],
    'blk-highlight',
    { reviewMode: false, focusedCommentId: 'cmt-focus' },
  );
  assert.ok(
    focusedOnlyHtml.includes('<mark class="comment-highlight comment-highlight-flash" data-comment-id="cmt-focus"'),
    'Debe resaltar con flash únicamente el comentario enfocado cuando reviewMode=false',
  );
  assert.ok(!focusedOnlyHtml.includes('cmt-other'), 'No debe resaltar otros comentarios cuando reviewMode=false');

  // 6. Resaltado continuo atravesando @menciones sin cortar antes/después
  const crossMentionHtml =
    'Ayer <span class="mention" contenteditable="false" data-entity-id="ent-1">@Kaelen</span> caminó por el puente.';
  const crossHighlighted = applyCommentHighlights(
    crossMentionHtml,
    [
      {
        id: 'cmt-cross',
        sceneId,
        blockId: 'blk-cross',
        quotedText: 'Ayer @Kaelen caminó',
        body: 'Verificar fecha exacta de la escena',
        category: 'continuity',
        resolved: false,
        createdAt: Date.now(),
      },
    ],
    'blk-cross',
  );
  assert.equal(
    crossHighlighted,
    '<mark class="comment-highlight" data-comment-id="cmt-cross" data-comment-category="continuity">Ayer <span class="mention" contenteditable="false" data-entity-id="ent-1">@Kaelen</span> caminó</mark> por el puente.',
    'El resaltado debe envolver continuamente texto + @mención + texto sin recortar ni romper etiquetas',
  );

  // 7. Resaltado multipárrafo a través de múltiples blockIds (borde inicial, intermedio con @mención y borde final)
  const multiComment = {
    id: 'cmt-multi',
    sceneId,
    blockId: 'blk-p1',
    blockIds: ['blk-p1', 'blk-p2', 'blk-p3'],
    quotedText: 'sealed scroll of @Elena Vance waiting at the gate of Aethelgard.',
    body: 'Revisar continuidad de este fragmento multipárrafo',
    category: 'lore' as const,
    resolved: false,
    createdAt: Date.now(),
  };
  const p1Out = applyCommentHighlights('She held the sealed scroll of', [multiComment], 'blk-p1');
  const p2Out = applyCommentHighlights(
    '<span class="mention" contenteditable="false" data-entity-id="e2">@Elena Vance</span> waiting at',
    [multiComment],
    'blk-p2',
  );
  const p3Out = applyCommentHighlights('the gate of Aethelgard. Nobody spoke.', [multiComment], 'blk-p3');

  assert.equal(
    p1Out,
    'She held the <mark class="comment-highlight" data-comment-id="cmt-multi" data-comment-category="lore">sealed scroll of</mark>',
    'Debe resaltar el sufijo seleccionado en el párrafo inicial',
  );
  assert.equal(
    p2Out,
    '<mark class="comment-highlight" data-comment-id="cmt-multi" data-comment-category="lore"><span class="mention" contenteditable="false" data-entity-id="e2">@Elena Vance</span> waiting at</mark>',
    'Debe resaltar por completo el párrafo intermedio preservando su @mención',
  );
  assert.equal(
    p3Out,
    '<mark class="comment-highlight" data-comment-id="cmt-multi" data-comment-category="lore">the gate of Aethelgard.</mark> Nobody spoke.',
    'Debe resaltar únicamente el prefijo seleccionado en el párrafo final',
  );

  clearMemorySceneCommentsForTest(projectId, sceneId);
  console.log('   ✅ Persistencia, normalización, resolución, filtros y resaltado inline verificados.');
  console.log('🎉 ¡Todas las pruebas de Comentarios de Revisión pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('sceneComments.test.ts');
if (isDirectExecution) {
  runSceneCommentsVerification().catch((err) => {
    console.error('❌ Error en verificación de Comentarios de Revisión:', err);
    process.exit(1);
  });
}
