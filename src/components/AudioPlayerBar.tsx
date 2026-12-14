import {
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MediaItem, RepeatMode } from '../types';
import { formatTime } from '../utils/mediaUtils';

interface AudioPlayerBarProps {
  currentItem: MediaItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate: number;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onPlaybackRateChange: (rate: number) => void;
}

export function AudioPlayerBar({
  currentItem,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  playbackRate,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onPlaybackRateChange,
}: AudioPlayerBarProps) {
  const safeDuration = duration > 0 ? duration : 0;

  return (
    <footer className="player-bar" aria-label="Audio playback controls">
      <div className="player-bar-inner">
        <div className="player-progress-row">
          <span>{formatTime(currentTime)}</span>
          <input
            type="range"
            className="range-slider"
            aria-label="Seek audio position"
            min={0}
            max={safeDuration || 100}
            step={0.1}
            value={Math.min(currentTime, safeDuration || 100)}
            disabled={!currentItem || safeDuration === 0}
            onChange={(e) => onSeek(Number(e.target.value))}
          />
          <span>{formatTime(safeDuration)}</span>
        </div>

        <div className="player-controls-row">
          <div className="now-playing-meta">
            <div className="media-thumb">
              <Music size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="media-title">{currentItem ? currentItem.title : 'No track selected'}</div>
              <div className="brand-sub">{currentItem ? currentItem.artist : 'Choose a song or video'}</div>
            </div>
          </div>

          <div className="transport-controls">
            <button
              type="button"
              className={`icon-btn ${shuffle ? 'active' : ''}`}
              onClick={onToggleShuffle}
              aria-label="Toggle shuffle"
            >
              <Shuffle size={17} />
            </button>
            <button type="button" className="icon-btn" onClick={onPrev} disabled={!currentItem} aria-label="Previous track">
              <SkipBack size={18} />
            </button>
            <button
              type="button"
              className="play-fab"
              onClick={onTogglePlay}
              disabled={!currentItem}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button type="button" className="icon-btn" onClick={onNext} disabled={!currentItem} aria-label="Next track">
              <SkipForward size={18} />
            </button>
            <button
              type="button"
              className={`icon-btn ${repeat !== 'off' ? 'active' : ''}`}
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
            >
              {repeat === 'one' ? <Repeat1 size={17} /> : <Repeat size={17} />}
            </button>
          </div>

          <div className="extra-controls">
            <select
              aria-label="Audio playback speed"
              className="speed-select"
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>
            <div className="volume-wrap" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button type="button" className="icon-btn" onClick={onToggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
                {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                style={{ width: 72, accentColor: 'var(--accent)' }}
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
