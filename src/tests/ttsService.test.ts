import assert from 'node:assert/strict';
import { splitBlocksIntoTtsChunks } from '../services/ttsService';

export async function runTtsVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Lectura en Voz Alta (TTS Chunker)...');

  const chunks = splitBlocksIntoTtsChunks(
    [
      { id: 'b1', text: '' },
      { id: 'b2', text: '   ' },
      { id: 'b3', text: '@Kaelen caminó hacia el puente. La lluvia caía sin tregua sobre Valoria.' },
      {
        id: 'b4',
        text: 'Esta es una oración deliberadamente extensa diseñada para comprobar que el divisor automático segmenta fragmentos que superan el máximo configurado sin perder palabras ni cortar el identificador del bloque origen.',
      },
    ],
    90
  );

  assert.ok(chunks.length >= 4, `Se esperaban >= 4 fragmentos, obtenidos ${chunks.length}`);
  assert.ok(
    chunks.every((c) => !c.text.includes('@')),
    'Los prefijos @ de menciones deben limpiarse para una lectura natural'
  );
  assert.ok(
    chunks.every((c) => c.text.length <= 90),
    'Ningún fragmento debe superar maxChunkChars=90'
  );
  assert.equal(chunks[0].blockId, 'b3', 'Debe omitir bloques vacíos y preservar blockId');
  assert.ok(chunks.some((c) => c.blockId === 'b4'), 'Debe preservar blockId para párrafos largos');

  console.log(`   ✅ Segmentación segura en ${chunks.length} fragmentos TTS verificada.`);
  console.log('🎉 ¡Todas las pruebas de TTS pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('ttsService.test.ts');
if (isDirectExecution) {
  runTtsVerification().catch((err) => {
    console.error('❌ Error en verificación de TTS:', err);
    process.exit(1);
  });
}
