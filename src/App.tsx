import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Disc3,
  Film,
  FolderPlus,
  Link as LinkIcon,
  ListMusic,
  Music,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AddUrlModal } from './components/AddUrlModal';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { VideoStage } from './components/VideoStage';
import type { MediaItem, MediaKind, Playlist, RepeatMode } from './types';
import { deleteLocalFileBlob, loadLocalFileBlob, saveLocalFileBlob } from './utils/mediaDb';
import { createDemoWavUrl, getNextTrackIndex, inferMediaKind, parseTitleFromName } from './utils/mediaUtils';

type LibraryTab = 'all' | 'audio' | 'video' | 'playlists';

const STORAGE_ITEMS_KEY = 'pulseplay_items_v1';
const STORAGE_PLAYLISTS_KEY = 'pulseplay_playlists_v1';

function loadSavedItems(): MediaItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MediaItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYLISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Playlist[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const [items, setItems] = useState<MediaItem[]>(() => loadSavedItems());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadSavedPlaylists());
  const [activeTab, setActiveTab] = useState<LibraryTab>('all');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [playbackRate, setPlaybackRate] = useState(1);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Restore local file blobs from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    async function restoreLocalBlobs() {
      const localItems = items.filter((item) => item.sourceType === 'local');
      if (localItems.length === 0) return;

      const updates = new Map<string, string>();
      for (const item of localItems) {
        const blob = await loadLocalFileBlob(item.id);
        if (blob) {
          updates.set(item.id, URL.createObjectURL(blob));
        }
      }

      if (!cancelled && updates.size > 0) {
        setItems((prev) =>
          prev.map((item) => (updates.has(item.id) ? { ...item, src: updates.get(item.id)! } : item)),
        );
      }
    }
    restoreLocalBlobs();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      const serializable = items.map((item) =>
        item.sourceType === 'local' || item.sourceType === 'demo' ? { ...item, src: '' } : item,
      );
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAYLISTS_KEY, JSON.stringify(playlists));
    } catch {
      // Ignore quota errors
    }
  }, [playlists]);

  const currentItem = useMemo(
    () => items.find((item) => item.id === currentId) ?? null,
    [items, currentId],
  );

  const visibleItems = useMemo(() => {
    let base = items;
    if (activeTab === 'audio') {
      base = base.filter((i) => i.kind === 'audio');
    } else if (activeTab === 'video') {
      base = base.filter((i) => i.kind === 'video');
    } else if (activeTab === 'playlists' && selectedPlaylistId) {
      const pl = playlists.find((p) => p.id === selectedPlaylistId);
      const idSet = new Set(pl?.itemIds ?? []);
      base = base.filter((i) => idSet.has(i.id));
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (i) => i.title.toLowerCase().includes(q) || i.artist.toLowerCase().includes(q),
    );
  }, [items, activeTab, selectedPlaylistId, playlists, searchQuery]);

  const playItem = (item: MediaItem) => {
    if (!item.src) return;
    setCurrentId(item.id);
    if (item.kind === 'audio') {
      setIsPlaying(true);
    } else {
      audioRef.current?.pause();
      setIsPlaying(false);
    }
  };

  const handleStepTrack = (direction: 'next' | 'prev') => {
    const queue = visibleItems.length > 0 ? visibleItems : items;
    if (queue.length === 0) return;
    const idx = queue.findIndex((i) => i.id === currentId);
    const nextIdx = getNextTrackIndex(idx === -1 ? 0 : idx, queue.length, shuffle, repeat, direction);
    if (nextIdx >= 0 && queue[nextIdx]) {
      playItem(queue[nextIdx]);
    } else {
      setIsPlaying(false);
    }
  };

  // Sync audio element with state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentItem || currentItem.kind !== 'audio' || !currentItem.src) {
      audio.pause();
      return;
    }

    if (audio.src !== currentItem.src) {
      audio.src = currentItem.src;
      audio.load();
    }
    audio.volume = volume;
    audio.muted = muted;
    audio.playbackRate = playbackRate;

    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [currentItem, isPlaying, volume, muted, playbackRate]);

  // Android / browser lockscreen Media Session API
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentItem) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentItem.title,
        artist: currentItem.artist,
        album: 'PulsePlay',
      });
      navigator.mediaSession.setActionHandler('play', () => setIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => setIsPlaying(false));
      navigator.mediaSession.setActionHandler('previoustrack', () => handleStepTrack('prev'));
      navigator.mediaSession.setActionHandler('nexttrack', () => handleStepTrack('next'));
    } catch {
      // Ignore on unsupported browsers
    }
  });

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const created: MediaItem[] = [];
    for (const file of files) {
      const id = crypto.randomUUID();
      await saveLocalFileBlob(id, file);
      const src = URL.createObjectURL(file);
      created.push({
        id,
        title: parseTitleFromName(file.name),
        artist: 'Local Device',
        kind: inferMediaKind(file.name, file.type),
        src,
        sourceType: 'local',
        addedAt: Date.now(),
        fileName: file.name,
      });
    }

    setItems((prev) => [...created, ...prev]);
    if (!currentId && created[0]) {
      playItem(created[0]);
    }
    e.target.value = '';
  };

  const handleAddUrl = (data: { url: string; title: string; artist: string; kind: MediaKind }) => {
    const newItem: MediaItem = {
      id: crypto.randomUUID(),
      title: data.title,
      artist: data.artist,
      kind: data.kind,
      src: data.url,
      sourceType: 'url',
      addedAt: Date.now(),
    };
    setItems((prev) => [newItem, ...prev]);
    if (!currentId) {
      playItem(newItem);
    }
  };

  const handleLoadDemoTracks = () => {
    const demos: MediaItem[] = [
      {
        id: crypto.randomUUID(),
        title: 'Ambient C Major Chord',
        artist: 'PulsePlay Synth',
        kind: 'audio',
        src: createDemoWavUrl([261.63, 329.63, 392.0], 3),
        sourceType: 'demo',
        addedAt: Date.now(),
      },
      {
        id: crypto.randomUUID(),
        title: 'Warm F Major Pad',
        artist: 'PulsePlay Synth',
        kind: 'audio',
        src: createDemoWavUrl([174.61, 220.0, 261.63], 3),
        sourceType: 'demo',
        addedAt: Date.now(),
      },
    ];
    setItems((prev) => [...demos, ...prev]);
    playItem(demos[0]);
  };

  const handleDeleteItem = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target?.sourceType === 'local') {
      await deleteLocalFileBlob(id);
    }
    if (target?.src.startsWith('blob:')) {
      URL.revokeObjectURL(target.src);
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
    setPlaylists((prev) =>
      prev.map((p) => ({ ...p, itemIds: p.itemIds.filter((itemId) => itemId !== id) })),
    );
    if (currentId === id) {
      setCurrentId(null);
      setIsPlaying(false);
    }
  };

  const handleCreatePlaylist = () => {
    const name = newPlaylistName.trim();
    if (!name) return;
    const created: Playlist = {
      id: crypto.randomUUID(),
      name,
      itemIds: [],
      createdAt: Date.now(),
    };
    setPlaylists((prev) => [created, ...prev]);
    setSelectedPlaylistId(created.id);
    setNewPlaylistName('');
  };

  const handleToggleItemInPlaylist = (playlistId: string, itemId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.itemIds.includes(itemId);
        return {
          ...pl,
          itemIds: exists ? pl.itemIds.filter((id) => id !== itemId) : [...pl.itemIds, itemId],
        };
      }),
    );
  };

  const cycleRepeat = () => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  return (
    <div className="app-shell">
      <audio
        ref={audioRef}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => {
          if (repeat === 'one' && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          } else {
            handleStepTrack('next');
          }
        }}
      />

      <header className="app-header">
        <div className="header-top">
          <div className="brand">
            <div className="brand-logo">
              <Disc3 size={20} color="#fff" />
            </div>
            <div>
              <div className="brand-title">PulsePlay</div>
              <div className="brand-sub">Music & Video Player • Web & Android</div>
            </div>
          </div>

          <div className="header-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              multiple
              hidden
              onChange={handleFilesSelected}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Plus size={16} />
              Add Files
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowUrlModal(true)}
            >
              <LinkIcon size={16} />
              Add URL
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLoadDemoTracks}
            >
              <Sparkles size={16} />
              Demo Audio
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {currentItem?.kind === 'video' && currentItem.src && (
          <VideoStage
            item={currentItem}
            playbackRate={playbackRate}
            onPlaybackRateChange={setPlaybackRate}
            onNext={() => handleStepTrack('next')}
            onPrev={() => handleStepTrack('prev')}
            onEnded={() => handleStepTrack('next')}
            onClose={() => setCurrentId(null)}
          />
        )}

        <div className="controls-row">
          <nav className="tabs" aria-label="Library sections">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'audio' ? 'active' : ''}`}
              onClick={() => setActiveTab('audio')}
            >
              Music ({items.filter((i) => i.kind === 'audio').length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'video' ? 'active' : ''}`}
              onClick={() => setActiveTab('video')}
            >
              Video ({items.filter((i) => i.kind === 'video').length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'playlists' ? 'active' : ''}`}
              onClick={() => setActiveTab('playlists')}
            >
              Playlists ({playlists.length})
            </button>
          </nav>

          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="search-input"
              placeholder="Search tracks or videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {activeTab === 'playlists' && (
          <section className="playlist-panel" aria-label="Playlists">
            <div className="playlist-create">
              <input
                type="text"
                placeholder="New playlist name..."
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreatePlaylist();
                }}
              />
              <button type="button" className="btn btn-primary" onClick={handleCreatePlaylist}>
                <FolderPlus size={16} />
                Create
              </button>
            </div>

            {playlists.length > 0 && (
              <div className="tabs">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    className={`tab-btn ${selectedPlaylistId === pl.id ? 'active' : ''}`}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                  >
                    <ListMusic size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    {pl.name} ({pl.itemIds.length})
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {visibleItems.length === 0 ? (
          <div className="empty-state">
            <Music size={36} />
            <h3>Your library is empty</h3>
            <p>
              Tap <strong>Add Files</strong> to pick music or videos from your device,{' '}
              <strong>Add URL</strong> to stream, or try <strong>Demo Audio</strong>.
            </p>
          </div>
        ) : (
          <section className="media-list" aria-label="Media library">
            {visibleItems.map((item) => {
              const active = item.id === currentId;
              const activePlaylist = playlists.find((p) => p.id === selectedPlaylistId);
              return (
                <div key={item.id} className={`media-card ${active ? 'active' : ''}`}>
                  <div className={`media-thumb ${item.kind}`}>
                    {item.kind === 'video' ? <Film size={20} /> : <Music size={20} />}
                  </div>

                  <div className="media-info" onClick={() => playItem(item)} role="button" tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') playItem(item);
                    }}
                  >
                    <div className="media-title">{item.title}</div>
                    <div className="media-meta">
                      <span>{item.artist}</span>
                      <span className="badge">{item.kind}</span>
                      <span className="badge">{item.sourceType}</span>
                    </div>
                  </div>

                  {activePlaylist && (
                    <button
                      type="button"
                      className={`icon-btn ${activePlaylist.itemIds.includes(item.id) ? 'active' : ''}`}
                      onClick={() => handleToggleItemInPlaylist(activePlaylist.id, item.id)}
                      aria-label={`Toggle ${item.title} in ${activePlaylist.name}`}
                      title={`Add/remove from ${activePlaylist.name}`}
                    >
                      <ListMusic size={17} />
                    </button>
                  )}

                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => playItem(item)}
                    aria-label={`Play ${item.title}`}
                  >
                    <Play size={17} />
                  </button>

                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              );
            })}
          </section>
        )}
      </main>

      <AudioPlayerBar
        currentItem={currentItem?.kind === 'audio' ? currentItem : null}
        isPlaying={isPlaying && currentItem?.kind === 'audio'}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        muted={muted}
        shuffle={shuffle}
        repeat={repeat}
        playbackRate={playbackRate}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onNext={() => handleStepTrack('next')}
        onPrev={() => handleStepTrack('prev')}
        onSeek={(time) => {
          if (audioRef.current) {
            audioRef.current.currentTime = time;
            setCurrentTime(time);
          }
        }}
        onVolumeChange={(v) => {
          setVolume(v);
          if (v > 0 && muted) setMuted(false);
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={cycleRepeat}
        onPlaybackRateChange={setPlaybackRate}
      />

      {showUrlModal && (
        <AddUrlModal onClose={() => setShowUrlModal(false)} onAdd={handleAddUrl} />
      )}
    </div>
  );
}

export default App;
