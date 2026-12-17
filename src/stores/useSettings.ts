import { create } from 'zustand';
import { BRAND_THEME_PALETTES, buildPlumeLogoSvg } from '../assets/brand/themePalettes';

/**
 * CONFIGURACIÓN GLOBAL — Isekaiser (Fase 5)
 * =============================================================================
 * Centraliza las preferencias de la aplicación y las persiste en localStorage.
 * Incluye sincronización reactiva de tema (Claro / Oscuro / Sistema), paleta
 * de papel por defecto, tamaño de página, tipografía, intervalo de autoguardado
 * e idioma de interfaz.
 */

export type EffectiveTheme = 'coffee' | 'dark' | 'light' | 'sepia' | 'nord' | 'catppuccin';
export type ThemeMode = EffectiveTheme | 'system';
export type DefaultPaperTheme = 'sepia' | 'dark' | 'emerald' | 'obsidian' | 'ivory' | 'rose' | 'nordic' | 'coffee';
export type DefaultPageSize = 'letter' | 'a4';
export type DefaultEditorialFont = 'lora' | 'garamond' | 'merriweather' | 'literata' | 'sans' | 'mono';
export type AutosaveInterval = 15 | 30 | 60 | 120 | 0; // en segundos (0 = manual / desactivado)
export type AppLanguage = 'es' | 'en' | 'fr' | 'it' | 'pt';

export function isDarkTheme(theme: EffectiveTheme): boolean {
  return theme === 'coffee' || theme === 'dark' || theme === 'nord' || theme === 'catppuccin';
}

export interface IsekaiserSettings {
  themeMode: ThemeMode;
  defaultPaperTheme: DefaultPaperTheme;
  customPaperTextColor: string; // 'default' o código HEX (ej: '#18181B', '#F3EDE4')
  defaultPageSize: DefaultPageSize;
  defaultEditorialFont: DefaultEditorialFont;
  autosaveInterval: AutosaveInterval;
  language: AppLanguage;
  // Herramientas de activación & enfoque (Fase 7)
  typewriterMode: boolean;
  paragraphFocusMode: boolean;
  zenMode: boolean;
  sessionWordGoal: number;
  defaultSprintDuration: number;
}

export function detectSystemLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'en';
  const raw = (navigator.language || (navigator.languages && navigator.languages[0]) || 'en').toLowerCase();
  const prefix = raw.split('-')[0];
  if (prefix === 'es' || prefix === 'fr' || prefix === 'it' || prefix === 'pt') {
    return prefix;
  }
  return 'en';
}

export const DEFAULT_SETTINGS: IsekaiserSettings = {
  themeMode: 'coffee',
  defaultPaperTheme: 'sepia',
  customPaperTextColor: 'default',
  defaultPageSize: 'a4',
  defaultEditorialFont: 'lora',
  autosaveInterval: 30,
  language: detectSystemLanguage(),
  typewriterMode: false,
  paragraphFocusMode: false,
  zenMode: false,
  sessionWordGoal: 500,
  defaultSprintDuration: 1500,
};

const SETTINGS_KEY = 'isekaiser-settings';

/** Detecta si el sistema operativo está en modo oscuro */
function getSystemIsDark(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

/** Calcula el tema efectivo según themeMode */
function calculateEffectiveTheme(mode: ThemeMode): EffectiveTheme {
  if (mode === 'system') {
    return getSystemIsDark() ? 'coffee' : 'light';
  }
  return mode;
}

/** Aplica 'data-theme', la clase 'dark' y sincroniza el icono/favicon con el tema efectivo */
function applyThemeToDOM(mode: ThemeMode): boolean {
  if (typeof document === 'undefined') return false;
  const effective = calculateEffectiveTheme(mode);
  const isDark = isDarkTheme(effective);
  document.documentElement.setAttribute('data-theme', effective);
  document.documentElement.classList.toggle('dark', isDark);

  // Sincronizar favicon dinámico del navegador
  try {
    const svg = buildPlumeLogoSvg(effective, { withBackground: true });
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = 'image/svg+xml';
      document.head.appendChild(iconLink);
    }
    iconLink.href = dataUrl;

    const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.content = BRAND_THEME_PALETTES[effective].bg;
    }
  } catch {
    // Ignorar en entornos sin DOM completo
  }

  // Sincronizar icono de ventana / barra de tareas en Windows (Electron)
  if (typeof window !== 'undefined' && window.isekaiserDesktop?.setThemeIcon) {
    void window.isekaiserDesktop.setThemeIcon(effective);
  }

  return isDark;
}

/** Carga las configuraciones desde localStorage con migración de claves anteriores */
function loadInitialSettings(): IsekaiserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    let loaded: Partial<IsekaiserSettings> = {};
    if (raw) {
      loaded = JSON.parse(raw);
    }

    // Migraciones de claves legacy si no están definidas en el json central
    const legacyTheme = window.localStorage.getItem('isekaiser-theme');
    const legacyPaper = window.localStorage.getItem('isekaiser.paperTheme');
    const legacyFont = window.localStorage.getItem('isekaiser.fontFamily');
    const legacyLayoutRaw = window.localStorage.getItem('isekaiser.layout');

    let legacyPageSize: DefaultPageSize | undefined;
    if (legacyLayoutRaw) {
      try {
        const parsedLayout = JSON.parse(legacyLayoutRaw);
        if (parsedLayout.pageSizeId === 'letter' || parsedLayout.pageSizeId === 'a4') {
          legacyPageSize = parsedLayout.pageSizeId;
        }
      } catch {
        // ignorar
      }
    }

    const storedTheme = (loaded.themeMode || legacyTheme) as ThemeMode | undefined;
    const validThemes: ThemeMode[] = ['coffee', 'dark', 'light', 'sepia', 'nord', 'catppuccin', 'system'];
    const resolvedTheme: ThemeMode =
      storedTheme && validThemes.includes(storedTheme)
        ? storedTheme
        : DEFAULT_SETTINGS.themeMode;

    return {
      themeMode: resolvedTheme,
      defaultPaperTheme: (loaded.defaultPaperTheme || legacyPaper || DEFAULT_SETTINGS.defaultPaperTheme) as DefaultPaperTheme,
      customPaperTextColor: loaded.customPaperTextColor || DEFAULT_SETTINGS.customPaperTextColor,
      defaultPageSize: (loaded.defaultPageSize || legacyPageSize || DEFAULT_SETTINGS.defaultPageSize) as DefaultPageSize,
      defaultEditorialFont: (loaded.defaultEditorialFont || legacyFont || DEFAULT_SETTINGS.defaultEditorialFont) as DefaultEditorialFont,
      autosaveInterval: (loaded.autosaveInterval !== undefined ? loaded.autosaveInterval : DEFAULT_SETTINGS.autosaveInterval) as AutosaveInterval,
      language: (loaded.language && (['es', 'en', 'fr', 'it', 'pt'] as AppLanguage[]).includes(loaded.language) ? loaded.language : DEFAULT_SETTINGS.language) as AppLanguage,
      typewriterMode: loaded.typewriterMode !== undefined ? loaded.typewriterMode : (window.localStorage.getItem('isekaiser.typewriterMode') === 'true'),
      paragraphFocusMode: loaded.paragraphFocusMode !== undefined ? loaded.paragraphFocusMode : (window.localStorage.getItem('isekaiser.isParagraphFocus') === 'true'),
      zenMode: loaded.zenMode !== undefined ? loaded.zenMode : false,
      sessionWordGoal: loaded.sessionWordGoal !== undefined ? loaded.sessionWordGoal : (Number(window.localStorage.getItem('isekaiser.sessionGoal')) || 500),
      defaultSprintDuration: loaded.defaultSprintDuration !== undefined ? loaded.defaultSprintDuration : 1500,
    };
  } catch (e) {
    console.warn('[Isekaiser Settings] Error al cargar configuración, usando valores predeterminados', e);
    return DEFAULT_SETTINGS;
  }
}

interface SettingsStoreState {
  settings: IsekaiserSettings;
  effectiveTheme: EffectiveTheme;
  isDark: boolean;
  updateSettings: (patch: Partial<IsekaiserSettings>) => void;
  resetSettings: () => void;
  toggleTheme: () => void;
}

const initialSettings = loadInitialSettings();
const initialEffectiveTheme = calculateEffectiveTheme(initialSettings.themeMode);
applyThemeToDOM(initialSettings.themeMode);
if (typeof document !== 'undefined' && initialSettings.language) {
  document.documentElement.lang = initialSettings.language;
}
if (typeof window !== 'undefined' && window.isekaiserDesktop?.setSpellcheckLanguage && initialSettings.language) {
  void window.isekaiserDesktop.setSpellcheckLanguage(initialSettings.language);
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  settings: initialSettings,
  effectiveTheme: initialEffectiveTheme,
  isDark: initialEffectiveTheme === 'coffee',

  updateSettings: (patch: Partial<IsekaiserSettings>) => {
    const current = get().settings;
    const next: IsekaiserSettings = { ...current, ...patch };

    // Persistir en localStorage
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));

      // Sincronizar claves auxiliares para retrocompatibilidad con WritingWorkspaceView
      if (patch.themeMode !== undefined) {
        window.localStorage.setItem('isekaiser-theme', patch.themeMode);
      }
      if (patch.defaultPaperTheme !== undefined) {
        window.localStorage.setItem('isekaiser.paperTheme', patch.defaultPaperTheme);
      }
      if (patch.customPaperTextColor !== undefined) {
        window.localStorage.setItem('isekaiser.customPaperTextColor', patch.customPaperTextColor);
      }
      if (patch.defaultEditorialFont !== undefined) {
        window.localStorage.setItem('isekaiser.fontFamily', patch.defaultEditorialFont);
      }
      if (patch.typewriterMode !== undefined) {
        window.localStorage.setItem('isekaiser.typewriterMode', String(patch.typewriterMode));
      }
      if (patch.paragraphFocusMode !== undefined) {
        window.localStorage.setItem('isekaiser.isParagraphFocus', String(patch.paragraphFocusMode));
      }
      if (patch.sessionWordGoal !== undefined) {
        window.localStorage.setItem('isekaiser.sessionGoal', String(patch.sessionWordGoal));
      }
      if (patch.defaultPageSize !== undefined) {
        try {
          const rawLayout = window.localStorage.getItem('isekaiser.layout');
          let parsedLayout = rawLayout ? JSON.parse(rawLayout) : {};
          parsedLayout.pageSizeId = patch.defaultPageSize;
          window.localStorage.setItem('isekaiser.layout', JSON.stringify(parsedLayout));
        } catch {
          // ignorar
        }
      }
      if (typeof document !== 'undefined' && next.language) {
        document.documentElement.lang = next.language;
      }
      if (patch.language !== undefined && typeof window !== 'undefined' && window.isekaiserDesktop?.setSpellcheckLanguage) {
        void window.isekaiserDesktop.setSpellcheckLanguage(patch.language);
      }
    } catch (e) {
      console.error('[Isekaiser Settings] No se pudo guardar en localStorage', e);
    }

    const isDark = applyThemeToDOM(next.themeMode);
    const effectiveTheme: EffectiveTheme = calculateEffectiveTheme(next.themeMode);

    set({
      settings: next,
      effectiveTheme,
      isDark,
    });
  },

  resetSettings: () => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      // ignorar
    }
    const isDark = applyThemeToDOM(DEFAULT_SETTINGS.themeMode);
    const effectiveTheme = calculateEffectiveTheme(DEFAULT_SETTINGS.themeMode);
    set({
      settings: DEFAULT_SETTINGS,
      effectiveTheme,
      isDark,
    });
  },

  toggleTheme: () => {
    const { effectiveTheme, updateSettings } = get();
    // Alternar entre modo oscuro (Coffee) y claro (Light)
    const nextMode: ThemeMode = isDarkTheme(effectiveTheme) ? 'light' : 'coffee';
    updateSettings({ themeMode: nextMode });
  },
}));

// Escuchador dinámico del cambio de tema del sistema operativo
if (typeof window !== 'undefined' && window.matchMedia) {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleMediaChange = () => {
    const { settings } = useSettingsStore.getState();
    if (settings.themeMode === 'system') {
      const isDark = applyThemeToDOM('system');
      const effectiveTheme = calculateEffectiveTheme('system');
      useSettingsStore.setState({
        effectiveTheme,
        isDark,
      });
    }
  };

  try {
    mediaQuery.addEventListener('change', handleMediaChange);
  } catch {
    // Fallback para navegadores antiguos
    mediaQuery.addListener?.(handleMediaChange);
  }
}

/** Hook helper para consumir ajustes directamente en componentes */
export function useSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const resetSettings = useSettingsStore((s) => s.resetSettings);
  const effectiveTheme = useSettingsStore((s) => s.effectiveTheme);
  const isDark = useSettingsStore((s) => s.isDark);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);

  return {
    settings,
    updateSettings,
    resetSettings,
    effectiveTheme,
    isDark,
    toggleTheme,
  };
}
