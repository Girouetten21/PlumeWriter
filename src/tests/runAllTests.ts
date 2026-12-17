/**
 * Suite unificada de pruebas de Isekaiser
 * Ejecuta secuencialmente las suites de verificación de motor de hojas/paginado,
 * telemetría narrativa, pipeline de importación (.md / .docx), generador ZIP,
 * ciclo de respaldo/restauración, snapshots/ZIP portable y metas/galería/toasts.
 */

async function runSuite() {
  console.log('============================================================');
  console.log('🚀 EJECUTANDO SUITE DE PRUEBAS DE ISEKAISER');
  console.log('============================================================\n');

  await import('./paginationEngine.test');
  console.log('');
  await import('./telemetryService.test');
  console.log('');
  await import('./importPipeline.test');
  console.log('');
  await import('./zipWriter.test');
  console.log('');

  const { runBackupRestoreVerification } = await import('./backupRestoreCycle.test');
  await runBackupRestoreVerification();
  console.log('');

  const { runSnapshotsAndZipVerification } = await import('./snapshotsAndZip.test');
  await runSnapshotsAndZipVerification();
  console.log('');

  const { runGoalsAndToastVerification } = await import('./goalsAndToast.test');
  await runGoalsAndToastVerification();
  console.log('');

  const { runBlock4Verification } = await import('./block4Features.test');
  await runBlock4Verification();
  console.log('');

  const { runSceneVersionsVerification } = await import('./sceneVersions.test');
  await runSceneVersionsVerification();
  console.log('');

  const { runTtsVerification } = await import('./ttsService.test');
  await runTtsVerification();

  console.log('\n-----------------------------------------');
  const { runSceneCommentsVerification } = await import('./sceneComments.test');
  await runSceneCommentsVerification();

  console.log('\n-----------------------------------------');
  const { runSoundscapeVerification } = await import('./soundscapeService.test');
  await runSoundscapeVerification();

  console.log('\n-----------------------------------------');
  const { runI18nVerification } = await import('./i18n.test');
  await runI18nVerification();
}

runSuite().catch((err) => {
  console.error('❌ Fallo en la suite de pruebas:', err);
  process.exit(1);
});
