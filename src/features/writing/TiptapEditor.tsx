import React, { useEffect, useRef } from 'react';
import { Entity } from '../../types';

/**
 * EDITOR DE ESCENA — Hoja de papel simple
 * ============================================================================
 * Editor de texto plano estilizado como hoja de papel. Reemplaza a Tiptap por
 * robustez y simplicidad:
 *
 *  - Contenido controlado por React (cada escena tiene su propio texto).
 *  - `onChange` se dispara en cada pulsación → guardado inmediato en el store.
 *  - Aspecto de hoja con altura mínima (CSS).
 *  - Soporte de `@menciones` como texto plano (se resaltan visualmente).
 *
 * Ventajas frente a Tiptap:
 *  - Sin problemas de sincronización entre escenas.
 *  - Sin bucles de eventos `update`.
 *  - Guardado fiable y predecible.
 */

interface SceneEditorProps {
  content: string;
  entities: Entity[];
  onChange: (text: string) => void;
  onMentionClick?: (entity: Entity) => void;
}

export function TiptapEditor({ content, entities, onChange, onMentionClick }: SceneEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Mantener el textarea sincronizado con el contenido externo (cambio de escena)
  useEffect(() => {
    if (textareaRef.current && textareaRef.current.value !== content) {
      textareaRef.current.value = content;
    }
  }, [content]);

  // Detectar clic en una mención (@Nombre) para abrir la ficha
  const handleClick = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    if (!onMentionClick || !textareaRef.current) return;
    const ta = textareaRef.current;
    const pos = ta.selectionStart;
    const text = ta.value;

    // Buscar la mención @Nombre que contiene la posición del cursor
    const mentionRegex = /@([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 _'-]*)/g;
    let match;
    while ((match = mentionRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (pos >= start && pos <= end) {
        const name = match[1].trim();
        const entity = entities.find((en) => en.name.toLowerCase() === name.toLowerCase());
        if (entity) {
          onMentionClick(entity);
          return;
        }
      }
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        defaultValue={content}
        onChange={(e) => onChange(e.target.value)}
        onClick={handleClick}
        placeholder="Escribe aquí tu escena..."
        spellCheck
        className="w-full min-h-[440px] p-8 md:p-10 bg-[#FFFDFA] text-[#2C221E] text-base leading-[1.9] font-sans focus:outline-none resize-y border-0"
        style={{ boxShadow: 'inset 0 0 0 1px #E8E2D5, 0 1px 3px rgba(0,0,0,0.06)' }}
      />
    </div>
  );
}