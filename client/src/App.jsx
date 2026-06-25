import React, { useState, useEffect, useRef } from 'react';
import { Music, ListMusic, FileText, Settings as SettingsIcon, Play, Pause, Sparkles } from 'lucide-react';
import Library from './components/Library';
import Player from './components/Player';
import Lyrics from './components/Lyrics';
import Queue from './components/Queue';
import Settings from './components/Settings';
import AlbumView from './components/AlbumView';

export default function App() {
  // Navigation & Browsing State
  const [activeTab, setActiveTab] = useState('library');
  const [activeAlbumId, setActiveAlbumId] = useState(null);
  const [isScreensaver, setIsScreensaver] = useState(false);

  // Player State
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  // Queue State
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);

  // Library & Download State
  const [songs, setSongs] = useState([]);
  const [activeDownloads, setActiveDownloads] = useState([]);
  const [settings, setSettings] = useState({
    themeMode: 'dark',
    playerSkin: 'normal',
    accentColor: 'blue',
    audioFormat: 'mp3',
    audioQuality: '320k',
    downloadsDir: ''
  });

  // Audio HTML Element Ref
  const audioRef = useRef(null);

  // Fetch settings and library on mount
  useEffect(() => {
    fetchSettings();
    fetchLibrary();
  }, []);

  // Sync settings theme to HTML body element
  useEffect(() => {
    const root = document.documentElement;
    
    root.classList.remove('theme-dark', 'theme-light');
    root.classList.add(`theme-${settings.themeMode}`);

    root.classList.remove('accent-blue', 'accent-pink', 'accent-green', 'accent-orange');
    root.classList.add(`accent-${settings.accentColor}`);
  }, [settings.themeMode, settings.accentColor]);

  // Audio Event Listeners Setup
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleDurationChange = () => {
      setDuration(audio.duration || 0);
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleEnded = () => {
      handleTrackEnded();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [queue, queueIndex, isRepeat, isShuffle]);

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err.message);
    }
  };

  const fetchLibrary = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/songs');
      if (res.ok) {
        const data = await res.json();
        setSongs(data);
      }
    } catch (err) {
      console.error('Failed to fetch library:', err.message);
    }
  };

  // Plays a specific song instantly, replacing the queue
  const playSong = (song) => {
    if (!audioRef.current) return;
    
    const idx = queue.findIndex(q => q.id === song.id);
    if (idx !== -1) {
      setQueueIndex(idx);
    } else {
      setQueue([song]);
      setQueueIndex(0);
    }

    setCurrentSong(song);
    audioRef.current.src = `http://localhost:5000/api/songs/${encodeURIComponent(song.filename)}`;
    audioRef.current.play().catch(err => console.error('Playback failed:', err.message));
    setIsPlaying(true);
    setActiveTab('player'); // Navigate to full player
  };

  // Appends a song to the queue
  const enqueueSong = (song) => {
    setQueue(prev => {
      if (prev.some(item => item.id === song.id)) return prev;
      return [...prev, song];
    });
  };

  // Play/Pause toggle
  const handlePlayPause = () => {
    if (!audioRef.current || !currentSong) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => console.error(err.message));
    }
  };

  // Skip to next track
  const handleSkipNext = () => {
    if (queue.length === 0) return;

    let nextIdx = queueIndex;
    if (isShuffle) {
      nextIdx = Math.floor(Math.random() * queue.length);
    } else {
      nextIdx = queueIndex + 1;
      if (nextIdx >= queue.length) {
        nextIdx = isRepeat ? 0 : -1;
      }
    }

    if (nextIdx !== -1) {
      playTrackAtIndex(nextIdx);
    } else {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
    }
  };

  // Skip to previous track
  const handleSkipPrev = () => {
    if (queue.length === 0) return;

    let prevIdx = queueIndex;
    if (currentTime > 3) {
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }

    if (isShuffle) {
      prevIdx = Math.floor(Math.random() * queue.length);
    } else {
      prevIdx = queueIndex - 1;
      if (prevIdx < 0) {
        prevIdx = isRepeat ? queue.length - 1 : 0;
      }
    }

    playTrackAtIndex(prevIdx);
  };

  // Play track at specific index in the queue
  const playTrackAtIndex = (index) => {
    if (index < 0 || index >= queue.length || !audioRef.current) return;

    const song = queue[index];
    setQueueIndex(index);
    setCurrentSong(song);
    audioRef.current.src = `http://localhost:5000/api/songs/${encodeURIComponent(song.filename)}`;
    audioRef.current.play().catch(err => console.error(err.message));
    setIsPlaying(true);
  };

  const handleTrackEnded = () => {
    if (isRepeat === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(err => console.error(err.message));
      }
    } else {
      handleSkipNext();
    }
  };

  const handleSeek = (time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (val) => {
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
      audioRef.current.muted = val === 0 || isMuted;
    }
  };

  const handleToggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (audioRef.current) {
      audioRef.current.muted = nextMute;
    }
  };

  const handleToggleShuffle = () => {
    setIsShuffle(!isShuffle);
  };

  const handleToggleRepeat = () => {
    if (!isRepeat) {
      setIsRepeat('all');
    } else if (isRepeat === 'all') {
      setIsRepeat('one');
    } else {
      setIsRepeat(false);
    }
  };

  // Triggered when a download is initiated
  const handleDownloadStart = (downloadInfo) => {
    const downloadId = downloadInfo.downloadId;

    setActiveDownloads(prev => [...prev, {
      id: downloadId,
      title: downloadInfo.title,
      artist: downloadInfo.artist,
      thumbnail: downloadInfo.thumbnail,
      percent: 0,
      status: 'Queueing...',
      autoQueue: downloadInfo.autoQueue || false
    }]);

    const eventSource = new EventSource(`http://localhost:5000/api/download/progress/${downloadId}`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.error) {
        console.error('Download error event:', data.error);
        updateDownloadProgress(downloadId, { error: data.error, status: 'Error' });
        eventSource.close();
        return;
      }

      updateDownloadProgress(downloadId, {
        percent: data.percent,
        status: data.status,
        complete: data.complete
      });

      if (data.complete) {
        eventSource.close();
        
        setTimeout(() => {
          setActiveDownloads(prev => prev.filter(d => d.id !== downloadId));
        }, 3000);

        // Sync local library
        fetchLibrary().then(() => {
          if (downloadInfo.autoQueue) {
            fetch('http://localhost:5000/api/songs')
              .then(res => res.json())
              .then(refreshedSongs => {
                const newSong = refreshedSongs.find(s => s.title === downloadInfo.title);
                if (newSong) {
                  enqueueSong(newSong);
                }
              });
          }
        });
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE Connection failed:', err);
      eventSource.close();
    };
  };

  const updateDownloadProgress = (id, updates) => {
    setActiveDownloads(prev => prev.map(dl => {
      if (dl.id === id) {
        return { ...dl, ...updates };
      }
      return dl;
    }));
  };

  const handlePlayFromQueue = (idx) => {
    playTrackAtIndex(idx);
    setActiveTab('player');
  };

  const handleRemoveFromQueue = (idx) => {
    setQueue(prev => {
      const copy = [...prev];
      copy.splice(idx, 1);
      
      if (idx === queueIndex) {
        setTimeout(() => {
          if (copy.length > 0) {
            playTrackAtIndex(Math.min(idx, copy.length - 1));
          } else {
            setCurrentSong(null);
            setIsPlaying(false);
            setQueueIndex(-1);
          }
        }, 0);
      } else if (idx < queueIndex) {
        setQueueIndex(queueIndex - 1);
      }

      return copy;
    });
  };

  const handleClearQueue = () => {
    setQueue([]);
    setQueueIndex(-1);
    setCurrentSong(null);
    setIsPlaying(false);
    if (audioRef.current) audioRef.current.pause();
  };

  const handleNavigateToQueue = () => {
    setActiveTab('queue');
  };

  // Nav menu items
  const menuItems = [
    { id: 'library', label: 'Library', icon: <Music size={18} /> },
    { id: 'player', label: 'Now Playing', icon: <Play size={18} /> },
    { id: 'lyrics', label: 'Lyrics', icon: <FileText size={18} /> },
    { id: 'queue', label: 'Queue', icon: <ListMusic size={18} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={18} /> }
  ];

  return (
    <div className="app-container">
      {/* HTML5 Audio Element */}
      <audio ref={audioRef} crossOrigin="anonymous" />

      {/* Left Sidebar - Hidden completely when Screensaver is active */}
      {!isScreensaver && (
        <aside className="sidebar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: 36, height: 36, borderRadius: '8px', backgroundColor: 'var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: 'var(--shadow-glow)' }}>
              <Sparkles size={20} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '18px', letterSpacing: '0.5px' }}>Antigravity</span>
          </div>

          {/* Sidebar Navigation */}
          <nav className="nav-menu">
            {menuItems.map(item => (
              <div
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  // Reset album browsing when leaving the library tab
                  if (item.id !== 'library') {
                    setActiveAlbumId(null);
                  }
                }}
              >
                {item.icon}
                {item.label}
              </div>
            ))}
          </nav>

          {/* Sidebar Mini Controller */}
          {currentSong && (
            <div 
              onClick={() => setActiveTab('player')}
              className="glass-panel"
              style={{ 
                marginTop: 'auto', 
                padding: '12px', 
                borderRadius: '16px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              <img 
                src={currentSong.thumbnail} 
                alt="" 
                style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} 
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentSong.title}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentSong.artist}
                </div>
              </div>
              <button 
                className="btn-play-pause" 
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayPause();
                }}
                style={{ width: 32, height: 32, boxShadow: 'none' }}
              >
                {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" style={{ marginLeft: 1 }} />}
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Main Panel Viewport */}
      <main className="main-content" style={{ width: isScreensaver ? '100vw' : 'auto' }}>
        {activeTab === 'library' && (
          activeAlbumId ? (
            /* Album details sub-view */
            <AlbumView
              albumId={activeAlbumId}
              onBack={() => setActiveAlbumId(null)}
              onPlaySong={playSong}
              onEnqueueSong={enqueueSong}
              songs={songs}
              activeDownloads={activeDownloads}
              onDownloadStart={handleDownloadStart}
              currentSong={currentSong}
              isPlaying={isPlaying}
            />
          ) : (
            /* General search / files list */
            <Library
              songs={songs}
              onPlaySong={playSong}
              onEnqueueSong={enqueueSong}
              currentSong={currentSong}
              isPlaying={isPlaying}
              activeDownloads={activeDownloads}
              onDownloadStart={handleDownloadStart}
              onSelectAlbum={(albumId) => setActiveAlbumId(albumId)}
            />
          )
        )}

        {activeTab === 'player' && (
          <Player
            currentSong={currentSong}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            isShuffle={isShuffle}
            isRepeat={isRepeat === 'all'}
            audioRef={audioRef}
            settings={settings}
            isScreensaver={isScreensaver} // Pass Screensaver state down
            onToggleScreensaver={() => setIsScreensaver(!isScreensaver)} // Pass toggle handler down
            onPlayPause={handlePlayPause}
            onSkipNext={handleSkipNext}
            onSkipPrev={handleSkipPrev}
            onSeek={handleSeek}
            onVolumeChange={handleVolumeChange}
            onToggleMute={handleToggleMute}
            onToggleShuffle={handleToggleShuffle}
            onToggleRepeat={handleToggleRepeat}
            onNavigateToQueue={handleNavigateToQueue}
          />
        )}

        {activeTab === 'lyrics' && (
          <Lyrics currentSong={currentSong} />
        )}

        {activeTab === 'queue' && (
          <Queue
            queue={queue}
            currentSong={currentSong}
            onPlayFromQueue={handlePlayFromQueue}
            onRemoveFromQueue={handleRemoveFromQueue}
            onClearQueue={handleClearQueue}
            onDownloadStart={handleDownloadStart}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            settings={settings}
            onSettingsChange={(newSettings) => setSettings(newSettings)}
          />
        )}
      </main>
    </div>
  );
}
