import { Database } from '../database/db';
import { Track, PlayEvent } from '../types';

export interface DetailedStats {
  totalMinutes: number;
  topArtist: { name: string; playTime: number };
  topAlbum: { name: string; artist: string; playTime: number };
  topGenre: { name: string; playTime: number };
  topTracks: Array<{
    track: Track;
    playTime: number;
    playCount: number;
  }>;
  topArtists: Array<{
    name: string;
    playTime: number;
    trackCount: number;
  }>;
  listeningPatterns: {
    byHour: number[];
    byDayOfWeek: number[];
    byMonth: number[];
  };
  genres: Array<{
    name: string;
    playTime: number;
    percentage: number;
  }>;
}

export class AnalyticsEngine {
  constructor(private db: Database) {}

  async generateStats(startDate: Date, endDate: Date): Promise<DetailedStats> {
    const playEvents = await this.db.getPlayEventsInRange(startDate, endDate);
    const allTracks = await this.db.getAllTracks();
    
    // Create lookup map for tracks
    const trackMap = new Map(allTracks.map(t => [t.id, t]));
    
    return {
      totalMinutes: this.calculateTotalMinutes(playEvents),
      topArtist: this.getTopArtist(playEvents, trackMap),
      topAlbum: this.getTopAlbum(playEvents, trackMap),
      topGenre: this.getTopGenre(playEvents, trackMap),
      topTracks: this.getTopTracks(playEvents, trackMap, 10),
      topArtists: this.getTopArtists(playEvents, trackMap, 10),
      listeningPatterns: this.analyzeListeningPatterns(playEvents),
      genres: this.analyzeGenres(playEvents, trackMap)
    };
  }

  private calculateTotalMinutes(playEvents: PlayEvent[]): number {
    return Math.round(
      playEvents.reduce((total, event) => total + event.durationPlayed, 0) / 60
    );
  }

  private getTopArtist(playEvents: PlayEvent[], trackMap: Map<string, Track>) {
    const artistPlayTime = new Map<string, number>();
    
    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track) {
        const current = artistPlayTime.get(track.artist) || 0;
        artistPlayTime.set(track.artist, current + event.durationPlayed);
      }
    });

    let topArtist = { name: 'No data', playTime: 0 };
    artistPlayTime.forEach((playTime, artist) => {
      if (playTime > topArtist.playTime) {
        topArtist = { name: artist, playTime };
      }
    });

    return topArtist;
  }

  private getTopAlbum(playEvents: PlayEvent[], trackMap: Map<string, Track>) {
    const albumPlayTime = new Map<string, { artist: string; playTime: number }>();
    
    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track) {
        const key = `${track.album}|${track.artist}`;
        const current = albumPlayTime.get(key) || { artist: track.artist, playTime: 0 };
        albumPlayTime.set(key, {
          artist: track.artist,
          playTime: current.playTime + event.durationPlayed
        });
      }
    });

    let topAlbum = { name: 'No data', artist: '', playTime: 0 };
    albumPlayTime.forEach((data, albumKey) => {
      if (data.playTime > topAlbum.playTime) {
        const albumName = albumKey.split('|')[0];
        topAlbum = { name: albumName, artist: data.artist, playTime: data.playTime };
      }
    });

    return topAlbum;
  }

  private getTopGenre(playEvents: PlayEvent[], trackMap: Map<string, Track>) {
    const genrePlayTime = new Map<string, number>();
    
    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track && track.genre !== 'Unknown Genre') {
        const current = genrePlayTime.get(track.genre) || 0;
        genrePlayTime.set(track.genre, current + event.durationPlayed);
      }
    });

    let topGenre = { name: 'No data', playTime: 0 };
    genrePlayTime.forEach((playTime, genre) => {
      if (playTime > topGenre.playTime) {
        topGenre = { name: genre, playTime };
      }
    });

    return topGenre;
  }

  private getTopTracks(playEvents: PlayEvent[], trackMap: Map<string, Track>, limit: number) {
    const trackStats = new Map<string, { playTime: number; playCount: number }>();
    
    playEvents.forEach(event => {
      const current = trackStats.get(event.trackId) || { playTime: 0, playCount: 0 };
      trackStats.set(event.trackId, {
        playTime: current.playTime + event.durationPlayed,
        playCount: current.playCount + 1
      });
    });

    return Array.from(trackStats.entries())
      .map(([trackId, stats]) => ({
        track: trackMap.get(trackId)!,
        playTime: stats.playTime,
        playCount: stats.playCount
      }))
      .filter(item => item.track)
      .sort((a, b) => b.playTime - a.playTime)
      .slice(0, limit);
  }

  private getTopArtists(playEvents: PlayEvent[], trackMap: Map<string, Track>, limit: number) {
    const artistStats = new Map<string, { playTime: number; tracks: Set<string> }>();
    
    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track) {
        const current = artistStats.get(track.artist) || { playTime: 0, tracks: new Set() };
        current.playTime += event.durationPlayed;
        current.tracks.add(track.id);
        artistStats.set(track.artist, current);
      }
    });

    return Array.from(artistStats.entries())
      .map(([artist, stats]) => ({
        name: artist,
        playTime: stats.playTime,
        trackCount: stats.tracks.size
      }))
      .sort((a, b) => b.playTime - a.playTime)
      .slice(0, limit);
  }

  private analyzeListeningPatterns(playEvents: PlayEvent[]) {
    const byHour = new Array(24).fill(0);
    const byDayOfWeek = new Array(7).fill(0);
    const byMonth = new Array(12).fill(0);

    playEvents.forEach(event => {
      const date = new Date(event.playedAt);
      byHour[date.getHours()] += event.durationPlayed;
      byDayOfWeek[date.getDay()] += event.durationPlayed;
      byMonth[date.getMonth()] += event.durationPlayed;
    });

    return { byHour, byDayOfWeek, byMonth };
  }

  private analyzeGenres(playEvents: PlayEvent[], trackMap: Map<string, Track>) {
    const genrePlayTime = new Map<string, number>();
    let totalPlayTime = 0;

    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track && track.genre !== 'Unknown Genre') {
        const current = genrePlayTime.get(track.genre) || 0;
        genrePlayTime.set(track.genre, current + event.durationPlayed);
        totalPlayTime += event.durationPlayed;
      }
    });

    return Array.from(genrePlayTime.entries())
      .map(([genre, playTime]) => ({
        name: genre,
        playTime,
        percentage: Math.round((playTime / totalPlayTime) * 100)
      }))
      .sort((a, b) => b.playTime - a.playTime);
  }

  // Simulate listening data for testing
  async generateTestPlayEvents(tracks: Track[], days: number = 30): Promise<void> {
    const events: PlayEvent[] = [];
    const now = new Date();
    
    for (let i = 0; i < days; i++) {
      const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
      
      // Generate 10-50 random plays per day
      const playsPerDay = Math.floor(Math.random() * 40) + 10;
      
      for (let j = 0; j < playsPerDay; j++) {
        const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
        const randomHour = this.weightedRandomHour(); // More plays during evening
        const playDate = new Date(date);
        playDate.setHours(randomHour, Math.floor(Math.random() * 60));
        
        const maxDuration = Math.min(randomTrack.duration, 300); // Max 5 minutes
        const durationPlayed = Math.floor(Math.random() * maxDuration) + 30;
        const skipped = durationPlayed < (randomTrack.duration * 0.8);
        
        events.push({
          id: `test_${Date.now()}_${Math.random()}`,
          trackId: randomTrack.id,
          playedAt: playDate,
          durationPlayed,
          skipped
        });
      }
    }

    // Save all events to database
    for (const event of events) {
      await this.db.addPlayEvent(event);
    }
  }

  private weightedRandomHour(): number {
    // More likely to listen during evening hours (17-23)
    const weights = [
      1, 1, 1, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 8, 10, 12, 10, 8, 6, 4, 2
    ];
    
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < weights.length; i++) {
      random -= weights[i];
      if (random <= 0) return i;
    }
    
    return 20; // Default to 8 PM
  }
}