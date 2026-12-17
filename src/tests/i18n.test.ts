import assert from 'node:assert/strict';
import { en } from '../i18n/locales/en';
import { es } from '../i18n/locales/es';
import { fr } from '../i18n/locales/fr';
import { it } from '../i18n/locales/it';
import { pt } from '../i18n/locales/pt';

export async function runI18nVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Paridad Multilingüe (i18n)...');

  const esKeys = Object.keys(es);
  const locales = { en, fr, it, pt };

  for (const [code, dict] of Object.entries(locales)) {
    const keys = Object.keys(dict);
    const missing = esKeys.filter((k) => !(k in dict));
    const extra = keys.filter((k) => !(k in es));

    assert.deepEqual(missing, [], `Idioma "${code}" tiene claves faltantes: ${missing.join(', ')}`);
    assert.deepEqual(extra, [], `Idioma "${code}" tiene claves sobrantes: ${extra.join(', ')}`);

    for (const [key, val] of Object.entries(dict)) {
      assert.equal(typeof val, 'string', `${code}.${key} debe ser string`);
      assert.ok(val.trim().length > 0, `${code}.${key} no debe estar vacío`);
    }
  }

  console.log(`   ✅ Paridad exacta verificada en los 5 idiomas (${esKeys.length} claves cada uno).`);
  console.log('🎉 ¡Todas las pruebas de i18n pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('i18n.test.ts');
if (isDirectExecution) {
  runI18nVerification().catch((err) => {
    console.error('❌ Error en verificación de i18n:', err);
    process.exit(1);
  });
}
