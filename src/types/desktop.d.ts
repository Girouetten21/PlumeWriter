export interface IsekaiserDesktopBridge {
  isDesktop: boolean;
  readWorkspace: () => Promise<{
    projects?: unknown[];
    entities?: unknown[];
    relationships?: unknown[];
    graphNodes?: unknown[];
    stickyNotes?: unknown[];
    plotlines?: unknown[];
    matrixEvents?: unknown[];
  } | null>;
  writeWorkspace: (jsonStr: string) => Promise<{ success: boolean; error?: string }>;
  openDataFolder: () => Promise<string>;
  getVersion: () => Promise<string>;
  setThemeIcon?: (themeId: string) => Promise<boolean>;
  setSpellcheckLanguage?: (lang: string) => Promise<boolean>;
}

declare global {
  interface Window {
    isekaiserDesktop?: IsekaiserDesktopBridge;
  }
}

export {};
