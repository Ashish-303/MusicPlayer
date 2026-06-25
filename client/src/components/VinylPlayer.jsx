import React, { useEffect, useState, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, ListMusic, Maximize2, Minimize2 } from 'lucide-react';

export default function VinylPlayer({
  currentSong,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  audioRef,
  isScreensaver,
  onToggleScreensaver,
  onPlayPause,
  onSkipNext,
  onSkipPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onNavigateToQueue
}) {
  const [vuHeights, setVuHeights] = useState(new Array(18).fill(5));
  const [clockTime, setClockTime] = useState('');
  const [showControls, setShowControls] = useState(true);
  
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const animationFrameRef = useRef(null);
  const audioContextRef = useRef(null);
  const mouseTimeoutRef = useRef(null);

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

  // Clock updater for Screensaver Mode
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // Handle 0 as 12
      setClockTime(`${hours}:${minutes}:${seconds} ${ampm}`);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Autohide controls logic in Screensaver Mode
  useEffect(() => {
    if (!isScreensaver) {
      setShowControls(true);
      if (mouseTimeoutRef.current) clearTimeout(mouseTimeoutRef.current);
      return;
    }

    const handleMouseMove = () => {
      setShowControls(true);
      if (mouseTimeoutRef.current) clearTimeout(mouseTimeoutRef.current);
      
      mouseTimeoutRef.current = setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 3000);
    };

    document.addEventListener('mousemove', handleMouseMove);
    handleMouseMove(); // Initial call to set timeout

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      if (mouseTimeoutRef.current) clearTimeout(mouseTimeoutRef.current);
    };
  }, [isScreensaver, isPlaying]);

  // Web Audio API & VU Meter connection
  useEffect(() => {
    if (!audioRef.current) return;

    if (isPlaying && !audioContextRef.current) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        
        const source = ctx.createMediaElementSource(audioRef.current);
        source.connect(analyser);
        analyser.connect(ctx.destination);

        audioContextRef.current = ctx;
        analyserRef.current = analyser;
        
        const bufferLength = analyser.frequencyBinCount;
        dataArrayRef.current = new Uint8Array(bufferLength);
      } catch (err) {
        console.warn('[VinylPlayer] Web Audio API fallback to simulation:', err.message);
      }
    }

    if (isPlaying && audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, [isPlaying, audioRef]);

  // VU Meter Loop
  useEffect(() => {
    const updateVu = () => {
      if (!isPlaying) {
        setVuHeights(prev => prev.map(h => Math.max(5, h - 3)));
        animationFrameRef.current = requestAnimationFrame(updateVu);
        return;
      }

      if (analyserRef.current && dataArrayRef.current) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const data = dataArrayRef.current;
        const newHeights = [];
        for (let i = 0; i < 18; i++) {
          const binIndex = Math.min(Math.floor(i * 1.3), data.length - 1);
          const val = data[binIndex] || 0;
          const scale = isMuted ? 0 : volume;
          let percent = (val / 255) * 100 * scale;
          percent = Math.max(5, percent + (Math.random() * 5));
          newHeights.push(Math.min(100, percent));
        }
        setVuHeights(newHeights);
      } else {
        const newHeights = [];
        const time = Date.now() * 0.005;
        for (let i = 0; i < 18; i++) {
          const speed = i < 6 ? 1.4 : i < 12 ? 2.3 : 3.4;
          const phase = i * 0.4;
          let noise = Math.sin(time * speed + phase) * 35 + Math.cos(time * (speed * 1.4) - phase) * 15;
          const baseHeight = i < 6 ? 55 : i < 12 ? 40 : 30;
          let height = (baseHeight + noise) * (isMuted ? 0 : volume);
          newHeights.push(Math.max(5, Math.min(98, height)));
        }
        setVuHeights(newHeights);
      }
      animationFrameRef.current = requestAnimationFrame(updateVu);
    };

    animationFrameRef.current = requestAnimationFrame(updateVu);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [isPlaying, volume, isMuted]);


  return (
    <div className={`vinyl-player-page ${isScreensaver ? 'screensaver-active' : ''}`}>
      {/* Ambient shifting background (Blurred Album Art) */}
      <div 
        className="ambient-blur-bg" 
        style={{ 
          backgroundImage: `url(${currentSong?.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'})` 
        }} 
      />

      {/* Screen Saver Clock Overlay */}
      {isScreensaver && (
        <div className={`screensaver-clock-overlay ${showControls ? '' : 'autohide'}`}>
          <div className="screensaver-time">{clockTime}</div>
          <div className="screensaver-song-details">
            <h2 className="screensaver-title">{currentSong?.title || 'No Track Playing'}</h2>
            <p className="screensaver-artist">{currentSong?.artist || 'Unknown Artist'}</p>
            <p className="screensaver-album">{currentSong?.album || 'Single'}</p>
          </div>
        </div>
      )}

      {/* Turntable Assembly */}
      <div className={`turntable-assembly ${showControls ? '' : 'autohide-center'}`}>
        <div className="turntable-chassis">
          {/* Wood Grain Veneer Details */}
          <div className="turntable-wood-grain"></div>
          
          {/* Platter and Spinning Vinyl Record */}
          <div className="turntable-platter">
            <div className={`vinyl-record ${isPlaying ? 'vinyl-spinning' : ''}`}>
              {/* Vinyl Groove Lines (conic-gradient) */}
              <div className="vinyl-grooves"></div>
              
              {/* Center Record Label (Album Artwork) */}
              <div className="vinyl-center-label">
                <img 
                  src={currentSong?.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
                  alt="" 
                  className="vinyl-album-art" 
                />
                <div className="vinyl-center-spindle"></div>
              </div>
            </div>
          </div>

          {/* Tonearm and Stylus assembly */}
          <div className={`tonearm-assembly ${isPlaying ? 'tonearm-playing' : ''}`}>
            {/* Pivot Base */}
            <div className="tonearm-pivot"></div>
            {/* Main Arm Shaft */}
            <div className="tonearm-shaft"></div>
            {/* Headshell and Needle Cartridge */}
            <div className="tonearm-headshell">
              <div className="tonearm-needle"></div>
            </div>
          </div>

          {/* Turntable Hardware Details */}
          <div className="turntable-brand">ANTIGRAVITY DECK</div>
          <div className="turntable-power-knob" onClick={onPlayPause}>
            <div className={`power-switch ${isPlaying ? 'switch-on' : ''}`}></div>
          </div>
          <div className="turntable-pitch-container">
            <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#888', marginBottom: '4px' }}>PITCH</div>
            <div className="pitch-slider-track">
              <div className="pitch-slider-handle" style={{ top: '50%' }}></div>
            </div>
          </div>

          {/* Turntable integrated LED VU meter */}
          <div className="turntable-vu-meter">
            {vuHeights.map((h, i) => (
              <div key={i} className="turntable-vu-bar" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>

      {/* Playback Controls Overlay (Saves to bottom/floating card) */}
      <div className={`vinyl-controls-bar glass-panel ${showControls ? '' : 'autohide'}`}>
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between', gap: '24px' }}>
          
          {/* Song info (Hidden in screensaver since it has a large clock details overlay) */}
          <div className="vinyl-bar-song-info" style={{ display: isScreensaver ? 'none' : 'flex' }}>
            <img 
              src={currentSong?.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
              alt="" 
              style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} 
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                {currentSong?.title || 'No Track Selected'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--accent-color)', fontWeight: 500, marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentSong?.artist || 'Unknown Artist'}
              </div>
            </div>
          </div>

          {/* Left spacer if screensaver to keep buttons centered */}
          {isScreensaver && <div style={{ width: '150px' }} className="screensaver-spacer" />}

          {/* Center Playback controls */}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, maxW: '450px', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
              <button className="btn-control-secondary" onClick={onSkipPrev}>
                <SkipBack size={20} />
              </button>
              <button className="btn-play-pause" onClick={onPlayPause} style={{ width: 48, height: 48 }}>
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" style={{ marginLeft: 2 }} />}
              </button>
              <button className="btn-control-secondary" onClick={onSkipNext}>
                <SkipForward size={20} />
              </button>
            </div>
            
            {/* Seek Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{formatTime(currentTime)}</span>
              <div className="progress-bar-bg" onClick={handleProgressBarClick} style={{ flex: 1, height: '4px' }}>
                <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
                <div className="progress-handle" style={{ left: `${progressPercent}%`, width: '10px', height: '10px' }} />
              </div>
              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Volume and Screen Saver toggler */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '220px', justifyContent: 'flex-end' }}>
            {/* Volume slider (Hidden on screensaver to avoid clutter, or shown small) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100px' }}>
              <button className="btn-control-secondary" onClick={onToggleMute} style={{ padding: 0 }}>
                {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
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
                  height: '3px',
                  accentColor: 'var(--accent-color)',
                  cursor: 'pointer'
                }}
              />
            </div>

            <button 
              className="btn btn-secondary" 
              onClick={onNavigateToQueue}
              style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '11px', display: isScreensaver ? 'none' : 'flex' }}
            >
              <ListMusic size={12} />
            </button>

            {/* Screen Saver Toggle Button */}
            <button 
              className={`btn ${isScreensaver ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onToggleScreensaver}
              style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '11px' }}
              title={isScreensaver ? "Exit Screensaver" : "Enter Screensaver"}
            >
              {isScreensaver ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
