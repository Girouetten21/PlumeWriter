import assert from 'node:assert/strict';
import { computeParagraphDiff } from '../features/writing/sceneVersions';

export async function runSceneVersionsVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Versionado por Escena y Diff...');

  // 1. Texto idéntico
  const same = computeParagraphDiff('Párrafo uno.\nPárrafo dos.', 'Párrafo uno.\nPárrafo dos.');
  assert.equal(same.addedCount, 0);
  assert.equal(same.removedCount, 0);
  assert.equal(same.unchangedCount, 2);

  // 2. Párrafos añadidos y eliminados
  const diff = computeParagraphDiff(
    'Inicio de la escena.\nLínea antigua eliminada.\nCierre.',
    'Inicio de la escena.\nLínea nueva reescrita.\nOtro párrafo agregado.\nCierre.'
  );
  assert.equal(diff.unchangedCount, 2, 'Debe mantener Inicio y Cierre sin cambios');
  assert.equal(diff.removedCount, 1, 'Debe detectar 1 párrafo eliminado');
  assert.equal(diff.addedCount, 2, 'Debe detectar 2 párrafos añadidos');
  assert.ok(diff.lines.some((l) => l.type === 'removed' && l.text === 'Línea antigua eliminada.'));
  assert.ok(diff.lines.some((l) => l.type === 'added' && l.text === 'Línea nueva reescrita.'));

  console.log('   ✅ Motor LCS de comparación párrafo a párrafo verificado.');
  console.log('🎉 ¡Todas las pruebas de Versionado por Escena pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('sceneVersions.test.ts');
if (isDirectExecution) {
  runSceneVersionsVerification().catch((err) => {
    console.error('❌ Error en verificación de Scene Versions:', err);
    process.exit(1);
  });
}
