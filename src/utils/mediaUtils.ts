import type { MediaKind, RepeatMode } from '../types';

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'ogv', '3gp']);
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'aac', 'm4a', 'flac', 'opus', 'wma']);

export function inferMediaKind(nameOrUrl: string, mimeType?: string): MediaKind {
  if (mimeType) {
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
  }

  const clean = nameOrUrl.split('?')[0].split('#')[0].toLowerCase();
  const ext = clean.includes('.') ? clean.split('.').pop() ?? '' : '';

  if (VIDEO_EXTENSIONS.has(ext)) return 'video';
  if (AUDIO_EXTENSIONS.has(ext)) return 'audio';

  return 'audio';
}

export function parseTitleFromName(name: string): string {
  const clean = name.split('/').pop()?.split('?')[0] ?? name;
  return clean.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Media';
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getNextTrackIndex(
  currentIndex: number,
  total: number,
  shuffle: boolean,
  repeat: RepeatMode,
  direction: 'next' | 'prev',
): number {
  if (total <= 0) return -1;
  if (total === 1) {
    return repeat === 'off' && direction === 'next' ? 0 : 0;
  }

  if (shuffle) {
    let next = Math.floor(Math.random() * total);
    if (next === currentIndex) {
      next = (currentIndex + 1) % total;
    }
    return next;
  }

  if (direction === 'next') {
    if (currentIndex + 1 < total) return currentIndex + 1;
    return repeat === 'all' ? 0 : -1;
  }

  if (currentIndex - 1 >= 0) return currentIndex - 1;
  return repeat === 'all' ? total - 1 : 0;
}

/**
 * Generates an in-memory PCM WAV Blob URL for offline demo playback.
 */
export function createDemoWavUrl(frequencies: number[] = [261.63, 329.63, 392.0], durationSec = 3): string {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 4);
    let sample = 0;
    for (const freq of frequencies) {
      sample += Math.sin(2 * Math.PI * freq * t);
    }
    sample = (sample / frequencies.length) * 0.35 * envelope;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}
