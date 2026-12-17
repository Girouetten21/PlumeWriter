export type ViewType = 'projects' | 'writing' | 'codex' | 'graph' | 'timeline' | 'analytics';

export type EntityType = 'character' | 'location' | 'artifact' | 'faction' | 'magic_system';

export interface Entity {
  id: string;
  name: string;
  type: EntityType;
  role?: string; // Protagonist, Antagonist, Supporting, Mentor
  avatar?: string;
  tagline?: string;
  description: string;
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
  
  // Araki Character Sheet Fields
  standAbility?: string;
  biometrics?: {
    height?: string;
    bloodType?: string;
    age?: string;
    birthDate?: string;
    skinColor?: string;
    eyeColor?: string;
    hairColor?: string;
    origin?: string;
    habitualGestures?: string[];
  };
  psychology?: {
    phobias?: string[];
    moralAlignment?: string;
    moralScore?: number; // 0-100
    pastTrauma?: string;
    favoriteFoods?: string[];
    dislikes?: string[];
    coreDrive?: string;
  };
  skills?: string[];
  /** Etiquetas personalizadas para filtrado y agrupación (ej. "Reparto Acto 1", "Facción Villanos") */
  tags?: string[];
  /** Galería de imágenes de referencia, diseños de personajes y conceptos visuales */
  gallery?: string[];
}

export interface Scene {
  id: string;
  title: string;
  wordCount: number;
  status: 'Draft' | 'Revised' | 'Final';
  content: string;
  notes: string;
  detectedEntityIds: string[];
  targetWordCount?: number;
  povCharacterId?: string;
  /** Bloques de contenido (motor de hojas). `content` es derivado de `blocks`. */
  blocks?: Block[];
  /**
   * Entidades asociadas MANUALMENTE a una hoja/página concreta (desde el
   * inspector contextual, sin necesidad de mencionarlas en el texto). La clave
   * es el id del bloque de ancla (primer bloque de la página) y el valor la
   * lista de ids de entidades del World Codex.
   */
  pageManualEntities?: Record<string, string[]>;
}

// ---------------------------------------------------------------------------
// MOTOR DE HOJAS (Word Clone Canvas Engine)
// ---------------------------------------------------------------------------

/** Tipos de bloque de contenido del manuscrito. */
export type BlockType =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'quote'
  | 'bulletList'
  | 'numberedList'
  | 'pageBreak'      // salto duro (Ctrl+Enter)
  | 'columnBreak';   // salto de columna

export type BlockAlign = 'left' | 'center' | 'right' | 'justify';

/** Bloque de contenido. La paginación es una vista derivada de estos bloques. */
export interface Block {
  id: string;
  type: BlockType;
  text: string;
  align?: BlockAlign;
  // Propiedades de ruptura tipográfica
  keepWithNext?: boolean;       // Conservar con el siguiente
  keepLinesTogether?: boolean;  // Conservar líneas juntas
  pageBreakBefore?: boolean;    // Salto de página antes
}

/** Orientación de la hoja. */
export type PageOrientation = 'portrait' | 'landscape';

/** Preajustes de margen. */
export type MarginPreset = 'normal' | 'narrow' | 'moderate' | 'wide' | 'mirrored' | 'custom';

/** Márgenes en pulgadas. */
export interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
  gutter: number;
  preset: MarginPreset;
}

/** Tamaño de página en pulgadas. */
export interface PageSize {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
  note?: string;
}

/** Encabezado/pie de página con campos dinámicos. */
export interface HeaderFooter {
  left: string;
  center: string;
  right: string;
  differentFirstPage?: boolean;
  differentOddEven?: boolean;
  linkToPrevious?: boolean;
}

/** Configuración de maquetación de una escena (persistida). */
export interface LayoutConfig {
  pageSizeId: string;
  orientation: PageOrientation;
  margins: Margins;
  columns: number;
  header?: HeaderFooter;
  footer?: HeaderFooter;
}

export interface Chapter {
  id: string;
  title: string;
  actId: string;
  scenes: Scene[];
}

export interface Act {
  id: string;
  title: string;
  chapters: Chapter[];
}

export type GoalCategory = 'writing' | 'characters' | 'lore' | 'revision' | 'milestone';

export interface ProjectGoal {
  id: string;
  title: string;
  category: GoalCategory;
  completed: boolean;
  dueDate?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  universeTag: string; // Epic Fantasy, Sci-Fi, Dark Fantasy
  status: 'In Review' | 'Active Draft' | 'Plotting' | 'Editing';
  statusColor: 'yellow' | 'green' | 'purple' | 'blue';
  totalWords: number;
  targetWords: number;
  chapterCount: number;
  coverImage: string;
  updatedAt: string;
  acts: Act[];
  goals?: ProjectGoal[];
}

export type RelationshipCategory = 'Romantic' | 'Enemy' | 'Family' | 'Ally' | 'Rival' | 'Mentor' | 'Other';

export interface Relationship {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  label: string; // "Rival / Ex-Ally", "Mentor", "Romantic", "Enemy", "Family"
  /** Etiqueta recíproca/inversa al ver la relación desde el objetivo (ej. si A->B es "Mentor", B->A es "Estudiante") */
  reverseLabel?: string;
  category: RelationshipCategory;
  actState?: string;
  description?: string;
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
}

export interface StickyNote {
  id: string;
  content: string;
  x: number;
  y: number;
  color: 'yellow' | 'mint' | 'lavender' | 'terracotta';
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
}

export interface GraphNode {
  id: string;
  entityId: string;
  x: number;
  y: number;
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
}

export interface Plotline {
  id: string;
  title: string; // "Main Quest (Kaelen)", "Political Subplot (Elena)", "Antagonist Moves"
  color: string;
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
}

export interface MatrixEvent {
  id: string;
  plotlineId: string;
  chapterId: string;
  title: string;
  summary: string;
  povCharacter: string;
  status: 'Draft' | 'Revised' | 'Planned' | 'Final';
  /** Orden de la tarjeta dentro de su celda (para drag & drop). */
  order?: number;
  /** Id de la escena del manuscrito a la que está vinculada (sincronización). */
  sceneId?: string;
  /** Proyecto al que pertenece (aislamiento de datos por proyecto). */
  projectId?: string;
}
