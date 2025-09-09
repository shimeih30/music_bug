import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Track } from '../types';

// Use require for music-metadata to avoid Webpack issues
const mm = require('music-metadata');

export class MusicScanner {
  private readonly audioExtensions: string[] = ['.mp3', '.m4a', '.flac', '.wav', '.aac'];

  /**
   * Scans a directory recursively for audio files and returns an array of Track objects
   */
  async scanDirectory(dirPath: string): Promise<Track[]> {
    const tracks: Track[] = [];

    try {
      const files = await this.getAllAudioFiles(dirPath);
      for (const filePath of files) {
        try {
          const track = await this.createTrackFromFile(filePath);
          if (track) tracks.push(track);
        } catch (error) {
          console.error(`Error processing ${filePath}:`, error);
        }
      }
    } catch (error) {
      console.error('Error scanning directory:', error);
    }

    return tracks;
  }

  /**
   * Recursively scans a directory for audio files
   */
  private async getAllAudioFiles(dirPath: string): Promise<string[]> {
    const audioFiles: string[] = [];

    const scanRecursive = async (currentPath: string): Promise<void> => {
      const items = await fs.promises.readdir(currentPath);

      for (const item of items) {
        const fullPath = path.join(currentPath, item);
        const stat = await fs.promises.stat(fullPath);

        if (stat.isDirectory()) {
          await scanRecursive(fullPath);
        } else if (stat.isFile()) {
          const ext = path.extname(item).toLowerCase();
          if (this.audioExtensions.includes(ext)) {
            audioFiles.push(fullPath);
          }
        }
      }
    };

    await scanRecursive(dirPath);
    return audioFiles;
  }

  /**
   * Creates a Track object from a file path
   */
  private async createTrackFromFile(filePath: string): Promise<Track | null> {
    try {
      const metadata = await mm.parseFile(filePath);

      const id = crypto.createHash('md5')
        .update(filePath + (metadata.common.title || path.basename(filePath)))
        .digest('hex');

      return {
        id,
        title: metadata.common.title || path.basename(filePath, path.extname(filePath)),
        artist: metadata.common.artist || 'Unknown Artist',
        album: metadata.common.album || 'Unknown Album',
        genre: metadata.common.genre?.[0] || 'Unknown Genre',
        duration: Math.round(metadata.format.duration || 0),
        filePath,
        dateAdded: new Date(),
        playCount: 0,
      };
    } catch (error) {
      console.error(`Error parsing metadata for ${filePath}:`, error);
      return null;
    }
  }

  /**
   * Returns default music directories depending on OS
   */
  getDefaultMusicDirectories(): string[] {
    const os = require('os');
    const platform = process.platform;

    if (platform === 'win32') {
      return [
        path.join(os.homedir(), 'Music'),
        path.join(os.homedir(), 'Downloads'),
      ];
    } else if (platform === 'darwin') {
      return [
        path.join(os.homedir(), 'Music'),
        path.join(os.homedir(), 'Downloads'),
      ];
    } else { // Linux
      return [
        path.join(os.homedir(), 'Music'),
        path.join(os.homedir(), 'Downloads'),
        '/usr/share/music',
      ];
    }
  }
}
