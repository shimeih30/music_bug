import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  scanMusic: () => ipcRenderer.invoke('scan-music'),
  getAllTracks: () => ipcRenderer.invoke('get-all-tracks'),
});