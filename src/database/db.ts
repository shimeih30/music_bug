import * as sqlite3 from 'sqlite3';
import * as path from 'path';
import { app } from 'electron';
import { Track, PlayEvent } from '../types';

export class Database {
  private db: sqlite3.Database;

  constructor() {
    const dbPath = path.join(app.getPath('userData'), 'music_tracker.db');
    this.db = new sqlite3.Database(dbPath);
    this.initializeTables();
  }

  private initializeTables() {
    const trackSchema = `
      CREATE TABLE IF NOT EXISTS tracks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist TEXT,
        album TEXT,
        genre TEXT,
        duration INTEGER,
        file_path TEXT,
        date_added DATETIME,
        play_count INTEGER DEFAULT 0
      )
    `;

    const playEventSchema = `
      CREATE TABLE IF NOT EXISTS play_events (
        id TEXT PRIMARY KEY,
        track_id TEXT,
        played_at DATETIME,
        duration_played INTEGER,
        skipped BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (track_id) REFERENCES tracks (id)
      )
    `;

    this.db.run(trackSchema);
    this.db.run(playEventSchema);
  }

  async addTrack(track: Track): Promise<void> {
    return new Promise((resolve, reject) => {
      const sql = `INSERT OR REPLACE INTO tracks 
        (id, title, artist, album, genre, duration, file_path, date_added, play_count) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      
      this.db.run(sql, [
        track.id, track.title, track.artist, track.album, 
        track.genre, track.duration, track.filePath, 
        track.dateAdded.toISOString(), track.playCount
      ], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async addPlayEvent(event: PlayEvent): Promise<void> {
    return new Promise((resolve, reject) => {
      const sql = `INSERT INTO play_events 
        (id, track_id, played_at, duration_played, skipped) 
        VALUES (?, ?, ?, ?, ?)`;
      
      this.db.run(sql, [
        event.id, event.trackId, event.playedAt.toISOString(),
        event.durationPlayed, event.skipped
      ], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async getAllTracks(): Promise<Track[]> {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM tracks', (err, rows: any[]) => {
        if (err) reject(err);
        else {
          const tracks = rows.map(row => ({
            id: row.id,
            title: row.title,
            artist: row.artist,
            album: row.album,
            genre: row.genre,
            duration: row.duration,
            filePath: row.file_path,
            dateAdded: new Date(row.date_added),
            playCount: row.play_count
          }));
          resolve(tracks);
        }
      });
    });
  }

  async getPlayEventsInRange(startDate: Date, endDate: Date): Promise<PlayEvent[]> {
    return new Promise((resolve, reject) => {
      const sql = `SELECT * FROM play_events 
                   WHERE played_at >= ? AND played_at <= ? 
                   ORDER BY played_at DESC`;
      
      this.db.all(sql, [startDate.toISOString(), endDate.toISOString()], (err, rows: any[]) => {
        if (err) reject(err);
        else {
          const events = rows.map(row => ({
            id: row.id,
            trackId: row.track_id,
            playedAt: new Date(row.played_at),
            durationPlayed: row.duration_played,
            skipped: Boolean(row.skipped)
          }));
          resolve(events);
        }
      });
    });
  }

  async getAllPlayEvents(): Promise<PlayEvent[]> {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM play_events ORDER BY played_at DESC', (err, rows: any[]) => {
        if (err) reject(err);
        else {
          const events = rows.map(row => ({
            id: row.id,
            trackId: row.track_id,
            playedAt: new Date(row.played_at),
            durationPlayed: row.duration_played,
            skipped: Boolean(row.skipped)
          }));
          resolve(events);
        }
      });
    });
  }

  async getTrackById(id: string): Promise<Track | null> {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM tracks WHERE id = ?', [id], (err, row: any) => {
        if (err) reject(err);
        else if (row) {
          resolve({
            id: row.id,
            title: row.title,
            artist: row.artist,
            album: row.album,
            genre: row.genre,
            duration: row.duration,
            filePath: row.file_path,
            dateAdded: new Date(row.date_added),
            playCount: row.play_count
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  async updateTrackPlayCount(trackId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const sql = `UPDATE tracks SET play_count = play_count + 1 WHERE id = ?`;
      this.db.run(sql, [trackId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async getTopArtists(limit: number = 10): Promise<Array<{artist: string, playCount: number}>> {
    return new Promise((resolve, reject) => {
      const sql = `SELECT artist, SUM(play_count) as playCount 
                   FROM tracks 
                   WHERE play_count > 0 
                   GROUP BY artist 
                   ORDER BY playCount DESC 
                   LIMIT ?`;
      
      this.db.all(sql, [limit], (err, rows: any[]) => {
        if (err) reject(err);
        else {
          resolve(rows.map(row => ({
            artist: row.artist,
            playCount: row.playCount
          })));
        }
      });
    });
  }
}