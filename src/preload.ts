import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Music library functions
  scanMusic: () => ipcRenderer.invoke('scan-music'),
  getAllTracks: () => ipcRenderer.invoke('get-all-tracks'),
  
  // Basic analytics functions
  getDetailedStats: (dateRange: string) => ipcRenderer.invoke('get-detailed-stats', dateRange),
  generateTestData: () => ipcRenderer.invoke('generate-test-data'),
  getPlayEvents: (dateRange: string) => ipcRenderer.invoke('get-play-events', dateRange),
  
  // Phase 4: Advanced Analytics functions
  getListeningHeatmap: (dateRange: string) => ipcRenderer.invoke('get-listening-heatmap', dateRange),
  getMoodAnalysis: (dateRange: string) => ipcRenderer.invoke('get-mood-analysis', dateRange),
  getSkipAnalysis: () => ipcRenderer.invoke('get-skip-analysis'),
  
  // Phase 5: Personal Music Intelligence functions
  getDiscoveryInsights: (dateRange: string) => ipcRenderer.invoke('get-discovery-insights', dateRange),
  getMusicJourney: () => ipcRenderer.invoke('get-music-journey'),
});