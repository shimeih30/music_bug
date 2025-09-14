// src/services/analytics-engine.ts - Enhanced with Phase 4 & 5 features
import { Database } from '../database/db';
import { Track, PlayEvent } from '../types';

export interface ListeningHeatmap {
  hour: number;
  day: number;
  intensity: number; // 0-100 scale
}

export interface MoodAnalysis {
  energyLevel: 'low' | 'medium' | 'high';
  valence: 'negative' | 'neutral' | 'positive';
  tempo: 'slow' | 'moderate' | 'fast';
  timeOfDay: string;
}

export interface SkipAnalysis {
  trackId: string;
  skipRate: number;
  averageListenDuration: number;
  totalPlays: number;
  totalSkips: number;
}

export interface DiscoveryInsights {
  newArtistsThisMonth: number;
  newGenresThisMonth: number;
  diversityScore: number; // 0-100, how diverse your listening is
  explorationTrend: 'exploring' | 'consistent' | 'narrowing';
}

export interface ListeningStreak {
  currentStreak: number;
  longestStreak: number;
  streakType: 'daily' | 'weekly';
  lastListenDate: Date;
}

export interface SimilarityCluster {
  centroid: Track;
  similarTracks: Track[];
  score: number;
}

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
  topAlbums: Array<{
  name: string;
  artist: string;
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
  // Phase 4: Advanced Analytics
  listeningHeatmap: ListeningHeatmap[];
  moodAnalysis: MoodAnalysis[];
  skipAnalysis: SkipAnalysis[];
  listeningStreaks: ListeningStreak;
  // Phase 5: Personal Music Intelligence
  discoveryInsights: DiscoveryInsights;
  similarityScore: number;
  musicJourney: {
    monthlyEvolution: Array<{
      month: string;
      topGenre: string;
      minutesListened: number;
      newArtists: number;
    }>;
  };
}

export class AnalyticsEngine {
  constructor(private db: Database) {}

  async generateStats(startDate: Date, endDate: Date): Promise<DetailedStats> {
    const playEvents = await this.db.getPlayEventsInRange(startDate, endDate);
    const allTracks = await this.db.getAllTracks();
    const allPlayEvents = await this.db.getAllPlayEvents();
    
    // Create lookup map for tracks
    const trackMap = new Map(allTracks.map(t => [t.id, t]));
    
    return {
      totalMinutes: this.calculateTotalMinutes(playEvents),
      topArtist: this.getTopArtist(playEvents, trackMap),
      topAlbum: this.getTopAlbum(playEvents, trackMap),
      topGenre: this.getTopGenre(playEvents, trackMap),
      topTracks: this.getTopTracks(playEvents, trackMap, 10),
      topArtists: this.getTopArtists(playEvents, trackMap, 10),
      topAlbums: this.getTopAlbums(playEvents, trackMap, 10),
      listeningPatterns: this.analyzeListeningPatterns(playEvents),
      genres: this.analyzeGenres(playEvents, trackMap),
      // Phase 4: Advanced Analytics
      listeningHeatmap: this.generateListeningHeatmap(playEvents),
      moodAnalysis: this.analyzeMoodPatterns(playEvents, trackMap),
      skipAnalysis: this.analyzeSkipPatterns(allPlayEvents, trackMap),
      listeningStreaks: this.calculateListeningStreaks(allPlayEvents),
      // Phase 5: Personal Music Intelligence
      discoveryInsights: this.analyzeDiscoveryPatterns(playEvents, allPlayEvents, trackMap),
      similarityScore: this.calculateSimilarityScore(playEvents, trackMap),
      musicJourney: this.analyzeMusicJourney(allPlayEvents, trackMap)
    };
  }

  // Existing methods (keeping them the same)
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
  
private getTopAlbums(playEvents: PlayEvent[], trackMap: Map<string, Track>, limit: number = 10) {
  const albumStats = new Map<string, { artist: string; playTime: number; trackCount: number }>();
  
  playEvents.forEach(event => {
    const track = trackMap.get(event.trackId);
    if (track) {
      const albumKey = `${track.album}|${track.artist}`;
      const current = albumStats.get(albumKey) || { 
        artist: track.artist, 
        playTime: 0, 
        trackCount: 0 
      };
      current.playTime += event.durationPlayed;
      current.trackCount++;
      albumStats.set(albumKey, current);
    }
  });

  return Array.from(albumStats.entries())
    .map(([albumKey, stats]) => ({
      name: albumKey.split('|')[0],
      artist: stats.artist,
      playTime: stats.playTime,
      trackCount: stats.trackCount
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
        percentage: totalPlayTime > 0 ? Math.round((playTime / totalPlayTime) * 100) : 0
      }))
      .sort((a, b) => b.playTime - a.playTime);
  }

  // NEW PHASE 4: ADVANCED ANALYTICS METHODS

  private generateListeningHeatmap(playEvents: PlayEvent[]): ListeningHeatmap[] {
    const heatmapData: { [key: string]: number } = {};
    let maxIntensity = 0;

    playEvents.forEach(event => {
      const date = new Date(event.playedAt);
      const hour = date.getHours();
      const day = date.getDay();
      const key = `${day}-${hour}`;
      
      heatmapData[key] = (heatmapData[key] || 0) + event.durationPlayed;
      maxIntensity = Math.max(maxIntensity, heatmapData[key]);
    });

    const heatmap: ListeningHeatmap[] = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const key = `${day}-${hour}`;
        const intensity = maxIntensity > 0 ? Math.round((heatmapData[key] || 0) / maxIntensity * 100) : 0;
        heatmap.push({ hour, day, intensity });
      }
    }

    return heatmap;
  }

  private analyzeMoodPatterns(playEvents: PlayEvent[], trackMap: Map<string, Track>): MoodAnalysis[] {
    const moodPatterns: { [timeOfDay: string]: { genres: Map<string, number>, totalTime: number } } = {};
    
    playEvents.forEach(event => {
      const date = new Date(event.playedAt);
      const hour = date.getHours();
      const track = trackMap.get(event.trackId);
      
      if (!track) return;

      let timeOfDay: string;
      if (hour >= 6 && hour < 12) timeOfDay = 'morning';
      else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
      else if (hour >= 17 && hour < 22) timeOfDay = 'evening';
      else timeOfDay = 'night';

      if (!moodPatterns[timeOfDay]) {
        moodPatterns[timeOfDay] = { genres: new Map(), totalTime: 0 };
      }

      const current = moodPatterns[timeOfDay].genres.get(track.genre) || 0;
      moodPatterns[timeOfDay].genres.set(track.genre, current + event.durationPlayed);
      moodPatterns[timeOfDay].totalTime += event.durationPlayed;
    });

    return Object.entries(moodPatterns).map(([timeOfDay, data]) => {
      const topGenre = Array.from(data.genres.entries())
        .sort((a, b) => b[1] - a[1])[0];

      return {
        energyLevel: this.inferEnergyLevel(topGenre?.[0] || 'Unknown'),
        valence: this.inferValence(topGenre?.[0] || 'Unknown'),
        tempo: this.inferTempo(topGenre?.[0] || 'Unknown'),
        timeOfDay
      };
    });
  }

  private analyzeSkipPatterns(playEvents: PlayEvent[], trackMap: Map<string, Track>): SkipAnalysis[] {
    const trackStats = new Map<string, { totalPlays: number; totalSkips: number; totalDuration: number; trackDuration: number }>();

    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (!track) return;

      const current = trackStats.get(event.trackId) || { 
        totalPlays: 0, 
        totalSkips: 0, 
        totalDuration: 0, 
        trackDuration: track.duration 
      };

      current.totalPlays++;
      if (event.skipped) current.totalSkips++;
      current.totalDuration += event.durationPlayed;
      trackStats.set(event.trackId, current);
    });

    return Array.from(trackStats.entries())
      .map(([trackId, stats]) => ({
        trackId,
        skipRate: stats.totalPlays > 0 ? (stats.totalSkips / stats.totalPlays) * 100 : 0,
        averageListenDuration: stats.totalPlays > 0 ? stats.totalDuration / stats.totalPlays : 0,
        totalPlays: stats.totalPlays,
        totalSkips: stats.totalSkips
      }))
      .filter(analysis => analysis.totalPlays >= 3) // Only include tracks with at least 3 plays
      .sort((a, b) => b.skipRate - a.skipRate);
  }

  private calculateListeningStreaks(playEvents: PlayEvent[]): ListeningStreak {
    if (playEvents.length === 0) {
      return { currentStreak: 0, longestStreak: 0, streakType: 'daily', lastListenDate: new Date() };
    }

    // Sort events by date
    const sortedEvents = playEvents.sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime());
    
    // Group by day
    const dayGroups = new Map<string, PlayEvent[]>();
    sortedEvents.forEach(event => {
      const day = event.playedAt.toDateString();
      if (!dayGroups.has(day)) dayGroups.set(day, []);
      dayGroups.get(day)!.push(event);
    });

    const uniqueDays = Array.from(dayGroups.keys()).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 1;

    // Calculate streaks
    for (let i = 1; i < uniqueDays.length; i++) {
      const currentDay = new Date(uniqueDays[i]);
      const previousDay = new Date(uniqueDays[i - 1]);
      const dayDiff = Math.floor((currentDay.getTime() - previousDay.getTime()) / (1000 * 60 * 60 * 24));

      if (dayDiff === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    // Calculate current streak from today backwards
    const today = new Date().toDateString();
    const todayIndex = uniqueDays.indexOf(today);
    if (todayIndex !== -1) {
      currentStreak = 1;
      for (let i = todayIndex - 1; i >= 0; i--) {
        const currentDay = new Date(uniqueDays[i + 1]);
        const previousDay = new Date(uniqueDays[i]);
        const dayDiff = Math.floor((currentDay.getTime() - previousDay.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDiff === 1) {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    return {
      currentStreak,
      longestStreak,
      streakType: 'daily',
      lastListenDate: new Date(sortedEvents[sortedEvents.length - 1].playedAt)
    };
  }

  // NEW PHASE 5: PERSONAL MUSIC INTELLIGENCE METHODS

  private analyzeDiscoveryPatterns(recentEvents: PlayEvent[], allEvents: PlayEvent[], trackMap: Map<string, Track>): DiscoveryInsights {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const recentArtists = new Set<string>();
    const recentGenres = new Set<string>();
    
    recentEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track && event.playedAt >= oneMonthAgo) {
        recentArtists.add(track.artist);
        if (track.genre !== 'Unknown Genre') {
          recentGenres.add(track.genre);
        }
      }
    });

    // Check if these are truly "new" discoveries
    const historicalArtists = new Set<string>();
    const historicalGenres = new Set<string>();
    
    allEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track && event.playedAt < oneMonthAgo) {
        historicalArtists.add(track.artist);
        if (track.genre !== 'Unknown Genre') {
          historicalGenres.add(track.genre);
        }
      }
    });

    const newArtists = Array.from(recentArtists).filter(artist => !historicalArtists.has(artist));
    const newGenres = Array.from(recentGenres).filter(genre => !historicalGenres.has(genre));

    // Calculate diversity score
    const diversityScore = this.calculateDiversityScore(recentEvents, trackMap);
    
    // Determine exploration trend
    const explorationTrend = this.determineExplorationTrend(allEvents, trackMap);

    return {
      newArtistsThisMonth: newArtists.length,
      newGenresThisMonth: newGenres.length,
      diversityScore,
      explorationTrend
    };
  }

  private calculateSimilarityScore(playEvents: PlayEvent[], trackMap: Map<string, Track>): number {
    if (playEvents.length === 0) return 0;

    const genreCounts = new Map<string, number>();
    const artistCounts = new Map<string, number>();

    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track) {
        genreCounts.set(track.genre, (genreCounts.get(track.genre) || 0) + 1);
        artistCounts.set(track.artist, (artistCounts.get(track.artist) || 0) + 1);
      }
    });

    // Calculate entropy for genres and artists
    const genreEntropy = this.calculateEntropy(Array.from(genreCounts.values()));
    const artistEntropy = this.calculateEntropy(Array.from(artistCounts.values()));

    // Convert entropy to similarity score (0-100, where 100 is very similar/repetitive)
    const maxPossibleEntropy = Math.log2(Math.max(genreCounts.size, 1));
    const normalizedGenreEntropy = maxPossibleEntropy > 0 ? genreEntropy / maxPossibleEntropy : 0;
    const normalizedArtistEntropy = maxPossibleEntropy > 0 ? artistEntropy / maxPossibleEntropy : 0;

    return Math.round((2 - normalizedGenreEntropy - normalizedArtistEntropy) * 50);
  }

  private analyzeMusicJourney(allEvents: PlayEvent[], trackMap: Map<string, Track>) {
    const monthlyData = new Map<string, {
      genreCounts: Map<string, number>;
      minutesListened: number;
      artists: Set<string>;
    }>();

    allEvents.forEach(event => {
      const date = new Date(event.playedAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const track = trackMap.get(event.trackId);
      
      if (!track) return;

      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, {
          genreCounts: new Map(),
          minutesListened: 0,
          artists: new Set()
        });
      }

      const monthData = monthlyData.get(monthKey)!;
      monthData.genreCounts.set(track.genre, (monthData.genreCounts.get(track.genre) || 0) + 1);
      monthData.minutesListened += event.durationPlayed / 60;
      monthData.artists.add(track.artist);
    });

    const monthlyEvolution = Array.from(monthlyData.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, data]) => {
        const topGenre = Array.from(data.genreCounts.entries())
          .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
        
        return {
          month,
          topGenre,
          minutesListened: Math.round(data.minutesListened),
          newArtists: data.artists.size
        };
      });

    return { monthlyEvolution };
  }

  // Helper methods for mood analysis
  private inferEnergyLevel(genre: string): 'low' | 'medium' | 'high' {
    const highEnergyGenres = ['Electronic', 'Rock', 'Pop', 'Hip Hop', 'Dance'];
    const lowEnergyGenres = ['Classical', 'Ambient', 'Folk', 'Blues'];
    
    if (highEnergyGenres.some(g => genre.includes(g))) return 'high';
    if (lowEnergyGenres.some(g => genre.includes(g))) return 'low';
    return 'medium';
  }

  private inferValence(genre: string): 'negative' | 'neutral' | 'positive' {
    const positiveGenres = ['Pop', 'Dance', 'Reggae'];
    const negativeGenres = ['Blues', 'Gothic', 'Doom'];
    
    if (positiveGenres.some(g => genre.includes(g))) return 'positive';
    if (negativeGenres.some(g => genre.includes(g))) return 'negative';
    return 'neutral';
  }

  private inferTempo(genre: string): 'slow' | 'moderate' | 'fast' {
    const fastGenres = ['Electronic', 'Punk', 'Speed Metal'];
    const slowGenres = ['Ambient', 'Ballad', 'Classical'];
    
    if (fastGenres.some(g => genre.includes(g))) return 'fast';
    if (slowGenres.some(g => genre.includes(g))) return 'slow';
    return 'moderate';
  }

  private calculateDiversityScore(playEvents: PlayEvent[], trackMap: Map<string, Track>): number {
    const artists = new Set<string>();
    const genres = new Set<string>();
    const albums = new Set<string>();

    playEvents.forEach(event => {
      const track = trackMap.get(event.trackId);
      if (track) {
        artists.add(track.artist);
        genres.add(track.genre);
        albums.add(track.album);
      }
    });

    const uniqueTracks = new Set(playEvents.map(e => e.trackId)).size;
    const totalPlays = playEvents.length;

    if (totalPlays === 0) return 0;

    // Calculate diversity based on unique items vs total plays
    const artistDiversity = artists.size / Math.min(totalPlays, 50); // Cap at 50 for scoring
    const genreDiversity = genres.size / Math.min(totalPlays, 20); // Cap at 20 for scoring
    const trackDiversity = uniqueTracks / totalPlays;

    return Math.round((artistDiversity + genreDiversity + trackDiversity) * 33.33);
  }

  private determineExplorationTrend(allEvents: PlayEvent[], trackMap: Map<string, Track>): 'exploring' | 'consistent' | 'narrowing' {
    if (allEvents.length < 100) return 'consistent'; // Not enough data

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const recentEvents = allEvents.filter(e => e.playedAt >= threeMonthsAgo);
    const olderEvents = allEvents.filter(e => e.playedAt < threeMonthsAgo);

    const recentDiversity = this.calculateDiversityScore(recentEvents, trackMap);
    const olderDiversity = this.calculateDiversityScore(olderEvents, trackMap);

    if (recentDiversity > olderDiversity + 10) return 'exploring';
    if (recentDiversity < olderDiversity - 10) return 'narrowing';
    return 'consistent';
  }

  private calculateEntropy(counts: number[]): number {
    const total = counts.reduce((sum, count) => sum + count, 0);
    if (total === 0) return 0;

    return counts.reduce((entropy, count) => {
      if (count === 0) return entropy;
      const probability = count / total;
      return entropy - (probability * Math.log2(probability));
    }, 0);
  }

  // Existing test data generation method (keeping the same)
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