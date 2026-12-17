import type { AppLanguage } from '../stores/useSettings';
import { pickLocale } from '../i18n/translations';
import { EntityType } from '../types';

export const AVATAR_PRESETS: { label: string; url: string; category: EntityType }[] = [
  { label: 'Character 1', url: './images/presets/entity-1.jpg', category: 'character' },
  { label: 'Character 2', url: './images/presets/entity-2.jpg', category: 'character' },
  { label: 'Character 3', url: './images/presets/entity-3.jpg', category: 'character' },
  { label: 'Character 4', url: './images/presets/entity-4.jpg', category: 'character' },
  { label: 'Character 5', url: './images/presets/entity-5.jpg', category: 'character' },
  { label: 'Character 6', url: './images/presets/entity-6.jpg', category: 'character' },
  { label: 'Location 1', url: './images/presets/entity-7.jpg', category: 'location' },
  { label: 'Location 2', url: './images/presets/entity-8.jpg', category: 'location' },
  { label: 'Artifact', url: './images/presets/entity-9.jpg', category: 'artifact' },
  { label: 'Faction', url: './images/presets/entity-10.jpg', category: 'faction' },
];

export const MORAL_ALIGNMENTS = [
  'Lawful Good', 'Neutral Good', 'Chaotic Good',
  'Lawful Neutral', 'True Neutral', 'Chaotic Neutral',
  'Lawful Evil', 'Neutral Evil', 'Chaotic Evil',
];

export const QUICK_TAG_SUGGESTIONS = [
  'Act 1 Cast', 'Protagonists', 'Antagonists',
  'Villain Faction', 'Ancient Era', 'Magic Systems',
  'Key Locations', 'Legendary Artifacts', 'Mentors',
];

export function getQuickTagSuggestions(lang: AppLanguage): string[] {
  return pickLocale(lang, {
    en: QUICK_TAG_SUGGESTIONS,
    es: [
      'Reparto Acto 1', 'Protagonistas', 'Antagonistas',
      'Facción Villanos', 'Era Antigua', 'Sistemas de Magia',
      'Lugares Principales', 'Artefactos Legendarios', 'Mentores',
    ],
    fr: [
      'Distribution Acte 1', 'Protagonistes', 'Antagonistes',
      'Faction Ennemie', 'Ère Ancienne', 'Systèmes de Magie',
      'Lieux Clés', 'Artefacts Légendaires', 'Mentors',
    ],
    it: [
      'Cast Atto 1', 'Protagonisti', 'Antagonisti',
      'Fazione Nemica', 'Era Antica', 'Sistemi Magici',
      'Luoghi Principali', 'Artefatti Leggendari', 'Mentori',
    ],
    pt: [
      'Elenco Ato 1', 'Protagonistas', 'Antagonistas',
      'Facção Vilã', 'Era Antiga', 'Sistemas de Magia',
      'Locais Principais', 'Artefatos Lendários', 'Mentores',
    ],
  });
}
