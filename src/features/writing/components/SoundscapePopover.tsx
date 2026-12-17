import React, { useEffect, useRef, useState } from 'react';
import { FileAudio, Headphones, Play, Square, Timer, Volume2, X } from 'lucide-react';
import {
  SOUNDSCAPE_PRESETS,
  loadSoundscapePrefs,
  saveSoundscapePrefs,
  soundscapeService,
  type SoundscapePresetId,
} from '../../../services/soundscapeService';
import { toast } from '../../../stores/useToast';
import { useTranslation } from '../../../i18n/translations';

interface SoundscapePopoverProps {
  variant?: 'pill' | 'icon';
}

const TIMER_OPTIONS = [
  { minutes: 0, labelKey: 'soundscapeTimerNone' as const },
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '60 min' },
];

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SoundscapePopover: React.FC<SoundscapePopoverProps> = ({ variant = 'pill' }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => loadSoundscapePrefs());
  const [isPlaying, setIsPlaying] = useState(() => soundscapeService.isPlaying());
  const [timerMinutes, setTimerMinutes] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [customTrack, setCustomTrack] = useState<{ name: string; url: string } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isSupported = soundscapeService.isSupported();

  // Persistir preferencias de preset/volumen
  useEffect(() => {
    saveSoundscapePrefs(prefs);
  }, [prefs]);

  // Cierre al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  // Cuenta regresiva cuando el temporizador está activo
  useEffect(() => {
    if (!isPlaying || timerMinutes <= 0) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          soundscapeService.stop();
          setIsPlaying(false);
          setTimerMinutes(0);
          toast.info(t.soundscapeTimerNone, t.soundscapeTitle);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isPlaying, timerMinutes, t.soundscapeTimerNone, t.soundscapeTitle]);

  // Limpieza segura al desmontar
  useEffect(() => {
    return () => {
      soundscapeService.stop();
      if (customTrack?.url) {
        URL.revokeObjectURL(customTrack.url);
      }
    };
  }, [customTrack?.url]);

  const handleTogglePlay = () => {
    if (!isSupported && !customTrack) {
      toast.warning('Web Audio API no disponible.', t.soundscapeTitle);
      return;
    }

    if (isPlaying) {
      soundscapeService.stop();
      setIsPlaying(false);
      setRemainingSeconds(0);
      return;
    }

    try {
      if (customTrack) {
        soundscapeService.startCustomAudio(customTrack.url, prefs.volume);
      } else {
        soundscapeService.start(prefs.preset, prefs.volume);
      }
      setIsPlaying(true);
      if (timerMinutes > 0) {
        setRemainingSeconds(timerMinutes * 60);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar el audio.';
      toast.error(msg, t.soundscapeTitle);
    }
  };

  const handleSelectPreset = (presetId: SoundscapePresetId) => {
    setPrefs((prev) => ({ ...prev, preset: presetId }));
    if (customTrack) {
      URL.revokeObjectURL(customTrack.url);
      setCustomTrack(null);
    }
    if (isPlaying) {
      try {
        soundscapeService.start(presetId, prefs.volume);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleCustomAudioSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (customTrack?.url) {
      URL.revokeObjectURL(customTrack.url);
    }
    const url = URL.createObjectURL(file);
    setCustomTrack({ name: file.name, url });
    try {
      soundscapeService.startCustomAudio(url, prefs.volume);
      setIsPlaying(true);
      if (timerMinutes > 0) {
        setRemainingSeconds(timerMinutes * 60);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al reproducir el archivo.';
      toast.error(msg, t.soundscapeTitle);
    }
  };

  const handleVolumeChange = (nextPct: number) => {
    const nextVolume = Math.max(0, Math.min(1, nextPct / 100));
    setPrefs((prev) => ({ ...prev, volume: nextVolume }));
    soundscapeService.setVolume(nextVolume);
  };

  const handleSelectTimer = (minutes: number) => {
    setTimerMinutes(minutes);
    if (isPlaying && minutes > 0) {
      setRemainingSeconds(minutes * 60);
    } else if (minutes === 0) {
      setRemainingSeconds(0);
    }
  };

  const presetLabels: Record<SoundscapePresetId, string> = {
    lofi_pad: t.soundscapePresetLofi,
    binaural: t.soundscapePresetBinaural,
    rain: t.soundscapePresetRain,
    fireplace: t.soundscapePresetFireplace,
  };
  const activeLabel = customTrack ? customTrack.name : presetLabels[prefs.preset];

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        title={`${t.soundscapeTitle} — ${t.soundscapeSubtitle}`}
        aria-label={t.soundscapeTitle}
        className={
          variant === 'icon'
            ? `relative p-2 rounded-xl border transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-accent outline-hidden ${
                isPlaying
                  ? 'bg-app border-accent text-accent'
                  : 'bg-surface border-border-default text-ink-secondary hover:text-ink-primary hover:bg-surface-hover hover:border-accent'
              }`
            : `px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isPlaying
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
              }`
        }
      >
        <Headphones className={variant === 'icon' ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 text-[var(--accent-primary)]'} />
        {variant === 'pill' && <span>{t.soundscapeBtn}</span>}
        {isPlaying && (
          <span
            className={
              variant === 'icon'
                ? 'absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent animate-pulse'
                : 'w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-pulse'
            }
          />
        )}
        {variant === 'pill' && isPlaying && remainingSeconds > 0 && (
          <span className="text-[10px] font-mono opacity-90">{formatCountdown(remainingSeconds)}</span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={t.soundscapeTitle}
          className="absolute right-0 top-full mt-2 w-80 bg-surface border border-border-default rounded-2xl shadow-2xl p-4 z-50 flex flex-col gap-3.5 font-sans"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-accent" />
                <span>{t.soundscapeTitle}</span>
              </h4>
              <p className="text-[10px] text-ink-tertiary mt-0.5">
                {t.soundscapeSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t.soundscapeTitle}
              className="p-1 rounded-lg text-ink-tertiary hover:text-ink-primary hover:bg-surface-hover cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Selector de ambientes 2x2 */}
          <div className="grid grid-cols-2 gap-2">
            {SOUNDSCAPE_PRESETS.map((preset) => {
              const selected = !customTrack && prefs.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  title={preset.description}
                  className={`flex flex-col items-start gap-0.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-accent bg-accent/15 text-ink-primary shadow-2xs'
                      : 'border-border-default bg-app/60 text-ink-secondary hover:border-accent/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 w-full">
                    <span className="text-sm leading-none">{preset.emoji}</span>
                    <span className="text-[11px] font-bold truncate">{presetLabels[preset.id]}</span>
                  </div>
                  <span className="text-[9px] text-ink-tertiary line-clamp-1">
                    {preset.description}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Audio propio local (.mp3/.wav/.ogg) */}
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a"
              className="hidden"
              onChange={handleCustomAudioSelected}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors truncate ${
                customTrack
                  ? 'border-accent bg-accent/15 text-ink-primary'
                  : 'border-dashed border-border-default bg-app/50 text-ink-secondary hover:border-accent hover:text-ink-primary'
              }`}
              title={t.soundscapeCustomAudioBtn}
            >
              <FileAudio className="w-3.5 h-3.5 text-accent shrink-0" />
              <span className="truncate">{customTrack ? customTrack.name : t.soundscapeCustomAudioBtn}</span>
            </button>
            {customTrack && (
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(customTrack.url);
                  setCustomTrack(null);
                  if (isPlaying) {
                    soundscapeService.stop();
                    setIsPlaying(false);
                  }
                }}
                className="p-1.5 rounded-xl border border-border-default text-ink-tertiary hover:text-ink-primary cursor-pointer"
                aria-label={t.commentsClearSelection}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Volumen maestro */}
          <div className="flex flex-col gap-1.5 bg-app/60 border border-border-default rounded-xl p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-ink-secondary flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-accent" />
                {t.soundscapeVolumeLabel}
              </span>
              <span className="font-mono font-bold text-ink-primary">
                {Math.round(prefs.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(prefs.volume * 100)}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label={t.soundscapeVolumeLabel}
              className="w-full accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>

          {/* Temporizador */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold text-ink-secondary">
              <span className="flex items-center gap-1">
                <Timer className="w-3 h-3 text-accent" />
                {t.soundscapeTimerLabel}
              </span>
              {isPlaying && remainingSeconds > 0 && (
                <span className="font-mono text-accent font-bold">
                  {formatCountdown(remainingSeconds)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {TIMER_OPTIONS.map((opt) => {
                const active = timerMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => handleSelectTimer(opt.minutes)}
                    className={`py-1 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'border-accent bg-accent/15 text-accent font-bold'
                        : 'border-border-default bg-app/50 text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {opt.labelKey ? t[opt.labelKey] : opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Botón Reproducir / Detener */}
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs ${
              isPlaying
                ? 'bg-app border border-accent text-accent hover:bg-accent/10'
                : 'bg-accent text-white hover:opacity-95'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                <span className="truncate">{t.soundscapeStopBtn} ({activeLabel})</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span className="truncate">{t.soundscapePlayBtn} ({activeLabel})</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
