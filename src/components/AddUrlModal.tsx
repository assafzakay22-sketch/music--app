import { useState, type FormEvent } from 'react';
import type { MediaKind } from '../types';
import { inferMediaKind, parseTitleFromName } from '../utils/mediaUtils';

interface AddUrlModalProps {
  onClose: () => void;
  onAdd: (data: { url: string; title: string; artist: string; kind: MediaKind }) => void;
}

export function AddUrlModal({ onClose, onAdd }: AddUrlModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [kind, setKind] = useState<MediaKind>('audio');
  const [kindManuallySet, setKindManuallySet] = useState(false);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    if (!kindManuallySet && value.trim()) {
      setKind(inferMediaKind(value.trim()));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;
    onAdd({
      url: trimmedUrl,
      title: title.trim() || parseTitleFromName(trimmedUrl),
      artist: artist.trim() || 'Stream',
      kind,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add media URL">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h2>Add Media Stream URL</h2>
        <div className="form-field">
          <label htmlFor="media-url">Media URL (MP3, MP4, WebM, WAV, etc.)</label>
          <input
            id="media-url"
            type="url"
            required
            placeholder="https://example.com/song.mp3"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            autoFocus
          />
        </div>
        <div className="form-field">
          <label htmlFor="media-title">Title (optional)</label>
          <input
            id="media-title"
            type="text"
            placeholder="Track or video title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="media-artist">Artist / Creator (optional)</label>
          <input
            id="media-artist"
            type="text"
            placeholder="Artist name"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="media-kind">Media Type</label>
          <select
            id="media-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as MediaKind);
              setKindManuallySet(true);
            }}
          >
            <option value="audio">Music / Audio</option>
            <option value="video">Video</option>
          </select>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Add Media
          </button>
        </div>
      </form>
    </div>
  );
}
