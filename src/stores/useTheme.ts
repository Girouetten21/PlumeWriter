import { useSettingsStore, ThemeMode } from './useSettings';

/**
 * HOOK DE TEMA (modo claro / oscuro / sistema)
 * ======================================================================
 * Fachada para compatibilidad con componentes que consumen `useTheme()`.
 * Ahora sincronizado en tiempo real con `useSettingsStore` y compatible
 * con el modo 'system'.
 */

export type Theme = 'coffee' | 'dark' | 'light' | 'sepia' | 'nord' | 'catppuccin';

export function useTheme() {
  const isDark = useSettingsStore((s) => s.isDark);
  const effectiveTheme = useSettingsStore((s) => s.effectiveTheme);
  const themeMode = useSettingsStore((s) => s.settings.themeMode);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const setTheme = (mode: ThemeMode) => {
    updateSettings({ themeMode: mode });
  };

  return {
    theme: effectiveTheme,
    themeMode,
    setTheme,
    toggleTheme,
    isDark,
  };
}