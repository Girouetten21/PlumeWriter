import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Search, Square, Volume2, X } from 'lucide-react';
import type { Block } from '../../../types';
import {
  splitBlocksIntoTtsChunks,
  ttsService,
  type TtsChunk,
  type TtsStatus,
  type TtsVoice,
} from '../../../services/ttsService';
import { toast } from '../../../stores/useToast';
import { useTranslation } from '../../../i18n/translations';

interface TtsReaderPopoverProps {
  sceneId: string;
  blocks: Block[];
  activeBlockId?: string;
  lang: string;
  variant?: 'pill' | 'icon';
}

const RATES = [0.8, 1.0, 1.2, 1.5];

export const TtsReaderPopover: React.FC<TtsReaderPopoverProps> = ({
  sceneId,
  blocks,
  activeBlockId,
  lang,
  variant = 'pill',
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<TtsStatus>('idle');
  const [voices, setVoices] = useState<TtsVoice[]>(() => ttsService.getVoices());
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('');
  const [voiceSearch, setVoiceSearch] = useState<string>('');
  const [rate, setRate] = useState<number>(1.0);
  const [progress, setProgress] = useState<{ index: number; total: number; snippet: string } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const clearBlockHighlight = () => {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-tts-active="true"]').forEach((el) => {
      el.removeAttribute('data-tts-active');
    });
  };

  useEffect(() => {
    const syncVoices = () => setVoices(ttsService.getVoices());
    syncVoices();
    const unsub = ttsService.onVoicesChanged(syncVoices);
    return unsub;
  }, []);

  // Priorizar voces del idioma activo
  const sortedVoices = useMemo(() => {
    const prefix = (lang || 'es').toLowerCase().slice(0, 2);
    return [...voices].sort((a, b) => {
      const aMatch = a.lang.toLowerCase().startsWith(prefix) ? 0 : 1;
      const bMatch = b.lang.toLowerCase().startsWith(prefix) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    });
  }, [voices, lang]);

  const filteredVoices = useMemo(() => {
    const q = voiceSearch.trim().toLowerCase();
    if (!q) return sortedVoices;
    return sortedVoices.filter(
      (v) => v.name.toLowerCase().includes(q) || v.lang.toLowerCase().includes(q)
    );
  }, [sortedVoices, voiceSearch]);

  useEffect(() => {
    if (filteredVoices.length === 0) return;
    if (!selectedVoiceId || !filteredVoices.some((v) => v.id === selectedVoiceId)) {
      setSelectedVoiceId(filteredVoices[0].id);
    }
  }, [filteredVoices, selectedVoiceId]);

  const handleStop = () => {
    ttsService.stop();
    setStatus('idle');
    setProgress(null);
    clearBlockHighlight();
  };

  // Detener al cambiar de escena o desmontar
  useEffect(() => {
    handleStop();
    return () => {
      ttsService.stop();
      clearBlockHighlight();
    };
  }, [sceneId]);

  // Cerrar popover al hacer clic fuera (si no está reproduciendo, o siempre con botón cerrar)
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const startReading = (fromActiveBlock: boolean) => {
    if (!ttsService.isSupported()) {
      toast.warning('Tu navegador o entorno actual no soporta síntesis de voz', 'TTS no disponible');
      return;
    }

    let targetBlocks = blocks;
    if (fromActiveBlock && activeBlockId) {
      const idx = blocks.findIndex((b) => b.id === activeBlockId);
      if (idx >= 0) {
        targetBlocks = blocks.slice(idx);
      }
    }

    const chunks = splitBlocksIntoTtsChunks(targetBlocks);
    if (chunks.length === 0) {
      toast.info('No hay texto para leer en esta selección');
      return;
    }

    setStatus('playing');
    ttsService.speak(chunks, {
      voiceId: selectedVoiceId || undefined,
      rate,
      lang,
      onChunkStart: (chunk: TtsChunk, index: number, total: number) => {
        setProgress({ index: index + 1, total, snippet: chunk.text });
        clearBlockHighlight();
        if (chunk.blockId && typeof document !== 'undefined') {
          const el = document.querySelector(`[data-block-id="${chunk.blockId}"]`) as HTMLElement | null;
          if (el) {
            el.setAttribute('data-tts-active', 'true');
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      },
      onEnd: () => {
        setStatus('idle');
        setProgress(null);
        clearBlockHighlight();
      },
      onError: (err) => {
        setStatus('idle');
        setProgress(null);
        clearBlockHighlight();
        toast.error(err, 'Error de lectura TTS');
      },
    });
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        title={t.ttsTitle}
        aria-label={t.ttsTitle}
        className={
          variant === 'icon'
            ? `relative p-2 rounded-xl border transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-accent outline-hidden ${
                status === 'playing'
                  ? 'bg-accent text-white border-accent animate-pulse'
                  : status === 'paused'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent'
              }`
            : `px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                status === 'playing'
                  ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] animate-pulse'
                  : status === 'paused'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
              }`
        }
      >
        <Volume2 className={`w-3.5 h-3.5 ${variant === 'pill' && status !== 'playing' ? 'text-[var(--accent-primary)]' : ''}`} />
        {variant === 'pill' && (
          <span>{status === 'playing' ? `${t.ttsListenBtn}…` : status === 'paused' ? t.ttsPauseBtn : t.ttsListenBtn}</span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-surface border border-border-default rounded-2xl p-4 shadow-2xl z-50 flex flex-col gap-3 font-sans text-xs text-ink-primary animate-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between border-b border-border-default pb-2">
            <div className="font-bold flex items-center gap-1.5 text-ink-primary">
              <Volume2 className="w-4 h-4 text-accent" />
              <span>{t.ttsTitle}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-ink-tertiary hover:text-ink-primary hover:bg-surface-hover cursor-pointer"
              aria-label={t.ttsTitle}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Controles de reproducción */}
          <div className="flex flex-wrap items-center gap-2">
            {status === 'idle' ? (
              <>
                <button
                  type="button"
                  onClick={() => startReading(false)}
                  className="flex-1 px-3 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t.ttsPlayFromStart}</span>
                </button>
                {activeBlockId && (
                  <button
                    type="button"
                    onClick={() => startReading(true)}
                    className="px-2.5 py-2 rounded-xl bg-surface-elevated border border-border-default hover:border-accent text-ink-primary font-semibold cursor-pointer transition-colors"
                    title={t.ttsPlayFromCursor}
                  >
                    {t.ttsPlayFromCursor}
                  </button>
                )}
              </>
            ) : (
              <>
                {status === 'playing' ? (
                  <button
                    type="button"
                    onClick={() => {
                      ttsService.pause();
                      setStatus('paused');
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>{t.ttsPauseBtn}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      ttsService.resume();
                      setStatus('playing');
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.ttsResumeBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStop}
                  className="px-3 py-2 rounded-xl bg-surface-elevated border border-border-default hover:border-rose-500 text-ink-primary hover:text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{t.ttsStopBtn}</span>
                </button>
              </>
            )}
          </div>

          {/* Progreso en vivo */}
          {progress && (
            <div className="p-2.5 rounded-xl bg-app border border-border-default space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-ink-tertiary">
                <span>{progress.index}/{progress.total}</span>
                <span>{Math.round((progress.index / progress.total) * 100)}%</span>
              </div>
              <p className="text-[11px] text-ink-secondary line-clamp-2 italic font-serif">
                "{progress.snippet}"
              </p>
            </div>
          )}

          {/* Selector de Voz + Buscador */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] uppercase font-bold text-ink-tertiary tracking-wider">
                {t.ttsVoiceLabel}
              </label>
              {sortedVoices.length > 0 && (
                <span className="text-[10px] font-mono text-ink-tertiary">
                  {filteredVoices.length}/{sortedVoices.length}
                </span>
              )}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-tertiary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={voiceSearch}
                onChange={(e) => setVoiceSearch(e.target.value)}
                disabled={status !== 'idle'}
                placeholder={t.ttsSearchVoicePlaceholder}
                className="w-full bg-app border border-border-default rounded-xl pl-8 pr-7 py-1.5 text-xs text-ink-primary placeholder:text-ink-tertiary outline-hidden focus:border-accent disabled:opacity-60"
              />
              {voiceSearch && (
                <button
                  type="button"
                  onClick={() => setVoiceSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-tertiary hover:text-ink-primary cursor-pointer"
                  aria-label="Limpiar búsqueda de voz"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <select
              value={selectedVoiceId}
              onChange={(e) => setSelectedVoiceId(e.target.value)}
              disabled={status !== 'idle' || filteredVoices.length === 0}
              className="w-full bg-app border border-border-default rounded-xl px-2.5 py-1.5 text-xs text-ink-primary outline-hidden focus:border-accent disabled:opacity-60 cursor-pointer"
            >
              {filteredVoices.length === 0 ? (
                <option value="">Voz predeterminada del sistema</option>
              ) : (
                filteredVoices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.lang}){v.localService ? ' • Offline' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Velocidad */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle">
            <span className="text-[10px] uppercase font-bold text-ink-tertiary tracking-wider">
              {t.ttsSpeedLabel}
            </span>
            <div className="flex items-center gap-1">
              {RATES.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={status !== 'idle'}
                  onClick={() => setRate(r)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                    rate === r
                      ? 'bg-accent text-white border-accent'
                      : 'bg-app border-border-default text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
