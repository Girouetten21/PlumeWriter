export interface TtsVoice {
  id: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface TtsChunk {
  id: string;
  blockId?: string;
  text: string;
}

export type TtsStatus = 'idle' | 'playing' | 'paused';

export interface TtsSpeakOptions {
  voiceId?: string;
  rate?: number;
  lang?: string;
  onChunkStart?: (chunk: TtsChunk, index: number, total: number) => void;
  onEnd?: () => void;
  onError?: (err: string) => void;
}

export interface TtsProvider {
  isSupported(): boolean;
  getVoices(): TtsVoice[];
  onVoicesChanged(cb: () => void): () => void;
  speak(chunks: TtsChunk[], options?: TtsSpeakOptions): void;
  pause(): void;
  resume(): void;
  stop(): void;
}

/**
 * Divide bloques de manuscrito en fragmentos seguros para motores Web Speech / SAPI5
 * en Chromium, Electron y WebView2, evitando cortes silenciosos en párrafos largos.
 */
export function splitBlocksIntoTtsChunks(
  blocks: { id: string; text: string }[],
  maxChunkChars = 220
): TtsChunk[] {
  const chunks: TtsChunk[] = [];
  let seq = 0;

  for (const block of blocks) {
    const cleaned = (block.text || '')
      .replace(/@([\p{L}\p{N}_-]+)/gu, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) continue;

    // Dividir por oraciones manteniendo signos de puntuación
    const sentences = cleaned.split(/(?<=[.!?…])\s+/).filter(Boolean);
    let buffer = '';

    const pushSegment = (segment: string) => {
      const trimmed = segment.trim();
      if (!trimmed) return;
      if (trimmed.length <= maxChunkChars) {
        chunks.push({ id: `tts-${seq++}`, blockId: block.id, text: trimmed });
        return;
      }
      // Sub-dividir por comas o palabras si una única oración excede maxChunkChars
      const words = trimmed.split(/\s+/);
      let sub = '';
      for (const word of words) {
        if (!sub) {
          sub = word;
        } else if (sub.length + 1 + word.length <= maxChunkChars) {
          sub += ` ${word}`;
        } else {
          chunks.push({ id: `tts-${seq++}`, blockId: block.id, text: sub });
          sub = word;
        }
      }
      if (sub) {
        chunks.push({ id: `tts-${seq++}`, blockId: block.id, text: sub });
      }
    };

    for (const sentence of sentences) {
      if (!buffer) {
        if (sentence.length > maxChunkChars) {
          pushSegment(sentence);
        } else {
          buffer = sentence;
        }
      } else if (buffer.length + 1 + sentence.length <= maxChunkChars) {
        buffer += ` ${sentence}`;
      } else {
        pushSegment(buffer);
        if (sentence.length > maxChunkChars) {
          pushSegment(sentence);
          buffer = '';
        } else {
          buffer = sentence;
        }
      }
    }

    if (buffer) {
      pushSegment(buffer);
    }
  }

  return chunks;
}

class WebSpeechTtsProvider implements TtsProvider {
  private sessionId = 0;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getVoices(): TtsVoice[] {
    if (!this.isSupported()) return [];
    try {
      return window.speechSynthesis.getVoices().map((v) => ({
        id: v.voiceURI || v.name,
        name: v.name,
        lang: v.lang || 'es',
        localService: Boolean(v.localService),
      }));
    } catch {
      return [];
    }
  }

  onVoicesChanged(cb: () => void): () => void {
    if (!this.isSupported()) return () => {};
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', cb);
      return () => synth.removeEventListener('voiceschanged', cb);
    }
    synth.onvoiceschanged = cb;
    return () => {
      if (synth.onvoiceschanged === cb) synth.onvoiceschanged = null;
    };
  }

  speak(chunks: TtsChunk[], options: TtsSpeakOptions = {}): void {
    if (!this.isSupported()) {
      options.onError?.('La síntesis de voz no está disponible en este entorno.');
      return;
    }

    this.stop();
    if (chunks.length === 0) {
      options.onEnd?.();
      return;
    }

    const currentSession = this.sessionId;
    const synth = window.speechSynthesis;
    const rawVoices = synth.getVoices();
    const selectedRawVoice = options.voiceId
      ? rawVoices.find((v) => (v.voiceURI || v.name) === options.voiceId)
      : undefined;

    let idx = 0;

    const speakNext = () => {
      if (this.sessionId !== currentSession) return;
      if (idx >= chunks.length) {
        options.onEnd?.();
        return;
      }

      const chunk = chunks[idx];
      const currentIdx = idx;
      idx++;

      options.onChunkStart?.(chunk, currentIdx, chunks.length);

      const utterance = new SpeechSynthesisUtterance(chunk.text);
      if (selectedRawVoice) {
        utterance.voice = selectedRawVoice;
        utterance.lang = selectedRawVoice.lang;
      } else if (options.lang) {
        utterance.lang = options.lang;
      }
      utterance.rate = options.rate ?? 1.0;

      utterance.onend = () => {
        if (this.sessionId !== currentSession) return;
        speakNext();
      };

      utterance.onerror = (ev) => {
        if (this.sessionId !== currentSession) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        options.onError?.(ev.error || 'Error en lectura de voz');
      };

      synth.speak(utterance);
    };

    speakNext();
  }

  pause(): void {
    if (this.isSupported()) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // ignorar
      }
    }
  }

  resume(): void {
    if (this.isSupported()) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignorar
      }
    }
  }

  stop(): void {
    this.sessionId++;
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignorar
      }
    }
  }
}

let activeTtsProvider: TtsProvider = new WebSpeechTtsProvider();

export function getTtsProvider(): TtsProvider {
  return activeTtsProvider;
}

/**
 * Permite reemplazar el motor TTS por un puente nativo (ej. Electron IPC / Tauri Piper TTS)
 * sin modificar ningún componente de interfaz.
 */
export function setTtsProvider(provider: TtsProvider): void {
  activeTtsProvider.stop();
  activeTtsProvider = provider;
}

export const ttsService: TtsProvider = {
  isSupported: () => activeTtsProvider.isSupported(),
  getVoices: () => activeTtsProvider.getVoices(),
  onVoicesChanged: (cb) => activeTtsProvider.onVoicesChanged(cb),
  speak: (chunks, options) => activeTtsProvider.speak(chunks, options),
  pause: () => activeTtsProvider.pause(),
  resume: () => activeTtsProvider.resume(),
  stop: () => activeTtsProvider.stop(),
};
