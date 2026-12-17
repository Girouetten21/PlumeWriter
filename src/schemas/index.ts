import { z } from 'zod';

/**
 * ESQUEMAS ZOD — Isekaiser
 * =========================
 *
 * ¿POR QUÉ ESTOS ESQUEMAS?
 * ------------------------
 * Los tipos de `../types` solo existen en compile-time (TypeScript). Cuando
 * guardamos y leemos datos de IndexedDB (Dexie), los datos llegan como JSON
 * en runtime, donde TS ya NO nos protege. Un archivo corrupto o una versión
 * antigua podrían romper la app silenciosamente.
 *
 * Zod nos da la MISMA forma que los tipos de TS pero VALIDADA EN TIEMPO DE
 * EJECUCIÓN. Con estas funciones de esquema:
 *  - `safeParse(...)` devuelve `{ success, data }` y rechaza datos inválidos.
 *  - `.somehow` evitar que un archivo corrupto "entre" al almacén.
 *  - Definen el contrato exacto de persistencia, con migraciones a futuro.
 *
 * Nota: estos esquemas son el "cristal" del almacén. Si cambias en `types.ts`,
 * cambia también estos esquemas para que la validación siga el modelo.
 */

// ---------------------------------------------------------------------------
// ENTIDAD (Personaje / Lugar / Objeto / Facción / Sistema mágico)
// ---------------------------------------------------------------------------
export const biometricsSchema = z.object({
  height: z.string().optional(),
  bloodType: z.string().optional(),
  age: z.string().optional(),
  birthDate: z.string().optional(),
  skinColor: z.string().optional(),
  eyeColor: z.string().optional(),
  hairColor: z.string().optional(),
  origin: z.string().optional(),
  habitualGestures: z.array(z.string()).optional(),
});

export const psychologySchema = z.object({
  phobias: z.array(z.string()).optional(),
  moralAlignment: z.string().optional(),
  moralScore: z.number().int().min(0).max(100).optional(),
  pastTrauma: z.string().optional(),
  favoriteFoods: z.array(z.string()).optional(),
  dislikes: z.array(z.string()).optional(),
  coreDrive: z.string().optional(),
});

export const entitySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['character', 'location', 'artifact', 'faction', 'magic_system']),
  role: z.string().optional(),
  avatar: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string(),
  projectId: z.string().optional(),
  standAbility: z.string().optional(),
  biometrics: biometricsSchema.optional(),
  psychology: psychologySchema.optional(),
  skills: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  gallery: z.array(z.string()).optional(),
});
export type EntityD = z.infer<typeof entitySchema>;

// ---------------------------------------------------------------------------
// ESTRUCTURA DEL MANUSCRITO: Project → Act → Chapter → Scene
// ---------------------------------------------------------------------------
export const blockSchema = z.object({
  id: z.string(),
  type: z.enum([
    'paragraph',
    'heading1',
    'heading2',
    'quote',
    'bulletList',
    'numberedList',
    'pageBreak',
    'columnBreak',
  ]),
  text: z.string(),
  align: z.enum(['left', 'center', 'right', 'justify']).optional(),
  keepWithNext: z.boolean().optional(),
  keepLinesTogether: z.boolean().optional(),
  pageBreakBefore: z.boolean().optional(),
});
export type BlockD = z.infer<typeof blockSchema>;

export const marginsSchema = z.object({
  top: z.number(),
  bottom: z.number(),
  left: z.number(),
  right: z.number(),
  gutter: z.number(),
  preset: z.enum(['normal', 'narrow', 'moderate', 'wide', 'mirrored', 'custom']),
});

export const headerFooterSchema = z.object({
  left: z.string(),
  center: z.string(),
  right: z.string(),
  differentFirstPage: z.boolean().optional(),
  differentOddEven: z.boolean().optional(),
  linkToPrevious: z.boolean().optional(),
});

export const layoutConfigSchema = z.object({
  pageSizeId: z.string(),
  orientation: z.enum(['portrait', 'landscape']),
  margins: marginsSchema,
  columns: z.number().default(1),
  header: headerFooterSchema.optional(),
  footer: headerFooterSchema.optional(),
});

export const sceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  wordCount: z.number().default(0),
  status: z.enum(['Draft', 'Revised', 'Final']),
  content: z.string(),
  notes: z.string(),
  detectedEntityIds: z.array(z.string()),
  targetWordCount: z.number().optional(),
  povCharacterId: z.string().optional(),
  blocks: z.array(blockSchema).optional(),
  layout: layoutConfigSchema.optional(),
  pageManualEntities: z.record(z.string(), z.array(z.string())).optional(),
});
export type SceneD = z.infer<typeof sceneSchema>;

export const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  actId: z.string(),
  scenes: z.array(sceneSchema),
});
export type ChapterD = z.infer<typeof chapterSchema>;

export const actSchema = z.object({
  id: z.string(),
  title: z.string(),
  chapters: z.array(chapterSchema),
});
export type ActD = z.infer<typeof actSchema>;

export const goalCategorySchema = z.enum(['writing', 'characters', 'lore', 'revision', 'milestone']);

export const projectGoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: goalCategorySchema,
  completed: z.boolean(),
  dueDate: z.string().optional(),
  createdAt: z.string(),
});
export type ProjectGoalD = z.infer<typeof projectGoalSchema>;

export const projectSchema = z.object({
  id: z.string(),
  title: z.string(),
  universeTag: z.string(),
  status: z.enum(['In Review', 'Active Draft', 'Plotting', 'Editing']),
  statusColor: z.enum(['yellow', 'green', 'purple', 'blue']),
  totalWords: z.number().default(0),
  targetWords: z.number().default(0),
  chapterCount: z.number().default(0),
  coverImage: z.string(),
  updatedAt: z.string(),
  acts: z.array(actSchema),
  goals: z.array(projectGoalSchema).optional(),
});
export type ProjectD = z.infer<typeof projectSchema>;

// ---------------------------------------------------------------------------
// RED DE RELACIONES
// ---------------------------------------------------------------------------
export const relationshipSchema = z.object({
  id: z.string(),
  sourceEntityId: z.string(),
  targetEntityId: z.string(),
  label: z.string(),
  reverseLabel: z.string().optional(),
  category: z.enum(['Romantic', 'Enemy', 'Family', 'Ally', 'Rival', 'Mentor', 'Other']),
  actState: z.string().optional(),
  description: z.string().optional(),
  projectId: z.string().optional(),
});
export type RelationshipD = z.infer<typeof relationshipSchema>;

// -----------------------------------------------------------------------------
// CANVAS / GRAFO
// -----------------------------------------------------------------------------
export const graphNodeSchema = z.object({
  id: z.string(),
  entityId: z.string(),
  x: z.number(),
  y: z.number(),
  projectId: z.string().optional(),
});
export type GraphNodeD = z.infer<typeof graphNodeSchema>;

export const stickyNoteSchema = z.object({
  id: z.string(),
  content: z.string(),
  x: z.number(),
  y: z.number(),
  color: z.enum(['yellow', 'mint', 'lavender', 'terracotta']),
  projectId: z.string().optional(),
});
export type StickyNoteD = z.infer<typeof stickyNoteSchema>;

// -----------------------------------------------------------------------------
// TIMELINE (Plottr-style)
// -----------------------------------------------------------------------------
export const plotlineSchema = z.object({
  id: z.string(),
  title: z.string(),
  color: z.string(),
  projectId: z.string().optional(),
});
export type PlotlineD = z.infer<typeof plotlineSchema>;

export const matrixEventSchema = z.object({
  id: z.string(),
  plotlineId: z.string(),
  chapterId: z.string(),
  title: z.string(),
  summary: z.string(),
  povCharacter: z.string(),
  // 'Final' se mantiene por retrocompatibilidad con datos legacy sembrados.
  status: z.enum(['Draft', 'Revised', 'Planned', 'Final']),
  order: z.number().optional(),
  sceneId: z.string().optional(),
  projectId: z.string().optional(),
});
export type MatrixEventD = z.infer<typeof matrixEventSchema>;

// -----------------------------------------------------------------------------
// REGISTRO DE META SECUNDARIA (seed / migraciones)
// -----------------------------------------------------------------------------
/** Una fila espejo que indica si el almacén ya fue sembrado una vez. */
export const metaSchema = z.object({
  key: z.string(),
  value: z.unknown(),
});
export type MetaD = z.infer<typeof metaSchema>;