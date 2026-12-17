import assert from 'node:assert/strict';
import { validateEntity, validateProject } from '../db/db';
import { toast, useToastStore } from '../stores/useToast';
import type { Entity, GoalCategory, Project } from '../types';

/**
 * Pruebas unitarias para:
 * 1. Persistencia y validación Zod de `project.goals`
 * 2. Persistencia y validación Zod de `entity.gallery`
 * 3. Store reactivo de notificaciones flotantes (`useToastStore` & `toast`)
 */
export async function runGoalsAndToastVerification(): Promise<void> {
  console.log('🧪 Iniciando verificación de Metas, Galería y Notificaciones Toast...');

  // 1. Validación de project.goals en Zod
  const categories: GoalCategory[] = ['writing', 'characters', 'lore', 'revision', 'milestone'];
  const baseProject: Project = {
    id: 'proj-goals-1',
    title: 'Crónicas del Horizonte',
    universeTag: 'Fantasía Épica',
    status: 'Active Draft',
    statusColor: 'green',
    totalWords: 12000,
    targetWords: 80000,
    chapterCount: 4,
    coverImage: '',
    updatedAt: '2026-11-27T12:00:00Z',
    acts: [],
    goals: categories.map((category, index) => ({
      id: `goal-${index}`,
      title: `Meta de ${category}`,
      category,
      completed: index % 2 === 0,
      dueDate: index === 0 ? '2026-12-31' : undefined,
      createdAt: '2026-11-27T12:00:00Z',
    })),
  };

  const parsedProject = validateProject(baseProject);
  assert.equal(parsedProject.goals?.length, 5, 'validateProject debe preservar las 5 metas del proyecto');
  assert.equal(parsedProject.goals?.[0].dueDate, '2026-12-31', 'dueDate opcional debe preservarse');
  assert.equal(parsedProject.goals?.[1].completed, false, 'Estado completed debe preservarse');

  assert.throws(
    () =>
      validateProject({
        ...baseProject,
        goals: [
          {
            id: 'goal-bad-cat',
            title: 'Meta inválida',
            category: 'invalid_category',
            completed: false,
            createdAt: '2026-11-27T12:00:00Z',
          },
        ],
      }),
    'validateProject debe rechazar categorías de metas inválidas'
  );

  assert.throws(
    () =>
      validateProject({
        ...baseProject,
        goals: [
          {
            id: 'goal-missing-fields',
            category: 'writing',
            completed: false,
          },
        ],
      }),
    'validateProject debe rechazar metas sin title o createdAt'
  );
  console.log('   ✅ Validación y preservación de project.goals verificadas.');

  // 2. Validación de entity.gallery en Zod
  const entityWithGallery: Entity = {
    id: 'ent-gallery-1',
    name: 'Lyra Vance',
    type: 'character',
    description: 'Cartógrafa estelar.',
    tags: ['protagonista'],
    gallery: [
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'https://example.com/lyra-concept.png',
    ],
  };

  const parsedEntity = validateEntity(entityWithGallery);
  assert.equal(parsedEntity.gallery?.length, 2, 'validateEntity debe preservar el arreglo gallery');
  assert.equal(
    parsedEntity.gallery?.[1],
    'https://example.com/lyra-concept.png',
    'validateEntity debe conservar las URLs de gallery'
  );

  assert.throws(
    () =>
      validateEntity({
        ...entityWithGallery,
        gallery: [123, true],
      }),
    'validateEntity debe rechazar valores no-string en gallery'
  );
  console.log('   ✅ Validación y preservación de entity.gallery verificadas.');

  // 3. Store reactivo de Toasts (con duration: 0 para no dejar timers activos)
  useToastStore.getState().clearToasts();
  assert.equal(useToastStore.getState().toasts.length, 0);

  const id1 = toast.success('Manuscrito guardado', 'Guardado', 0);
  const id2 = toast.info('Sincronizando', undefined, 0);
  const id3 = toast.warning('Espacio bajo', undefined, 0);
  const id4 = toast.error('Fallo de red', 'Error', 0);

  let current = useToastStore.getState().toasts;
  assert.equal(current.length, 4);
  assert.deepEqual(
    current.map((item) => item.type),
    ['success', 'info', 'warning', 'error']
  );

  // Añadir 2 más para verificar el límite máximo de 5 toasts simultáneos (slice(-4) + 1)
  toast.info('Toast 5', undefined, 0);
  const id6 = toast.success('Toast 6', undefined, 0);
  current = useToastStore.getState().toasts;
  assert.equal(current.length, 5, 'El store debe limitar a 5 toasts simultáneos');
  assert.equal(current.some((item) => item.id === id1), false, 'El toast más antiguo debe ser desplazado');
  assert.equal(current.some((item) => item.id === id6), true, 'El toast más reciente debe permanecer');

  // Eliminar uno específico y luego limpiar todos
  useToastStore.getState().removeToast(id2);
  useToastStore.getState().removeToast(id3);
  useToastStore.getState().removeToast(id4);
  assert.equal(useToastStore.getState().toasts.length, 2);

  useToastStore.getState().clearToasts();
  assert.equal(useToastStore.getState().toasts.length, 0);
  console.log('   ✅ Store de toasts (helpers, límite de 5, removeToast y clearToasts) verificado.');

  console.log('🎉 ¡Todas las pruebas de Metas, Galería y Toast pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('goalsAndToast.test.ts');
if (isDirectExecution) {
  runGoalsAndToastVerification().catch((err) => {
    console.error('❌ Error en verificación de Metas y Toast:', err);
    process.exit(1);
  });
}
