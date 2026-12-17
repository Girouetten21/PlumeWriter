import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Settings,
  Palette,
  Type,
  Sliders,
  Sun,
  Laptop,
  Check,
  RotateCcw,
  FileText,
  Clock,
  Globe,
  Sparkles,
  Eye,
  Keyboard,
  Compass,
  BookOpen,
  Database,
  Download,
  Archive,
  History,
  HardDrive,
  ShieldCheck,
  Crosshair,
  Maximize2,
  Target,
  Flame,
} from 'lucide-react';
import {
  useSettings,
  DEFAULT_SETTINGS,
  IsekaiserSettings,
  DefaultPaperTheme,
  DefaultEditorialFont,
  AutosaveInterval,
  AppLanguage,
} from '../stores/useSettings';
import { useTranslation, pickLocale } from '../i18n/translations';
import { useWorkspace } from '../context/WorkspaceContext';
import { createManualSnapshot } from '../services/snapshotService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
}

export type SettingsTab = 'appearance' | 'typography' | 'tools' | 'backup' | 'language' | 'shortcuts';

const PAPER_PALETTES: {
  id: DefaultPaperTheme;
  names: Record<AppLanguage, string>;
  descs: Record<AppLanguage, string>;
  sheetBg: string;
  textColor: string;
  borderColor: string;
}[] = [
  {
    id: 'sepia',
    names: {
      es: 'Sepia Clásico',
      en: 'Classic Sepia',
      fr: 'Sépia Classique',
      it: 'Seppia Classico',
      pt: 'Sépia Clássico',
    },
    descs: {
      es: 'Tono pergamino cálido de alta comodidad visual',
      en: 'Warm parchment tone with high reading comfort',
      fr: 'Teinte parchemin chaleureuse à haut confort visuel',
      it: 'Tonalità pergamena calda ad alto comfort visivo',
      pt: 'Tom pergaminho acolhedor de alto conforto visual',
    },
    sheetBg: '#FAF6EE',
    textColor: '#3A2E25',
    borderColor: '#E6DED1',
  },
  {
    id: 'ivory',
    names: {
      es: 'Blanco Editorial',
      en: 'Editorial White',
      fr: 'Blanc Éditorial',
      it: 'Bianco Editoriale',
      pt: 'Branco Editorial',
    },
    descs: {
      es: 'Lienzo blanco nítido moderno estilo MS Word / Docs',
      en: 'Clean crisp modern MS Word / Docs canvas',
      fr: 'Toile blanche épurée style Word / Docs moderne',
      it: 'Tela bianca nitida moderna stile Word / Docs',
      pt: 'Tela branca nítida moderna estilo Word / Docs',
    },
    sheetBg: '#FFFFFF',
    textColor: '#0F172A',
    borderColor: '#CBD5E1',
  },
  {
    id: 'dark',
    names: {
      es: 'Dark Velvet',
      en: 'Dark Velvet',
      fr: 'Dark Velvet',
      it: 'Dark Velvet',
      pt: 'Dark Velvet',
    },
    descs: {
      es: 'Fondo oscuro cálido con contraste editorial suave',
      en: 'Warm dark background with soft editorial contrast',
      fr: 'Fond sombre chaleureux au contraste éditorial doux',
      it: 'Sfondo scuro caldo con morbido contrasto editoriale',
      pt: 'Fundo escuro quente com contraste editorial suave',
    },
    sheetBg: '#211D1A',
    textColor: '#F3EDE4',
    borderColor: '#3D352F',
  },
  {
    id: 'rose',
    names: {
      es: 'Rosa Cuarzo',
      en: 'Rose Quartz',
      fr: 'Quartz Rose',
      it: 'Quarzo Rosa',
      pt: 'Quartzo Rosa',
    },
    descs: {
      es: 'Tono pastel cálido acogedor ideal para novelas y romance',
      en: 'Gentle warm pastel hue ideal for romance and novels',
      fr: 'Nuance pastel douce idéale pour romans et romance',
      it: 'Tonalità pastello calda ideale per romanzi e narrativa',
      pt: 'Tom pastel acolhedor ideal para romances e ficção',
    },
    sheetBg: '#FDF6F6',
    textColor: '#382226',
    borderColor: '#F2DFE2',
  },
  {
    id: 'emerald',
    names: {
      es: 'Forest Emerald',
      en: 'Forest Emerald',
      fr: 'Émeraude des Bois',
      it: 'Smeraldo della Foresta',
      pt: 'Esmeralda da Floresta',
    },
    descs: {
      es: 'Atmósfera mística inspirada en tomos de fantasía',
      en: 'Mystical atmosphere inspired by fantasy tomes',
      fr: 'Atmosphère mystique inspirée des tomes de fantasy',
      it: 'Atmosfera mistica ispirata ai tomi fantasy',
      pt: 'Atmosfera mística inspirada em tomos de fantasia',
    },
    sheetBg: '#131C16',
    textColor: '#E4F0E8',
    borderColor: '#243A2C',
  },
  {
    id: 'obsidian',
    names: {
      es: 'Midnight Obsidian',
      en: 'Midnight Obsidian',
      fr: 'Obsidienne de Minuit',
      it: 'Ossidiana di Mezzanotte',
      pt: 'Obsidiana da Meia-Noite',
    },
    descs: {
      es: 'Noche profunda con tipografía azulada serena',
      en: 'Deep night with serene bluish typography',
      fr: 'Nuit profonde avec typographie bleutée sereine',
      it: 'Notte profonda con tipografia bluastra serena',
      pt: 'Noite profunda com tipografia azulada serena',
    },
    sheetBg: '#101216',
    textColor: '#E2E7EE',
    borderColor: '#222834',
  },
  {
    id: 'nordic',
    names: {
      es: 'Escarcha Nórdica',
      en: 'Nordic Frost',
      fr: 'Givre Nordique',
      it: 'Brina Nordica',
      pt: 'Geada Nórdica',
    },
    descs: {
      es: 'Pizarra ártica Polar Night con tipografía Snow Storm',
      en: 'Arctic Polar Night slate with Snow Storm typography',
      fr: 'Ardoise polaire Polar Night et typographie Snow Storm',
      it: 'Ardesia polare Polar Night e font Snow Storm',
      pt: 'Ardósia polar Polar Night com tipografia Snow Storm',
    },
    sheetBg: '#2E3440',
    textColor: '#ECEFF4',
    borderColor: '#434C5E',
  },
  {
    id: 'coffee',
    names: {
      es: 'Café Moka',
      en: 'Mocha Coffee',
      fr: 'Café Moka',
      it: 'Caffè Moka',
      pt: 'Café Moka',
    },
    descs: {
      es: 'Espresso aromático con acentos velvet cálidos',
      en: 'Aromatic espresso with warm velvet accents',
      fr: 'Expresso aromatique aux accents veloutés chaleureux',
      it: 'Espresso aromatico con caldi accenti vellutati',
      pt: 'Expresso aromático com toques aveludados quentes',
    },
    sheetBg: '#28211C',
    textColor: '#F5EBE1',
    borderColor: '#453830',
  },
];

const EDITORIAL_FONTS: {
  id: DefaultEditorialFont;
  name: string;
  cssFamily: string;
  classifications: Record<AppLanguage, string>;
  samples: Record<AppLanguage, string>;
}[] = [
  {
    id: 'lora',
    name: 'Lora',
    cssFamily: "'Lora', Georgia, serif",
    classifications: {
      es: 'Serif Contemporánea',
      en: 'Contemporary Serif',
      fr: 'Serif Contemporain',
      it: 'Serif Contemporaneo',
      pt: 'Serif Contemporâneo',
    },
    samples: {
      es: 'El murmullo de las runas resonaba en la cámara sellada.',
      en: 'The murmur of the runes resonated across the sealed chamber.',
      fr: 'Le murmure des runes résonnait dans la chambre scellée.',
      it: 'Il mormorio delle rune risuonava nella camera sigillata.',
      pt: 'O sussurro das runas ressoava na câmara selada.',
    },
  },
  {
    id: 'garamond',
    name: 'EB Garamond',
    cssFamily: "'EB Garamond', Garamond, Georgia, serif",
    classifications: {
      es: 'Serif Humanista / Alta Literatura',
      en: 'Humanist Serif / High Literature',
      fr: 'Serif Humaniste / Haute Littérature',
      it: 'Serif Umanista / Alta Letteratura',
      pt: 'Serif Humanista / Alta Literatura',
    },
    samples: {
      es: 'Los pergaminos prohibidos contenían el secreto del portal.',
      en: 'The forbidden scrolls contained the secret of the rift portal.',
      fr: 'Les parchemins interdits contenaient le secret du portail.',
      it: 'Le pergamene proibite celavano il segreto del portale.',
      pt: 'Os pergaminhos proibidos guardavam o segredo do portal.',
    },
  },
  {
    id: 'merriweather',
    name: 'Merriweather',
    cssFamily: "'Merriweather', Georgia, serif",
    classifications: {
      es: 'Serif de Pantalla / Alta Legibilidad',
      en: 'Screen Serif / High Readability',
      fr: 'Serif d\'Écran / Haute Lisibilité',
      it: 'Serif da Schermo / Alta Leggibilità',
      pt: 'Serif de Tela / Alta Legibilidade',
    },
    samples: {
      es: 'Aquel horizonte de torres de cristal nunca volvería a ser el mismo.',
      en: 'That horizon of crystal spires would never be the same again.',
      fr: 'Cet horizon de flèches de cristal ne serait plus jamais le même.',
      it: 'Quell\'orizzonte di guglie di cristallo non sarebbe mai più stato lo stesso.',
      pt: 'Aquele horizonte de espirais de cristal nunca mais seria o mesmo.',
    },
  },
  {
    id: 'literata',
    name: 'Literata',
    cssFamily: "'Literata', Georgia, serif",
    classifications: {
      es: 'Serif Diseñada para Novelas Digitales',
      en: 'Serif Designed for Digital Novels',
      fr: 'Serif Conçu pour les Romans Numériques',
      it: 'Serif Progettato per Romanzi Digitali',
      pt: 'Serif Projetado para Romances Digitais',
    },
    samples: {
      es: 'La espada carmesí despertó con un latido silencioso.',
      en: 'The crimson blade awakened with a silent, steady heartbeat.',
      fr: 'La lame cramoisie s\'éveilla d\'un battement silencieux.',
      it: 'La lama cremisi si risvegliò con un battito silenzioso.',
      pt: 'A lâmina carmesim despertou com uma pulsação silenciosa.',
    },
  },
  {
    id: 'sans',
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    classifications: {
      es: 'Sans-Serif Moderna y Minimalista',
      en: 'Modern & Minimalist Sans-Serif',
      fr: 'Sans-Serif Moderne & Minimaliste',
      it: 'Sans-Serif Moderno e Minimalista',
      pt: 'Sans-Serif Moderno e Minimalista',
    },
    samples: {
      es: 'Estructura clara y ritmo visual sin distracciones ornamentales.',
      en: 'Clean layout and visual cadence free from ornamental clutter.',
      fr: 'Structure limpide et cadence visuelle sans distractions.',
      it: 'Struttura chiara e ritmo visivo senza distrazioni ornamentali.',
      pt: 'Estrutura clara e ritmo visual sem distrações ornamentais.',
    },
  },
  {
    id: 'mono',
    name: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    classifications: {
      es: 'Monospaced / Registro Técnico y Glifos',
      en: 'Monospaced / Technical Lore & Glyphs',
      fr: 'Monospace / Registre Technique & Glyphes',
      it: 'Monospazio / Registro Tecnico e Glifi',
      pt: 'Monoespaçado / Registro Técnico e Glifos',
    },
    samples: {
      es: 'SYS.LINK // ID: 0x8F94 // PORTAL_STABLE: TRUE',
      en: 'SYS.LINK // ID: 0x8F94 // PORTAL_STABLE: TRUE',
      fr: 'SYS.LINK // ID: 0x8F94 // PORTAL_STABLE: TRUE',
      it: 'SYS.LINK // ID: 0x8F94 // PORTAL_STABLE: TRUE',
      pt: 'SYS.LINK // ID: 0x8F94 // PORTAL_STABLE: TRUE',
    },
  },
];

const AUTOSAVE_OPTIONS: {
  value: AutosaveInterval;
  labels: Record<AppLanguage, string>;
  descriptions: Record<AppLanguage, string>;
}[] = [
  {
    value: 15,
    labels: {
      es: '15 segundos',
      en: '15 seconds',
      fr: '15 secondes',
      it: '15 secondi',
      pt: '15 segundos',
    },
    descriptions: {
      es: 'Frecuente — Máxima seguridad ante cortes imprevistos',
      en: 'Frequent — Maximum safety against interruptions',
      fr: 'Fréquent — Sécurité maximale contre les interruptions',
      it: 'Frequente — Massima sicurezza contro interruzioni',
      pt: 'Frequente — Máxima segurança contra interrupções',
    },
  },
  {
    value: 30,
    labels: {
      es: '30 segundos (Recomendado)',
      en: '30 seconds (Recommended)',
      fr: '30 secondes (Recommandé)',
      it: '30 secondi (Consigliato)',
      pt: '30 segundos (Recomendado)',
    },
    descriptions: {
      es: 'Balance óptimo de rendimiento editorial y protección',
      en: 'Optimal balance of performance and continuous protection',
      fr: 'Équilibre parfait entre performance et protection',
      it: 'Equilibrio ottimale tra prestazioni e protezione continua',
      pt: 'Equilíbrio ideal entre desempenho e proteção contínua',
    },
  },
  {
    value: 60,
    labels: {
      es: '1 minuto',
      en: '1 minute',
      fr: '1 minute',
      it: '1 minuto',
      pt: '1 minuto',
    },
    descriptions: {
      es: 'Moderado — Guardado periódico estándar',
      en: 'Moderate — Standard periodic save',
      fr: 'Modéré — Enregistrement périodique standard',
      it: 'Moderato — Salvataggio periodico standard',
      pt: 'Moderado — Salvamento periódico padrão',
    },
  },
  {
    value: 120,
    labels: {
      es: '2 minutos',
      en: '2 minutes',
      fr: '2 minutes',
      it: '2 minuti',
      pt: '2 minutos',
    },
    descriptions: {
      es: 'Espaciado — Ideal para sesiones de baja intensidad',
      en: 'Spaced — Ideal for low-intensity sessions',
      fr: 'Espacé — Idéal pour les sessions calmes',
      it: 'Distanziato — Ideale per sessioni tranquille',
      pt: 'Espaçado — Ideal para sessões calmas',
    },
  },
  {
    value: 0,
    labels: {
      es: 'Manual (Desactivado)',
      en: 'Manual (Disabled)',
      fr: 'Manuel (Désactivé)',
      it: 'Manuale (Disattivato)',
      pt: 'Manual (Desativado)',
    },
    descriptions: {
      es: 'Sin autoguardado periódico — Solo mediante Ctrl + S',
      en: 'No periodic autosave — Only via Ctrl + S',
      fr: 'Sans enregistrement périodique — Uniquement avec Ctrl + S',
      it: 'Nessun salvataggio periodico — Solo tramite Ctrl + S',
      pt: 'Sem salvamento periódico — Somente via Ctrl + S',
    },
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, initialTab }) => {
  const { t, lang } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab || 'appearance');

  useEffect(() => {
    if (initialTab && isOpen) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isProcessingBackup, setIsProcessingBackup] = useState(false);

  const { settings, updateSettings } = useSettings();
  const { exportToJson, exportToZip } = useWorkspace();

  // Snapshot inicial guardado al momento de abrir el modal (para rollback en Cancelar)
  const initialSettingsRef = useRef<IsekaiserSettings>(settings);

  // 1. Bloqueo estricto del scroll del fondo (evita que la rueda mueva el canvas o la página)
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      initialSettingsRef.current = { ...settings };
    }
  }, [isOpen]);

  // Aplicación interactiva en vivo (live preview) conforme el usuario escoge opciones
  const handleLivePreviewChange = (patch: Partial<IsekaiserSettings>) => {
    updateSettings(patch);
  };

  const showFeedback = (text: string) => {
    setToastMsg(text);
    setTimeout(() => setToastMsg(null), 2500);
  };

  // Botón Confirmar / Aplicar Cambios: fija el nuevo estado base y cierra
  const handleApply = () => {
    initialSettingsRef.current = { ...settings };
    showFeedback(t.changesApplied);
    setTimeout(() => {
      onClose();
    }, 250);
  };

  // Botón Cancelar: revierte cualquier cambio previo al snapshot original
  const handleCancel = () => {
    const hasChanges = JSON.stringify(settings) !== JSON.stringify(initialSettingsRef.current);
    if (hasChanges) {
      updateSettings(initialSettingsRef.current);
    }
    onClose();
  };

  // Atajo de teclado Escape para cancelar / revertir
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Restablecer por defecto: previsualiza los valores de fábrica
  const handleResetDefaults = () => {
    updateSettings(DEFAULT_SETTINGS);
    showFeedback(
      settings.language === 'en'
        ? 'Default values loaded (preview)'
        : 'Valores predeterminados cargados (previsualización)'
    );
  };

  // Acciones rápidas de Respaldo y Snapshots dentro de la nueva pestaña de Guardado
  const handleQuickJsonBackup = async () => {
    try {
      setIsProcessingBackup(true);
      await exportToJson();
      showFeedback(`✅ ${t.exportSuccess}`);
    } catch (err: any) {
      showFeedback(`❌ ${err?.message || 'Error al exportar JSON'}`);
    } finally {
      setIsProcessingBackup(false);
    }
  };

  const handleQuickZipBackup = async () => {
    try {
      setIsProcessingBackup(true);
      await exportToZip();
      showFeedback(`✅ ${t.exportSuccess}`);
    } catch (err: any) {
      showFeedback(`❌ ${err?.message || 'Error al exportar ZIP'}`);
    } finally {
      setIsProcessingBackup(false);
    }
  };

  const handleCreateSnapshot = async () => {
    try {
      setIsProcessingBackup(true);
      await createManualSnapshot('Instantánea desde Configuración');
      showFeedback(`✅ ${t.manualSnapshotCreated}`);
    } catch (err: any) {
      showFeedback(`❌ ${err?.message || 'Error al crear instantánea'}`);
    } finally {
      setIsProcessingBackup(false);
    }
  };

  const handleOpenSnapshotsExplorer = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('isekaiser:open-snapshots'));
  };

  if (!isOpen) return null;

  // Comprobar si hay cambios previsualizados respecto al snapshot original
  const hasChanges = JSON.stringify(settings) !== JSON.stringify(initialSettingsRef.current);

  const navItems: { id: SettingsTab; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'appearance',
      label: t.tabAppearance,
      desc: settings.language === 'en' ? 'Themes & desk color' : 'Temas de interfaz y lienzo',
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'typography',
      label: t.tabTypography,
      desc: settings.language === 'en' ? 'Fonts, pages & ink' : 'Fuentes, hojas y color de tinta',
      icon: <Type className="w-4 h-4" />,
    },
    {
      id: 'tools',
      label: t.tabWritingTools || 'Herramientas de Escritura',
      desc: settings.language === 'en' ? 'Focus modes, typewriter & sprints' : 'Modos de enfoque, typewriter y sprints',
      icon: <Sliders className="w-4 h-4" />,
    },
    {
      id: 'backup',
      label: t.tabBackup,
      desc: settings.language === 'en' ? 'Autosave, snapshots & backups' : 'Autoguardado, snapshots y respaldos',
      icon: <Database className="w-4 h-4" />,
    },
    {
      id: 'language',
      label: t.tabLanguage,
      desc: settings.language === 'en' ? 'System language (5 options)' : 'Idiomas de la interfaz (5 opciones)',
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'shortcuts',
      label: t.tabShortcuts || 'Atajos de Teclado',
      desc: settings.language === 'en' ? 'System quick commands' : 'Comandos rápidos del sistema',
      icon: <Keyboard className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 select-none overscroll-contain"
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="relative w-full max-w-4xl h-[640px] max-h-[90vh] bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        {/* Header Superior Fijo */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-surface)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center shadow-2xs">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="text-base font-serif font-bold text-[var(--text-primary)] flex items-center gap-2">
                <span>{t.settingsTitle}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold">
                  Fase 7
                </span>
                {hasChanges && (
                  <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 flex items-center gap-1 animate-pulse">
                    <Eye className="w-3 h-3" />
                    <span>{t.previewingChanges}</span>
                  </span>
                )}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {t.settingsSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={handleCancel}
            className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo Central en 2 Columnas (Sidebar fija a la izquierda + Contenido con scroll independiente a la derecha) */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* 1. SIDEBAR IZQUIERDA */}
          <nav className="w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 flex flex-col gap-1.5 shrink-0 overflow-y-auto overscroll-contain">
            <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] font-bold">
              {t.settingsNavTitle}
            </div>
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full p-2.5 rounded-2xl flex items-center gap-3 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs font-semibold'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className={`p-1.5 rounded-xl ${isActive ? 'bg-white/20 text-white' : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'}`}>
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs truncate">{item.label}</div>
                    <div className={`text-[10px] truncate ${isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'}`}>
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="mt-auto pt-2 border-t border-[var(--border-subtle)]">
              <a
                href="https://github.com/Girouetten21/PlumeWriter/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-2.5 rounded-2xl flex items-center gap-3 text-left transition-all text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
              >
                <div className="p-1.5 rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium truncate">GitHub Releases</div>
                  <div className="text-[10px] truncate text-[var(--text-secondary)]">
                    v0.1.0 · @Girouetten21
                  </div>
                </div>
              </a>
            </div>
          </nav>

          {/* 2. ÁREA DE CONTENIDO DERECHA */}
          <main className="flex-1 min-h-0 overflow-y-auto p-6 overscroll-contain">
            {/* SECCIÓN 1: APARIENCIA Y TEMA */}
            {activeTab === 'appearance' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Selector de Tema Global */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.globalTheme}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.globalThemeDesc}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {[
                      {
                        mode: 'coffee' as const,
                        label: t.themeCoffee,
                        desc: t.themeCoffeeDesc,
                        icon: '☕',
                        previewBg: '#211D1A',
                        previewBorder: '#3D352F',
                        accentPreview: '#C86D51',
                      },
                      {
                        mode: 'dark' as const,
                        label: t.themeDark,
                        desc: t.themeDarkDesc,
                        icon: '🌑',
                        previewBg: '#121214',
                        previewBorder: '#27272A',
                        accentPreview: '#60A5FA',
                      },
                      {
                        mode: 'light' as const,
                        label: t.themeLight,
                        desc: t.themeLightDesc,
                        icon: '☀️',
                        previewBg: '#FDFBF7',
                        previewBorder: '#E8E2D5',
                        accentPreview: '#C86D51',
                      },
                      {
                        mode: 'sepia' as const,
                        label: t.themeSepia,
                        desc: t.themeSepiaDesc,
                        icon: '📜',
                        previewBg: '#F6EEDF',
                        previewBorder: '#E6D7C3',
                        accentPreview: '#A3683B',
                      },
                      {
                        mode: 'nord' as const,
                        label: t.themeNord,
                        desc: t.themeNordDesc,
                        icon: '❄️',
                        previewBg: '#2E3440',
                        previewBorder: '#434C5E',
                        accentPreview: '#88C0D0',
                      },
                      {
                        mode: 'catppuccin' as const,
                        label: t.themeCatppuccin,
                        desc: t.themeCatppuccinDesc,
                        icon: '🌸',
                        previewBg: '#1E1E2E',
                        previewBorder: '#313244',
                        accentPreview: '#F5C2E7',
                      },
                      {
                        mode: 'system' as const,
                        label: t.themeSystem,
                        desc: t.themeSystemDesc,
                        icon: '💻',
                        previewBg: 'linear-gradient(135deg, #FDFBF7 50%, #211D1A 50%)',
                        previewBorder: 'var(--border-default)',
                        accentPreview: '#C86D51',
                      },
                    ].map((theme) => {
                      const isSelected = settings.themeMode === theme.mode;
                      return (
                        <button
                          key={theme.mode}
                          type="button"
                          onClick={() => handleLivePreviewChange({ themeMode: theme.mode })}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            isSelected
                              ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                              : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xl">{theme.icon}</span>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px]">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-serif font-bold text-xs text-[var(--text-primary)]">
                              {theme.label}
                            </div>
                            <div className="text-[10px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                              {theme.desc}
                            </div>
                          </div>
                          <div
                            className="w-full h-3 rounded-md border flex items-center justify-end px-1"
                            style={{
                              background: theme.previewBg,
                              borderColor: theme.previewBorder,
                            }}
                          >
                            <div className="w-4 h-1.5 rounded-xs border border-black/10" style={{ backgroundColor: theme.accentPreview }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Paleta de Papel Predeterminada para Writing Studio */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.paperPalette}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.paperPaletteDesc}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PAPER_PALETTES.map((p) => {
                      const isSelected = settings.defaultPaperTheme === p.id;
                      const paletteName = p.names[settings.language] || p.names.es;
                      const paletteDesc = p.descs[settings.language] || p.descs.es;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleLivePreviewChange({ defaultPaperTheme: p.id })}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                              : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-serif font-bold shadow-2xs shrink-0"
                              style={{
                                backgroundColor: p.sheetBg,
                                color: p.textColor,
                                borderColor: p.borderColor,
                              }}
                            >
                              Aa
                            </div>
                            <div className="min-w-0">
                              <div className="font-serif font-bold text-xs text-[var(--text-primary)] truncate">
                                {paletteName}
                              </div>
                              <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                {paletteDesc}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px] shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SECCIÓN 2: TIPOGRAFÍA Y PAPEL */}
            {activeTab === 'typography' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* 1. Fuente Editorial Predeterminada */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.fontDefault}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.fontDefaultDesc}
                  </p>

                  <div className="space-y-2">
                    {EDITORIAL_FONTS.map((font) => {
                      const isSelected = settings.defaultEditorialFont === font.id;
                      const classification = font.classifications[settings.language] || font.classifications.es;
                      const sampleText = font.samples[settings.language] || font.samples.es;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => handleLivePreviewChange({ defaultEditorialFont: font.id })}
                          className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            isSelected
                              ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                              : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-serif font-bold text-sm text-[var(--text-primary)]">
                                {font.name}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                                {classification}
                              </span>
                            </div>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px] shrink-0">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>

                          <div
                            className="text-xs text-[var(--text-secondary)] pl-2.5 border-l-2 border-[var(--accent-primary)]/40 mt-0.5 leading-relaxed"
                            style={{ fontFamily: font.cssFamily }}
                          >
                            {sampleText}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Color de Letras en Hojas (Writing Studio) */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.customPaperTextColor}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.customPaperTextColorDesc}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                    {[
                      { id: 'default', label: 'Auto (Tema)', color: 'transparent', border: 'var(--border-default)', isAuto: true },
                      { id: '#18181B', label: 'Tinta Negra', color: '#18181B', border: '#27272A' },
                      { id: '#334155', label: 'Carbón Pizarra', color: '#334155', border: '#475569' },
                      { id: '#1E3A8A', label: 'Azul Medianoche', color: '#1E3A8A', border: '#1D4ED8' },
                      { id: '#3D2617', label: 'Sepia Cálido', color: '#3D2617', border: '#5C3D26' },
                      { id: '#F5EBE1', label: 'Marfil Suave', color: '#F5EBE1', border: '#E0DACF' },
                      { id: '#FFFFFF', label: 'Blanco Nieve', color: '#FFFFFF', border: '#E2E8F0' },
                      { id: '#D97706', label: 'Ámbar Dorado', color: '#D97706', border: '#F59E0B' },
                    ].map((preset) => {
                      const isSelected = (settings.customPaperTextColor || 'default') === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleLivePreviewChange({ customPaperTextColor: preset.id })}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                              : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full border shadow-2xs shrink-0 flex items-center justify-center text-[7px]"
                              style={{
                                backgroundColor: preset.color,
                                borderColor: preset.border,
                              }}
                            >
                              {preset.isAuto && '⚡'}
                            </span>
                            <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                              {preset.label}
                            </span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selector HEX Personalizado */}
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={settings.customPaperTextColor && settings.customPaperTextColor !== 'default' ? settings.customPaperTextColor : '#18181B'}
                        onChange={(e) => handleLivePreviewChange({ customPaperTextColor: e.target.value })}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-[var(--border-default)] bg-transparent p-0.5"
                        title={pickLocale(lang, { en: 'Choose custom color', es: 'Seleccionar color personalizado', fr: 'Choisir une couleur personnalisée', it: 'Scegli colore personalizzato', pt: 'Selecionar cor personalizada' })}
                      />
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">Color HEX Personalizado</div>
                        <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                          {settings.customPaperTextColor === 'default' ? 'Modo automático activo' : settings.customPaperTextColor}
                        </div>
                      </div>
                    </div>

                    {settings.customPaperTextColor !== 'default' && (
                      <button
                        type="button"
                        onClick={() => handleLivePreviewChange({ customPaperTextColor: 'default' })}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer"
                      >
                        Restablecer a Auto
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Tamaño de Página por Defecto */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.pageSize}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.pageSizeDesc}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleLivePreviewChange({ defaultPageSize: 'letter' })}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        settings.defaultPageSize === 'letter'
                          ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                          : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-10 rounded-lg border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-subtle)] flex items-center justify-center text-[10px] font-bold text-[var(--accent-primary)]">
                          LTR
                        </div>
                        <div>
                          <div className="font-serif font-bold text-xs text-[var(--text-primary)]">
                            {t.letterName}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">
                            {t.letterDesc}
                          </div>
                        </div>
                      </div>
                      {settings.defaultPageSize === 'letter' && (
                        <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px]">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLivePreviewChange({ defaultPageSize: 'a4' })}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        settings.defaultPageSize === 'a4'
                          ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                          : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-10 rounded-lg border-2 border-dashed border-blue-500 bg-blue-500/10 flex items-center justify-center text-[10px] font-bold text-blue-500">
                          A4
                        </div>
                        <div>
                          <div className="font-serif font-bold text-xs text-[var(--text-primary)]">
                            {t.a4Name}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">
                            {t.a4Desc}
                          </div>
                        </div>
                      </div>
                      {settings.defaultPageSize === 'a4' && (
                        <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px]">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SECCIÓN NUEVA: HERRAMIENTAS DE ESCRITURA Y ENFOQUE */}
            {activeTab === 'tools' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div>
                  <h3 className="text-sm font-serif font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>{t.tabWritingTools || 'Herramientas de Escritura & Enfoque'}</span>
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {settings.language === 'en'
                      ? 'Configure focus modes, typewriter scrolling, daily word goals and writing sprints'
                      : 'Configura los modos de enfoque, scroll de máquina de escribir, metas de palabras y sprints'}
                  </p>
                </div>

                {/* Modos de Activación */}
                <div className="space-y-3">
                  <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider block">
                    {settings.language === 'en' ? 'Activation Modes' : 'Modos de Activación'}
                  </span>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* 1. Typewriter Scroll */}
                    <div
                      onClick={() => updateSettings({ typewriterMode: !settings.typewriterMode })}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        settings.typewriterMode
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
                          <Sliders className="w-4 h-4" />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          settings.typewriterMode
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                        }`}>
                          {settings.typewriterMode ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </div>
                      <div>
                        <div className="font-bold text-xs text-[var(--text-primary)]">
                          Modo Typewriter
                        </div>
                        <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          Centra verticalmente la línea activa mientras escribes, como en una máquina de escribir.
                        </p>
                      </div>
                    </div>

                    {/* 2. Paragraph Focus Mode */}
                    <div
                      onClick={() => updateSettings({ paragraphFocusMode: !settings.paragraphFocusMode })}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        settings.paragraphFocusMode
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
                          <Crosshair className="w-4 h-4" />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          settings.paragraphFocusMode
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                        }`}>
                          {settings.paragraphFocusMode ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </div>
                      <div>
                        <div className="font-bold text-xs text-[var(--text-primary)]">
                          Enfoque de Párrafo
                        </div>
                        <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          Atenúa los párrafos inactivos para concentrarte al 100% en el bloque actual.
                        </p>
                      </div>
                    </div>

                    {/* 3. Zen Mode */}
                    <div
                      onClick={() => updateSettings({ zenMode: !settings.zenMode })}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        settings.zenMode
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
                          <Maximize2 className="w-4 h-4" />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          settings.zenMode
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                        }`}>
                          {settings.zenMode ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </div>
                      <div>
                        <div className="font-bold text-xs text-[var(--text-primary)]">
                          Modo Zen
                        </div>
                        <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          Oculta los paneles laterales de navegación e inspector para escribir sin distracciones.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Metas de Sesión y Sprints */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {/* Meta de Palabras */}
                  <div className="bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2 font-bold text-xs text-[var(--text-primary)]">
                      <Target className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>Meta de Palabras por Sesión</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      Define el objetivo numérico de palabras que deseas escribir en cada jornada creativa.
                    </p>
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {[250, 500, 1000, 2000].map((goal) => (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => updateSettings({ sessionWordGoal: goal })}
                          className={`py-2 px-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                            settings.sessionWordGoal === goal
                              ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {goal}w
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sprints de Escritura */}
                  <div className="bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2 font-bold text-xs text-[var(--text-primary)]">
                      <Flame className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>Duración de Writing Sprints</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      Intervalo de tiempo predeterminado para tus ráfagas de escritura rápida y técnica Pomodoro.
                    </p>
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[
                        { sec: 900, label: '15 min', tag: 'Rápido' },
                        { sec: 1500, label: '25 min', tag: 'Pomodoro' },
                        { sec: 2700, label: '45 min', tag: 'Profundo' },
                      ].map((item) => (
                        <button
                          key={item.sec}
                          type="button"
                          onClick={() => updateSettings({ defaultSprintDuration: item.sec })}
                          className={`py-2 px-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex flex-col items-center gap-0.5 ${
                            settings.defaultSprintDuration === item.sec
                              ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{item.label}</span>
                          <span className={`text-[9px] font-normal ${settings.defaultSprintDuration === item.sec ? 'text-white/80' : 'text-[var(--text-secondary)]'}`}>
                            {item.tag}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECCIÓN 4: GUARDADO Y RESPALDOS (EXPANDIDA) */}
            {activeTab === 'backup' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Cabecera descriptiva */}
                <div>
                  <h3 className="text-sm font-serif font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Database className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>{t.backupSectionTitle}</span>
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.backupSectionDesc}
                  </p>
                </div>

                {/* 1. Intervalo de Autoguardado */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.autosave}</span>
                  </label>
                  <p className="text-xs text-[var(--text-secondary)] mb-3">
                    {t.autosaveDesc}
                  </p>

                  <div className="space-y-2">
                    {AUTOSAVE_OPTIONS.map((opt) => {
                      const isSelected = settings.autosaveInterval === opt.value;
                      const label = opt.labels[settings.language] || opt.labels.es;
                      const desc = opt.descriptions[settings.language] || opt.descriptions.es;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleLivePreviewChange({ autosaveInterval: opt.value })}
                          className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                              : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-xs text-[var(--text-primary)]">
                              {label}
                            </div>
                            <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                              {desc}
                            </div>
                          </div>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[9px] shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Instantáneas Automáticas & Manuales */}
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 shrink-0">
                        <History className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">{t.snapshotsInfoTitle}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{t.snapshotsInfoDesc}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] flex-wrap">
                    <button
                      type="button"
                      disabled={isProcessingBackup}
                      onClick={handleCreateSnapshot}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>{t.createManualSnapshotBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenSnapshotsExplorer}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>{t.openSnapshotsModalBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 3. Exportación Rápida y Respaldos */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.portableBackupsHeader}</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isProcessingBackup}
                      onClick={handleQuickJsonBackup}
                      className="p-3 rounded-2xl border border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] text-left transition-all cursor-pointer flex items-center gap-3 disabled:opacity-50 group"
                    >
                      <div className="p-2 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                          {t.quickBackupBtn}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {t.quickBackupDesc}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isProcessingBackup}
                      onClick={handleQuickZipBackup}
                      className="p-3 rounded-2xl border border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] text-left transition-all cursor-pointer flex items-center gap-3 disabled:opacity-50 group"
                    >
                      <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0">
                        <Archive className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-blue-500 truncate">
                          {t.quickZipBtn}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {t.quickZipDesc}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 4. Diagnóstico de Almacenamiento Local */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <HardDrive className="w-4 h-4 text-emerald-500" />
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{t.storageStatusTitle}</div>
                      <div className="text-[10px] text-[var(--text-secondary)]">{t.storageStatusDesc}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>ONLINE</span>
                  </span>
                </div>
              </div>
            )}

            {/* SECCIÓN 4: IDIOMA DE LA INTERFAZ */}
            {activeTab === 'language' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div>
                  <h3 className="text-sm font-serif font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>{t.languageTitle}</span>
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.languageDesc}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      code: 'es' as const,
                      flag: '🇪🇸',
                      name: t.spanish,
                      desc: t.spanishDesc,
                      region: 'Español (Castellano)',
                    },
                    {
                      code: 'en' as const,
                      flag: '🇬🇧',
                      name: t.english,
                      desc: t.englishDesc,
                      region: 'English (International)',
                    },
                    {
                      code: 'fr' as const,
                      flag: '🇫🇷',
                      name: t.french,
                      desc: t.frenchDesc,
                      region: 'Français (France / Canada)',
                    },
                    {
                      code: 'it' as const,
                      flag: '🇮🇹',
                      name: t.italian,
                      desc: t.italianDesc,
                      region: 'Italiano (Italia)',
                    },
                    {
                      code: 'pt' as const,
                      flag: '🇵🇹',
                      name: t.portuguese,
                      desc: t.portugueseDesc,
                      region: 'Português (Brasil / Portugal)',
                    },
                  ].map((lang) => {
                    const isSelected = settings.language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLivePreviewChange({ language: lang.code })}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30 bg-[var(--bg-surface-elevated)] shadow-xs'
                            : 'border-[var(--border-default)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="text-2xl shrink-0">{lang.flag}</span>
                          <div className="min-w-0">
                            <div className="font-serif font-bold text-xs text-[var(--text-primary)] truncate">
                              {lang.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                              {lang.region}
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-[10px] shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Nota informativa de cobertura i18n */}
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    <strong className="text-[var(--text-primary)] block mb-0.5">
                      {settings.language === 'en'
                        ? 'Global Reactive Internationalization'
                        : 'Internacionalización Reactiva Global'}
                    </strong>
                    {settings.language === 'en'
                      ? 'The selected language applies immediately across the entire workspace (TopBar, Dashboard, Settings, Command Palette, Modals). All preferences are automatically persisted in localStorage.'
                      : 'El idioma seleccionado se aplica inmediatamente en tiempo real a toda la interfaz (TopBar, Dashboard, Configuración, Paleta de Comandos, Modales de Respaldo). Tu selección queda guardada en localStorage.'}
                  </div>
                </div>
              </div>
            )}

            {/* SECCIÓN 5: ATAJOS DE TECLADO */}
            {activeTab === 'shortcuts' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Banner Informativo */}
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
                    <Keyboard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-serif font-bold text-[var(--text-primary)]">
                      {t.shortcutsTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {t.shortcutsSubtitle}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]/80 mt-1 italic">
                      ℹ️ {t.shortcutsImmutableNote}
                    </p>
                  </div>
                </div>

                {/* Categoría 1: Navegación Global entre Vistas */}
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.shortcutsNavViews}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Ctrl + 1', desc: t.shortcutsGoProjects, icon: '🏛️' },
                      { key: 'Ctrl + 2', desc: t.shortcutsGoWriting, icon: '✍️' },
                      { key: 'Ctrl + 3', desc: t.shortcutsGoCodex, icon: '🌍' },
                      { key: 'Ctrl + 4', desc: t.shortcutsGoGraph, icon: '🕸️' },
                      { key: 'Ctrl + 5', desc: t.shortcutsGoTimeline, icon: '⏳' },
                    ].map((sc) => (
                      <div
                        key={sc.key}
                        className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base">{sc.icon}</span>
                          <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                            {sc.desc}
                          </span>
                        </div>
                        <kbd className="px-2 py-1 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] font-mono text-[11px] font-bold text-[var(--accent-primary)] shrink-0 shadow-2xs">
                          {sc.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Categoría 2: Comandos de Edición y Flujo */}
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.shortcutsNavEditing}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Ctrl + S', desc: t.shortcutsSaveDesc, badge: t.immutableBadge },
                      { key: 'Ctrl + K', desc: t.shortcutsCmdKDesc, badge: t.globalBadge },
                      { key: 'Ctrl + Alt + M', desc: t.commentsAddBtn, badge: 'Writing Studio' },
                      { key: 'Ctrl + ,', desc: t.shortcutsSettingsDesc, badge: t.globalBadge },
                      { key: 'Escape', desc: t.shortcutsEscDesc, badge: t.systemBadge },
                    ].map((sc) => (
                      <div
                        key={sc.key}
                        className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-medium text-[var(--text-primary)]">
                            {sc.desc}
                          </div>
                          <span className="text-[9px] font-mono text-[var(--text-secondary)]">
                            {sc.badge}
                          </span>
                        </div>
                        <kbd className="px-2 py-1 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] font-mono text-[11px] font-bold text-[var(--text-primary)] shrink-0 shadow-2xs">
                          {sc.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* Footer Inferior Fijo */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 px-2.5 rounded-xl hover:bg-[var(--bg-surface-elevated)]"
              title={pickLocale(lang, { en: 'Restore factory defaults', es: 'Restaurar valores de fábrica', fr: 'Rétablir les valeurs par défaut', it: 'Ripristina impostazioni predefinite', pt: 'Restaurar padrões de fábrica' })}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.resetDefaults}</span>
            </button>

            {toastMsg && (
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full animate-in fade-in flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{toastMsg}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] transition-all cursor-pointer bg-[var(--bg-surface)]"
            >
              {hasChanges ? t.cancelAndRevert : t.cancel}
            </button>

            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--accent-primary)] hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{t.applyChanges}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
