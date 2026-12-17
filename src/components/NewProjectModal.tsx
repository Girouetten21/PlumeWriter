import React, { useState, useEffect, useRef } from 'react';
import { Project } from '../types';
import { Plus, X, Sparkles, Upload, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTranslation, pickLocale } from '../i18n/translations';

export const NewProjectModal: React.FC = () => {
  const { isCreateProjectOpen, setIsCreateProjectOpen, createProject } = useWorkspace();
  const { t, lang } = useTranslation();
  const [title, setTitle] = useState('');
  const [universeTag, setUniverseTag] = useState('Epic Fantasy');
  const [targetWords, setTargetWords] = useState(120000);
  const [coverImage, setCoverImage] = useState('./images/cover.jpg');
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Cerrar al pulsar Escape
  useEffect(() => {
    if (!isCreateProjectOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreateProjectOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateProjectOpen, setIsCreateProjectOpen]);

  if (!isCreateProjectOpen) return null;

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const now = Date.now();
    const actId = `act-${now}`;
    const chapId = `chap-${now}`;

    const newProj: Project = {
      id: `proj-${now}`,
      title: title.trim(),
      universeTag,
      status: 'Plotting',
      statusColor: 'purple',
      totalWords: 0,
      targetWords: Number(targetWords) || 100000,
      chapterCount: 1,
      coverImage: coverImage.trim() || './images/cover.jpg',
      updatedAt: 'Just now',
      acts: [
        {
          id: actId,
          title: pickLocale(lang, { en: 'Act I: The Beginning', es: 'Acto I: El Comienzo', fr: 'Acte I : Le Commencement', it: 'Atto I: L’Inizio', pt: 'Ato I: O Começo' }),
          chapters: [
            {
              id: chapId,
              title: pickLocale(lang, { en: 'Chapter 1: The Inciting Incident', es: 'Capítulo 1: El Detonante', fr: 'Chapitre 1 : L’Élément déclencheur', it: 'Capitolo 1: L’Incidente Scatenante', pt: 'Capítulo 1: O Incidente Incitante' }),
              actId,
              scenes: [
                {
                  id: `sc-${now}`,
                  title: pickLocale(lang, { en: 'Scene 1: Introduction', es: 'Escena 1: Introducción', fr: 'Scène 1 : Introduction', it: 'Scena 1: Introduzione', pt: 'Cena 1: Introdução' }),
                  wordCount: 0,
                  status: 'Draft',
                  content: '',
                  notes: '',
                  detectedEntityIds: [],
                },
              ],
            },
          ],
        },
      ],
    };

    createProject(newProj);
    setTitle('');
    setUniverseTag('Epic Fantasy');
    setTargetWords(120000);
    setCoverImage('./images/cover.jpg');
    setIsCreateProjectOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-[#2C221E]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 font-sans">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-project-title"
        className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col gap-5 animate-in zoom-in-95 duration-150 border-t-4 border-t-[#C86D51]"
      >
        <div className="flex items-center justify-between border-b border-[#E8E2D5] pb-3">
          <div id="new-project-title" className="flex items-center gap-2 font-serif font-bold text-[#2C221E] text-xl">
            <Sparkles className="w-5 h-5 text-[#C86D51]" /> {pickLocale(lang, { en: 'Create New Universe', es: 'Crear Nuevo Universo', fr: 'Créer un nouvel univers', it: 'Crea Nuovo Universo', pt: 'Criar Novo Universo' })}
          </div>
          <button
            type="button"
            onClick={() => setIsCreateProjectOpen(false)}
            className="p-1 rounded-lg text-[#9E9287] hover:text-[#2C221E] cursor-pointer"
            title={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
          <div>
            <label className="font-bold text-[#6E635B] mb-1 block">
              {pickLocale(lang, { en: 'Universe / Book Title', es: 'Título del Universo / Libro', fr: 'Titre de l’univers / livre', it: 'Titolo Universo / Libro', pt: 'Título do Universo / Livro' })}
            </label>
            <input
              type="text"
              placeholder={pickLocale(lang, { en: 'e.g., Plume City', es: 'Ej: Plume City', fr: 'Ex. : Plume City', it: 'Es. Plume City', pt: 'Ex.: Plume City' })}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 font-serif font-bold text-sm text-[#2C221E] focus:outline-hidden focus:border-[#C86D51]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#6E635B] mb-1 block">
                {pickLocale(lang, { en: 'Universe Tag / Genre', es: 'Etiqueta / Género', fr: 'Genre / Tag', it: 'Genere / Tag', pt: 'Gênero / Tag' })}
              </label>
              <select
                value={universeTag}
                onChange={(e) => setUniverseTag(e.target.value)}
                className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden font-medium"
              >
                <option value="Epic Fantasy">Epic Fantasy</option>
                <option value="Mystery & Adventure">Mystery &amp; Adventure</option>
                <option value="Sci-Fi / Space Opera">Sci-Fi / Space Opera</option>
                <option value="Dark Fantasy">Dark Fantasy</option>
                <option value="Isekai / Portal">Isekai / Portal</option>
                <option value="Cyberpunk">Cyberpunk</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-[#6E635B] mb-1 block">
                {pickLocale(lang, { en: 'Target Word Count', es: 'Meta de Palabras', fr: 'Objectif de mots', it: 'Obiettivo parole', pt: 'Meta de Palavras' })}
              </label>
              <input
                type="number"
                value={targetWords}
                onChange={(e) => setTargetWords(Number(e.target.value))}
                className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 font-mono text-[#2C221E] focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-[#6E635B] mb-1.5 block">
              {pickLocale(lang, { en: 'Cover Artwork', es: 'Portada del Universo', fr: 'Image de couverture', it: 'Immagine di copertina', pt: 'Capa do Universo' })}
            </label>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F4EE] border border-[#E0DACF]">
              <div className="w-16 h-20 rounded-xl overflow-hidden border border-[#D5CDBD] bg-[#EFECE6] shrink-0">
                <img
                  src={coverImage || './images/cover.jpg'}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 flex flex-col gap-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[#FFFDFA] hover:bg-[#EFECE6] border border-[#D5CDBD] text-[#2C221E] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#C86D51]" />
                    <span>{pickLocale(lang, { en: 'Upload from PC', es: 'Subir desde PC', fr: 'Importer du PC', it: 'Carica da PC', pt: 'Enviar do PC' })}</span>
                  </button>
                  {coverImage !== './images/cover.jpg' && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('./images/cover.jpg')}
                      className="px-2.5 py-1.5 rounded-xl bg-[#FFFDFA] hover:bg-[#EFECE6] border border-[#D5CDBD] text-[#6E635B] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      title={pickLocale(lang, { en: 'Reset to default cover', es: 'Restablecer portada por defecto', fr: 'Réinitialiser la couverture', it: 'Ripristina copertina predefinita', pt: 'Restaurar capa padrão' })}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{pickLocale(lang, { en: 'Default', es: 'Por defecto', fr: 'Par défaut', it: 'Predefinita', pt: 'Padrão' })}</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={coverImage.startsWith('data:') ? '' : coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder={coverImage.startsWith('data:')
                    ? pickLocale(lang, { en: 'Custom image uploaded from PC', es: 'Imagen personalizada subida desde tu PC', fr: 'Image personnalisée importée', it: 'Immagine personalizzata caricata', pt: 'Imagem personalizada enviada' })
                    : pickLocale(lang, { en: 'Or paste an image URL...', es: 'O pega una URL de imagen...', fr: 'Ou collez une URL d’image...', it: 'O incolla un URL immagine...', pt: 'Ou cole uma URL de imagem...' })}
                  className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl px-2.5 py-1.5 text-[#2C221E] focus:outline-hidden font-mono text-[11px]"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8E2D5] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(false)}
              className="px-4 py-2 rounded-xl text-[#6E635B] hover:bg-[#F7F4EE] font-medium cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="bg-[#C86D51] hover:bg-[#b55b3f] text-white px-5 py-2 rounded-xl font-medium shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> {pickLocale(lang, { en: 'Initialize Universe', es: 'Crear Universo', fr: 'Créer l’univers', it: 'Crea Universo', pt: 'Criar Universo' })}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
