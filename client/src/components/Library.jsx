import React, { useState } from 'react';
import { Search, Download, Music, Play, Plus, Clock, Sparkles, Disc, RefreshCw, FolderHeart } from 'lucide-react';

export default function Library({ 
  songs, 
  onPlaySong, 
  onEnqueueSong, 
  currentSong, 
  isPlaying, 
  activeDownloads, 
  onDownloadStart,
  onSelectAlbum // Callback to open an album detail view
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null); // { songs: [], albums: [] }
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Local filter for downloaded songs
  const filteredSongs = songs.filter(song => {
    const query = localSearchQuery.toLowerCase();
    return (
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query) ||
      song.album.toLowerCase().includes(query)
    );
  });

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setErrorMessage('');
    setIsSearching(true);
    setSearchResults(null);

    try {
      const res = await fetch(`http://localhost:5000/api/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Search failed');
      }
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDownloadResult = async (track) => {
    setErrorMessage('');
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
      onDownloadStart(downloadData); // Track progress in background
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="library-container">
      {/* 1. Spotify/Apple Music Style Search Dashboard */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '18px', letterSpacing: '-0.5px' }}>Browse Music</h1>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '600px' }}>
          <div className="search-input-wrapper" style={{ flex: 1, width: 'auto' }}>
            <Search className="search-icon" size={18} />
            <input
              type="text"
              className="search-input"
              style={{ padding: '12px 16px 12px 46px', borderRadius: '14px', fontSize: '15px' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, albums, or EPs..."
              disabled={isSearching}
            />
          </div>
          <button 
            className="btn btn-primary" 
            type="submit" 
            disabled={isSearching || !searchQuery.trim()}
            style={{ borderRadius: '14px', padding: '0 24px' }}
          >
            {isSearching ? <RefreshCw className="spinning" size={18} /> : 'Search'}
          </button>
        </form>
      </div>

      {errorMessage && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '12px',
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          color: '#ef4444',
          fontSize: '14px',
          marginBottom: '24px',
          maxWidth: '600px'
        }}>
          {errorMessage}
        </div>
      )}

      {/* Active downloads container */}
      {activeDownloads.length > 0 && (
        <div className="active-downloads-section" style={{ maxWidth: '600px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14px', color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <RefreshCw className="spinning" size={14} />
            Background Downloads ({activeDownloads.length})
          </div>
          {activeDownloads.map(dl => (
            <div key={dl.id} className="active-download-row">
              <img 
                src={dl.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
                alt="" 
                style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }}
              />
              <div className="active-download-info">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
                    {dl.title}
                  </span>
                  <span>{dl.error ? 'Error' : `${dl.percent}%`}</span>
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {dl.error ? dl.error : dl.status}
                </div>
                {!dl.error && (
                  <div className="active-download-progress-bg" style={{ height: '3px', marginTop: '4px' }}>
                    <div 
                      className="active-download-progress-fill" 
                      style={{ width: `${dl.percent}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search results: Structured Songs and Albums */}
      {searchResults && (
        <div style={{ marginBottom: '48px', backgroundColor: 'var(--bg-secondary)', padding: '28px', borderRadius: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-lg)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '18px' }}>
              <Sparkles size={18} style={{ color: 'var(--accent-color)' }} />
              Results for "{searchQuery}"
            </div>
            <button className="btn-control-secondary" onClick={() => setSearchResults(null)} style={{ fontSize: '13px', fontWeight: 600 }}>
              Clear
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px', flexWrap: 'wrap' }} className="search-grid-layout">
            
            {/* Column 1: Songs */}
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Songs</h3>
              {searchResults.songs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '14px', padding: '20px 0' }}>No songs found.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {searchResults.songs.slice(0, 5).map(item => {
                    const isLocal = songs.some(s => s.id === item.id);
                    return (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px', borderRadius: '12px', transition: 'var(--transition-smooth)' }}>
                        <img src={item.thumbnail} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.artist} • {item.album}
                          </div>
                        </div>
                        {isLocal ? (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, padding: '6px 12px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px' }}>Downloaded</span>
                        ) : (
                          <button 
                            className="btn btn-primary" 
                            onClick={() => handleDownloadResult(item)}
                            style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '8px' }}
                          >
                            <Download size={13} /> Get
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 2: Albums & EPs */}
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Albums & EPs</h3>
              {searchResults.albums.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '14px', padding: '20px 0' }}>No albums found.</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="albums-grid">
                  {searchResults.albums.slice(0, 4).map(album => (
                    <div 
                      key={album.id} 
                      onClick={() => onSelectAlbum(album.id)}
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        cursor: 'pointer', 
                        transition: 'var(--transition-smooth)',
                        borderRadius: '12px',
                        padding: '8px',
                        backgroundColor: 'var(--bg-primary)',
                        border: '1px solid var(--border-color)',
                        overflow: 'hidden'
                      }}
                      className="album-card-hover"
                    >
                      <img 
                        src={album.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
                        alt="" 
                        style={{ width: '100%', aspectRatio: '1/1', borderRadius: '8px', objectFit: 'cover', marginBottom: '8px' }} 
                      />
                      <div style={{ fontWeight: 700, fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                        {album.title}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {album.artist}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* 2. Local Device Library list */}
      <div className="library-header" style={{ marginTop: '16px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FolderHeart size={22} style={{ color: 'var(--accent-color)' }} />
            Local Device Library
          </h2>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {filteredSongs.length} local songs categorized
          </div>
        </div>

        {/* Local Search Input */}
        <div className="search-input-wrapper">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            className="search-input"
            value={localSearchQuery}
            onChange={(e) => setLocalSearchQuery(e.target.value)}
            placeholder="Search downloaded tracks..."
          />
        </div>
      </div>

      {/* Local Songs List */}
      {filteredSongs.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '12px', minHeight: '200px' }}>
          <Music size={40} strokeWidth={1} />
          <div>Your library is empty. Use the search bar above to discover and download music.</div>
        </div>
      ) : (
        <div className="song-list">
          {filteredSongs.map((song, index) => {
            const isCurrent = currentSong && currentSong.id === song.id;
            return (
              <div 
                key={song.id || index} 
                className={`song-row ${isCurrent ? 'active' : ''}`}
                onClick={() => onPlaySong(song)}
              >
                <img 
                  src={song.thumbnail || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'} 
                  className="song-row-thumb" 
                  alt="" 
                />
                <div className="song-row-info">
                  <div className="song-row-title">{song.title}</div>
                  <div className="song-row-artist">
                    {song.artist} • <span style={{ fontStyle: 'italic', fontWeight: 500 }}>{song.album}</span>
                  </div>
                </div>
                <div className="song-row-meta">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{formatDuration(song.duration)}</span>
                  <button 
                    className="btn-control-secondary"
                    title="Add to playing queue"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEnqueueSong(song);
                    }}
                  >
                    <Plus size={18} />
                  </button>
                  {isCurrent && isPlaying ? (
                    <div style={{ width: 14, height: 14, display: 'flex', gap: '2px', alignItems: 'flex-end' }}>
                      <div className="vu-bar animate-vu-1" style={{ width: 3, height: '60%' }} />
                      <div className="vu-bar animate-vu-2" style={{ width: 3, height: '100%' }} />
                      <div className="vu-bar animate-vu-3" style={{ width: 3, height: '40%' }} />
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
