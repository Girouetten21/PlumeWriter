import React, { useState } from 'react';
import { StickyNote } from '../../../types';
import { Trash2, Palette, Check, Pipette } from 'lucide-react';
import { useTranslation, pickLocale } from '../../../i18n/translations';

interface CustomStickyCardProps {
  note: StickyNote;
  isSelected?: boolean;
  onUpdateNote?: (updated: StickyNote) => void;
  onDeleteNote?: (noteId: string) => void;
}

const STICKY_PRESETS = [
  { id: 'yellow', label: { en: 'Yellow', es: 'Amarillo', fr: 'Jaune', it: 'Giallo', pt: 'Amarelo' }, hex: '#FDF3D8', border: '#E8D196', text: '#735410' },
  { id: 'mint', label: { en: 'Mint', es: 'Menta', fr: 'Menthe', it: 'Menta', pt: 'Menta' }, hex: '#E2EADF', border: '#BED1B8', text: '#2B4C28' },
  { id: 'lavender', label: { en: 'Lavender', es: 'Lavanda', fr: 'Lavande', it: 'Lavanda', pt: 'Lavanda' }, hex: '#E8E1F0', border: '#CBBCD9', text: '#47345C' },
  { id: 'rose', label: { en: 'Rose', es: 'Rosa', fr: 'Rose', it: 'Rosa', pt: 'Rosa' }, hex: '#FBEAEB', border: '#E8B5B8', text: '#7A2830' },
  { id: 'amber', label: { en: 'Amber', es: 'Ámbar', fr: 'Ambre', it: 'Ambra', pt: 'Âmbar' }, hex: '#F8EADA', border: '#DEC09F', text: '#6E3F17' },
  { id: 'sky', label: { en: 'Sky', es: 'Celeste', fr: 'Ciel', it: 'Celeste', pt: 'Azul-celeste' }, hex: '#E3EEF8', border: '#B6D2EC', text: '#1C4469' },
  { id: 'emerald', label: { en: 'Emerald', es: 'Esmeralda', fr: 'Émeraude', it: 'Smeraldo', pt: 'Esmeralda' }, hex: '#D8F3E5', border: '#A2DEC0', text: '#195634' },
  { id: 'obsidian', label: { en: 'Dark', es: 'Oscuro', fr: 'Sombre', it: 'Scuro', pt: 'Escuro' }, hex: '#26221F', border: '#3D3631', text: '#E5DEC9' },
];

export const CustomStickyCard = React.memo<CustomStickyCardProps>(
  ({
    note,
    isSelected,
    onUpdateNote,
    onDeleteNote,
  }) => {
    const { t, lang } = useTranslation();
    const [isEditing, setIsEditing] = useState(false);
    const [content, setContent] = useState(note.content);
    const [isPaletteOpen, setIsPaletteOpen] = useState(false);
    const [customColor, setCustomColor] = useState(
      note.color?.startsWith('#') ? note.color : '#FDF3D8'
    );

    const matchedPreset = STICKY_PRESETS.find((c) => c.id === note.color || c.hex.toLowerCase() === note.color?.toLowerCase());
    const isCustom = !matchedPreset && !!note.color?.startsWith('#');

    const cardStyle: React.CSSProperties = isCustom
      ? {
          backgroundColor: note.color,
          borderColor: `${note.color}99`,
          color: '#2C221E',
        }
      : matchedPreset
      ? {
          backgroundColor: matchedPreset.hex,
          borderColor: matchedPreset.border,
          color: matchedPreset.text,
        }
      : {
          backgroundColor: STICKY_PRESETS[0].hex,
          borderColor: STICKY_PRESETS[0].border,
          color: STICKY_PRESETS[0].text,
        };

    const handleBlur = () => {
      setIsEditing(false);
      if (content !== note.content && onUpdateNote) {
        onUpdateNote({ ...note, content });
      }
    };

    const handleColorChange = (colorValue: string) => {
      if (onUpdateNote) {
        onUpdateNote({ ...note, color: colorValue as any });
      }
    };

    return (
      <div
        style={cardStyle}
        className={`w-60 p-4 rounded-2xl shadow-md border-2 select-none transition-[box-shadow,border-color,transform] duration-150 flex flex-col gap-2 relative group ${
          isSelected ? 'ring-3 ring-[#C86D51]/40 scale-[1.02] shadow-xl' : 'hover:shadow-lg'
        }`}
      >
      {/* Top Header: Title & Actions */}
      <div className="flex items-center justify-between border-b border-current/20 pb-1.5 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wider font-mono opacity-80">
          {pickLocale(lang, { en: 'Sticky Note', es: 'Nota Adhesiva', fr: 'Note adhésive', it: 'Nota adesiva', pt: 'Nota Adesiva' })}
        </span>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* Color Switcher */}
          <div className="relative">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setIsPaletteOpen(!isPaletteOpen);
              }}
              className="p-1 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
              title={pickLocale(lang, { en: 'Change note color', es: 'Cambiar color de nota', fr: 'Changer la couleur', it: 'Cambia colore nota', pt: 'Alterar cor da nota' })}
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            {isPaletteOpen && (
              <div
                className="absolute top-full right-0 mt-1 bg-[#FFFDFA] border border-[#E0DACF] rounded-2xl shadow-2xl p-2.5 z-50 flex flex-col gap-2 animate-in zoom-in-95 duration-100 w-48 text-[#2C221E]"
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-[10px] font-bold text-[#8C7E72] uppercase tracking-wider">
                  {pickLocale(lang, { en: 'Color Palette', es: 'Paleta de colores', fr: 'Palette de couleurs', it: 'Tavolozza colori', pt: 'Paleta de cores' })}
                </span>

                {/* Preset circles */}
                <div className="grid grid-cols-4 gap-1.5">
                  {STICKY_PRESETS.map((c) => {
                    const isCurrent = note.color === c.id || note.color === c.hex;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          handleColorChange(c.id);
                          setIsPaletteOpen(false);
                        }}
                        style={{ backgroundColor: c.hex }}
                        className="w-7 h-7 rounded-xl border border-black/15 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 shadow-2xs"
                        title={pickLocale(lang, c.label)}
                      >
                        {isCurrent && <Check className="w-3.5 h-3.5 text-current" />}
                      </button>
                    );
                  })}
                </div>

                <div className="h-px bg-[#EAE5DC] my-0.5" />

                {/* Custom Color Input */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E635B]">
                    <Pipette className="w-3 h-3 text-[#C86D51]" />
                    <span>{pickLocale(lang, { en: 'Custom:', es: 'Personalizado:', fr: 'Personnalisé :', it: 'Personalizzato:', pt: 'Personalizado:' })}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => {
                        setCustomColor(e.target.value);
                        handleColorChange(e.target.value);
                      }}
                      className="w-6 h-6 rounded-lg cursor-pointer border border-[#D5CDBD] p-0 bg-transparent overflow-hidden"
                      title={pickLocale(lang, { en: 'Choose custom color', es: 'Elegir color personalizado', fr: 'Choisir une couleur', it: 'Scegli colore personalizzato', pt: 'Escolher cor personalizada' })}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Delete Button */}
          {onDeleteNote && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNote(note.id);
              }}
              className="p-1 rounded-lg hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
              title={t.delete}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {isEditing ? (
        <textarea
          autoFocus
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={handleBlur}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="w-full h-24 bg-transparent resize-none border-none outline-none font-sans text-xs leading-relaxed text-inherit"
          placeholder={pickLocale(lang, { en: 'Write a quick story idea or chapter note...', es: 'Escribe una nota o idea rápida...', fr: 'Écrivez une note ou une idée...', it: 'Scrivi una nota o un’idea...', pt: 'Escreva uma nota ou ideia rápida...' })}
        />
      ) : (
        <div
          onDoubleClick={() => setIsEditing(true)}
          className="font-sans text-xs leading-relaxed cursor-text min-h-[4rem] whitespace-pre-wrap select-text"
          title={pickLocale(lang, { en: 'Double-click to edit text', es: 'Doble clic para editar texto', fr: 'Double-cliquez pour modifier', it: 'Doppio clic per modificare', pt: 'Clique duas vezes para editar' })}
        >
          {content || <span className="opacity-50 italic">{pickLocale(lang, { en: 'Double-click to write...', es: 'Doble clic para escribir...', fr: 'Double-cliquez pour écrire...', it: 'Doppio clic per scrivere...', pt: 'Clique duas vezes para escrever...' })}</span>}
        </div>
      )}
    </div>
  );
});

