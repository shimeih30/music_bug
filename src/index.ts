// src/index.ts - Enhanced main process with Phase 4 & 5 features
import { app, BrowserWindow, ipcMain } from 'electron';
import { Database } from './database/db';
import { MusicScanner } from './services/music-scanner';
import { AnalyticsEngine } from './services/analytics-engine';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

const db = new Database();
const musicScanner = new MusicScanner();
const analyticsEngine = new AnalyticsEngine(db);

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    height: 900,
    width: 1400,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
  
  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
};

// Helper function to parse date ranges
function getDateRange(range: string): { startDate: Date; endDate: Date } {
  const endDate = new Date();
  let startDate = new Date();

  switch (range) {
    case '7days':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '30days':
      startDate.setDate(endDate.getDate() - 30);
      break;
    case '90days':
      startDate.setDate(endDate.getDate() - 90);
      break;
    case '1year':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    case 'alltime':
      startDate = new Date('2000-01-01');
      break;
    default:
      startDate.setDate(endDate.getDate() - 30);
  }

  return { startDate, endDate };
}

// IPC Handlers

// Music Library Handlers
ipcMain.handle('scan-music', async () => {
  const directories = musicScanner.getDefaultMusicDirectories();
  const allTracks = [];
  
  for (const dir of directories) {
    try {
      console.log(`Scanning directory: ${dir}`);
      const tracks = await musicScanner.scanDirectory(dir);
      allTracks.push(...tracks);
      
      // Save to database
      for (const track of tracks) {
        await db.addTrack(track);
      }
    } catch (error) {
      console.error(`Error scanning ${dir}:`, error);
    }
  }
  
  console.log(`Total tracks found: ${allTracks.length}`);
  return allTracks;
});

ipcMain.handle('get-all-tracks', async () => {
  return await db.getAllTracks();
});

// Analytics Handlers
ipcMain.handle('get-detailed-stats', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  console.log(`Generating stats for ${dateRange}: ${startDate.toISOString()} to ${endDate.toISOString()}`);
  
  try {
    const stats = await analyticsEngine.generateStats(startDate, endDate);
    console.log(`Generated stats: ${stats.totalMinutes} minutes, diversity: ${stats.discoveryInsights.diversityScore}`);
    return stats;
  } catch (error) {
    console.error('Error generating stats:', error);
    // Return empty stats if there's an error
    return {
      totalMinutes: 0,
      topArtist: { name: 'No data', playTime: 0 },
      topAlbum: { name: 'No data', artist: '', playTime: 0 },
      topGenre: { name: 'No data', playTime: 0 },
      topTracks: [],
      topArtists: [],
      listeningPatterns: {
        byHour: new Array(24).fill(0),
        byDayOfWeek: new Array(7).fill(0),
        byMonth: new Array(12).fill(0)
      },
      genres: [],
      // Phase 4: Advanced Analytics (empty defaults)
      listeningHeatmap: [],
      moodAnalysis: [],
      skipAnalysis: [],
      listeningStreaks: {
        currentStreak: 0,
        longestStreak: 0,
        streakType: 'daily' as const,
        lastListenDate: new Date()
      },
      // Phase 5: Personal Music Intelligence (empty defaults)
      discoveryInsights: {
        newArtistsThisMonth: 0,
        newGenresThisMonth: 0,
        diversityScore: 0,
        explorationTrend: 'consistent' as const
      },
      similarityScore: 0,
      musicJourney: {
        monthlyEvolution: []
      }
    };
  }
});

ipcMain.handle('generate-test-data', async () => {
  console.log('Generating test listening data...');
  
  try {
    const tracks = await db.getAllTracks();
    if (tracks.length === 0) {
      throw new Error('No tracks found. Please scan your music library first.');
    }
    
    console.log(`Generating test data for ${tracks.length} tracks`);
    await analyticsEngine.generateTestPlayEvents(tracks, 30);
    console.log('Test data generation completed');
    
    return { success: true };
  } catch (error) {
    console.error('Error generating test data:', error);
    throw error;
  }
});

ipcMain.handle('get-play-events', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  return await db.getPlayEventsInRange(startDate, endDate);
});

// Phase 4: Advanced Analytics Handlers
ipcMain.handle('get-listening-heatmap', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  const playEvents = await db.getPlayEventsInRange(startDate, endDate);
  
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

  const heatmap = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const key = `${day}-${hour}`;
      const intensity = maxIntensity > 0 ? Math.round((heatmapData[key] || 0) / maxIntensity * 100) : 0;
      heatmap.push({ hour, day, intensity });
    }
  }

  return heatmap;
});

ipcMain.handle('get-mood-analysis', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  const playEvents = await db.getPlayEventsInRange(startDate, endDate);
  const allTracks = await db.getAllTracks();
  const trackMap = new Map(allTracks.map(t => [t.id, t]));
  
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

  const inferEnergyLevel = (genre: string): 'low' | 'medium' | 'high' => {
    const highEnergyGenres = ['Electronic', 'Rock', 'Pop', 'Hip Hop', 'Dance'];
    const lowEnergyGenres = ['Classical', 'Ambient', 'Folk', 'Blues'];
    
    if (highEnergyGenres.some(g => genre.includes(g))) return 'high';
    if (lowEnergyGenres.some(g => genre.includes(g))) return 'low';
    return 'medium';
  };

  const inferValence = (genre: string): 'negative' | 'neutral' | 'positive' => {
    const positiveGenres = ['Pop', 'Dance', 'Reggae'];
    const negativeGenres = ['Blues', 'Gothic', 'Doom'];
    
    if (positiveGenres.some(g => genre.includes(g))) return 'positive';
    if (negativeGenres.some(g => genre.includes(g))) return 'negative';
    return 'neutral';
  };

  const inferTempo = (genre: string): 'slow' | 'moderate' | 'fast' => {
    const fastGenres = ['Electronic', 'Punk', 'Speed Metal'];
    const slowGenres = ['Ambient', 'Ballad', 'Classical'];
    
    if (fastGenres.some(g => genre.includes(g))) return 'fast';
    if (slowGenres.some(g => genre.includes(g))) return 'slow';
    return 'moderate';
  };

  return Object.entries(moodPatterns).map(([timeOfDay, data]) => {
    const topGenre = Array.from(data.genres.entries())
      .sort((a, b) => b[1] - a[1])[0];

    return {
      energyLevel: inferEnergyLevel(topGenre?.[0] || 'Unknown'),
      valence: inferValence(topGenre?.[0] || 'Unknown'),
      tempo: inferTempo(topGenre?.[0] || 'Unknown'),
      timeOfDay
    };
  });
});

ipcMain.handle('get-skip-analysis', async () => {
  const playEvents = await db.getAllPlayEvents();
  const trackStats = new Map<string, { totalPlays: number; totalSkips: number; totalDuration: number }>();

  playEvents.forEach(event => {
    const current = trackStats.get(event.trackId) || { 
      totalPlays: 0, 
      totalSkips: 0, 
      totalDuration: 0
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
    .sort((a, b) => b.skipRate - a.skipRate)
    .slice(0, 20); // Top 20 most skipped
});

// Phase 5: Personal Music Intelligence Handlers
ipcMain.handle('get-discovery-insights', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  const recentEvents = await db.getPlayEventsInRange(startDate, endDate);
  const allEvents = await db.getAllPlayEvents();
  const allTracks = await db.getAllTracks();
  const trackMap = new Map(allTracks.map(t => [t.id, t]));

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
  const artists = new Set<string>();
  const genres = new Set<string>();
  const albums = new Set<string>();

  recentEvents.forEach(event => {
    const track = trackMap.get(event.trackId);
    if (track) {
      artists.add(track.artist);
      genres.add(track.genre);
      albums.add(track.album);
    }
  });

  const uniqueTracks = new Set(recentEvents.map(e => e.trackId)).size;
  const totalPlays = recentEvents.length;

  let diversityScore = 0;
  if (totalPlays > 0) {
    const artistDiversity = artists.size / Math.min(totalPlays, 50);
    const genreDiversity = genres.size / Math.min(totalPlays, 20);
    const trackDiversity = uniqueTracks / totalPlays;
    diversityScore = Math.round((artistDiversity + genreDiversity + trackDiversity) * 33.33);
  }

  // Determine exploration trend
  let explorationTrend: 'exploring' | 'consistent' | 'narrowing' = 'consistent';
  if (allEvents.length >= 100) {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const recentDiversityEvents = allEvents.filter(e => e.playedAt >= threeMonthsAgo);
    const olderDiversityEvents = allEvents.filter(e => e.playedAt < threeMonthsAgo);

    const calculateDiversityForEvents = (events: any[]) => {
      const eventArtists = new Set<string>();
      const eventGenres = new Set<string>();
      events.forEach(event => {
        const track = trackMap.get(event.trackId);
        if (track) {
          eventArtists.add(track.artist);
          eventGenres.add(track.genre);
        }
      });
      const eventUniqueTracks = new Set(events.map(e => e.trackId)).size;
      const eventTotalPlays = events.length;
      
      if (eventTotalPlays === 0) return 0;
      const eventArtistDiversity = eventArtists.size / Math.min(eventTotalPlays, 50);
      const eventGenreDiversity = eventGenres.size / Math.min(eventTotalPlays, 20);
      const eventTrackDiversity = eventUniqueTracks / eventTotalPlays;
      return Math.round((eventArtistDiversity + eventGenreDiversity + eventTrackDiversity) * 33.33);
    };

    const recentDiversity = calculateDiversityForEvents(recentDiversityEvents);
    const olderDiversity = calculateDiversityForEvents(olderDiversityEvents);

    if (recentDiversity > olderDiversity + 10) explorationTrend = 'exploring';
    else if (recentDiversity < olderDiversity - 10) explorationTrend = 'narrowing';
  }

  return {
    newArtistsThisMonth: newArtists.length,
    newGenresThisMonth: newGenres.length,
    diversityScore,
    explorationTrend
  };
});

ipcMain.handle('get-music-journey', async () => {
  const allEvents = await db.getAllPlayEvents();
  const allTracks = await db.getAllTracks();
  const trackMap = new Map(allTracks.map(t => [t.id, t]));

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

  return Array.from(monthlyData.entries())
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
});

// App event handlers
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle app errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});