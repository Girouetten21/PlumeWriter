import { EntityType } from '../types';

export interface EntityTemplate {
  id: string;
  name: string;
  type: EntityType;
  role?: string;
  tagline: string;
  description: string;
  standAbility?: string;
  tags?: string[];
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
    moralScore?: number;
    pastTrauma?: string;
    favoriteFoods?: string[];
    dislikes?: string[];
    coreDrive?: string;
  };
  skills?: string[];
}

export const ENTITY_TEMPLATES: EntityTemplate[] = [
  // --- PERSONAJES ---
  {
    id: 'tpl-char-hero',
    name: 'Héroe / Protagonista del Destino',
    type: 'character',
    role: 'Protagonist',
    tagline: 'Portador de la Llama Primordial',
    description: '**Un alma marcada por el sino**, elegida contra su voluntad para contener el colapso de las líneas temporales.',
    standAbility: 'Ignición del Alma (Manipulación Térmica y Entropía)',
    tags: ['Protagonistas', 'Reparto Acto 1', 'Portadores de Reliquia'],
    biometrics: {
      height: '180 cm',
      bloodType: 'Tipo O-',
      age: '22 años',
      birthDate: 'Solsticio de Invierno',
      skinColor: 'Tez clara curtida por el viento',
      eyeColor: 'Ámbar brillante',
      hairColor: 'Castaño ceniza',
      origin: 'Archivos de la Ciudadela',
      habitualGestures: ['Ajusta sus guantes al calcular riesgos', 'Observa el horizonte antes de responder']
    },
    psychology: {
      moralAlignment: 'Neutral Good',
      moralScore: 82,
      coreDrive: 'Restaurar la armonía y proteger a los indefensos de la aniquilación del vacío.',
      pastTrauma: 'Perdió a sus mentores durante el primer asedio a la fortaleza ancestral.',
      phobias: ['Pérdida de libre albedrío', 'Claustrofobia en ruinas colapsadas'],
      favoriteFoods: ['Té de ciruela ahumada', 'Pan de cebada tostado'],
      dislikes: ['Burocracia corrupta', 'Promesas vacías']
    },
    skills: ['Esgrima Táctica', 'Decodificación Rúnica', 'Resonancia Térmica', 'Reflejos Aumentados']
  },
  {
    id: 'tpl-char-villain',
    name: 'Antagonista / Soberano Caído',
    type: 'character',
    role: 'Antagonist',
    tagline: 'El Arquitecto del Vacío',
    description: '**Un antiguo guardián corrompido** por el conocimiento prohibido de las eras olvidadas, decidido a reescribir la realidad bajo su ley absoluta.',
    standAbility: 'Compresión del Vacío (Colapso Gravitacional)',
    tags: ['Antagonistas', 'Facción Villanos', 'Era Antigua'],
    biometrics: {
      height: '195 cm',
      bloodType: 'Desconocido / Esencia del Vacío',
      age: 'Más de 300 años',
      birthDate: 'Era de la Ruptura',
      skinColor: 'Pálido espectral',
      eyeColor: 'Púrpura abisal',
      hairColor: 'Negro azabache',
      origin: 'La Fosa del Abismo',
      habitualGestures: ['Inclina la cabeza con lentitud aterradora', 'Hace levitar fragmentos de obsidiana en sus dedos']
    },
    psychology: {
      moralAlignment: 'Chaotic Evil',
      moralScore: 18,
      coreDrive: 'Erradicar la entropía y moldear un nuevo cosmos libre de las leyes de los antiguos dioses.',
      pastTrauma: 'Traición del alto concilio tras salvar al reino de la Primera Ruptura.',
      phobias: ['El olvido total de su nombre y linaje'],
      favoriteFoods: ['Néctar de loto nocturno fermentado'],
      dislikes: ['Piedad ciega', 'Tradición estéril']
    },
    skills: ['Ruptura Temporal', 'Control de Sombras', 'Estrategia Bélica Milenaria', 'Canalización de Éter Oscuro']
  },
  {
    id: 'tpl-char-mentor',
    name: 'Mentor / Erudito Arcano',
    type: 'character',
    role: 'Mentor',
    tagline: 'Guardián del Códice Eterno',
    description: '**Erudito y custodio del saber** que guía a la nueva generación a través de acertijos, magia antigua y lecciones morales implacables.',
    standAbility: 'Visión Retrospectiva (Lectura de Recuerdos de Objetos)',
    tags: ['Mentores', 'Gremio de Eruditos', 'Reparto Acto 1'],
    biometrics: {
      height: '172 cm',
      bloodType: 'Tipo A+',
      age: '64 años',
      birthDate: 'Equinoccio de Primavera',
      skinColor: 'Bronceado curtido',
      eyeColor: 'Gris plata',
      hairColor: 'Blanco nieve',
      origin: 'Gran Biblioteca de Oakhaven',
      habitualGestures: ['Acaricia su barba al reflexionar', 'Limpia sus monóculos antes de revelar secretos']
    },
    psychology: {
      moralAlignment: 'Lawful Neutral',
      moralScore: 70,
      coreDrive: 'Preservar la verdad histórica y evitar que los errores del pasado se repitan.',
      pastTrauma: 'Fue testigo de la quema de los manuscritos fundacionales de la civilización.',
      phobias: ['Ignorancia desmedida', 'Pérdida de memoria senil'],
      favoriteFoods: ['Infusión de hierbas alpinas', 'Queso curado de cabra'],
      dislikes: ['Prisa imprudente', 'Magia sin disciplina']
    },
    skills: ['Criptografía Antigua', 'Alquimia Avanzada', 'Barreras de Protección', 'Diplomacia Real']
  },

  // --- LUGARES ---
  {
    id: 'tpl-loc-capital',
    name: 'Metrópolis / Capital Imperial',
    type: 'location',
    role: 'Settlement',
    tagline: 'El Corazón Dorado del Imperio',
    description: '**Una majestuosa ciudadela de tres niveles concéntricos**, fortificada con muros de piedra blanca y canales de energía etérea.\n\n* **Clima:** Templado, regulado artificialmente por orbes rúnicos.\n* **Población:** ~450.000 habitantes (Humanos, Elfos de Cristal, Forjados).\n* **Gobierno:** Monarquía Constitucional con Alto Senado de Gremios.\n* **Nivel de Peligro:** Bajo en la Ciudadela Alta, Alto en los Bajofondos.',
    standAbility: 'Matriz Defensiva de Barrera Pragmática',
    tags: ['Capital', 'Lugares Principales', 'Imperio'],
    biometrics: {
      origin: 'Valle de las Agujas',
      habitualGestures: ['Campanas de vapor suenan cada hora', 'Guardias patrullan en grifos acorazados']
    },
    skills: ['Defensas Aéreas Rúnicas', 'Comercio Interplanar', 'Acueductos Purificadores']
  },
  {
    id: 'tpl-loc-ruins',
    name: 'Ruinas Olvidadas / Mazmorra Ancestral',
    type: 'location',
    role: 'Dungeon',
    tagline: 'Vestigios de una Era Perdida',
    description: '**Un complejo laberíntico de catacumbas sumergidas**, donde el tiempo fluye de forma inestable y los ecos del pasado aún se materializan.\n\n* **Clima:** Húmedo, frío abisal con corrientes de éter residual.\n* **Población:** Deshabitado (habitado únicamente por espectros y constructos guardianes).\n* **Nivel de Peligro:** Extremo (Nivel S).\n* **Anomalía:** Gravedad variable y trampas arcanas activas.',
    standAbility: 'Campo de Distorsión Espaciotemporal',
    tags: ['Mazmorras', 'Zonas de Peligro', 'Era Antigua'],
    biometrics: {
      origin: 'Frontera de la Niebla',
    },
    skills: ['Trampas Rúnicas', 'Espectros Guardianes', 'Cámaras de Recompensas Selladas']
  },

  // --- ARTEFACTOS ---
  {
    id: 'tpl-art-weapon',
    name: 'Arma de Alma / Soul Blade',
    type: 'artifact',
    role: 'Legendary Weapon',
    tagline: 'Forjada con la Esencia de una Estrella Moribunda',
    description: '**Una hoja rúnica sensible** capaz de cortar no solo la carne sino también los lazos arcanos y las ilusiones.\n\n* **Creador:** Los Primeros Herreros del Éter.\n* **Requisito de Portador:** Vínculo de sangre y voluntad indomable.\n* **Efecto Secundario:** Consume calor corporal tras usos prolongados.',
    standAbility: 'Resonancia Térmica & Corte de Entropía',
    tags: ['Artefactos Legendarios', 'Armas', 'Reliquias'],
    skills: ['Corte de Barreras', 'Telepatía con el Portador', 'Aura Térmica']
  },
  {
    id: 'tpl-art-relic',
    name: 'Reliquia de Dominio / Sigilo Antiguo',
    type: 'artifact',
    role: 'Sacred Relic',
    tagline: 'El Sello de la Primera Alianza',
    description: '**Un amuleto tallado en piedra lunar flotante** que concede a su portador inmunidad ante la corrupción mental y el poder de amplificar rituales.',
    standAbility: 'Purificación Espiritual & Barrera Absoluta',
    tags: ['Reliquias', 'Objetos Sagrados', 'Acto 2'],
    skills: ['Inmunidad Mental', 'Amplificación de Éter', 'Sanación Pasiva']
  },

  // --- FACCIONES ---
  {
    id: 'tpl-fac-order',
    name: 'Orden de Custodios / Eruditos de la Luz',
    type: 'faction',
    role: 'Holy Order',
    tagline: 'Defensores de la Sabiduría Olvidada',
    description: '**Una orden monástica y militar** dedicada a catalogar anomalías, neutralizar reliquias corruptas y mediar en conflictos territoriales.\n\n* **Líder:** Gran Canciller de la Espaciosa Aguja.\n* **Cuartel General:** Monasterio Flotante de Sanctum.\n* **Filosofía:** *"La verdad es el único escudo que no se quiebra."*',
    tags: ['Facciones Aliadas', 'Orden Sagrada', 'Político'],
    skills: ['Diplomacia Internacional', 'Infantería Pesada Arcana', 'Red de Espionaje Académico']
  },
  {
    id: 'tpl-fac-guild',
    name: 'Gremio Clandestino / Sindicato de Sombras',
    type: 'faction',
    role: 'Underground Syndicate',
    tagline: 'Mercaderes de Secretos y Vidas',
    description: '**Una red secreta de contrabandistas, asesinos y mercenarios** que opera en los callejones y túneles bajo las grandes ciudades.',
    tags: ['Facciones Neutrales', 'Bajofondos', 'Mercenarios'],
    skills: ['Infiltración Silenciosa', 'Mercado Negro de Artefactos', 'Venas de Contrabando Subterráneas']
  },

  // --- SISTEMAS DE MAGIA ---
  {
    id: 'tpl-mag-runic',
    name: 'Resonancia Térmica & Magia Rúnica',
    type: 'magic_system',
    role: 'Hard Magic System',
    tagline: 'Leyes de Transmutación Entrópica',
    description: '**Un sistema de magia dura basado en el intercambio de temperatura y memoria de la materia**.\n\n* **Fuente de Poder:** El núcleo ígneo del alma del canalizador.\n* **Ley Fundamental:** Toda energía térmica absorbida debe manifestarse como trabajo físico o liberarse en un pulso rúnico.\n* **Costo / Riesgo:** Hipotermia súbita ("Escarcha del Canalizador") por uso excesivo sin reposo térmico.\n* **Catalizadores:** Metales conductores y sellos de plata grabados.',
    standAbility: 'Manipulación del Calor & Polaridad Cinética',
    tags: ['Sistemas de Magia', 'Magia Dura', 'Leyes Universales'],
    skills: ['Canalización Rúnica', 'Enfriamiento Instantáneo', 'Onda de Choque Térmica', 'Encantamiento de Aleaciones']
  },
  {
    id: 'tpl-mag-void',
    name: 'Alquimia de Éter & Corrupción del Vacío',
    type: 'magic_system',
    role: 'Forbidden Arts',
    tagline: 'La Manipulación de los Espacios Vacíos',
    description: '**Magia prohibida que extrae poder de las grietas entre dimensiones** para deformar la gravedad, manipular recuerdos y crear materia efímera.',
    tags: ['Sistemas de Magia', 'Magia Prohibida', 'Vacío'],
    skills: ['Invocación de Sombras', 'Distorsión Gravitatoria', 'Transmutación de Éter']
  }
];
