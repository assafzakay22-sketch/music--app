import { useRef, useState } from 'react';
import { Maximize2, PictureInPicture2, SkipBack, SkipForward, X } from 'lucide-react';
import type { MediaItem } from '../types';

interface VideoStageProps {
  item: MediaItem;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onEnded: () => void;
  onClose: () => void;
}

export function VideoStage({
  item,
  playbackRate,
  onPlaybackRateChange,
  onNext,
  onPrev,
  onEnded,
  onClose,
}: VideoStageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFullscreen = async () => {
    const el = videoRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (el.requestFullscreen) {
      await el.requestFullscreen();
    }
  };

  const handlePip = async () => {
    const el = videoRef.current;
    if (!el || !('requestPictureInPicture' in el)) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // PiP not supported on all Android WebViews
    }
  };

  return (
    <section className="video-stage" aria-label="Video player">
      <div className="video-stage-header">
        <div style={{ minWidth: 0 }}>
          <div className="media-title">{item.title}</div>
          <div className="brand-sub">{item.artist}</div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close video player">
          <X size={18} />
        </button>
      </div>

      {errorMsg ? (
        <div className="empty-state" style={{ borderRadius: 0, border: 'none' }}>
          <p>{errorMsg}</p>
        </div>
      ) : (
        <video
          key={item.id}
          ref={videoRef}
          className="video-el"
          src={item.src}
          controls
          autoPlay
          playsInline
          onEnded={onEnded}
          onLoadedMetadata={() => {
            setErrorMsg(null);
            if (videoRef.current) {
              videoRef.current.playbackRate = playbackRate;
            }
          }}
          onError={() => setErrorMsg('Unable to play this video source.')}
        />
      )}

      <div className="video-toolbar">
        <div className="transport-controls">
          <button type="button" className="icon-btn" onClick={onPrev} aria-label="Previous video">
            <SkipBack size={18} />
          </button>
          <button type="button" className="icon-btn" onClick={onNext} aria-label="Next video">
            <SkipForward size={18} />
          </button>
        </div>

        <div className="extra-controls">
          <select
            aria-label="Video playback speed"
            className="speed-select"
            value={playbackRate}
            onChange={(e) => {
              const rate = Number(e.target.value);
              onPlaybackRateChange(rate);
              if (videoRef.current) videoRef.current.playbackRate = rate;
            }}
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
          <button type="button" className="icon-btn" onClick={handlePip} aria-label="Picture in Picture">
            <PictureInPicture2 size={18} />
          </button>
          <button type="button" className="icon-btn" onClick={handleFullscreen} aria-label="Fullscreen">
            <Maximize2 size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
