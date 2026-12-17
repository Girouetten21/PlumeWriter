import { Project, Entity, Relationship, StickyNote, GraphNode, Plotline, MatrixEvent } from '../types';

export const INITIAL_ENTITIES: Entity[] = [
  {
    id: 'ent-1',
    projectId: 'proj-1',
    name: 'Julian Valdes',
    type: 'character',
    role: 'Cartographer and explorer',
    tagline: 'Methodical, skeptical, and observant.',
    description: 'Cartographer and explorer. Methodical, skeptical, and observant.',
    biometrics: {
      age: '32 years old',
    },
    psychology: {
      moralAlignment: 'Methodical, skeptical, and observant.',
    },
    tags: ['Cartographer', 'Explorer', 'Protagonist'],
  },
  {
    id: 'ent-2',
    projectId: 'proj-1',
    name: 'Elena Rios',
    type: 'character',
    role: 'Archivist and linguist',
    tagline: 'Impulsive, curious, and optimistic.',
    description: 'Archivist and linguist. Impulsive, curious, and optimistic.',
    biometrics: {
      age: '28 years old',
    },
    psychology: {
      moralAlignment: 'Impulsive, curious, and optimistic.',
    },
    tags: ['Archivist', 'Linguist'],
  },
];

const PLUME_CITY_SCENE_CONTENT = `The rain pounded against the skylight of the old observatory as @Julian Valdes adjusted the brass lens over the map spread across the table. He hadn't slept in nearly twenty hours, yet the red ink strokes were finally starting to make sense.

"You should get some rest," @Elena Rios said from the doorway, holding two steaming mugs. "If you keep staring at those lines, the paper isn't going to reveal anything new on its own."

"They aren't just lines," @Julian Valdes replied without looking up. "Someone altered the coordinates for the northern pass less than a year ago. Look at this."

@Elena Rios stepped closer, set the mugs down beside the inkwell, and leaned over the parchment. Her eyes quickly scanned the notes in the margin until they stopped at a nearly faded symbol.

"That's not a cartographer's mark," @Elena Rios murmured, frowning. "It's a seal from the old library. It means whoever was here wasn't looking for a trade route... they were looking for something we tried to bury centuries ago."

@Julian Valdes looked up at her for the first time all night. The silence that filled the room weighed far heavier than the sound of the storm outside.

"Then we need to leave before dawn," @Julian Valdes said, carefully rolling up the map.

"I already have the packs ready," @Elena Rios smiled. "I knew you'd say that."`;

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    title: 'Plume City',
    universeTag: 'Mystery & Adventure',
    status: 'Active Draft',
    statusColor: 'green',
    totalWords: 215,
    targetWords: 60000,
    chapterCount: 1,
    coverImage: './images/cover.jpg',
    updatedAt: 'Just now',
    acts: [
      {
        id: 'act-1',
        title: 'Act I: The Observatory',
        chapters: [
          {
            id: 'chap-1',
            title: 'Chapter 1: Red Ink',
            actId: 'act-1',
            scenes: [
              {
                id: 'sc-1',
                title: 'Scene 1: Midnight Coordinates',
                wordCount: 215,
                status: 'Draft',
                detectedEntityIds: ['ent-1', 'ent-2'],
                notes: '',
                content: PLUME_CITY_SCENE_CONTENT,
              },
            ],
          },
        ],
      },
    ],
  },
];

export const INITIAL_RELATIONSHIPS: Relationship[] = [
  {
    id: 'rel-1',
    projectId: 'proj-1',
    sourceEntityId: 'ent-1',
    targetEntityId: 'ent-2',
    label: 'Research Partner',
    reverseLabel: 'Expedition Partner',
    category: 'Ally',
    actState: 'act-1',
    description: 'Longtime collaborators at the old observatory investigating the altered northern pass coordinates and the ancient library seal.',
  },
];

export const INITIAL_GRAPH_NODES: GraphNode[] = [
  { id: 'gn-1', entityId: 'ent-1', x: 180, y: 180, projectId: 'proj-1' },
  { id: 'gn-2', entityId: 'ent-2', x: 480, y: 180, projectId: 'proj-1' },
];
export const INITIAL_STICKY_NOTES: StickyNote[] = [];
export const INITIAL_PLOTLINES: Plotline[] = [];
export const INITIAL_MATRIX_EVENTS: MatrixEvent[] = [];
