// src/renderer.ts - Fixed TypeScript errors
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

interface ListeningHeatmap {
  hour: number;
  day: number;
  intensity: number;
}

interface MoodAnalysis {
  energyLevel: 'low' | 'medium' | 'high';
  valence: 'negative' | 'neutral' | 'positive';
  tempo: 'slow' | 'moderate' | 'fast';
  timeOfDay: string;
}

interface SkipAnalysis {
  trackId: string;
  skipRate: number;
  averageListenDuration: number;
  totalPlays: number;
  totalSkips: number;
}

interface DiscoveryInsights {
  newArtistsThisMonth: number;
  newGenresThisMonth: number;
  diversityScore: number;
  explorationTrend: 'exploring' | 'consistent' | 'narrowing';
}

interface ListeningStreak {
  currentStreak: number;
  longestStreak: number;
  streakType: 'daily' | 'weekly';
  lastListenDate: Date;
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
  private currentView: string = 'dashboard';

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
            <button class="nav-btn selected" data-view="dashboard">Dashboard</button>
            <button class="nav-btn" data-view="analytics">Analytics</button>
            <button class="nav-btn" data-view="discover">Discover</button>
            <button class="nav-btn" data-view="patterns">Patterns</button>
            <button class="nav-btn" data-view="journey">Journey</button>
          </div>
        </div>
        
        <div class="main-content">
          <div id="dashboard-view" class="view-content">
            ${this.createDashboardView()}
          </div>
          
          <div id="analytics-view" class="view-content hidden">
            ${this.createAnalyticsView()}
          </div>
          
          <div id="discover-view" class="view-content hidden">
            ${this.createDiscoverView()}
          </div>
          
          <div id="patterns-view" class="view-content hidden">
            ${this.createPatternsView()}
          </div>
          
          <div id="journey-view" class="view-content hidden">
            ${this.createJourneyView()}
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private createDashboardView(): string {
    return `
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
      
      <div class="dashboard-grid">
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
  }

  private createAnalyticsView(): string {
    return `
      <div class="analytics-header">
        <h1>Advanced Analytics</h1>
        <div class="insight-summary" id="insight-summary">
          <div class="insight-item">
            <span class="insight-number" id="diversity-score">0</span>
            <span class="insight-label">Diversity Score</span>
          </div>
          <div class="insight-item">
            <span class="insight-number" id="current-streak">0</span>
            <span class="insight-label">Day Streak</span>
          </div>
          <div class="insight-item">
            <span class="insight-number" id="similarity-score">0</span>
            <span class="insight-label">Similarity Score</span>
          </div>
        </div>
      </div>
      
      <div class="analytics-grid">
        <div class="heatmap-card">
          <div class="card-header">
            <h3>Listening Heatmap</h3>
            <p>When you listen most</p>
          </div>
          <div class="heatmap-container" id="heatmap-container">
            <div class="heatmap-loading">Generating heatmap...</div>
          </div>
        </div>
        
        <div class="mood-card">
          <div class="card-header">
            <h3>Mood Analysis</h3>
            <p>Your music mood by time of day</p>
          </div>
          <div class="mood-analysis" id="mood-analysis">
            <div class="loading">Analyzing mood patterns...</div>
          </div>
        </div>
        
        <div class="skip-card">
          <div class="card-header">
            <h3>Skip Analysis</h3>
            <p>Songs you skip most often</p>
          </div>
          <div class="skip-list" id="skip-list">
            <div class="loading">Analyzing skip patterns...</div>
          </div>
        </div>
      </div>
    `;
  }

  private createDiscoverView(): string {
    return `
      <div class="discover-header">
        <h1>Music Discovery</h1>
        <div class="discovery-summary" id="discovery-summary">
          <div class="discovery-item">
            <span class="discovery-number" id="new-artists">0</span>
            <span class="discovery-label">New Artists This Month</span>
          </div>
          <div class="discovery-item">
            <span class="discovery-number" id="new-genres">0</span>
            <span class="discovery-label">New Genres</span>
          </div>
          <div class="discovery-item">
            <span class="discovery-trend" id="exploration-trend">consistent</span>
            <span class="discovery-label">Exploration Trend</span>
          </div>
        </div>
      </div>
      
      <div class="discovery-insights">
        <div class="insight-card">
          <h3>🎵 Your Musical Journey</h3>
          <p id="journey-insight">Based on your listening history, you've been exploring new musical territories!</p>
        </div>
        
        <div class="recommendation-card">
          <h3>🔍 Discovery Recommendations</h3>
          <div class="recommendations" id="recommendations">
            <div class="loading">Generating personalized recommendations...</div>
          </div>
        </div>
      </div>
    `;
  }

  private createPatternsView(): string {
    return `
      <div class="patterns-header">
        <h1>Listening Patterns</h1>
      </div>
      
      <div class="patterns-grid">
        <div class="time-patterns-card">
          <div class="card-header">
            <h3>Time-based Patterns</h3>
          </div>
          <div class="time-charts" id="time-charts">
            <div class="chart-section">
              <h4>Hours of Day</h4>
              <div class="hour-chart" id="hour-chart"></div>
            </div>
            <div class="chart-section">
              <h4>Days of Week</h4>
              <div class="day-chart" id="day-chart"></div>
            </div>
          </div>
        </div>
        
        <div class="streak-card">
          <div class="card-header">
            <h3>Listening Streaks</h3>
          </div>
          <div class="streak-info" id="streak-info">
            <div class="streak-stat">
              <span class="streak-number" id="longest-streak">0</span>
              <span class="streak-label">Longest Streak (Days)</span>
            </div>
            <div class="streak-visualization" id="streak-viz">
              <div class="loading">Calculating streaks...</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private createJourneyView(): string {
    return `
      <div class="journey-header">
        <h1>Your Music Journey</h1>
        <p>How your musical taste has evolved over time</p>
      </div>
      
      <div class="journey-timeline" id="journey-timeline">
        <div class="timeline-loading">Building your musical timeline...</div>
      </div>
      
      <div class="journey-insights">
        <div class="evolution-card">
          <h3>📈 Musical Evolution</h3>
          <div class="evolution-content" id="evolution-content">
            <div class="loading">Analyzing your musical evolution...</div>
          </div>
        </div>
      </div>
    `;
  }

  private attachEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLButtonElement;
        const view = target.dataset.view!;
        this.switchView(view);
      });
    });

    // Original controls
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

  private switchView(view: string) {
    // Update navigation buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('selected');
    });
    document.querySelector(`[data-view="${view}"]`)?.classList.add('selected');

    // Hide all views
    document.querySelectorAll('.view-content').forEach(content => {
      content.classList.add('hidden');
    });

    // Show selected view
    document.getElementById(`${view}-view`)?.classList.remove('hidden');
    
    this.currentView = view;
    
    // Load view-specific data
    if (this.currentStats) {
      this.updateViewContent(view);
    }
  }

  private updateViewContent(view: string) {
    if (!this.currentStats) return;

    switch (view) {
      case 'analytics':
        this.updateAnalyticsView();
        break;
      case 'discover':
        this.updateDiscoverView();
        break;
      case 'patterns':
        this.updatePatternsView();
        break;
      case 'journey':
        this.updateJourneyView();
        break;
    }
  }

  private updateAnalyticsView() {
    if (!this.currentStats) return;

    // Update summary stats
    document.getElementById('diversity-score')!.textContent = this.currentStats.discoveryInsights.diversityScore.toString();
    document.getElementById('current-streak')!.textContent = this.currentStats.listeningStreaks.currentStreak.toString();
    document.getElementById('similarity-score')!.textContent = this.currentStats.similarityScore.toString();

    // Create heatmap
    this.renderHeatmap(this.currentStats.listeningHeatmap);
    
    // Update mood analysis
    this.renderMoodAnalysis(this.currentStats.moodAnalysis);
    
    // Update skip analysis
    this.renderSkipAnalysis(this.currentStats.skipAnalysis);
  }

  private updateDiscoverView() {
    if (!this.currentStats) return;

    const insights = this.currentStats.discoveryInsights;
    
    document.getElementById('new-artists')!.textContent = insights.newArtistsThisMonth.toString();
    document.getElementById('new-genres')!.textContent = insights.newGenresThisMonth.toString();
    document.getElementById('exploration-trend')!.textContent = insights.explorationTrend;

    // Update journey insight
    const trendMessages = {
      'exploring': "You're in an exploration phase! You've been discovering lots of new music recently.",
      'consistent': "You have consistent listening habits with a nice balance of old favorites and new discoveries.",
      'narrowing': "You've been focusing on your favorite artists and genres lately."
    };
    
    document.getElementById('journey-insight')!.textContent = trendMessages[insights.explorationTrend];

    // Generate recommendations based on patterns
    this.generateRecommendations();
  }

  private updatePatternsView() {
    if (!this.currentStats) return;

    // Update streak info
    document.getElementById('longest-streak')!.textContent = this.currentStats.listeningStreaks.longestStreak.toString();
    
    // Render time-based charts - Fixed the type errors here
    this.renderTimePatterns();
    
    // Render streak visualization
    this.renderStreakVisualization();
  }

  private updateJourneyView() {
    if (!this.currentStats) return;

    this.renderMusicJourney(this.currentStats.musicJourney.monthlyEvolution);
  }

  private renderHeatmap(heatmapData: ListeningHeatmap[]) {
    const container = document.getElementById('heatmap-container')!;
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    container.innerHTML = `
      <div class="heatmap-legend">
        <span>Less</span>
        <div class="legend-scale">
          <div class="legend-color" style="background-color: #404040"></div>
          <div class="legend-color" style="background-color: #E92B4D33"></div>
          <div class="legend-color" style="background-color: #E92B4D66"></div>
          <div class="legend-color" style="background-color: #E92B4D99"></div>
          <div class="legend-color" style="background-color: #E92B4D"></div>
        </div>
        <span>More</span>
      </div>
      <div class="heatmap-grid">
        <div class="time-labels">
          ${Array.from({length: 24}, (_, i) => `<span class="time-label">${i}</span>`).join('')}
        </div>
        <div class="heatmap-rows">
          ${days.map((day, dayIndex) => `
            <div class="heatmap-row">
              <span class="day-label">${day}</span>
              <div class="day-cells">
                ${Array.from({length: 24}, (_, hour) => {
                  const data = heatmapData.find(d => d.day === dayIndex && d.hour === hour);
                  const intensity = data?.intensity || 0;
                  const opacity = intensity / 100;
                  return `<div class="heatmap-cell" style="background-color: rgba(233, 43, 77, ${opacity})" title="${day} ${hour}:00 - ${intensity}% intensity"></div>`;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  private renderMoodAnalysis(moodData: MoodAnalysis[]) {
    const container = document.getElementById('mood-analysis')!;
    
    container.innerHTML = moodData.map(mood => `
      <div class="mood-item">
        <div class="mood-time">${this.capitalizeFirst(mood.timeOfDay)}</div>
        <div class="mood-indicators">
          <span class="mood-indicator energy-${mood.energyLevel}">
            ${this.getEnergyIcon(mood.energyLevel)} ${this.capitalizeFirst(mood.energyLevel)} Energy
          </span>
          <span class="mood-indicator valence-${mood.valence}">
            ${this.getValenceIcon(mood.valence)} ${this.capitalizeFirst(mood.valence)}
          </span>
          <span class="mood-indicator tempo-${mood.tempo}">
            ${this.getTempoIcon(mood.tempo)} ${this.capitalizeFirst(mood.tempo)} Tempo
          </span>
        </div>
      </div>
    `).join('');
  }

  private renderSkipAnalysis(skipData: SkipAnalysis[]) {
    const container = document.getElementById('skip-list')!;
    
    if (skipData.length === 0) {
      container.innerHTML = '<div class="no-data">Not enough skip data yet. Keep listening!</div>';
      return;
    }

    container.innerHTML = skipData.slice(0, 10).map((skip, index) => {
      const track = this.tracks.find(t => t.id === skip.trackId);
      if (!track) return '';
      
      return `
        <div class="skip-item">
          <span class="skip-position">${index + 1}.</span>
          <div class="skip-info">
            <div class="skip-track">${track.title}</div>
            <div class="skip-artist">${track.artist}</div>
          </div>
          <div class="skip-stats">
            <span class="skip-rate">${Math.round(skip.skipRate)}%</span>
            <span class="skip-count">${skip.totalSkips}/${skip.totalPlays}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  private renderTimePatterns() {
    // Fixed: Added proper type annotations for the parameters
    const patterns = this.currentStats?.listeningPatterns;
    if (!patterns) return;

    // Render hour chart
    const hourChart = document.getElementById('hour-chart')!;
    const maxHour = Math.max(...patterns.byHour);
    
    hourChart.innerHTML = patterns.byHour.map((minutes: number, hour: number) => {
      const height = maxHour > 0 ? (minutes / maxHour) * 100 : 0;
      return `
        <div class="time-bar">
          <div class="bar" style="height: ${height}%"></div>
          <span class="bar-label">${hour}</span>
        </div>
      `;
    }).join('');

    // Render day chart
    const dayChart = document.getElementById('day-chart')!;
    const maxDay = Math.max(...patterns.byDayOfWeek);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    dayChart.innerHTML = patterns.byDayOfWeek.map((minutes: number, day: number) => {
      const height = maxDay > 0 ? (minutes / maxDay) * 100 : 0;
      return `
        <div class="time-bar">
          <div class="bar" style="height: ${height}%"></div>
          <span class="bar-label">${dayNames[day]}</span>
        </div>
      `;
    }).join('');
  }

  private renderStreakVisualization() {
    const streakViz = document.getElementById('streak-viz')!;
    const streak = this.currentStats?.listeningStreaks;
    
    if (!streak) return;

    // Simple streak visualization
    const maxDays = 30;
    const today = new Date();
    
    streakViz.innerHTML = `
      <div class="streak-calendar">
        ${Array.from({length: maxDays}, (_, i) => {
          const day = new Date(today.getTime() - (i * 24 * 60 * 60 * 1000));
          const isStreakDay = i < streak.currentStreak;
          return `
            <div class="streak-day ${isStreakDay ? 'active' : ''}" title="${day.toDateString()}">
              <div class="day-dot"></div>
            </div>
          `;
        }).reverse().join('')}
      </div>
      <div class="streak-text">
        Current streak: ${streak.currentStreak} days | Longest streak: ${streak.longestStreak} days
      </div>
    `;
  }

  private renderMusicJourney(monthlyData: any[]) {
    const container = document.getElementById('journey-timeline')!;
    
    if (monthlyData.length === 0) {
      container.innerHTML = '<div class="no-data">Not enough listening history yet. Keep building your musical journey!</div>';
      return;
    }

    container.innerHTML = `
      <div class="timeline">
        ${monthlyData.map(month => `
          <div class="timeline-item">
            <div class="timeline-marker"></div>
            <div class="timeline-content">
              <div class="timeline-date">${this.formatMonth(month.month)}</div>
              <div class="timeline-stats">
                <div class="timeline-stat">
                  <span class="stat-value">${month.minutesListened}</span>
                  <span class="stat-label">minutes</span>
                </div>
                <div class="timeline-stat">
                  <span class="stat-value">${month.newArtists}</span>
                  <span class="stat-label">artists</span>
                </div>
              </div>
              <div class="timeline-genre">Top genre: ${month.topGenre}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Update evolution content
    const evolutionContent = document.getElementById('evolution-content')!;
    const totalMonths = monthlyData.length;
    const totalMinutes = monthlyData.reduce((sum, m) => sum + m.minutesListened, 0);
    const totalArtists = new Set(monthlyData.map(m => m.topGenre)).size;
    
    evolutionContent.innerHTML = `
      <div class="evolution-stats">
        <div class="evolution-item">
          <span class="evolution-number">${totalMonths}</span>
          <span class="evolution-label">Months of Data</span>
        </div>
        <div class="evolution-item">
          <span class="evolution-number">${Math.round(totalMinutes / 60)}</span>
          <span class="evolution-label">Hours Listened</span>
        </div>
        <div class="evolution-item">
          <span class="evolution-number">${totalArtists}</span>
          <span class="evolution-label">Different Top Genres</span>
        </div>
      </div>
      <div class="evolution-insight">
        Your musical journey shows ${totalMonths > 6 ? 'rich' : 'developing'} listening patterns across ${totalArtists} different primary genres.
      </div>
    `;
  }

  private generateRecommendations() {
    const container = document.getElementById('recommendations')!;
    
    if (!this.currentStats) {
      container.innerHTML = '<div class="no-data">Generate some listening data first!</div>';
      return;
    }

    const insights = this.currentStats.discoveryInsights;
    const recommendations = [];

    if (insights.explorationTrend === 'narrowing') {
      recommendations.push("🎭 Try exploring artists similar to your top genres");
      recommendations.push("🌍 Discover international music in your favorite styles");
    } else if (insights.explorationTrend === 'exploring') {
      recommendations.push("📚 Create playlists to organize your new discoveries");
      recommendations.push("🎯 Focus on deep-diving into your new favorite artists");
    } else {
      recommendations.push("🎲 Try the 'random discovery' approach - pick a genre you rarely listen to");
      recommendations.push("⏰ Experiment with different music for different times of day");
    }

    if (insights.diversityScore < 30) {
      recommendations.push("🌈 Challenge yourself to try 3 new genres this month");
    } else if (insights.diversityScore > 70) {
      recommendations.push("🎯 Consider focusing on a few artists for deeper appreciation");
    }

    container.innerHTML = recommendations.map(rec => `
      <div class="recommendation-item">${rec}</div>
    `).join('');
  }

  // Helper methods
  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  private getEnergyIcon(energy: string): string {
    switch (energy) {
      case 'high': return '⚡';
      case 'low': return '🌙';
      default: return '🎵';
    }
  }

  private getValenceIcon(valence: string): string {
    switch (valence) {
      case 'positive': return '😊';
      case 'negative': return '😔';
      default: return '😐';
    }
  }

  private getTempoIcon(tempo: string): string {
    switch (tempo) {
      case 'fast': return '🏃';
      case 'slow': return '🚶';
      default: return '🚴';
    }
  }

  private formatMonth(monthStr: string): string {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
  }

  // Original methods (keeping them the same)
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
      this.updateViewContent(this.currentView);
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

    // Update main dashboard (only if we're on dashboard view)
    if (this.currentView === 'dashboard') {
      document.getElementById('total-minutes')!.textContent = this.currentStats.totalMinutes.toString();
      document.getElementById('top-artist')!.textContent = this.currentStats.topArtist.name;
      document.getElementById('top-album')!.innerHTML = 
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