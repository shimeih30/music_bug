import { app, BrowserWindow, ipcMain } from 'electron';
import { Database } from './database/db';
import { MusicScanner } from './services/music-scanner';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;

const db = new Database();
const musicScanner = new MusicScanner();

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    height: 800,
    width: 1200,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
};

// IPC Handlers
ipcMain.handle('scan-music', async () => {
  const directories = musicScanner.getDefaultMusicDirectories();
  const allTracks = [];
  
  for (const dir of directories) {
    try {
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
  
  return allTracks;
});

ipcMain.handle('get-all-tracks', async () => {
  return await db.getAllTracks();
});

app.whenReady().then(createWindow);