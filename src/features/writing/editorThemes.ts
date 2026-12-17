import { BlockAlign, BlockType } from '../../types';

export type PaperTheme = 'dark' | 'sepia' | 'emerald' | 'obsidian' | 'ivory' | 'rose' | 'nordic' | 'coffee';
export type EditorialFont = 'garamond' | 'lora' | 'merriweather' | 'literata' | 'sans' | 'mono';
export type CanvasSpread = 'single' | 'double';

/** Estado de formato activo en la posición del cursor o texto seleccionado. */
export interface EditorFormatState {
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isStrike: boolean;
  fontSizePx: number;
  blockType: BlockType;
  align: BlockAlign;
}

/** API imperativa expuesta por el editor al componente padre vía ref. */
export interface EditorHandle {
  /** Aplica formato de bloque (Quote, List, Paragraph, etc.) a la selección guardada. */
  applyBlockFormat: (type: BlockType) => void;
  /** Aplica alineación a la selección guardada. */
  applyAlignment: (align: BlockAlign) => void;
  /** Aplica un tamaño de fuente en píxeles al texto seleccionado. */
  applyInlineFontSize: (sizePx: number) => void;
  /** Aumenta el tamaño de fuente del texto seleccionado. */
  increaseFontSize: () => void;
  /** Reduce el tamaño de fuente del texto seleccionado. */
  decreaseFontSize: () => void;
  /** Devuelve los IDs de bloques en la selección guardada. */
  getSelectedBlockIds: () => string[];
  /** ¿Hay una selección no-colapsada activa? */
  hasActiveSelection: () => boolean;
  /** Deshace el último cambio. */
  performUndo: () => void;
  /** Rehace el último cambio deshecho. */
  performRedo: () => void;
  /** Desplaza el viewport suavemente hacia la hoja indicada. */
  scrollToPage: (pageIndex: number) => void;
  /** Sitúa el foco y el cursor justo al inicio del primer bloque/hoja de la escena. */
  focusStart?: () => void;
  /** Inserta un snippet o carácter especial en la posición actual del cursor o selección. */
  insertSnippet?: (text: string) => void;
  /** Inserta un divisor ornamental de escena (* * *) en un nuevo párrafo centrado. */
  insertSceneBreak?: () => void;
}

export const THEME_STYLES: Record<
  PaperTheme,
  {
    sheetBg: string;
    sheetBorder: string;
    text: string;
    mutedText: string;
    headerBorder: string;
    shadow: string;
  }
> = {
  dark: {
    sheetBg: '#211D1A',
    sheetBorder: '#3D352F',
    text: '#F3EDE4',
    mutedText: '#A89B8D',
    headerBorder: '#332B25',
    shadow: '0 4px 18px rgba(0,0,0,0.4), 0 1px 4px rgba(0,0,0,0.25)',
  },
  sepia: {
    sheetBg: '#F5EEDC',
    sheetBorder: '#DFD0B5',
    text: '#2D1E10',
    mutedText: '#6B543D',
    headerBorder: '#E8D7BC',
    shadow: '0 4px 14px rgba(61,46,30,0.12), 0 1px 3px rgba(61,46,30,0.06)',
  },
  emerald: {
    sheetBg: '#15241C',
    sheetBorder: '#284535',
    text: '#E5F3EB',
    mutedText: '#87B099',
    headerBorder: '#21382B',
    shadow: '0 4px 18px rgba(10,25,18,0.45), 0 1px 4px rgba(0,0,0,0.3)',
  },
  obsidian: {
    sheetBg: '#141418',
    sheetBorder: '#2D2D38',
    text: '#EEEEF2',
    mutedText: '#9A9AA8',
    headerBorder: '#252530',
    shadow: '0 4px 20px rgba(0,0,0,0.5), 0 1px 4px rgba(0,0,0,0.3)',
  },
  ivory: {
    sheetBg: '#FFFFFF',
    sheetBorder: '#CBD5E1',
    text: '#0F172A',
    mutedText: '#64748B',
    headerBorder: '#E2E8F0',
    shadow: '0 4px 18px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04)',
  },
  rose: {
    sheetBg: '#FDF6F6',
    sheetBorder: '#F2DFE2',
    text: '#382226',
    mutedText: '#875F66',
    headerBorder: '#E8D3D7',
    shadow: '0 4px 16px rgba(70,40,45,0.08), 0 1px 3px rgba(70,40,45,0.04)',
  },
  nordic: {
    sheetBg: '#2E3440',
    sheetBorder: '#434C5E',
    text: '#ECEFF4',
    mutedText: '#88C0D0',
    headerBorder: '#3B4252',
    shadow: '0 4px 20px rgba(15,20,30,0.5), 0 1px 4px rgba(0,0,0,0.3)',
  },
  coffee: {
    sheetBg: '#28211C',
    sheetBorder: '#453830',
    text: '#F5EBE1',
    mutedText: '#B8A89A',
    headerBorder: '#3A2E27',
    shadow: '0 4px 18px rgba(25,18,12,0.45), 0 1px 4px rgba(0,0,0,0.25)',
  },
};

export const FONT_CLASSES: Record<EditorialFont, string> = {
  garamond: 'font-garamond',
  lora: 'font-lora',
  merriweather: 'font-merriweather',
  literata: 'font-literata',
  sans: 'font-sans',
  mono: 'font-mono',
};

export const FONT_SIZE_STEPS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 48, 72];

