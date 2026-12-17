export type SoundscapePresetId = 'lofi_pad' | 'binaural' | 'rain' | 'fireplace';

export interface SoundscapePreset {
  id: SoundscapePresetId;
  label: string;
  description: string;
  emoji: string;
}

export interface SoundscapePrefs {
  preset: SoundscapePresetId;
  volume: number;
}

export const SOUNDSCAPE_PRESETS: SoundscapePreset[] = [
  {
    id: 'lofi_pad',
    label: 'Pad Cálido',
    description: 'Acorde ambiental cálido tipo sintetizador suave sin estática',
    emoji: '🎹',
  },
  {
    id: 'binaural',
    label: 'Enfoque Alfa',
    description: 'Armónicos puros relajantes con modulación suave (4 Hz)',
    emoji: '🧘',
  },
  {
    id: 'rain',
    label: 'Lluvia Nocturna',
    description: 'Lluvia lejana ultra filtrada sin frecuencias agudas ásperas',
    emoji: '🌧️',
  },
  {
    id: 'fireplace',
    label: 'Brasas Suaves',
    description: 'Calidez grave de hogar con chasquidos tenues y espaciados',
    emoji: '🔥',
  },
];

const PREFS_STORAGE_KEY = 'isekaiser.soundscape.prefs';
const DEFAULT_PREFS: SoundscapePrefs = { preset: 'lofi_pad', volume: 0.45 };

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

function normalizePresetId(value: unknown): SoundscapePresetId {
  if (value === 'lofi_pad' || value === 'binaural' || value === 'rain' || value === 'fireplace') {
    return value;
  }
  if (value === 'wind') return 'lofi_pad';
  if (value === 'brown') return 'binaural';
  return DEFAULT_PREFS.preset;
}

export function loadSoundscapePrefs(): SoundscapePrefs {
  if (typeof localStorage === 'undefined') {
    return { ...DEFAULT_PREFS };
  }
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<SoundscapePrefs>;
    return {
      preset: normalizePresetId(parsed.preset),
      volume: typeof parsed.volume === 'number' ? clampVolume(parsed.volume) : DEFAULT_PREFS.volume,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveSoundscapePrefs(prefs: SoundscapePrefs): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const clean: SoundscapePrefs = {
      preset: normalizePresetId(prefs.preset),
      volume: clampVolume(prefs.volume),
    };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Silenciar errores de almacenamiento
  }
}

export function generateWhiteNoiseSamples(length: number): Float32Array {
  const safeLength = Math.max(0, Math.floor(length));
  const out = new Float32Array(safeLength);
  for (let i = 0; i < safeLength; i += 1) {
    out[i] = Math.random() * 2 - 1;
  }
  return out;
}

export function generatePinkNoiseSamples(length: number): Float32Array {
  const safeLength = Math.max(0, Math.floor(length));
  const out = new Float32Array(safeLength);
  if (safeLength === 0) return out;

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let peak = 0;

  for (let i = 0; i < safeLength; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const sample = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    out[i] = sample;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  const norm = peak > 0 ? 0.9 / peak : 1;
  for (let i = 0; i < safeLength; i += 1) {
    out[i] = Math.max(-1, Math.min(1, out[i] * norm));
  }
  return out;
}

export function generateBrownNoiseSamples(length: number): Float32Array {
  const safeLength = Math.max(0, Math.floor(length));
  const out = new Float32Array(safeLength);
  if (safeLength === 0) return out;

  let lastOut = 0;
  let peak = 0;
  for (let i = 0; i < safeLength; i += 1) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.015 * white) / 1.015;
    out[i] = lastOut;
    const abs = Math.abs(lastOut);
    if (abs > peak) peak = abs;
  }

  const norm = peak > 0 ? 0.85 / peak : 1;
  for (let i = 0; i < safeLength; i += 1) {
    out[i] = Math.max(-1, Math.min(1, out[i] * norm));
  }
  return out;
}

function generateSoftCrackleSamples(length: number, sampleRate: number): Float32Array {
  const out = new Float32Array(length);
  const avgCrackleInterval = Math.max(1, Math.floor(sampleRate * 0.45));
  let i = 0;
  while (i < length) {
    if (Math.random() < 1 / avgCrackleInterval) {
      const popLen = Math.min(Math.floor(sampleRate * 0.009), length - i);
      const amp = 0.18 + Math.random() * 0.35;
      for (let j = 0; j < popLen; j += 1) {
        const env = Math.sin((j / Math.max(1, popLen)) * Math.PI) * Math.exp((-j / Math.max(1, popLen)) * 3.5);
        out[i + j] = (Math.random() * 2 - 1) * amp * env;
      }
      i += popLen + Math.floor(sampleRate * 0.12);
    } else {
      i += 1;
    }
  }
  return out;
}

function applySeamlessLoopFade(samples: Float32Array): Float32Array {
  const fadeLen = Math.min(Math.floor(samples.length * 0.03), 3072);
  if (fadeLen <= 1) return samples;
  for (let i = 0; i < fadeLen; i += 1) {
    const alpha = i / fadeLen;
    const tailIdx = samples.length - fadeLen + i;
    const blended = samples[i] * alpha + samples[tailIdx] * (1 - alpha);
    samples[i] = blended;
  }
  return samples;
}

type AudioContextCtor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

class ProceduralSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private activeNodes: AudioNode[] = [];
  private customAudioEl: HTMLAudioElement | null = null;
  private playing = false;
  private activePreset: SoundscapePresetId | 'custom' | null = null;
  private stopTimerId: number | null = null;

  isSupported(): boolean {
    return getAudioContextConstructor() !== null;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getActivePreset(): SoundscapePresetId | 'custom' | null {
    return this.activePreset;
  }

  private clearActiveGraphImmediate(): void {
    if (this.stopTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.stopTimerId);
      this.stopTimerId = null;
    }

    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch {
        // Ignorar
      }
      this.customAudioEl = null;
    }

    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Fuente ya detenida
      }
      try {
        src.disconnect();
      } catch {
        // Ignorar
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignorar
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  private createLoopBuffer(ctx: AudioContext, samples: Float32Array): AudioBuffer {
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(applySeamlessLoopFade(samples));
    return buffer;
  }

  startCustomAudio(url: string, volume: number): void {
    if (typeof Audio === 'undefined') {
      throw new Error('Reproducción de audio no disponible.');
    }
    this.clearActiveGraphImmediate();
    this.masterGain = null;

    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = clampVolume(volume);
    this.customAudioEl = audio;
    void audio.play();
    this.playing = true;
    this.activePreset = 'custom';
  }

  start(preset: SoundscapePresetId, volume: number): void {
    const Ctor = getAudioContextConstructor();
    if (!Ctor) {
      throw new Error('Web Audio API no disponible en este entorno.');
    }

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new Ctor();
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.clearActiveGraphImmediate();

    const masterGain = ctx.createGain();
    const now = ctx.currentTime;
    const targetGain = clampVolume(volume) * 0.38;
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.setTargetAtTime(targetGain, now, 0.25);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;
    this.activeNodes.push(masterGain);

    if (preset === 'lofi_pad') {
      // Acorde ambiental cálido Fmaj7 con leve desafinación y filtro lowpass respirando suavemente
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 460;
      padFilter.Q.value = 0.55;
      padFilter.connect(masterGain);
      this.activeNodes.push(padFilter);

      const filterLfo = ctx.createOscillator();
      filterLfo.type = 'sine';
      filterLfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 140;
      filterLfo.connect(lfoDepth);
      lfoDepth.connect(padFilter.frequency);
      filterLfo.start(now);
      this.activeSources.push(filterLfo);
      this.activeNodes.push(lfoDepth);

      const voices: Array<{ freq: number; detune: number; type: OscillatorType; gain: number }> = [
        { freq: 87.31, detune: 0, type: 'sine', gain: 0.22 },
        { freq: 174.61, detune: -3, type: 'triangle', gain: 0.09 },
        { freq: 220.0, detune: 2.5, type: 'sine', gain: 0.14 },
        { freq: 261.63, detune: -2, type: 'sine', gain: 0.12 },
        { freq: 329.63, detune: 3, type: 'sine', gain: 0.09 },
      ];

      for (const v of voices) {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = v.freq;
        osc.detune.value = v.detune;
        const g = ctx.createGain();
        g.gain.value = v.gain;
        osc.connect(g);
        g.connect(padFilter);
        osc.start(now);
        this.activeSources.push(osc);
        this.activeNodes.push(g);
      }
    } else if (preset === 'binaural') {
      // Enfoque Alfa (174 Hz L / 178 Hz R -> 4 Hz binaural suave + quinta justa)
      const leftOsc = ctx.createOscillator();
      leftOsc.type = 'sine';
      leftOsc.frequency.value = 174;
      const leftPan = ctx.createStereoPanner();
      leftPan.pan.value = -0.65;
      const leftGain = ctx.createGain();
      leftGain.gain.value = 0.22;
      leftOsc.connect(leftGain);
      leftGain.connect(leftPan);
      leftPan.connect(masterGain);

      const rightOsc = ctx.createOscillator();
      rightOsc.type = 'sine';
      rightOsc.frequency.value = 178;
      const rightPan = ctx.createStereoPanner();
      rightPan.pan.value = 0.65;
      const rightGain = ctx.createGain();
      rightGain.gain.value = 0.22;
      rightOsc.connect(rightGain);
      rightGain.connect(rightPan);
      rightPan.connect(masterGain);

      const fifthOsc = ctx.createOscillator();
      fifthOsc.type = 'sine';
      fifthOsc.frequency.value = 261.0;
      const fifthGain = ctx.createGain();
      fifthGain.gain.value = 0.08;
      fifthOsc.connect(fifthGain);
      fifthGain.connect(masterGain);

      leftOsc.start(now);
      rightOsc.start(now);
      fifthOsc.start(now);
      this.activeSources.push(leftOsc, rightOsc, fifthOsc);
      this.activeNodes.push(leftPan, leftGain, rightPan, rightGain, fifthGain);
    } else if (preset === 'rain') {
      // Lluvia nocturna ultra suave (ruido marrón doblemente filtrado, sin silbido agudo)
      const sampleCount = Math.floor(ctx.sampleRate * 5);
      const brown = this.createLoopBuffer(ctx, generateBrownNoiseSamples(sampleCount));

      const src = ctx.createBufferSource();
      src.buffer = brown;
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;
      lowpass.Q.value = 0.4;

      const shelf = ctx.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.value = 800;
      shelf.gain.value = -16;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.7;

      src.connect(lowpass);
      lowpass.connect(shelf);
      shelf.connect(rainGain);
      rainGain.connect(masterGain);

      src.start(now);
      this.activeSources.push(src);
      this.activeNodes.push(lowpass, shelf, rainGain);
    } else {
      // Brasas suaves
      const sampleCount = Math.floor(ctx.sampleRate * 5);
      const brown = this.createLoopBuffer(ctx, generateBrownNoiseSamples(sampleCount));
      const crackle = this.createLoopBuffer(ctx, generateSoftCrackleSamples(sampleCount, ctx.sampleRate));

      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = brown;
      rumbleSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 150;

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.55;

      const crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = crackle;
      crackleSrc.loop = true;

      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 950;
      band.Q.value = 1.8;

      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.12;

      rumbleSrc.connect(lowpass);
      lowpass.connect(rumbleGain);
      rumbleGain.connect(masterGain);

      crackleSrc.connect(band);
      band.connect(crackleGain);
      crackleGain.connect(masterGain);

      rumbleSrc.start(now);
      crackleSrc.start(now);
      this.activeSources.push(rumbleSrc, crackleSrc);
      this.activeNodes.push(lowpass, rumbleGain, band, crackleGain);
    }

    this.playing = true;
    this.activePreset = preset;
  }

  setVolume(volume: number): void {
    const clean = clampVolume(volume);
    if (this.customAudioEl && this.playing) {
      this.customAudioEl.volume = clean;
      return;
    }
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const targetGain = clean * 0.38;
    this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
  }

  stop(): void {
    if (!this.playing) {
      this.clearActiveGraphImmediate();
      this.activePreset = null;
      return;
    }

    this.playing = false;
    this.activePreset = null;

    if (this.customAudioEl) {
      this.clearActiveGraphImmediate();
      return;
    }

    if (this.ctx && this.masterGain && typeof window !== 'undefined') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
      const sourcesToStop = [...this.activeSources];
      const nodesToDisconnect = [...this.activeNodes];
      this.activeSources = [];
      this.activeNodes = [];
      this.masterGain = null;

      this.stopTimerId = window.setTimeout(() => {
        for (const src of sourcesToStop) {
          try {
            src.stop();
          } catch {
            // Ignorar
          }
          try {
            src.disconnect();
          } catch {
            // Ignorar
          }
        }
        for (const node of nodesToDisconnect) {
          try {
            node.disconnect();
          } catch {
            // Ignorar
          }
        }
        this.stopTimerId = null;
      }, 180);
    } else {
      this.clearActiveGraphImmediate();
      this.masterGain = null;
    }
  }
}

export const soundscapeService = new ProceduralSoundscapeEngine();
