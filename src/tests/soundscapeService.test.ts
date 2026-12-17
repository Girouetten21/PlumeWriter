import assert from 'node:assert/strict';
import {
  SOUNDSCAPE_PRESETS,
  clampVolume,
  generateBrownNoiseSamples,
  generatePinkNoiseSamples,
  generateWhiteNoiseSamples,
  loadSoundscapePrefs,
} from '../services/soundscapeService';

function assertValidAudioBuffer(samples: Float32Array, expectedLength: number, label: string): void {
  assert.equal(samples.length, expectedLength, `${label}: longitud exacta esperada (${expectedLength})`);
  let nonZeroCount = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const val = samples[i];
    assert.ok(Number.isFinite(val), `${label}: muestra #${i} debe ser finita`);
    assert.ok(val >= -1 && val <= 1, `${label}: muestra #${i} fuera de rango [-1, 1]: ${val}`);
    if (Math.abs(val) > 1e-6) nonZeroCount += 1;
  }
  assert.ok(nonZeroCount > expectedLength * 0.5, `${label}: el búfer debe contener señal útil`);
}

export async function runSoundscapeVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Ambiente Sonoro Procedural (Soundscape)...');

  assert.equal(SOUNDSCAPE_PRESETS.length, 4, 'Deben existir 4 presets ambientales');
  assert.deepEqual(
    SOUNDSCAPE_PRESETS.map((p) => p.id),
    ['lofi_pad', 'binaural', 'rain', 'fireplace'],
    'IDs de presets deben coincidir',
  );

  const length = 2048;
  assertValidAudioBuffer(generateWhiteNoiseSamples(length), length, 'WhiteNoise');
  assertValidAudioBuffer(generatePinkNoiseSamples(length), length, 'PinkNoise');
  assertValidAudioBuffer(generateBrownNoiseSamples(length), length, 'BrownNoise');

  assert.equal(clampVolume(-0.5), 0);
  assert.equal(clampVolume(0.5), 0.5);
  assert.equal(clampVolume(2), 1);
  assert.equal(clampVolume(Number.NaN), 0.5);

  const defaultPrefs = loadSoundscapePrefs();
  assert.equal(defaultPrefs.preset, 'lofi_pad');
  assert.ok(defaultPrefs.volume >= 0 && defaultPrefs.volume <= 1);

  console.log('   ✅ Presets, síntesis de ruido (blanco/rosa/marrón), clampVolume y preferencias verificados.');
  console.log('🎉 ¡Todas las pruebas de Ambiente Sonoro pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('soundscapeService.test.ts');
if (isDirectExecution) {
  runSoundscapeVerification().catch((err) => {
    console.error('❌ Error en verificación de Soundscape:', err);
    process.exit(1);
  });
}
