import { api } from './api';
import type { Language } from '../types';

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

export function stopAllSpeech(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakWithBrowserTTS(
  text: string,
  language: Language,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      reject(new Error('Browser speech synthesis is not supported on this device.'));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
    const targetLang = language === 'te' ? 'te-IN' : 'en-IN';
    utterance.lang = targetLang;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const matched =
      voices.find((v) => v.lang.toLowerCase().startsWith(language === 'te' ? 'te' : 'en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(language === 'te' ? 'te' : 'en'));
    if (matched) {
      utterance.voice = matched;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      onEnd?.();
      resolve();
    };
    utterance.onerror = () => {
      onEnd?.();
      resolve();
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  });
}

export async function speakText(options: {
  text: string;
  language: Language;
  engine: 'gemini' | 'browser';
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { text, language, engine, onStart, onEnd } = options;
  stopAllSpeech();

  const cleanText = text.replace(/[*#_`]/g, '').trim();
  if (!cleanText) return;

  if (engine === 'browser') {
    await speakWithBrowserTTS(cleanText, language, onStart, onEnd);
    return;
  }

  try {
    const { audioBase64, mimeType } = await api.synthesizeSpeech(cleanText, language);
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;

    const audio = new Audio(url);
    activeAudio = audio;

    await new Promise<void>((resolve, reject) => {
      audio.onplay = () => onStart?.();
      audio.onended = () => {
        stopAllSpeech();
        onEnd?.();
        resolve();
      };
      audio.onerror = () => {
        stopAllSpeech();
        reject(new Error('Audio playback failed.'));
      };
      audio.play().catch((err) => {
        stopAllSpeech();
        reject(err);
      });
    });
  } catch {
    // Graceful fallback to browser speech synthesis if Gemini TTS fails or audio autoplay is blocked
    await speakWithBrowserTTS(cleanText, language, onStart, onEnd);
  }
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

export function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
