import { describe, expect, it } from 'vitest';
import { formatTime, getNextTrackIndex, inferMediaKind, parseTitleFromName } from './mediaUtils';

describe('mediaUtils', () => {
  it('infers audio and video media kinds from extensions and mime types', () => {
    expect(inferMediaKind('song.mp3')).toBe('audio');
    expect(inferMediaKind('movie.mp4?token=abc')).toBe('video');
    expect(inferMediaKind('clip.webm')).toBe('video');
    expect(inferMediaKind('unknown', 'video/quicktime')).toBe('video');
    expect(inferMediaKind('unknown', 'audio/flac')).toBe('audio');
  });

  it('formats durations into mm:ss and h:mm:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(3661)).toBe('1:01:01');
    expect(formatTime(Number.NaN)).toBe('0:00');
  });

  it('parses clean titles from filenames or URLs', () => {
    expect(parseTitleFromName('/music/my_cool-song.mp3')).toBe('my cool song');
    expect(parseTitleFromName('https://cdn.example.com/demo_video.mp4?dl=1')).toBe('demo video');
  });

  it('computes next and previous track indices respecting repeat mode', () => {
    expect(getNextTrackIndex(0, 3, false, 'off', 'next')).toBe(1);
    expect(getNextTrackIndex(2, 3, false, 'off', 'next')).toBe(-1);
    expect(getNextTrackIndex(2, 3, false, 'all', 'next')).toBe(0);
    expect(getNextTrackIndex(0, 3, false, 'all', 'prev')).toBe(2);
  });
});
