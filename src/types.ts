export type MediaKind = 'audio' | 'video';

export type RepeatMode = 'off' | 'all' | 'one';

export interface MediaItem {
  id: string;
  title: string;
  artist: string;
  kind: MediaKind;
  src: string;
  sourceType: 'local' | 'url' | 'demo';
  duration?: number;
  addedAt: number;
  fileName?: string;
}

export interface Playlist {
  id: string;
  name: string;
  itemIds: string[];
  createdAt: number;
}
