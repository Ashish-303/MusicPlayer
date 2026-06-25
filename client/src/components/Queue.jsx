import React, { useState, useEffect } from 'react';
import { Play, Trash2, Plus, RefreshCw, Sparkles, Download, Music, AlertCircle } from 'lucide-react';

export default function Queue({ 
  queue, 
  currentSong, 
  onPlayFromQueue, 
  onRemoveFromQueue, 
  onClearQueue, 
  onDownloadStart 
}) {
  const [recommendations, setRecommendations] = useState([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [downloadingRecIds, setDownloadingRecIds] = useState(new Set());

  // Fetch recommendations whenever the current song changes
  useEffect(() => {
    if (!currentSong) {
      setRecommendations([]);
      return;
    }

    const fetchRecommendations = async () => {
      setIsLoadingRecs(true);
      try {
        const title = currentSong.title;
        const artist = currentSong.artist;
        
        const res = await fetch(
          `http://localhost:5000/api/recommendations?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`
        );
        
        if (!res.ok) throw new Error('Failed to fetch recommendations');
        
        const data = await res.json();
        setRecommendations(data);
      } catch (err) {
        console.error('[Queue] Recs error:', err.message);
      } finally {
        setIsLoadingRecs(false);
      }
    };

    fetchRecommendations();
  }, [currentSong]);

  const handleDownloadRec = async (item) => {
    // Add to local downloading feedback state
    setDownloadingRecIds(prev => {
      const copy = new Set(prev);
      copy.add(item.id);
      return copy;
    });

    try {
      const res = await fetch('http://localhost:5000/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.youtubeUrl })
      });

      if (!res.ok) throw new Error('Failed to download recommendation');

      const downloadData = await res.json();
      
      // Notify the parent to start tracking progress.
      // We also pass a flag or handle it so that when this download completes, 
      // it is automatically appended to the playing queue!
      onDownloadStart({
        ...downloadData,
        autoQueue: true // Custom flag to tell App.jsx to enqueue it when finished
      });
    } catch (err) {
      console.error('[Queue] Rec download error:', err.message);
      alert(`Error downloading: ${err.message}`);
      
      // Remove downloading state on error
      setDownloadingRecIds(prev => {
        const copy = new Set(prev);
        copy.delete(item.id);
        return copy;
      });
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="queue-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800 }}>Playing Queue</h1>
        {queue.length > 0 && (
          <button className="btn btn-secondary" onClick={onClearQueue} style={{ padding: '8px 16px', fontSize: '13px' }}>
            <Trash2 size={14} /> Clear Queue
          </button>
        )}
      </div>

      <div className="queue-split-layout">
        
        {/* Column 1: Active Queue */}
        <div className="queue-column">
          <div className="section-title">Up Next ({queue.length} songs)</div>
          
          {queue.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
              <Music size={40} strokeWidth={1} />
              <div style={{ fontSize: '14px' }}>Queue is empty.</div>
            </div>
          ) : (
            <div className="queue-list">
              {queue.map((song, index) => {
                const isPlayingCurrent = currentSong && currentSong.id === song.id;
                return (
                  <div 
                    key={`${song.id}-${index}`} 
                    className={`song-row ${isPlayingCurrent ? 'active' : ''}`}
                    onClick={() => onPlayFromQueue(index)}
                    style={{ padding: '10px 14px', borderRadius: '12px' }}
                  >
                    <img src={song.thumbnail} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', marginRight: '12px' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                        {song.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {song.artist}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        {formatDuration(song.duration)}
                      </span>
                      <button 
                        className="btn-control-secondary" 
                        title="Remove from queue"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFromQueue(index);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 2: Recommendations */}
        <div className="queue-column">
          <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} style={{ color: 'var(--accent-color)' }} />
            Recommended Tracks
          </div>

          {!currentSong ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
              <Sparkles size={40} strokeWidth={1} />
              <div style={{ fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                Play a song to get smart recommendations from YouTube.
              </div>
            </div>
          ) : isLoadingRecs ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', gap: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px' }}>
              <RefreshCw className="spinning" size={28} style={{ color: 'var(--accent-color)' }} />
              <div style={{ fontSize: '13px', fontStyle: 'italic' }}>Fetching related tracks...</div>
            </div>
          ) : recommendations.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
              <AlertCircle size={32} strokeWidth={1.5} />
              <div style={{ fontSize: '13px' }}>No recommendations found.</div>
            </div>
          ) : (
            <div className="recs-list">
              {recommendations.map((item) => {
                const isDownloading = downloadingRecIds.has(item.id);
                return (
                  <div 
                    key={item.id} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '10px 14px', 
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <img src={item.thumbnail} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', marginRight: '12px' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {item.artist} • {formatDuration(item.duration)}
                      </div>
                    </div>
                    <button 
                      className={`btn ${isDownloading ? 'btn-secondary' : 'btn-primary'}`} 
                      disabled={isDownloading}
                      onClick={() => handleDownloadRec(item)}
                      style={{ 
                        padding: '6px 10px', 
                        fontSize: '11px', 
                        borderRadius: '8px', 
                        boxShadow: isDownloading ? 'none' : '0 2px 8px rgba(var(--accent-rgb), 0.2)' 
                      }}
                      title="Download and automatically add to queue"
                    >
                      {isDownloading ? <RefreshCw size={12} className="spinning" /> : <Plus size={12} />}
                      {isDownloading ? 'Queued' : 'Add'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
