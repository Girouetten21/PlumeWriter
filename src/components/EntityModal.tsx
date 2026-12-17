import React, { useState, useEffect, useRef } from 'react';
import { Entity, EntityType, Relationship } from '../types';
import { 
  Globe, X, Sparkles, User, MapPin, Shield, Wand2, 
  Flame, Heart, Brain, Zap, Camera, Plus, Trash2, 
  Upload, Link as LinkIcon, Check, ArrowRight, Activity,
  Tag, Copy, BookOpen, Layers, RotateCcw, ChevronDown,
  Images, ZoomIn
} from 'lucide-react';
import { ImageViewerModal } from './ImageViewerModal';
import { useWorkspace } from '../context/WorkspaceContext';
import { ENTITY_TEMPLATES, EntityTemplate } from '../data/entityTemplates';
import { AVATAR_PRESETS, MORAL_ALIGNMENTS, getQuickTagSuggestions } from './entityModalConstants';
import { useTranslation, pickLocale } from '../i18n/translations';

const TEMPLATE_NAMES_EN: Record<string, string> = {
  'tpl-char-hero': 'Hero / Protagonist of Destiny',
  'tpl-char-villain': 'Antagonist / Fallen Sovereign',
  'tpl-char-mentor': 'Mentor / Arcane Scholar',
  'tpl-loc-capital': 'Metropolis / Imperial Capital',
  'tpl-loc-ruins': 'Forgotten Ruins / Ancient Dungeon',
  'tpl-art-weapon': 'Soul Weapon / Soul Blade',
  'tpl-art-relic': 'Dominion Relic / Ancient Sigil',
  'tpl-fac-order': 'Order of Wardens / Light Scholars',
  'tpl-fac-guild': 'Clandestine Guild / Shadow Syndicate',
  'tpl-mag-runic': 'Thermal Resonance & Runic Magic',
  'tpl-mag-void': 'Aether Alchemy & Void Corruption',
};

interface EntityModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  entityToEdit?: Entity | null;
  onSuccess?: (entity: Entity) => void;
}

export const EntityModal: React.FC<EntityModalProps> = ({
  isOpen,
  onClose,
  entityToEdit,
  onSuccess
}) => {
  const workspace = useWorkspace();
  const { t, lang } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Determinar si modal es controlado por props o por WorkspaceContext
  const isModalOpen = isOpen !== undefined ? isOpen : workspace.isCreateEntityOpen;
  const targetEntity = entityToEdit !== undefined ? entityToEdit : workspace.editingEntity;
  const isEditing = !!targetEntity;

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      workspace.setIsCreateEntityOpen(false);
      workspace.setEditingEntity(null);
    }
  };

  // Pestaña activa
  const [activeTab, setActiveTab] = useState<'general' | 'biometrics' | 'psychology' | 'skills' | 'relationships' | 'gallery'>('general');

  // --- Galería de Fotos ---
  const [gallery, setGallery] = useState<string[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // --- TAB 1: General & Visual ---
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const templateMenuRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<EntityType>('character');
  const [role, setRole] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('');
  const [avatarTab, setAvatarTab] = useState<'url' | 'presets'>('presets');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  // --- TAB 2: Biometrics & Gestures ---
  const [height, setHeight] = useState('');
  const [age, setAge] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [skinColor, setSkinColor] = useState('');
  const [eyeColor, setEyeColor] = useState('');
  const [hairColor, setHairColor] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [origin, setOrigin] = useState('');
  const [habitualGestures, setHabitualGestures] = useState<string[]>([]);
  const [newGesture, setNewGesture] = useState('');

  // --- TAB 3: Psychology & Traumas ---
  const [moralAlignment, setMoralAlignment] = useState('Neutral Good');
  const [moralScore, setMoralScore] = useState<number>(75);
  const [coreDrive, setCoreDrive] = useState('');
  const [pastTrauma, setPastTrauma] = useState('');
  const [phobias, setPhobias] = useState<string[]>([]);
  const [newPhobia, setNewPhobia] = useState('');
  const [favoriteFoods, setFavoriteFoods] = useState<string[]>([]);
  const [newFood, setNewFood] = useState('');
  const [dislikes, setDislikes] = useState<string[]>([]);
  const [newDislike, setNewDislike] = useState('');

  // --- TAB 4: Skills & Sovereign Lore ---
  const [standAbility, setStandAbility] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');

  // --- TAB 5: Relationships ---
  const [entityRelationships, setEntityRelationships] = useState<Relationship[]>([]);
  const [relTargetId, setRelTargetId] = useState('');
  const [relCategory, setRelCategory] = useState<'Ally' | 'Enemy' | 'Rival' | 'Mentor' | 'Family' | 'Romantic'>('Ally');
  const [relLabel, setRelLabel] = useState('');
  const [relReverseLabel, setRelReverseLabel] = useState('');
  const [relActState, setRelActState] = useState<string>('All');

  // Rastrear el ID cargado para que actualizaciones de store (ej. relaciones) NO reseteen el formulario
  const lastLoadedKeyRef = useRef<string | null>(null);

  // Cargar datos SOLO cuando se abre el modal o cuando cambia la entidad objetivo
  useEffect(() => {
    if (!isModalOpen) {
      lastLoadedKeyRef.current = null;
      return;
    }

    const currentKey = targetEntity ? `edit:${targetEntity.id}` : 'new';
    if (lastLoadedKeyRef.current === currentKey) {
      return; // Ya cargado; no pisar las modificaciones que el usuario está escribiendo
    }
    lastLoadedKeyRef.current = currentKey;

    if (targetEntity) {
      setName(targetEntity.name || '');
      setType(targetEntity.type || 'character');
      setRole(targetEntity.role || '');
      setTagline(targetEntity.tagline || '');
      setDescription(targetEntity.description || '');
      setAvatar(targetEntity.avatar || '');
      setTags(targetEntity.tags || []);
      setGallery(targetEntity.gallery || []);

      setHeight(targetEntity.biometrics?.height || '');
      setAge(targetEntity.biometrics?.age || '');
      setBirthDate(targetEntity.biometrics?.birthDate || '');
      setSkinColor(targetEntity.biometrics?.skinColor || '');
      setEyeColor(targetEntity.biometrics?.eyeColor || '');
      setHairColor(targetEntity.biometrics?.hairColor || '');
      setBloodType(targetEntity.biometrics?.bloodType || '');
      setOrigin(targetEntity.biometrics?.origin || '');
      setHabitualGestures(targetEntity.biometrics?.habitualGestures || []);

      setMoralAlignment(targetEntity.psychology?.moralAlignment || 'Neutral Good');
      setMoralScore(targetEntity.psychology?.moralScore ?? 75);
      setCoreDrive(targetEntity.psychology?.coreDrive || '');
      setPastTrauma(targetEntity.psychology?.pastTrauma || '');
      setPhobias(targetEntity.psychology?.phobias || []);
      setFavoriteFoods(targetEntity.psychology?.favoriteFoods || []);
      setDislikes(targetEntity.psychology?.dislikes || []);

      setStandAbility(targetEntity.standAbility || '');
      setSkills(targetEntity.skills || []);

      // Filtrar relaciones existentes
      const currentRels = workspace.relationships.filter(
        (r) => r.sourceEntityId === targetEntity.id || r.targetEntityId === targetEntity.id
      );
      setEntityRelationships(currentRels);
    } else {
      // Valores por defecto para nueva entidad
      setName('');
      setType('character');
      setRole('');
      setTagline('');
      setDescription('');
      setAvatar(AVATAR_PRESETS[0].url);
      setTags([]);
      setGallery([]);

      setHeight('');
      setAge('');
      setBirthDate('');
      setSkinColor('');
      setEyeColor('');
      setHairColor('');
      setBloodType('');
      setOrigin('');
      setHabitualGestures([]);

      setMoralAlignment('Neutral Good');
      setMoralScore(75);
      setCoreDrive('');
      setPastTrauma('');
      setPhobias([]);
      setFavoriteFoods([]);
      setDislikes([]);

      setStandAbility('');
      setSkills([]);
      setEntityRelationships([]);
    }
    setSelectedTemplateId(null);
    setTemplateMenuOpen(false);
    setActiveTab('general');
    setRelTargetId('');
    setRelLabel('');
    setRelReverseLabel('');
    setRelActState('All');
  }, [isModalOpen, targetEntity]);

  // Cerrar menú de plantillas al hacer clic fuera
  useEffect(() => {
    if (!templateMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target as Node)) {
        setTemplateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [templateMenuOpen]);

  // Cerrar modal al pulsar Escape
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  if (!isModalOpen) return null;

  // Handlers para agregar tags/chips
  const addTag = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    val: string,
    setVal: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const trimmed = val.trim();
    if (trimmed && !list.includes(trimmed)) {
      setList([...list, trimmed]);
      setVal('');
    }
  };

  const removeTag = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    idx: number
  ) => {
    setList(list.filter((_, i) => i !== idx));
  };

  const handleApplyTemplate = (tpl: EntityTemplate) => {
    setSelectedTemplateId(tpl.id);
    setName(tpl.name);
    setType(tpl.type);
    if (tpl.role) setRole(tpl.role);
    if (tpl.tagline) setTagline(tpl.tagline);
    if (tpl.description) setDescription(tpl.description);
    if (tpl.standAbility) setStandAbility(tpl.standAbility);
    if (tpl.tags) setTags([...tpl.tags]);
    if (tpl.biometrics) {
      if (tpl.biometrics.height) setHeight(tpl.biometrics.height);
      if (tpl.biometrics.age) setAge(tpl.biometrics.age);
      if (tpl.biometrics.birthDate) setBirthDate(tpl.biometrics.birthDate);
      if (tpl.biometrics.skinColor) setSkinColor(tpl.biometrics.skinColor);
      if (tpl.biometrics.eyeColor) setEyeColor(tpl.biometrics.eyeColor);
      if (tpl.biometrics.hairColor) setHairColor(tpl.biometrics.hairColor);
      if (tpl.biometrics.bloodType) setBloodType(tpl.biometrics.bloodType);
      if (tpl.biometrics.origin) setOrigin(tpl.biometrics.origin);
      if (tpl.biometrics.habitualGestures) setHabitualGestures([...tpl.biometrics.habitualGestures]);
    }
    if (tpl.psychology) {
      if (tpl.psychology.moralAlignment) setMoralAlignment(tpl.psychology.moralAlignment);
      if (tpl.psychology.moralScore !== undefined) setMoralScore(tpl.psychology.moralScore);
      if (tpl.psychology.coreDrive) setCoreDrive(tpl.psychology.coreDrive);
      if (tpl.psychology.pastTrauma) setPastTrauma(tpl.psychology.pastTrauma);
      if (tpl.psychology.phobias) setPhobias([...tpl.psychology.phobias]);
      if (tpl.psychology.favoriteFoods) setFavoriteFoods([...tpl.psychology.favoriteFoods]);
      if (tpl.psychology.dislikes) setDislikes([...tpl.psychology.dislikes]);
    }
    if (tpl.skills) setSkills([...tpl.skills]);
  };

  const handleApplyDefaultBlank = () => {
    setSelectedTemplateId('blank');
    setName('');
    setRole('');
    setTagline('');
    setDescription('');
    setTags([]);
    setHeight('');
    setAge('');
    setBirthDate('');
    setSkinColor('');
    setEyeColor('');
    setHairColor('');
    setBloodType('');
    setOrigin('');
    setHabitualGestures([]);
    setMoralAlignment('True Neutral');
    setMoralScore(50);
    setCoreDrive('');
    setPastTrauma('');
    setPhobias([]);
    setFavoriteFoods([]);
    setDislikes([]);
    setStandAbility('');
    setSkills([]);
  };

  // Carga de archivo de imagen local
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Agregar relación en la pestaña de relaciones
  const handleAddRelationship = async () => {
    if (!relTargetId || !name.trim()) return;

    const sourceId = targetEntity?.id || `temp-source-${Date.now()}`;
    const newRel: Relationship = {
      id: `rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sourceEntityId: sourceId,
      targetEntityId: relTargetId,
      label: relLabel.trim() || relCategory,
      reverseLabel: relReverseLabel.trim() || undefined,
      category: relCategory,
      actState: relActState,
      projectId: workspace.activeProject?.id,
    };

    setEntityRelationships((prev) => [...prev, newRel]);
    setRelLabel('');
    setRelReverseLabel('');
    setRelTargetId('');

    // Si ya existe la entidad, persistir la relación de inmediato
    if (targetEntity) {
      await workspace.createRelationship(newRel);
    }
  };

  const handleRemoveRelationship = async (relId: string) => {
    setEntityRelationships((prev) => prev.filter((r) => r.id !== relId));
    await workspace.deleteRelationship(relId);
  };

  // Guardar Entidad (Crear o Editar)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const entityId = targetEntity?.id || `ent-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const entityData: Entity = {
      id: entityId,
      name: name.trim(),
      type,
      role: role.trim() || 'Supporting',
      tagline: tagline.trim() || undefined,
      description: description.trim() || 'Nueva entrada registrada en el World Codex.',
      avatar: avatar.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
      gallery: gallery.length > 0 ? gallery : undefined,
      projectId: workspace.activeProject?.id,
      standAbility: standAbility.trim() || undefined,
      biometrics: {
        height: height.trim() || undefined,
        age: age.trim() || undefined,
        birthDate: birthDate.trim() || undefined,
        skinColor: skinColor.trim() || undefined,
        eyeColor: eyeColor.trim() || undefined,
        hairColor: hairColor.trim() || undefined,
        bloodType: bloodType.trim() || undefined,
        origin: origin.trim() || undefined,
        habitualGestures: habitualGestures.length > 0 ? habitualGestures : undefined,
      },
      psychology: {
        moralAlignment,
        moralScore,
        coreDrive: coreDrive.trim() || undefined,
        pastTrauma: pastTrauma.trim() || undefined,
        phobias: phobias.length > 0 ? phobias : undefined,
        favoriteFoods: favoriteFoods.length > 0 ? favoriteFoods : undefined,
        dislikes: dislikes.length > 0 ? dislikes : undefined,
      },
      skills: skills.length > 0 ? skills : undefined,
    };

    if (isEditing) {
      await workspace.updateEntity(entityData);
    } else {
      await workspace.createEntity(entityData);

      // Si se agregaron relaciones previas para la entidad nueva, persistirlas con el ID asignado
      for (const rel of entityRelationships) {
        if (rel.sourceEntityId.startsWith('temp-source-')) {
          await workspace.createRelationship({ ...rel, sourceEntityId: entityId });
        }
      }
    }

    if (onSuccess) {
      onSuccess(entityData);
    }

    handleClose();
  };

  // Entidades disponibles para vincular relaciones (excluyendo a la misma)
  const availableRelationTargets = workspace.entities.filter(
    (e) => !targetEntity || e.id !== targetEntity.id
  );

  return (
    <div className="fixed inset-0 bg-[#2C221E]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 md:p-6 font-sans overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="entity-modal-title"
        className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl shadow-2xl max-w-5xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150 border-t-4 border-t-[#C86D51]"
      >
        
        {/* Header Modal */}
        <div className="px-6 py-3.5 border-b border-[#E8E2D5] bg-[#F7F4EE] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-[#F5EBE6] rounded-xl text-[#C86D51] border border-[#ECCDC5] shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="entity-modal-title" className="font-serif font-bold text-base md:text-lg text-[#2C221E] truncate">
                {isEditing
                  ? pickLocale(lang, { en: `Edit Entity: ${targetEntity?.name}`, es: `Editar Entidad: ${targetEntity?.name}`, fr: `Modifier l’entité : ${targetEntity?.name}`, it: `Modifica Entità: ${targetEntity?.name}`, pt: `Editar Entidade: ${targetEntity?.name}` })
                  : pickLocale(lang, { en: 'New Entity in World Codex', es: 'Nueva Entidad en World Codex', fr: 'Nouvelle entité dans le World Codex', it: 'Nuova Entità nel World Codex', pt: 'Nova Entidade no World Codex' })}
              </h2>
              <p className="text-[11px] text-[#6E635B] hidden sm:block truncate">
                {pickLocale(lang, { en: 'Editorial profile: Biometrics, Psychology, Skills, and Relationships', es: 'Ficha editorial: Biometría, Psicología Araki, Habilidades y Relaciones', fr: 'Fiche éditoriale : Biométrie, Psychologie, Compétences et Relations', it: 'Scheda editoriale: Biometria, Psicologia, Abilità e Relazioni', pt: 'Ficha editorial: Biometria, Psicologia, Habilidades e Relações' })}
              </p>
            </div>
          </div>

          {/* Selector de Plantillas & Default estilo Writing Studio */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative" ref={templateMenuRef}>
              <div className="flex items-center bg-[#181513] p-0.5 rounded-xl border border-[#3D352F] shadow-inner">
                <button
                  type="button"
                  onClick={() => setTemplateMenuOpen(!templateMenuOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-[#241F1C] hover:bg-[#2C2622] rounded-lg border border-[#3D352F] text-[#E5DEC9] hover:text-white transition-all cursor-pointer text-xs shadow-2xs group"
                  title={pickLocale(lang, { en: 'Load suggested archetype template', es: 'Cargar plantilla o arquetipo sugerido', fr: 'Charger un modèle suggéré', it: 'Carica modello suggerito', pt: 'Carregar modelo sugerido' })}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C86D51] group-hover:scale-110 transition-transform shrink-0" />
                  <span className="text-[10px] font-bold text-[#A89B8D] uppercase tracking-wider select-none hidden sm:inline">{pickLocale(lang, { en: 'Template:', es: 'Plantilla:', fr: 'Modèle :', it: 'Modello:', pt: 'Modelo:' })}</span>
                  <span className="text-[#FFFDFA] font-bold text-xs min-w-[60px] max-w-[130px] truncate text-center bg-[#181513] px-2 py-0.5 rounded-md border border-[#3D352F]">
                    {selectedTemplateId === 'blank'
                      ? pickLocale(lang, { en: 'Blank', es: 'En blanco', fr: 'Vierge', it: 'Vuoto', pt: 'Em branco' })
                      : selectedTemplateId
                      ? (lang === 'es'
                          ? ENTITY_TEMPLATES.find((tmpl) => tmpl.id === selectedTemplateId)?.name
                          : TEMPLATE_NAMES_EN[selectedTemplateId]) || pickLocale(lang, { en: 'Template', es: 'Plantilla', fr: 'Modèle', it: 'Modello', pt: 'Modelo' })
                      : pickLocale(lang, { en: 'Select...', es: 'Seleccionar...', fr: 'Choisir...', it: 'Seleziona...', pt: 'Selecionar...' })}
                  </span>
                  <ChevronDown className={`w-3 h-3 text-[#A89B8D] group-hover:text-[#C86D51] transition-transform duration-150 shrink-0 ${templateMenuOpen ? 'rotate-180 text-[#C86D51]' : ''}`} />
                </button>
              </div>

              {templateMenuOpen && (
                <div className="absolute top-full right-0 mt-1.5 bg-[#211D1A] border border-[#3D352F] rounded-xl shadow-2xl p-1.5 z-50 w-64 max-h-72 overflow-y-auto overflow-x-hidden flex flex-col gap-0.5 animate-in zoom-in-95 duration-100">
                  {/* Botón Default / Todo en Blanco */}
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyDefaultBlank();
                      setTemplateMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      selectedTemplateId === 'blank'
                        ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                        : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <RotateCcw className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
                      <span className="truncate">{pickLocale(lang, { en: 'Default (All Blank)', es: 'Default (Todo en blanco)', fr: 'Par défaut (Tout vierge)', it: 'Predefinito (Tutto vuoto)', pt: 'Padrão (Tudo em branco)' })}</span>
                    </span>
                    {selectedTemplateId === 'blank' && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                  </button>

                  <div className="h-px bg-[#3D352F] my-1" />

                  {/* Categorías de Plantillas */}
                  {[
                    { label: `${t.entityCharacter} 👤`, type: 'character' },
                    { label: `${t.entityLocation} 📍`, type: 'location' },
                    { label: `${t.entityArtifact} 🛡️`, type: 'artifact' },
                    { label: `${t.entityFaction} ⚔️`, type: 'faction' },
                    { label: `${t.entityMagic} ✨`, type: 'magic_system' },
                  ].map((cat) => {
                    const templates = ENTITY_TEMPLATES.filter((t) => t.type === cat.type);
                    if (!templates.length) return null;
                    return (
                      <div key={cat.type} className="flex flex-col gap-0.5 w-full min-w-0">
                        <span className="text-[10px] font-bold text-[#A89B8D] uppercase tracking-wider px-2 py-1 select-none truncate">
                          {cat.label}
                        </span>
                        {templates.map((tpl) => {
                          const isSelected = selectedTemplateId === tpl.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                handleApplyTemplate(tpl);
                                setTemplateMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer min-w-0 ${
                                isSelected
                                  ? 'bg-[#C86D51] text-white font-bold shadow-xs'
                                  : 'text-[#E5DEC9] hover:bg-[#2C2622] hover:text-white'
                              }`}
                              title={tpl.tagline}
                            >
                              <div className="flex flex-col items-start min-w-0 flex-1 pr-2 truncate">
                                <span className="truncate font-medium w-full text-left">{lang === 'es' ? tpl.name : (TEMPLATE_NAMES_EN[tpl.id] ?? tpl.name)}</span>
                                {tpl.role && <span className="text-[10px] text-[#A89B8D] truncate w-full text-left">{tpl.role}</span>}
                              </div>
                              {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-[#9E9287] hover:text-[#2C221E] hover:bg-[#EAE5DC] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E8E2D5] bg-[#EFECE6] px-6 gap-1 overflow-x-auto no-scrollbar shrink-0 select-none text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'general'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLocale(lang, { en: '1. General & Avatar', es: '1. General y Avatar', fr: '1. Général & Avatar', it: '1. Generale e Avatar', pt: '1. Geral e Avatar' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('biometrics')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'biometrics'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLocale(lang, { en: '2. Biometrics & Gestures', es: '2. Biometría y Gestos', fr: '2. Biométrie & Gestes', it: '2. Biometria e Gesti', pt: '2. Biometria e Gestos' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('psychology')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'psychology'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <Brain className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLocale(lang, { en: '3. Psychology', es: '3. Psicología', fr: '3. Psychologie', it: '3. Psicologia', pt: '3. Psicologia' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('skills')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'skills'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLocale(lang, { en: '4. Skills & Lore', es: '4. Habilidades y Lore', fr: '4. Compétences & Lore', it: '4. Abilità e Lore', pt: '4. Habilidades e Lore' })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('relationships')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'relationships'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLocale(lang, { en: '5. Relationships', es: '5. Relaciones', fr: '5. Relations', it: '5. Relazioni', pt: '5. Relações' })} ({entityRelationships.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'gallery'
                ? 'border-[#C86D51] text-[#C86D51] bg-[#FFFDFA]'
                : 'border-transparent text-[#6E635B] hover:text-[#2C221E]'
            }`}
          >
            <Images className="w-3.5 h-3.5 shrink-0" />
            <span>6. {t.gallery} ({gallery.length})</span>
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="p-6 flex-1 flex flex-col gap-5 text-xs text-[#2C221E]">
            
            {/* ============================================================= */}
            {/* TAB 1: GENERAL & AVATAR */}
            {/* ============================================================= */}
            {activeTab === 'general' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-100">
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  
                  {/* Avatar Picker Section */}
                  <div className="flex flex-col items-center gap-2.5 w-full md:w-48 shrink-0 bg-[#F7F4EE] border border-[#E8E2D5] rounded-2xl p-4">
                    <span className="text-[11px] font-bold text-[#6E635B] uppercase tracking-wider">
                      {pickLocale(lang, { en: 'Profile Photo', es: 'Foto de Perfil', fr: 'Photo de profil', it: 'Foto profilo', pt: 'Foto de Perfil' })}
                    </span>
                    <div className="relative w-28 h-28 rounded-2xl overflow-hidden border-2 border-[#C86D51] shadow-md bg-[#EFECE6] group">
                      {avatar ? (
                        <img src={avatar} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#E8E1F0] text-[#5A4570] flex items-center justify-center font-serif text-3xl font-bold">
                          {name ? name[0].toUpperCase() : '?'}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-semibold gap-1 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Subir Foto</span>
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />

                    <div className="flex gap-1 w-full mt-1">
                      <button
                        type="button"
                        onClick={() => setAvatarTab('presets')}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                          avatarTab === 'presets' ? 'bg-[#C86D51] text-white' : 'bg-[#EAE5DC] text-[#6E635B]'
                        }`}
                      >
                        Presets
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvatarTab('url')}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                          avatarTab === 'url' ? 'bg-[#C86D51] text-white' : 'bg-[#EAE5DC] text-[#6E635B]'
                        }`}
                      >
                        URL / PC
                      </button>
                    </div>

                    {avatarTab === 'presets' ? (
                      <div className="grid grid-cols-4 gap-1.5 mt-1 w-full max-h-24 overflow-y-auto p-1">
                        {AVATAR_PRESETS.map((p, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setAvatar(p.url)}
                            title={p.label}
                            className={`w-7 h-7 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                              avatar === p.url ? 'border-[#C86D51] scale-110 ring-2 ring-[#C86D51]' : 'border-[#E0DACF] opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={p.url} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5 w-full mt-1">
                        <input
                          type="url"
                          placeholder="https://ejemplo.com/avatar.jpg"
                          value={avatar}
                          onChange={(e) => setAvatar(e.target.value)}
                          className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-lg p-1.5 text-[10px] text-[#2C221E] focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full py-1 px-2 bg-[#FFFDFA] hover:bg-[#EFECE6] border border-[#E0DACF] rounded-lg text-[10px] font-semibold text-[#2C221E] flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3 text-[#C86D51]" /> {pickLocale(lang, { en: 'Upload from File', es: 'Subir de Archivo', fr: 'Importer un fichier', it: 'Carica da file', pt: 'Enviar arquivo' })}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Main Info Fields */}
                  <div className="flex-1 flex flex-col gap-3 w-full">
                    <div>
                      <label className="font-bold text-[#6E635B] mb-1 block">
                        {pickLocale(lang, { en: 'Entity Name', es: 'Nombre de la Entidad', fr: 'Nom de l’entité', it: 'Nome dell’entità', pt: 'Nome da Entidade' })} <span className="text-[#C86D51]">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder={pickLocale(lang, { en: 'e.g., Julian Valdes, Old Observatory, Brass Lens...', es: 'Ej: Julian Valdes, Antiguo Observatorio, Lente de Latón...', fr: 'Ex. : Julian Valdes, Vieil Observatoire...', it: 'Es. Julian Valdes, Vecchio Osservatorio...', pt: 'Ex.: Julian Valdes, Antigo Observatório...' })}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 font-serif font-bold text-sm text-[#2C221E] focus:outline-hidden focus:border-[#C86D51]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Entity Type', es: 'Tipo de Entidad', fr: 'Type d’entité', it: 'Tipo di entità', pt: 'Tipo de Entidade' })}</label>
                        <select
                          value={type}
                          onChange={(e) => setType(e.target.value as EntityType)}
                          className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden font-medium"
                        >
                          <option value="character">{t.entityCharacter}</option>
                          <option value="location">{t.entityLocation}</option>
                          <option value="artifact">{t.entityArtifact}</option>
                          <option value="faction">{t.entityFaction}</option>
                          <option value="magic_system">{t.entityMagic}</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Role / Category', es: 'Rol / Categoría', fr: 'Rôle / Catégorie', it: 'Ruolo / Categoria', pt: 'Papel / Categoria' })}</label>
                        <input
                          type="text"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          placeholder={pickLocale(lang, { en: 'e.g., Protagonist, Mentor, Cartographer...', es: 'Ej: Protagonista, Mentor, Cartógrafo...', fr: 'Ex. : Protagoniste, Mentor...', it: 'Es. Protagonista, Mentore...', pt: 'Ex.: Protagonista, Mentor...' })}
                          className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Motto / Epigraph / Tagline', es: 'Lema / Epígrafe / Tagline', fr: 'Devise / Épigraphe / Slogan', it: 'Motto / Epigrafe / Tagline', pt: 'Lema / Epígrafe / Tagline' })}</label>
                      <input
                        type="text"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder={pickLocale(lang, { en: 'e.g., "Methodical, skeptical, and observant."', es: 'Ej: "La llama que no se extingue ante el abismo"', fr: 'Ex. : « Méthodique et observateur »', it: 'Es. "Metodico, scettico e attento."', pt: 'Ex.: "Metódico, cético e observador."' })}
                        className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden italic font-serif"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Description & General Background (Markdown supported)', es: 'Descripción & Trasfondo General (Soporta Markdown)', fr: 'Description & Contexte général (Markdown)', it: 'Descrizione e Background Generale (Markdown)', pt: 'Descrição e Histórico Geral (Markdown)' })}</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={pickLocale(lang, { en: 'Describe this entity’s background, personality, or role... You can use **bold**, *italic*, or bullet lists.', es: 'Describe el trasfondo, personalidad o importancia de esta entidad... Puedes usar **negrita**, *cursiva*, o listas con guiones.', fr: 'Décrivez l’historique ou la personnalité...', it: 'Descrivi il background o la personalità...', pt: 'Descreva o histórico ou a personalidade...' })}
                    className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-3 text-[#2C221E] focus:outline-hidden resize-none leading-relaxed"
                  />
                </div>

                {/* Etiquetas / Tags de Agrupación */}
                <div className="bg-[#F7F4EE] border border-[#E8E2D5] rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#6E635B] text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#C86D51]" /> {pickLocale(lang, { en: 'Grouping Tags', es: 'Etiquetas / Tags de Agrupación', fr: 'Tags de regroupement', it: 'Tag di raggruppamento', pt: 'Tags de Agrupamento' })}
                    </span>
                    <span className="text-[10px] text-[#A89B8D]">{pickLocale(lang, { en: 'For filtering in World Codex & Search', es: 'Para filtrar en World Codex y Búsqueda', fr: 'Pour filtrer dans le World Codex', it: 'Per filtrare nel World Codex', pt: 'Para filtrar no World Codex' })}</span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(tags, setTags, newTag, setNewTag);
                        }
                      }}
                      placeholder={pickLocale(lang, { en: 'e.g., Act 1 Cast, Main Faction, Old Era...', es: 'Ej: Reparto Acto 1, Facción Villanos, Era Antigua...', fr: 'Ex. : Acte 1, Faction...', it: 'Es. Atto 1, Fazione...', pt: 'Ex.: Ato 1, Facção...' })}
                      className="flex-1 bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-[#2C221E] focus:outline-hidden text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(tags, setTags, newTag, setNewTag)}
                      className="px-3 py-1.5 bg-[#C86D51] text-white rounded-xl text-xs font-semibold cursor-pointer hover:bg-[#b55b3f] transition-colors"
                    >
                      + {t.add} Tag
                    </button>
                  </div>

                  {/* Sugerencias Rápidas de Tags */}
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="text-[#8A6A1C] font-semibold mr-1">{pickLocale(lang, { en: 'Suggested:', es: 'Sugeridos:', fr: 'Suggérés :', it: 'Suggeriti:', pt: 'Sugeridos:' })}</span>
                    {getQuickTagSuggestions(lang).filter((st) => !tags.includes(st)).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTags((prev) => [...prev, st])}
                        className="bg-[#EFECE6] hover:bg-[#EAE5DC] text-[#6E635B] hover:text-[#2C221E] px-2 py-0.5 rounded-lg transition-colors cursor-pointer border border-[#E0DACF]"
                      >
                        + {st}
                      </button>
                    ))}
                  </div>

                  {/* Chips de Tags activos */}
                  <div className="flex flex-wrap gap-1.5 min-h-8 p-2 bg-[#FFFDFA] border border-[#E0DACF] rounded-xl">
                    {tags.length === 0 ? (
                      <span className="text-[11px] text-[#A89B8D] italic">{pickLocale(lang, { en: 'No tags assigned.', es: 'Sin etiquetas asignadas.', fr: 'Aucun tag assigné.', it: 'Nessun tag assegnato.', pt: 'Nenhuma tag atribuída.' })}</span>
                    ) : (
                      tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="bg-[#F5EBE6] border border-[#ECCDC5] text-[#C86D51] px-2.5 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-2xs"
                        >
                          🏷️ {t}
                          <button
                            type="button"
                            onClick={() => removeTag(tags, setTags, idx)}
                            className="hover:text-red-600 cursor-pointer ml-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 2: BIOMETRICS & GESTURES */}
            {/* ============================================================= */}
            {activeTab === 'biometrics' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-100">
                {/* Fila 1: Dimensiones & Origen Temporal */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Height', es: 'Altura', fr: 'Taille', it: 'Altezza', pt: 'Altura' })}</label>
                    <input
                      type="text"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., 182 cm / 6\'0"', es: 'Ej: 182 cm', fr: 'Ex. : 182 cm', it: 'Es. 182 cm', pt: 'Ex.: 182 cm' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Age / Era', es: 'Edad / Antigüedad', fr: 'Âge / Ancienneté', it: 'Età / Antichità', pt: 'Idade / Antiguidade' })}</label>
                    <input
                      type="text"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., 28 years old', es: 'Ej: 24 años / 500 años', fr: 'Ex. : 28 ans', it: 'Es. 28 anni', pt: 'Ex.: 28 anos' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Birth Date', es: 'Fecha de Nacimiento', fr: 'Date de naissance', it: 'Data di nascita', pt: 'Data de Nascimento' })}</label>
                    <input
                      type="text"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Oct 14, 1894', es: 'Ej: 14 de Bruma, Año 482', fr: 'Ex. : 14 octobre', it: 'Es. 14 ottobre', pt: 'Ex.: 14 de outubro' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Blood Type / Essence', es: 'Tipo de Sangre / Esencia', fr: 'Groupe sanguin / Essence', it: 'Gruppo sanguigno / Essenza', pt: 'Tipo Sanguíneo / Essência' })}</label>
                    <input
                      type="text"
                      value={bloodType}
                      onChange={(e) => setBloodType(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Type O', es: 'Ej: Tipo O / Plata Astral', fr: 'Ex. : Groupe O', it: 'Es. Gruppo O', pt: 'Ex.: Tipo O' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* Fila 2: Rasgos Físicos & Origen Geográfico */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Skin Tone / Build', es: 'Tono de Piel / Complexión', fr: 'Teint / Corpulence', it: 'Carnagione / Corporatura', pt: 'Tom de Pele / Porte' })}</label>
                    <input
                      type="text"
                      value={skinColor}
                      onChange={(e) => setSkinColor(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Fair, Sun-weathered', es: 'Ej: Pálido alabastro, Bronceado', fr: 'Ex. : Pâle, hâlé', it: 'Es. Chiaro, abbronzato', pt: 'Ex.: Claro, bronzeado' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Eye Color', es: 'Color de Ojos', fr: 'Couleur des yeux', it: 'Colore degli occhi', pt: 'Cor dos Olhos' })}</label>
                    <input
                      type="text"
                      value={eyeColor}
                      onChange={(e) => setEyeColor(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Amber gold, Slate blue', es: 'Ej: Ámbar dorado, Azul cerúleo', fr: 'Ex. : Ambre, Bleu', it: 'Es. Ambra, Blu', pt: 'Ex.: Âmbar, Azul' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Hair Color', es: 'Color de Cabello', fr: 'Couleur des cheveux', it: 'Colore dei capelli', pt: 'Cor do Cabelo' })}</label>
                    <input
                      type="text"
                      value={hairColor}
                      onChange={(e) => setHairColor(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Ash silver, Jet black', es: 'Ej: Plata ceniza, Negro azabache', fr: 'Ex. : Argent, Noir', it: 'Es. Argento, Nero', pt: 'Ex.: Prata, Preto' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Origin / Realm', es: 'Origen / Reino', fr: 'Origine / Royaume', it: 'Origine / Regno', pt: 'Origem / Reino' })}</label>
                    <input
                      type="text"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder={pickLocale(lang, { en: 'e.g., Plume City, Northern Pass', es: 'Ej: Imperio Valerius', fr: 'Ex. : Plume City', it: 'Es. Plume City', pt: 'Ex.: Plume City' })}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">
                    {pickLocale(lang, { en: 'Habitual Gestures & Signature Mannerisms', es: 'Gestos Habituales & Manierismos (Signature Gestures)', fr: 'Gestes et manies habituelles', it: 'Gesti e Manierismi Abituali', pt: 'Gestos e Maneirismos Habituais' })}
                  </label>
                  <p className="text-[11px] text-[#6E635B] mb-2">
                    {pickLocale(lang, { en: 'Physical details that bring the character to life in scene descriptions.', es: 'Detalles visuales corporales que dan vida al personaje en las descripciones de escena.', fr: 'Détails visuels donnant vie au personnage dans les scènes.', it: 'Dettagli visivi che danno vita al personaggio nelle scene.', pt: 'Detalhes visuais que dão vida ao personagem nas cenas.' })}
                  </p>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newGesture}
                      onChange={(e) => setNewGesture(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(habitualGestures, setHabitualGestures, newGesture, setNewGesture);
                        }
                      }}
                      placeholder={pickLocale(lang, { en: 'e.g., Adjusts brass spectacles when deep in thought...', es: 'Ej: Se acomoda el cuello de la camisa al mentir...', fr: 'Ex. : Ajuste ses lunettes en réfléchissant...', it: 'Es. Sistema gli occhiali quando riflette...', pt: 'Ex.: Ajusta os óculos quando pensa...' })}
                      className="flex-1 bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2 text-[#2C221E] focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(habitualGestures, setHabitualGestures, newGesture, setNewGesture)}
                      className="px-3 py-2 bg-[#C86D51] text-white rounded-xl font-medium cursor-pointer"
                    >
                      + {t.add}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-10 p-2 bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl">
                    {habitualGestures.length === 0 ? (
                      <span className="text-[11px] italic text-[#9E9287] p-1">{pickLocale(lang, { en: 'No gestures recorded.', es: 'Sin gestos registrados.', fr: 'Aucun geste enregistré.', it: 'Nessun gesto registrato.', pt: 'Nenhum gesto registrado.' })}</span>
                    ) : (
                      habitualGestures.map((g, idx) => (
                        <span
                          key={idx}
                          className="bg-[#FFFDFA] border border-[#ECCDC5] text-[#C86D51] px-2.5 py-1 rounded-xl text-[11px] font-medium flex items-center gap-1 shadow-2xs"
                        >
                          {g}
                          <button
                            type="button"
                            onClick={() => removeTag(habitualGestures, setHabitualGestures, idx)}
                            className="hover:text-red-600 cursor-pointer ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 3: PSYCHOLOGY & TRAUMAS */}
            {/* ============================================================= */}
            {activeTab === 'psychology' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Moral Alignment', es: 'Alineamiento Moral', fr: 'Alignement moral', it: 'Allineamento morale', pt: 'Alinhamento Moral' })}</label>
                    <select
                      value={moralAlignment}
                      onChange={(e) => setMoralAlignment(e.target.value)}
                      className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden font-medium"
                    >
                      {MORAL_ALIGNMENTS.map((align) => (
                        <option key={align} value={align}>{align}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="font-bold text-[#6E635B]">{pickLocale(lang, { en: 'Moral Compass / Intensity', es: 'Brújula Moral / Intensidad', fr: 'Boussole morale / Intensité', it: 'Bussola morale / Intensità', pt: 'Bússola Moral / Intensidade' })} ({moralScore}/100)</label>
                      <span className="text-[10px] font-bold text-[#C86D51]">{moralScore}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={moralScore}
                      onChange={(e) => setMoralScore(Number(e.target.value))}
                      className="w-full accent-[#C86D51] cursor-pointer mt-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Core Motivation (Core Drive)', es: 'Motivación Central (Core Drive)', fr: 'Motivation principale', it: 'Motivazione centrale', pt: 'Motivação Central' })}</label>
                  <input
                    type="text"
                    value={coreDrive}
                    onChange={(e) => setCoreDrive(e.target.value)}
                    placeholder={pickLocale(lang, { en: 'e.g., Uncover the lost archives of the northern pass...', es: 'Ej: Romper la maldición ancestral que pesa sobre su linaje...', fr: 'Ex. : Découvrir les archives perdues...', it: 'Es. Scoprire gli archivi perduti...', pt: 'Ex.: Descobrir os arquivos perdidos...' })}
                    className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Past Traumas (Backstory Scars)', es: 'Traumas del Pasado (Backstory Scars)', fr: 'Traumas du passé', it: 'Traumi del passato', pt: 'Traumas do Passado' })}</label>
                  <textarea
                    rows={2}
                    value={pastTrauma}
                    onChange={(e) => setPastTrauma(e.target.value)}
                    placeholder={pickLocale(lang, { en: 'The defining event that shaped their fears and convictions...', es: 'El evento decisivo que moldeó sus miedos y convicciones...', fr: 'L’événement marquant qui a façonné ses peurs...', it: 'L’evento decisivo che ha plasmato le sue paure...', pt: 'O evento decisivo que moldou seus medos...' })}
                    className="w-full bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl p-2.5 text-[#2C221E] focus:outline-hidden resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Fobias */}
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Phobias & Weaknesses', es: 'Fobias & Debilidades', fr: 'Phobies & Faiblesses', it: 'Fobie e Debolezze', pt: 'Fobias e Fraquezas' })}</label>
                    <div className="flex gap-1 mb-1.5">
                      <input
                        type="text"
                        value={newPhobia}
                        onChange={(e) => setNewPhobia(e.target.value)}
                        placeholder={pickLocale(lang, { en: 'e.g., Fire...', es: 'Ej: Fuego...', fr: 'Ex. : Feu...', it: 'Es. Fuoco...', pt: 'Ex.: Fogo...' })}
                        className="flex-1 bg-[#F7F4EE] border border-[#E0DACF] rounded-lg p-1.5 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => addTag(phobias, setPhobias, newPhobia, setNewPhobia)}
                        className="px-2 bg-[#C86D51] text-white rounded-lg text-xs"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 min-h-8 p-1.5 bg-[#F7F4EE] rounded-xl border border-[#E0DACF]">
                      {phobias.map((p, idx) => (
                        <span key={idx} className="bg-[#FFFDFA] text-red-700 px-2 py-0.5 rounded-lg text-[10px] flex items-center gap-1 border border-red-200">
                          {p}
                          <X className="w-2.5 h-2.5 cursor-pointer" onClick={() => removeTag(phobias, setPhobias, idx)} />
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Comidas Favoritas */}
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Foods & Habits', es: 'Comidas & Hábitos', fr: 'Aliments & Habitudes', it: 'Cibi e Abitudini', pt: 'Comidas e Hábitos' })}</label>
                    <div className="flex gap-1 mb-1.5">
                      <input
                        type="text"
                        value={newFood}
                        onChange={(e) => setNewFood(e.target.value)}
                        placeholder={pickLocale(lang, { en: 'e.g., Black tea...', es: 'Ej: Té negro...', fr: 'Ex. : Thé noir...', it: 'Es. Tè nero...', pt: 'Ex.: Chá preto...' })}
                        className="flex-1 bg-[#F7F4EE] border border-[#E0DACF] rounded-lg p-1.5 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => addTag(favoriteFoods, setFavoriteFoods, newFood, setNewFood)}
                        className="px-2 bg-[#C86D51] text-white rounded-lg text-xs"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 min-h-8 p-1.5 bg-[#F7F4EE] rounded-xl border border-[#E0DACF]">
                      {favoriteFoods.map((f, idx) => (
                        <span key={idx} className="bg-[#FFFDFA] text-amber-800 px-2 py-0.5 rounded-lg text-[10px] flex items-center gap-1 border border-amber-200">
                          {f}
                          <X className="w-2.5 h-2.5 cursor-pointer" onClick={() => removeTag(favoriteFoods, setFavoriteFoods, idx)} />
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Dislikes */}
                  <div>
                    <label className="font-bold text-[#6E635B] mb-1 block">{pickLocale(lang, { en: 'Dislikes & Triggers', es: 'Disgustos & Triggers', fr: 'Aversions & Déclencheurs', it: 'Antipatie e Trigger', pt: 'Desgostos e Gatilhos' })}</label>
                    <div className="flex gap-1 mb-1.5">
                      <input
                        type="text"
                        value={newDislike}
                        onChange={(e) => setNewDislike(e.target.value)}
                        placeholder={pickLocale(lang, { en: 'e.g., Dishonesty...', es: 'Ej: Deshonestidad...', fr: 'Ex. : Malhonnêteté...', it: 'Es. Disonestà...', pt: 'Ex.: Desonestidade...' })}
                        className="flex-1 bg-[#F7F4EE] border border-[#E0DACF] rounded-lg p-1.5 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => addTag(dislikes, setDislikes, newDislike, setNewDislike)}
                        className="px-2 bg-[#C86D51] text-white rounded-lg text-xs"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 min-h-8 p-1.5 bg-[#F7F4EE] rounded-xl border border-[#E0DACF]">
                      {dislikes.map((d, idx) => (
                        <span key={idx} className="bg-[#FFFDFA] text-stone-700 px-2 py-0.5 rounded-lg text-[10px] flex items-center gap-1 border border-stone-200">
                          {d}
                          <X className="w-2.5 h-2.5 cursor-pointer" onClick={() => removeTag(dislikes, setDislikes, idx)} />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 4: SKILLS & SOVEREIGN LORE */}
            {/* ============================================================= */}
            {activeTab === 'skills' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-100">
                <div className="bg-[#FDF3D8] border border-[#EAD096] rounded-2xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 font-bold text-[#8A6A1C] text-xs">
                    <Flame className="w-4 h-4 text-[#C86D51]" />
                    <span>{pickLocale(lang, { en: 'Signature / Sovereign Ability', es: 'Habilidad Soberana / Especial', fr: 'Capacité signature / Pouvoir', it: 'Abilità Principale / Potere', pt: 'Habilidade Especial / Soberana' })}</span>
                  </div>
                  <input
                    type="text"
                    value={standAbility}
                    onChange={(e) => setStandAbility(e.target.value)}
                    placeholder={pickLocale(lang, { en: 'e.g., Cipher Reading, Thermal Resonance...', es: 'Ej: Soul Ignition (Manipulación de Entropía Térmica)', fr: 'Ex. : Déchiffrement ancien...', it: 'Es. Decifratura antica...', pt: 'Ex.: Decifração antiga...' })}
                    className="w-full bg-[#FFFDFA] border border-[#EAD096] rounded-xl p-2.5 text-[#2C221E] font-serif font-bold text-xs focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#6E635B] mb-1 block">
                    {pickLocale(lang, { en: 'Notable Skills & Masteries', es: 'Habilidades & Maestrías Destacadas', fr: 'Compétences & Maîtrises', it: 'Abilità e Maestrie', pt: 'Habilidades e Maestrias' })}
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(skills, setSkills, newSkill, setNewSkill);
                        }
                      }}
                      placeholder={pickLocale(lang, { en: 'e.g., Cartography, Ancient Cryptography, Negotiation...', es: 'Ej: Esgrima Astral, Nigromancia Prohibida, Negociación...', fr: 'Ex. : Cartographie, Cryptographie...', it: 'Es. Cartografia, Crittografia...', pt: 'Ex.: Cartografia, Criptografia...' })}
                      className="flex-1 bg-[#F7F4EE] border border-[#E0DACF] rounded-xl p-2 text-[#2C221E] focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(skills, setSkills, newSkill, setNewSkill)}
                      className="px-3 py-2 bg-[#C86D51] text-white rounded-xl font-medium cursor-pointer"
                    >
                      + {t.add}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-10 p-2 bg-[#F7F4EE] border border-[#E0DACF] rounded-2xl">
                    {skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="bg-[#FFFDFA] border border-[#E0DACF] text-[#2C221E] px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1 shadow-2xs"
                      >
                        ✨ {s}
                        <button
                          type="button"
                          onClick={() => removeTag(skills, setSkills, idx)}
                          className="hover:text-red-600 cursor-pointer ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 5: RELATIONSHIPS */}
            {/* ============================================================= */}
            {activeTab === 'relationships' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-100">
                {/* Form to add new relationship */}
                <div className="bg-[#F7F4EE] border border-[#E8E2D5] rounded-2xl p-4 flex flex-col gap-3">
                  <span className="font-bold text-[#6E635B] text-xs uppercase tracking-wider flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-[#C86D51]" /> {pickLocale(lang, { en: 'Link New Relationship', es: 'Vincular Nueva Relación', fr: 'Lier une nouvelle relation', it: 'Collega nuova relazione', pt: 'Vincular Nova Relação' })}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-[#6E635B] block mb-1">{pickLocale(lang, { en: 'Target Entity', es: 'Entidad Destino', fr: 'Entité cible', it: 'Entità destinazione', pt: 'Entidade de Destino' })}</label>
                      <select
                        value={relTargetId}
                        onChange={(e) => setRelTargetId(e.target.value)}
                        className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-xs"
                      >
                        <option value="">{pickLocale(lang, { en: 'Select entity...', es: 'Selecciona entidad...', fr: 'Sélectionner...', it: 'Seleziona entità...', pt: 'Selecionar entidade...' })}</option>
                        {availableRelationTargets.map((ent) => (
                          <option key={ent.id} value={ent.id}>
                            {ent.name} ({ent.type})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6E635B] block mb-1">{pickLocale(lang, { en: 'Link Type', es: 'Tipo de Vínculo', fr: 'Type de lien', it: 'Tipo di legame', pt: 'Tipo de Vínculo' })}</label>
                      <select
                        value={relCategory}
                        onChange={(e) => setRelCategory(e.target.value as any)}
                        className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-xs font-semibold"
                      >
                        <option value="Ally">{pickLocale(lang, { en: 'Ally', es: 'Aliado', fr: 'Allié', it: 'Alleato', pt: 'Aliado' })}</option>
                        <option value="Enemy">{pickLocale(lang, { en: 'Enemy', es: 'Enemigo', fr: 'Ennemi', it: 'Nemico', pt: 'Inimigo' })}</option>
                        <option value="Rival">Rival</option>
                        <option value="Mentor">Mentor</option>
                        <option value="Family">{pickLocale(lang, { en: 'Family', es: 'Familiar', fr: 'Famille', it: 'Famiglia', pt: 'Família' })}</option>
                        <option value="Romantic">{pickLocale(lang, { en: 'Romantic', es: 'Romántico', fr: 'Romantique', it: 'Romantico', pt: 'Romântico' })}</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6E635B] block mb-1">{pickLocale(lang, { en: 'Timeline / Act', es: 'Línea Temporal / Acto', fr: 'Chronologie / Acte', it: 'Timeline / Atto', pt: 'Linha do Tempo / Ato' })}</label>
                      <select
                        value={relActState}
                        onChange={(e) => setRelActState(e.target.value)}
                        className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-xs font-semibold text-[#2C221E]"
                      >
                        <option value="All">{pickLocale(lang, { en: 'All Acts (Global)', es: 'Todos los Actos (Constante / Global)', fr: 'Tous les actes (Global)', it: 'Tutti gli Atti (Globale)', pt: 'Todos os Atos (Global)' })}</option>
                        {workspace.activeProject?.acts?.map((act, idx) => (
                          <option key={act.id} value={act.id}>
                            {act.title ? `${act.title} (${pickLocale(lang, { en: 'Act', es: 'Acto', fr: 'Acte', it: 'Atto', pt: 'Ato' })} ${idx + 1})` : `${pickLocale(lang, { en: 'Act', es: 'Acto', fr: 'Acte', it: 'Atto', pt: 'Ato' })} ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6E635B] block mb-1">{pickLocale(lang, { en: 'Direct Label (A → B)', es: 'Etiqueta Directa (A → B)', fr: 'Libellé direct (A → B)', it: 'Etichetta diretta (A → B)', pt: 'Rótulo Direto (A → B)' })}</label>
                      <input
                        type="text"
                        value={relLabel}
                        onChange={(e) => setRelLabel(e.target.value)}
                        placeholder={pickLocale(lang, { en: 'e.g., Mentor, Tactical ally...', es: 'Ej: Mentor, Aliado táctico...', fr: 'Ex. : Mentor, Allié...', it: 'Es. Mentore, Alleato...', pt: 'Ex.: Mentor, Aliado...' })}
                        className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#6E635B] block mb-1">
                      {pickLocale(lang, { en: 'Reciprocal Label (B → A)', es: 'Etiqueta Recíproca / Inversa (B → A)', fr: 'Libellé réciproque (B → A)', it: 'Etichetta reciproca (B → A)', pt: 'Rótulo Recíproco (B → A)' })}{' '}
                      <span className="text-[#A89B8D] font-normal italic">({pickLocale(lang, { en: 'Optional for asymmetric links', es: 'Opcional para relaciones asimétricas', fr: 'Optionnel', it: 'Opzionale', pt: 'Opcional' })})</span>
                    </label>
                    <input
                      type="text"
                      value={relReverseLabel}
                      onChange={(e) => setRelReverseLabel(e.target.value)}
                      placeholder={pickLocale(lang, { en: "e.g., If A→B is 'Mentor', B→A is 'Apprentice'...", es: "Ej: Si A→B es 'Mentor', B→A es 'Estudiante / Discípulo'...", fr: "Ex. : Si A→B est 'Mentor', B→A est 'Apprenti'...", it: "Es. Se A→B è 'Mentore', B→A è 'Apprendista'...", pt: "Ex.: Se A→B é 'Mentor', B→A é 'Aprendiz'..." })}
                      className="w-full bg-[#FFFDFA] border border-[#E0DACF] rounded-xl p-2 text-xs"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddRelationship}
                      disabled={!relTargetId}
                      className="px-4 py-1.5 bg-[#C86D51] hover:bg-[#b55b3f] disabled:opacity-40 text-white rounded-xl font-medium cursor-pointer transition-colors text-xs"
                    >
                      + {pickLocale(lang, { en: 'Connect Link', es: 'Conectar Vínculo', fr: 'Connecter le lien', it: 'Collega legame', pt: 'Conectar Vínculo' })}
                    </button>
                  </div>
                </div>

                {/* List of current relationships */}
                <div className="flex flex-col gap-2">
                  <span className="font-bold text-[#6E635B] text-xs">
                    {pickLocale(lang, { en: 'Existing Links', es: 'Vínculos Existentes', fr: 'Liens existants', it: 'Legami esistenti', pt: 'Vínculos Existentes' })} ({entityRelationships.length})
                  </span>
                  {entityRelationships.length === 0 ? (
                    <div className="text-center py-6 text-xs italic text-[#9E9287] bg-[#F7F4EE] rounded-2xl border border-[#E8E2D5]">
                      {pickLocale(lang, { en: 'No direct relationships recorded yet.', es: 'No hay relaciones directas registradas aún.', fr: 'Aucune relation directe enregistrée.', it: 'Nessuna relazione diretta registrata.', pt: 'Nenhuma relação direta registrada ainda.' })}
                    </div>
                  ) : (
                    entityRelationships.map((rel) => {
                      const otherId = rel.sourceEntityId === targetEntity?.id ? rel.targetEntityId : rel.sourceEntityId;
                      const otherEntity = workspace.entities.find((e) => e.id === otherId);
                      const isSource = rel.sourceEntityId === targetEntity?.id;
                      const activeLabel = isSource ? rel.label : (rel.reverseLabel || rel.label);
                      const actObj = workspace.activeProject?.acts?.find((a) => a.id === rel.actState || a.title === rel.actState);
                      const actDisplay = actObj?.title || (rel.actState && rel.actState !== 'All' ? rel.actState.replace(' State', '') : null);

                      return (
                        <div
                          key={rel.id}
                          className="bg-[#FFFDFA] border border-[#E8E2D5] rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#F5EBE6] text-[#C86D51] border border-[#ECCDC5]">
                              {rel.category}
                            </span>
                            {actDisplay && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EFECE6] text-[#6E635B] border border-[#E0DACF]">
                                ⏳ {actDisplay}
                              </span>
                            )}
                            <span className="font-serif font-bold text-xs text-[#2C221E]">
                              {otherEntity ? otherEntity.name : pickLocale(lang, { en: 'Linked Entity', es: 'Entidad Vinculada', fr: 'Entité liée', it: 'Entità collegata', pt: 'Entidade Vinculada' })}
                            </span>
                            <span className="text-[11px] text-[#6E635B] italic">
                              — {activeLabel}
                            </span>
                            {rel.reverseLabel && (
                              <span className="text-[10px] text-[#A89B8D] font-mono">
                                (⇄ {isSource ? rel.reverseLabel : rel.label})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveRelationship(rel.id)}
                            className="text-stone-400 hover:text-red-600 p-1 cursor-pointer transition-colors"
                            title={pickLocale(lang, { en: 'Remove link', es: 'Eliminar vínculo', fr: 'Supprimer le lien', it: 'Rimuovi legame', pt: 'Remover vínculo' })}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 6: GALERÍA DE FOTOS Y REFERENCIAS */}
            {/* ============================================================= */}
            {activeTab === 'gallery' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-100">
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    const files = e.target.files;
                    if (!files || files.length === 0) return;
                    Array.from(files).forEach((file) => {
                      if (!file.type.startsWith('image/')) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setGallery((prev) => [...prev, reader.result as string]);
                        }
                      };
                      reader.readAsDataURL(file);
                    });
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#F7F4EE] border border-[#E8E2D5]">
                  <div>
                    <h4 className="font-bold text-sm text-[#2C221E] flex items-center gap-1.5">
                      <Images className="w-4 h-4 text-[#C86D51]" />
                      {pickLocale(lang, { en: 'Visual Reference Gallery', es: 'Galería de Referencias Visuales', fr: 'Galerie de références visuelles', it: 'Galleria riferimenti visivi', pt: 'Galeria de Referências Visuais' })} ({gallery.length})
                    </h4>
                    <p className="text-[11px] text-[#6E635B] mt-0.5">
                      {pickLocale(lang, { en: 'Save concept art, outfits, expressions, and reference photos for this entity.', es: 'Guarda conceptos de arte, trajes, expresiones y fotos de referencia para este personaje o entidad.', fr: 'Enregistrez des concepts artistiques et des photos de référence.', it: 'Salva concept art, costumi, espressioni e foto di riferimento.', pt: 'Salve artes conceituais, trajes e fotos de referência.' })}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="px-3.5 py-2 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{pickLocale(lang, { en: 'Add Photos (PC)', es: 'Añadir Fotos (PC)', fr: 'Ajouter des photos (PC)', it: 'Aggiungi foto (PC)', pt: 'Adicionar Fotos (PC)' })}</span>
                  </button>
                </div>

                {gallery.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center bg-[#FFFDFA] border-2 border-dashed border-[#E0DACF] rounded-2xl gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#F5EBE6] text-[#C86D51] flex items-center justify-center">
                      <Images className="w-6 h-6" />
                    </div>
                    <div>
                      <h5 className="font-serif font-bold text-sm text-[#2C221E]">
                        {pickLocale(lang, { en: 'No photos in the gallery yet', es: 'Aún no hay fotos en la galería', fr: 'Aucune photo dans la galerie', it: 'Nessuna foto nella galleria', pt: 'Ainda não há fotos na galeria' })}
                      </h5>
                      <p className="text-xs text-[#6E635B] mt-1 max-w-sm">
                        {pickLocale(lang, { en: 'Upload reference images from your computer to keep them close while writing.', es: 'Sube imágenes de referencia desde tu equipo para tenerlas siempre a mano al escribir.', fr: 'Importez des images de référence depuis votre ordinateur.', it: 'Carica immagini di riferimento dal tuo computer.', pt: 'Envie imagens de referência do seu computador.' })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="mt-1 px-4 py-2 bg-[#C86D51] hover:bg-[#b55b3f] text-white rounded-xl font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{pickLocale(lang, { en: 'Upload Images', es: 'Subir Imágenes', fr: 'Importer des images', it: 'Carica immagini', pt: 'Enviar Imagens' })}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {gallery.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="group relative rounded-2xl overflow-hidden border border-[#E0DACF] bg-black/5 aspect-square shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <img
                          src={imgUrl}
                          alt={`Reference ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />

                        {/* Overlay flotante al pasar cursor */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-between text-white">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono bg-black/60 px-1.5 py-0.5 rounded">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 rounded-lg bg-red-600/80 hover:bg-red-600 text-white transition-colors cursor-pointer"
                              title={pickLocale(lang, { en: 'Remove photo from gallery', es: 'Eliminar foto de la galería', fr: 'Supprimer la photo', it: 'Rimuovi foto dalla galleria', pt: 'Remover foto da galeria' })}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-1">
                            <button
                              type="button"
                              onClick={() => setPreviewImage(imgUrl)}
                              className="p-1.5 rounded-lg bg-black/60 hover:bg-black text-white transition-colors cursor-pointer flex items-center gap-1 text-[10px]"
                              title={pickLocale(lang, { en: 'Zoom image', es: 'Ver en grande con zoom', fr: 'Agrandir', it: 'Ingrandisci', pt: 'Ampliar imagem' })}
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>Zoom</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setAvatar(imgUrl)}
                              className="p-1.5 rounded-lg bg-[#C86D51] hover:bg-[#b55b3f] text-white transition-colors cursor-pointer text-[10px] font-bold"
                              title={pickLocale(lang, { en: 'Set as main profile avatar', es: 'Establecer como foto de perfil principal', fr: 'Définir comme avatar', it: 'Imposta come avatar', pt: 'Definir como avatar' })}
                            >
                              {pickLocale(lang, { en: 'Set Avatar', es: 'Hacer Avatar', fr: 'Définir Avatar', it: 'Usa Avatar', pt: 'Usar Avatar' })}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-[#E8E2D5] bg-[#F7F4EE] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#6E635B]">
                {activeTab !== 'general' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('general')}
                    className="text-[#C86D51] hover:underline font-semibold"
                  >
                    ← {pickLocale(lang, { en: 'Back to General', es: 'Volver a General', fr: 'Retour à Général', it: 'Torna a Generale', pt: 'Voltar para Geral' })}
                  </button>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl text-[#6E635B] hover:bg-[#EAE5DC] font-medium transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="bg-[#C86D51] hover:bg-[#b55b3f] text-white px-5 py-2 rounded-xl font-medium shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>
                  {isEditing
                    ? pickLocale(lang, { en: 'Save Changes', es: 'Guardar Cambios', fr: 'Enregistrer', it: 'Salva modifiche', pt: 'Salvar alterações' })
                    : pickLocale(lang, { en: 'Create Entity', es: 'Crear Entidad', fr: 'Créer l’entité', it: 'Crea Entità', pt: 'Criar Entidade' })}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Visor de Imagen con Zoom para la Galería */}
      <ImageViewerModal
        isOpen={Boolean(previewImage)}
        src={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
};
