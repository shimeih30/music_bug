import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Music library functions
  scanMusic: () => ipcRenderer.invoke('scan-music'),
  getAllTracks: () => ipcRenderer.invoke('get-all-tracks'),
  
  // Analytics functions
  getDetailedStats: (dateRange: string) => ipcRenderer.invoke('get-detailed-stats', dateRange),
  generateTestData: () => ipcRenderer.invoke('generate-test-data'),
  getPlayEvents: (dateRange: string) => ipcRenderer.invoke('get-play-events', dateRange),
});