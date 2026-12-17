import { createZipArchive, calculateCrc32 } from '../lib/zipWriter';

async function testZip() {
  console.log('🧪 Probando generador ZIP nativo...');

  // Test CRC32
  const text = '123456789';
  const encoder = new TextEncoder();
  const crc = calculateCrc32(encoder.encode(text));
  if (crc !== 0xcbf43926) {
    throw new Error(`CRC32 incorrecto: obtenido ${crc.toString(16)}, esperado cbf43926`);
  }
  console.log('   ✅ CRC32 verificado con valor estándar.');

  // Test Zip creation
  const blob = await createZipArchive([
    { name: 'hello.txt', data: 'Hola Mundo desde Isekaiser!' },
    { name: 'data/test.json', data: JSON.stringify({ ok: true, version: 1 }) },
  ]);

  if (!blob || blob.size === 0) {
    throw new Error('Blob ZIP vacío');
  }

  const arrayBuffer = await blob.arrayBuffer();
  const view = new DataView(arrayBuffer);
  const signature = view.getUint32(0, true);
  if (signature !== 0x04034b50) {
    throw new Error(`Firma ZIP inválida: ${signature.toString(16)}`);
  }

  console.log(`   ✅ Archivo ZIP generado correctamente. Tamaño: ${blob.size} bytes.`);
  console.log('🎉 ¡Prueba de ZIP nativo superada!');
}

testZip().catch((e) => {
  console.error('Error en test de ZIP:', e);
  process.exit(1);
});
