const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const open = require('open');

const { setup } = require('./setup-binary');
const { downloadAudio, DOWNLOADS_DEFAULT_DIR } = require('./downloader');
const { scrapeLyrics } = require('./lyrics');
const { searchMusics, searchAlbums, listMusicsFromAlbum } = require('node-youtube-music');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Path to settings file
const SETTINGS_FILE = path.join(__dirname, 'settings.json');

// Default Settings
const DEFAULT_SETTINGS = {
  themeMode: 'dark',
  playerSkin: 'normal',
  accentColor: 'blue',
  audioFormat: 'mp3',
  audioQuality: '320k',
  downloadsDir: DOWNLOADS_DEFAULT_DIR
};

// Load settings
function loadSettings() {
  if (fs.existsSync(SETTINGS_FILE)) {
    try {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch (err) {
      console.error('Error reading settings file, using defaults:', err);
      return DEFAULT_SETTINGS;
    }
  }
  return DEFAULT_SETTINGS;
}

// Save settings
function saveSettings(settings) {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing settings file:', err);
  }
}

let currentSettings = loadSettings();

// In-memory store for active downloads and progress
const activeDownloads = new Map();

// Serve static client build in production
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
}

/**
 * Recursively scans a directory for all .metadata.json files,
 * verifies the matching audio file exists, and returns the list of song metadata.
 */
function scanMetadataFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  
  try {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        scanMetadataFiles(filePath, fileList);
      } else if (file.endsWith('.metadata.json')) {
        try {
          const metadata = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          // The metadata.filename is saved as relative path, e.g. "AlbumName/Song.mp3"
          // We check if the audio file exists
          const audioPath = path.join(currentSettings.downloadsDir, metadata.filename);
          if (fs.existsSync(audioPath)) {
            fileList.push(metadata);
          } else {
            // Cleanup orphaned metadata file
            fs.unlinkSync(filePath);
          }
        } catch (e) {
          console.error(`Error reading metadata file ${file}:`, e.message);
        }
      }
    });
  } catch (err) {
    console.error('Error scanning directory:', err.message);
  }
  return fileList;
}

// API: Get current settings
app.get('/api/settings', (req, res) => {
  res.json(currentSettings);
});

// API: Save settings
app.post('/api/settings', (req, res) => {
  const newSettings = { ...currentSettings, ...req.body };
  
  if (newSettings.downloadsDir && newSettings.downloadsDir !== currentSettings.downloadsDir) {
    if (!fs.existsSync(newSettings.downloadsDir)) {
      try {
        fs.mkdirSync(newSettings.downloadsDir, { recursive: true });
      } catch (err) {
        return res.status(400).json({ error: `Invalid download directory: ${err.message}` });
      }
    }
  }

  currentSettings = newSettings;
  saveSettings(currentSettings);
  res.json(currentSettings);
});

// API: List all downloaded songs (scanned recursively from subfolders)
app.get('/api/songs', (req, res) => {
  try {
    const dir = currentSettings.downloadsDir || DOWNLOADS_DEFAULT_DIR;
    if (!fs.existsSync(dir)) {
      return res.json([]);
    }

    const songs = scanMetadataFiles(dir);
    
    // Sort by download date (newest first)
    songs.sort((a, b) => new Date(b.downloadedAt || 0) - new Date(a.downloadedAt || 0));
    res.json(songs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: Serve audio file (supports nested paths inside downloadsDir)
app.get('/api/songs/:album/:filename', (req, res) => {
  const dir = currentSettings.downloadsDir || DOWNLOADS_DEFAULT_DIR;
  const filePath = path.join(dir, req.params.album, req.params.filename);

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'Audio file not found' });
  }
});

// Fallback for single songs without album folders
app.get('/api/songs/:filename', (req, res) => {
  const dir = currentSettings.downloadsDir || DOWNLOADS_DEFAULT_DIR;
  const filePath = path.join(dir, req.params.filename);

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'Audio file not found' });
  }
});

// API: Search YouTube Music (Structured results: Songs and Albums)
app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: 'Search query parameter (q) is required' });
  }

  try {
    console.log(`[server] Searching YouTube Music for: "${query}"`);
    
    // Search songs and albums in parallel
    const [songs, albums] = await Promise.all([
      searchMusics(query).catch(e => { console.error('Song search failed:', e); return []; }),
      searchAlbums(query).catch(e => { console.error('Album search failed:', e); return []; })
    ]);

    // Format songs with featured artists (e.g. Artist ft. Featured)
    const formattedSongs = songs.map(song => {
      const artistsList = song.artists || [];
      const mainArtist = artistsList.length > 0 ? artistsList[0].name : 'Unknown Artist';
      
      let formattedArtist = mainArtist;
      if (artistsList.length > 1) {
        const featArtists = artistsList.slice(1).map(a => a.name).join(' & ');
        formattedArtist += ` ft. ${featArtists}`;
      }

      return {
        id: song.youtubeId,
        title: song.title,
        artist: formattedArtist,
        mainArtist,
        album: song.album ? song.album.name : 'Single',
        albumId: song.album ? song.album.albumId : '',
        duration: song.duration ? (song.duration.value || 0) : 0,
        thumbnail: song.thumbnailUrl || '',
        youtubeUrl: `https://www.youtube.com/watch?v=${song.youtubeId}`
      };
    });

    const formattedAlbums = albums.map(album => ({
      id: album.albumId,
      title: album.title,
      artist: album.artist || 'Unknown Artist',
      thumbnail: album.thumbnailUrl || '',
      type: album.type || 'Album'
    }));

    res.json({
      songs: formattedSongs,
      albums: formattedAlbums
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: Get Album Tracklist & Sync with local files
app.get('/api/albums/:albumId', async (req, res) => {
  const albumId = req.params.albumId;
  if (!albumId) {
    return res.status(400).json({ error: 'Album ID is required' });
  }

  try {
    console.log(`[server] Fetching album tracks for ID: "${albumId}"`);
    const albumTracks = await listMusicsFromAlbum(albumId);

    // Get all local files to check if they are already downloaded
    const dir = currentSettings.downloadsDir || DOWNLOADS_DEFAULT_DIR;
    const localSongs = scanMetadataFiles(dir);
    const localMap = new Map(localSongs.map(s => [s.id, s]));

    const formattedTracks = albumTracks.map((track, idx) => {
      const artistsList = track.artists || [];
      const mainArtist = artistsList.length > 0 ? artistsList[0].name : 'Unknown Artist';
      
      let formattedArtist = mainArtist;
      if (artistsList.length > 1) {
        const featArtists = artistsList.slice(1).map(a => a.name).join(' & ');
        formattedArtist += ` ft. ${featArtists}`;
      }

      const youtubeId = track.youtubeId;
      const isLocal = localMap.has(youtubeId);
      const localSong = localMap.get(youtubeId);

      return {
        id: youtubeId,
        trackNumber: idx + 1,
        title: track.title,
        artist: formattedArtist,
        mainArtist,
        album: track.album || 'Unknown Album',
        albumId: albumId,
        duration: track.duration ? (track.duration.value || 0) : 0,
        thumbnail: track.thumbnailUrl || '',
        youtubeUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
        isLocal,
        filename: isLocal ? localSong.filename : null
      };
    });

    res.json(formattedTracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: Get Lyrics
app.get('/api/lyrics', async (req, res) => {
  const { title, artist } = req.query;
  if (!title || !artist) {
    return res.status(400).json({ error: 'Title and artist are required' });
  }

  try {
    const lyricsData = await scrapeLyrics(artist, title);
    res.json(lyricsData);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

// API: Start download (With explicit clean metadata fields passed from Search)
app.post('/api/download', async (req, res) => {
  const { url, title, artist, album, albumId } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'YouTube URL is required' });
  }

  try {
    const downloadId = Date.now().toString();

    // Use passed metadata if available, otherwise fetch in background
    const finalTitle = title || 'Loading...';
    const finalArtist = artist || 'Loading...';
    const finalAlbum = album || 'Single';
    const finalThumbnail = req.body.thumbnail || '';

    // Initialize progress state
    activeDownloads.set(downloadId, {
      id: downloadId,
      title: finalTitle,
      artist: finalArtist,
      thumbnail: finalThumbnail,
      percent: 0,
      status: 'Queueing...',
      complete: false,
      error: null
    });

    // Start downloading in background
    const format = currentSettings.audioFormat;
    const quality = currentSettings.audioQuality;
    const downloadsDir = currentSettings.downloadsDir;

    downloadAudio(
      url, 
      { format, quality, downloadsDir, title: finalTitle, artist: finalArtist, album: finalAlbum, albumId }, 
      (percent, status) => {
        const download = activeDownloads.get(downloadId);
        if (download) {
          download.percent = percent;
          download.status = status;
          if (percent === 100) {
            download.complete = true;
          }
        }
      }
    ).catch(err => {
      const download = activeDownloads.get(downloadId);
      if (download) {
        download.error = err.message;
        download.status = 'Error';
      }
      console.error(`[index] Download ${downloadId} failed:`, err.message);
    });

    // Respond immediately with download ID
    res.json({
      downloadId,
      title: finalTitle,
      artist: finalArtist,
      thumbnail: finalThumbnail
    });
  } catch (error) {
    console.error('[index] Failed to initiate download:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// API: SSE Endpoint for download progress
app.get('/api/download/progress/:downloadId', (req, res) => {
  const downloadId = req.params.downloadId;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  const sendProgress = () => {
    const download = activeDownloads.get(downloadId);
    if (!download) {
      res.write(`data: ${JSON.stringify({ error: 'Download not found' })}\n\n`);
      clearInterval(intervalId);
      res.end();
      return;
    }

    res.write(`data: ${JSON.stringify(download)}\n\n`);

    if (download.complete || download.error) {
      clearInterval(intervalId);
      res.end();
      setTimeout(() => {
        activeDownloads.delete(downloadId);
      }, 60000);
    }
  };

  sendProgress();
  const intervalId = setInterval(sendProgress, 500);

  req.on('close', () => {
    clearInterval(intervalId);
  });
});

// Fallback to serving frontend index.html in production
if (fs.existsSync(clientBuildPath)) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Start Server
async function startServer() {
  console.log('[server] Initializing environment...');
  await setup();

  app.listen(PORT, () => {
    console.log(`[server] Server running at http://localhost:${PORT}`);
    if (fs.existsSync(clientBuildPath) && process.env.NODE_ENV !== 'development') {
      open(`http://localhost:${PORT}`);
    }
  });
}

startServer();
