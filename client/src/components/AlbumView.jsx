import React, { useState, useEffect } from 'react';
import { Play, Plus, Clock, ArrowLeft, Download, RefreshCw, CloudLightning, Music, Sparkles } from 'lucide-react';

export default function AlbumView({ 
  albumId, 
  onBack, 
  onPlaySong, 
  onEnqueueSong, 
  songs, // Global downloaded songs to trigger refetch on change
  activeDownloads, 
  onDownloadStart,
  currentSong,
  isPlaying
}) {
  const [tracks, setTracks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [albumInfo, setAlbumInfo] = useState(null);

  const fetchAlbumTracks = async () => {
    if (!albumId) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch(`http://localhost:5000/api/albums/${albumId}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch album tracks');
      }
      const data = await res.json();
      setTracks(data);
      
      // Set basic album header info from the first track
      if (data.length > 0) {
        setAlbumInfo({
          title: data[0].album,
          artist: data[0].artist.split(' ft. ')[0], // Main artist
          thumbnail: data[0].thumbnail,
          trackCount: data.length
        });
      }
    } catch (err) {
      console.error('[AlbumView] Error:', err.message);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Refetch album tracklist whenever the albumId changes OR the global downloaded songs library updates
  useEffect(() => {
    fetchAlbumTracks();
  }, [albumId, songs]);

  const handleDownloadTrack = async (track) => {
    try {
      const res = await fetch('http://localhost:5000/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: track.youtubeUrl,
          title: track.title,
          artist: track.artist,
          album: track.album,
          albumId: track.albumId,
          thumbnail: track.thumbnail
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to start download');
      }

      const downloadData = await res.json();
      onDownloadStart(downloadData); // Track progress globally
    } catch (err) {
      alert(`Download failed: ${err.message}`);
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="library-container" style={{ overflowY: 'auto' }}>
      {/* Back Header */}
      <div style={{ marginBottom: '24px' }}>
        <button className="btn btn-secondary" onClick={onBack} style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      {isLoading && tracks.length === 0 && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-secondary)', gap: '16px' }}>
          <RefreshCw className="spinning" size={32} style={{ color: 'var(--accent-color)' }} />
          <div>Loading album tracklist...</div>
        </div>
      )}

      {error && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '12px',
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          color: '#ef4444',
          fontSize: '14px',
          marginBottom: '24px'
        }}>
          {error}
        </div>
      )}

      {albumInfo && (
        <>
          {/* Album Banner Header */}
          <div style={{ display: 'flex', gap: '32px', marginBottom: '40px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <img 
              src={albumInfo.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
              alt={albumInfo.title}
              style={{ width: 220, height: 220, borderRadius: '20px', objectFit: 'cover', boxShadow: 'var(--shadow-lg), 0 10px 30px rgba(0,0,0,0.3)' }}
            />
            <div style={{ flex: 1, minWidth: '300px' }}>
              <div style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 800, color: 'var(--accent-color)', letterSpacing: '2px', marginBottom: '8px' }}>
                Album
              </div>
              <h1 style={{ fontSize: '36px', fontWeight: 900, marginBottom: '12px', lineHeight: 1.2 }}>{albumInfo.title}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 600 }}>
                <span>{albumInfo.artist}</span>
                <span style={{ color: 'var(--text-muted)' }}>•</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{albumInfo.trackCount} tracks</span>
              </div>
            </div>
          </div>

          {/* Tracks List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', padding: '10px 16px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
              <div style={{ width: '40px' }}>#</div>
              <div style={{ flex: 1 }}>Title</div>
              <div style={{ width: '100px', textAlign: 'right' }}>Time</div>
              <div style={{ width: '120px', textAlign: 'right' }}>Status</div>
            </div>

            {tracks.map((track) => {
              // Check if this track is currently downloading in the background
              const activeDownload = activeDownloads.find(d => d.title === track.title);
              const isCurrent = currentSong && currentSong.id === track.id;
              
              return (
                <div 
                  key={track.id} 
                  className={`song-row ${isCurrent ? 'active' : ''}`}
                  style={{
                    opacity: track.isLocal ? 1 : 0.45,
                    cursor: track.isLocal ? 'pointer' : 'default',
                    padding: '12px 16px',
                    borderRadius: '12px'
                  }}
                  onClick={() => {
                    if (track.isLocal) {
                      onPlaySong(track);
                    }
                  }}
                >
                  {/* Track Number */}
                  <div style={{ width: '40px', fontWeight: 'bold', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                    {track.trackNumber}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {track.title}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {track.artist}
                    </div>
                  </div>

                  {/* Duration */}
                  <div style={{ width: '100px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {formatDuration(track.duration)}
                  </div>

                  {/* Download / Play Status */}
                  <div style={{ width: '120px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>
                    {track.isLocal ? (
                      <>
                        <button 
                          className="btn-control-secondary" 
                          title="Add to queue"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEnqueueSong(track);
                          }}
                        >
                          <Plus size={16} />
                        </button>
                        {isCurrent && isPlaying ? (
                          <span style={{ fontSize: '11px', color: 'var(--accent-color)', fontWeight: 600 }}>Playing</span>
                        ) : (
                          <Play size={14} className="play-icon-hover" style={{ color: 'var(--accent-color)' }} />
                        )}
                      </>
                    ) : activeDownload ? (
                      /* Inline progress tracking for downloading track */
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', width: '100px' }}>
                        <div style={{ fontSize: '10px', color: 'var(--accent-color)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <RefreshCw className="spinning" size={10} />
                          {activeDownload.percent}%
                        </div>
                        <div className="active-download-progress-bg" style={{ width: '100%', height: '3px', marginTop: '4px' }}>
                          <div className="active-download-progress-fill" style={{ width: `${activeDownload.percent}%` }} />
                        </div>
                      </div>
                    ) : (
                      /* Cloud Download Trigger for missing track */
                      <button 
                        className="btn btn-secondary btn-icon" 
                        style={{ width: 32, height: 32 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadTrack(track);
                        }}
                        title="Download track to local library"
                      >
                        <Download size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
