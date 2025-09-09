export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // seconds
  filePath: string;
  dateAdded: Date;
  playCount: number;
}

export interface PlayEvent {
  id: string;
  trackId: string;
  playedAt: Date;
  durationPlayed: number;
  skipped: boolean;
}

export interface Stats {
  totalMinutes: number;
  topArtist: string;
  topAlbum: string;
  topGenre: string;
  topTracks: Track[];
}