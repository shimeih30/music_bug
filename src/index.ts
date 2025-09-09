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

ipcMain.handle('get-detailed-stats', async (event, dateRange: string) => {
  const { startDate, endDate } = getDateRange(dateRange);
  console.log(`Generating stats for ${dateRange}: ${startDate.toISOString()} to ${endDate.toISOString()}`);
  
  try {
    const stats = await analyticsEngine.generateStats(startDate, endDate);
    console.log(`Generated stats: ${stats.totalMinutes} minutes, top artist: ${stats.topArtist.name}`);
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
      genres: []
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