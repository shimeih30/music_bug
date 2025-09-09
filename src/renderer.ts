import './index.css';

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  playCount: number;
}

interface DetailedStats {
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
  genres: Array<{
    name: string;
    playTime: number;
    percentage: number;
  }>;
}

declare global {
  interface Window {
    electronAPI: {
      scanMusic: () => Promise<Track[]>;
      getAllTracks: () => Promise<Track[]>;
      generateTestData: () => Promise<void>;
      getDetailedStats: (dateRange: string) => Promise<DetailedStats>;
    };
  }
}

class MusicTrackerApp {
  private tracks: Track[] = [];
  private currentStats: DetailedStats | null = null;
  private currentDateRange: string = '30days';

  constructor() {
    this.initializeApp();
  }

  private async initializeApp() {
    this.createUI();
    await this.loadTracks();
    await this.loadStats();
  }

  private createUI() {
    document.body.innerHTML = `
      <div class="app-frame">
        <div class="side-bar">
          <div class="buttons">
            <button class="selected">Dashboard</button>
            <button>Analytics</button>
            <button>Discover</button>
            <button>Friends</button>
            <button>Settings</button>
          </div>
        </div>
        
        <div class="heads">
          <h1>Your Stats</h1>
        </div>
        
        <div class="dates-bar">
          <select id="date-range">
            <option value="7days">Last 7 Days</option>
            <option value="30days" selected>Last 30 Days</option>
            <option value="90days">Last 3 Months</option>
            <option value="1year">Last Year</option>
            <option value="alltime">All Time</option>
          </select>
        </div>
        
        <div class="main-dash">
          <div class="minutes-top">
            <div class="min-head" id="total-minutes">0</div>
            <div class="min-value">Minutes<br>Listened</div>
          </div>
          <div class="artist-top">
            <div class="artist-head">Top Artist</div>
            <div class="artist-value" id="top-artist">Loading...</div>
          </div>
          <div class="album-top">
            <div class="album-head">Top Album</div>
            <div class="album-value" id="top-album">Loading...</div>
          </div>
          <div class="genre-top">
            <div class="genre-head">Top Genre</div>
            <div class="genre-value" id="top-genre">Loading...</div>
          </div>
        </div>
        
        <div class="artist-card">
          <div class="a-card-top">
            <div class="a-card-name">Top Artists</div>
          </div>
          <div class="artist-list" id="artist-list">
            <div class="loading">Loading...</div>
          </div>
        </div>
        
        <div class="songs-card">
          <div class="s-card-top">
            <div class="s-card-name">Top Songs</div>
          </div>
          <div class="song-list" id="song-list">
            <div class="loading">Loading...</div>
          </div>
        </div>
        
        <div class="albums-card">
          <div class="al-card-top">
            <div class="al-card-name">Your Library</div>
          </div>
          <div class="library-stats" id="library-stats">
            <div class="stat-item">
              <span class="stat-number" id="total-tracks">0</span>
              <span class="stat-label">Tracks</span>
            </div>
            <div class="stat-item">
              <span class="stat-number" id="total-artists">0</span>
              <span class="stat-label">Artists</span>
            </div>
            <div class="stat-item">
              <span class="stat-number" id="total-albums">0</span>
              <span class="stat-label">Albums</span>
            </div>
          </div>
        </div>
        
        <div class="genre-card">
          <div class="g-card-top">
            <div class="g-card-name">Top Genres</div>
          </div>
          <div class="genre-list" id="genre-list">
            <div class="loading">Loading...</div>
          </div>
        </div>
        
        <div class="misc-card">
          <div class="controls">
            <button id="scan-btn">Scan Music</button>
            <button id="generate-test-btn">Generate Test Data</button>
          </div>
        </div>
      </div>
    `;

    // Add event listeners
    document.getElementById('scan-btn')?.addEventListener('click', () => {
      this.scanMusic();
    });
    
    document.getElementById('generate-test-btn')?.addEventListener('click', () => {
      this.generateTestData();
    });

    document.getElementById('date-range')?.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement;
      this.currentDateRange = target.value;
      this.loadStats();
    });
  }

  private async scanMusic() {
    const btn = document.getElementById('scan-btn') as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = 'Scanning...';

    try {
      this.tracks = await window.electronAPI.scanMusic();
      this.updateLibraryStats();
      btn.textContent = `Found ${this.tracks.length} tracks!`;
    } catch (error) {
      console.error('Scan failed:', error);
      btn.textContent = 'Scan Failed';
    }

    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'Scan Music';
    }, 2000);
  }

  private async generateTestData() {
    const btn = document.getElementById('generate-test-btn') as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = 'Generating...';

    try {
      await window.electronAPI.generateTestData();
      await this.loadStats();
      btn.textContent = 'Test Data Generated!';
    } catch (error) {
      console.error('Test data generation failed:', error);
      btn.textContent = 'Generation Failed';
    }

    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'Generate Test Data';
    }, 2000);
  }

  private async loadTracks() {
    this.tracks = await window.electronAPI.getAllTracks();
    this.updateLibraryStats();
  }

  private async loadStats() {
    try {
      this.currentStats = await window.electronAPI.getDetailedStats(this.currentDateRange);
      this.updateStatsUI();
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  private updateLibraryStats() {
    document.getElementById('total-tracks')!.textContent = this.tracks.length.toString();
    
    const uniqueArtists = new Set(this.tracks.map(t => t.artist)).size;
    document.getElementById('total-artists')!.textContent = uniqueArtists.toString();
    
    const uniqueAlbums = new Set(this.tracks.map(t => t.album)).size;
    document.getElementById('total-albums')!.textContent = uniqueAlbums.toString();
  }

  private updateStatsUI() {
    if (!this.currentStats) return;

    // Update main dashboard
    document.getElementById('total-minutes')!.textContent = this.currentStats.totalMinutes.toString();
    document.getElementById('top-artist')!.textContent = this.currentStats.topArtist.name;
    document.getElementById('top-album')!.textContent = 
      `${this.currentStats.topAlbum.name}${this.currentStats.topAlbum.artist ? `<br>${this.currentStats.topAlbum.artist}` : ''}`;
    document.getElementById('top-genre')!.textContent = this.currentStats.topGenre.name;

    // Update top artists list
    const artistList = document.getElementById('artist-list')!;
    artistList.innerHTML = this.currentStats.topArtists.slice(0, 5).map((artist, index) => `
      <div class="listing">
        <span class="position">${index + 1}.</span>
        <span class="name">${artist.name}</span>
        <span class="time">${Math.round(artist.playTime / 60)} mins</span>
      </div>
    `).join('');

    // Update top songs list
    const songList = document.getElementById('song-list')!;
    songList.innerHTML = this.currentStats.topTracks.slice(0, 5).map((item, index) => `
      <div class="listing">
        <span class="position">${index + 1}.</span>
        <span class="name">${item.track.title}</span>
        <span class="time">${Math.round(item.playTime / 60)} mins</span>
      </div>
    `).join('');

    // Update genres list
    const genreList = document.getElementById('genre-list')!;
    genreList.innerHTML = this.currentStats.genres.slice(0, 5).map((genre, index) => `
      <div class="genre-item">
        <div class="genre-info">
          <span class="genre-name">${genre.name}</span>
          <span class="genre-percentage">${genre.percentage}%</span>
        </div>
        <div class="genre-bar">
          <div class="genre-progress" style="width: ${genre.percentage}%"></div>
        </div>
      </div>
    `).join('');
  }

  private formatTime(minutes: number): string {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new MusicTrackerApp();
});