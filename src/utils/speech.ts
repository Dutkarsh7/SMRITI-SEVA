import { Language } from '../types';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export interface VoiceDiagnosticLog {
  id: string;
  time: string;
  source: 'SpeechRecognition' | 'MediaRecorder' | 'STTBackend' | 'SpeechSynthesis';
  detail: string;
}

export interface RecordedAudioResult {
  blob: Blob;
  url: string;
  mimeType: string;
  durationSeconds: number;
}

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isMediaRecorderSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isVoiceSecureContext(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location?.hostname || '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export async function verifyMicrophonePermission(): Promise<
  { ok: true } | { ok: false; reason: 'denied' | 'not_found' | 'busy' }
> {
  if (typeof navigator === 'undefined') {
    return { ok: true };
  }

  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (status.state === 'granted') {
        return { ok: true };
      }
      if (status.state === 'denied') {
        return { ok: false, reason: 'denied' };
      }
    }
  } catch {
    // permissions.query('microphone') is unsupported in some browsers; continue to getUserMedia check
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return { ok: true };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    releaseMediaStream(stream);
    return { ok: true };
  } catch (err) {
    const errName = err instanceof DOMException ? err.name : '';
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      return { ok: false, reason: 'denied' };
    }
    if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      return { ok: false, reason: 'not_found' };
    }
    return { ok: false, reason: 'busy' };
  }
}

export function getOptionalSttEndpoint(): string {
  try {
    const val = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_STT_ENDPOINT;
    return (val || '').trim();
  } catch {
    return '';
  }
}

export function pickBestAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

export function releaseMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // ignore individual track stop errors
      }
    });
  } catch {
    // ignore
  }
}

export async function transcribeWithOptionalBackend(
  blob: Blob,
  lang: Language
): Promise<{ ok: boolean; transcript?: string; reason?: string }> {
  const endpoint = getOptionalSttEndpoint();
  if (!endpoint) {
    return { ok: false, reason: 'not_configured' };
  }

  try {
    const formData = new FormData();
    const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
    formData.append('audio', blob, `recording.${ext}`);
    formData.append('lang', lang === 'hi' ? 'hi-IN' : 'en-IN');

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      return { ok: false, reason: `http_${response.status}` };
    }

    const data = (await response.json()) as { transcript?: string; text?: string };
    const transcript = (data.transcript || data.text || '').trim();
    if (!transcript) {
      return { ok: false, reason: 'empty_transcript' };
    }

    return { ok: true, transcript };
  } catch {
    return { ok: false, reason: 'network_error' };
  }
}

// Preload voices cleanly when browser notifies availability
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

let activeSpeakGuard: number | null = null;
let activeSpeakSession = 0;

export function speakText(
  text: string,
  lang: Language,
  rate: 'slow' | 'normal' = 'slow',
  onEnd?: () => void
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    onEnd?.();
    return;
  }

  const session = ++activeSpeakSession;

  try {
    if (activeSpeakGuard) {
      window.clearTimeout(activeSpeakGuard);
      activeSpeakGuard = null;
    }

    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    const targetLang = hasDevanagari || lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.lang = targetLang;
    utterance.rate = rate === 'slow' ? 0.85 : 0.98;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.replace('_', '-').toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) =>
        targetLang === 'hi-IN'
          ? v.lang.toLowerCase().startsWith('hi')
          : v.lang.toLowerCase().startsWith('en')
      );

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    let finished = false;
    const finish = () => {
      if (finished || session !== activeSpeakSession) return;
      finished = true;
      if (activeSpeakGuard) {
        window.clearTimeout(activeSpeakGuard);
        activeSpeakGuard = null;
      }
      onEnd?.();
    };

    utterance.onend = finish;
    utterance.onerror = finish;
    // Safety fallback in case browser drops the onend event (tuned for slow rate 0.85)
    activeSpeakGuard = window.setTimeout(finish, Math.max(5000, text.length * 135));

    window.speechSynthesis.speak(utterance);
  } catch {
    if (session === activeSpeakSession) {
      onEnd?.();
    }
  }
}

export function stopSpeaking(): void {
  activeSpeakSession++;
  if (activeSpeakGuard) {
    window.clearTimeout(activeSpeakGuard);
    activeSpeakGuard = null;
  }
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

let audioCtx: AudioContext | null = null;
let stopTimer: number | null = null;

export function stopMelody(): void {
  if (stopTimer) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch {
      // ignore
    }
    audioCtx = null;
  }
}

export function playSoothingMelody(melodyId: string, onDone?: () => void): void {
  stopMelody();
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    onDone?.();
    return;
  }

  const ctx = new AudioCtx();
  audioCtx = ctx;

  const sequences: Record<string, number[]> = {
    yaman: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 493.88, 392.0, 329.63],
    evening_chime: [329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 329.63, 261.63],
    morning_flute: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
    monsoon: [261.63, 311.13, 349.23, 392.0, 466.16, 392.0, 349.23, 261.63],
  };

  const notes = sequences[melodyId] || sequences.evening_chime;
  const stepDuration = 0.52;

  notes.forEach((freq, idx) => {
    const startTime = ctx.currentTime + idx * stepDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + stepDuration * 0.95);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + stepDuration);
  });

  stopTimer = window.setTimeout(() => {
    stopMelody();
    onDone?.();
  }, notes.length * stepDuration * 1000 + 150);
}

export function playCaregiverAlertBeep(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    [0, 0.3, 0.6].forEach((d) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.16;
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + d);
      o.stop(ctx.currentTime + d + 0.18);
    });
  } catch {
    // ignore audio block
  }
}
