import React from 'react';
import { Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Volume2, VolumeX, ListMusic } from 'lucide-react';

export default function NormalPlayer({
  currentSong,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffle,
  isRepeat,
  onPlayPause,
  onSkipNext,
  onSkipPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onToggleRepeat,
  onNavigateToQueue
}) {
  
  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleProgressBarClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    onSeek(percentage * duration);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="normal-player">
      {/* Album Art Card */}
      <div className="album-art-container glass-panel">
        <img 
          src={currentSong?.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
          className="album-art" 
          alt="Album Art" 
        />
      </div>

      {/* Song Information */}
      <div className="song-info">
        <h1 className="song-title">{currentSong?.title || 'No Track Selected'}</h1>
        <p className="song-artist">{currentSong?.artist || 'Unknown Artist'}</p>
      </div>

      {/* Playback Controls Panel */}
      <div className="controls-container">
        {/* Progress Bar */}
        <div className="progress-bar-wrapper">
          <div className="progress-bar-bg" onClick={handleProgressBarClick}>
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
            <div className="progress-handle" style={{ left: `${progressPercent}%` }} />
          </div>
          <div className="progress-time-info">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="playback-buttons">
          <button 
            className="btn-control-secondary" 
            onClick={onToggleShuffle}
            style={{ color: isShuffle ? 'var(--accent-color)' : 'var(--text-secondary)' }}
            title="Shuffle"
          >
            <Shuffle size={20} />
          </button>

          <button 
            className="btn-control-secondary" 
            onClick={onSkipPrev}
            title="Previous Track"
          >
            <SkipBack size={24} />
          </button>

          <button 
            className="btn-play-pause" 
            onClick={onPlayPause}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" style={{ marginLeft: 4 }} />}
          </button>

          <button 
            className="btn-control-secondary" 
            onClick={onSkipNext}
            title="Next Track"
          >
            <SkipForward size={24} />
          </button>

          <button 
            className="btn-control-secondary" 
            onClick={onToggleRepeat}
            style={{ color: isRepeat ? 'var(--accent-color)' : 'var(--text-secondary)' }}
            title="Repeat"
          >
            <Repeat size={20} />
          </button>
        </div>

        {/* Volume & Utility Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', padding: '0 10px' }}>
          {/* Volume Slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '150px' }}>
            <button className="btn-control-secondary" onClick={onToggleMute} style={{ padding: 0 }}>
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              style={{
                width: '100%',
                height: '4px',
                accentColor: 'var(--accent-color)',
                cursor: 'pointer'
              }}
            />
          </div>

          {/* Queue Shortcut */}
          <button 
            className="btn btn-secondary" 
            onClick={onNavigateToQueue}
            style={{ padding: '6px 12px', borderRadius: '10px', fontSize: '12px' }}
          >
            <ListMusic size={14} /> Queue
          </button>
        </div>
      </div>
    </div>
  );
}
