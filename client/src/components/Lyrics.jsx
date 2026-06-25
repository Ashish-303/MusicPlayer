import React, { useState, useEffect } from 'react';
import { Music, RefreshCw, FileText, ExternalLink } from 'lucide-react';

export default function Lyrics({ currentSong }) {
  const [lyricsData, setLyricsData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentSong) {
      setLyricsData(null);
      setError('');
      return;
    }

    const fetchLyrics = async () => {
      setIsLoading(true);
      setError('');
      setLyricsData(null);

      try {
        const title = currentSong.title;
        const artist = currentSong.artist;
        
        console.log(`[Lyrics] Fetching lyrics for ${artist} - ${title}`);
        
        const res = await fetch(
          `http://localhost:5000/api/lyrics?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`
        );

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Lyrics not found');
        }

        const data = await res.json();
        setLyricsData(data);
      } catch (err) {
        console.error('[Lyrics] Error:', err.message);
        setError(err.message || 'Could not fetch lyrics from Genius.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchLyrics();
  }, [currentSong]);

  if (!currentSong) {
    return (
      <div className="lyrics-container" style={{ alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        <Music size={48} strokeWidth={1} style={{ marginBottom: '16px' }} />
        <div>Play a song to view its lyrics.</div>
      </div>
    );
  }

  return (
    <div className="lyrics-container">
      <div className="lyrics-header">
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Lyrics</h2>
          <div style={{ fontSize: '13px', color: 'var(--accent-color)', marginTop: '4px', fontWeight: 500 }}>
            {currentSong.artist} - {currentSong.title}
          </div>
        </div>
        
        {lyricsData && (
          <a 
            href={lyricsData.url} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ExternalLink size={12} /> View on Genius
          </a>
        )}
      </div>

      {isLoading && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', gap: '16px' }}>
          <RefreshCw className="spinning" size={36} style={{ color: 'var(--accent-color)' }} />
          <div style={{ fontSize: '14px', fontStyle: 'italic' }}>Searching Genius database...</div>
        </div>
      )}

      {error && !isLoading && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '16px', padding: '40px', textAlign: 'center' }}>
          <FileText size={48} strokeWidth={1} />
          <div style={{ maxWidth: '360px' }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Lyrics Unavailable</div>
            <div style={{ fontSize: '13px' }}>{error}</div>
          </div>
        </div>
      )}

      {lyricsData && !isLoading && (
        <div className="lyrics-content">
          {lyricsData.lyrics.split('\n').map((line, i) => {
            // Check if this line is a section header like [Chorus] or [Verse 1]
            const isHeader = line.startsWith('[') && line.endsWith(']');
            
            return (
              <div 
                key={i} 
                className="lyrics-line"
                style={{
                  fontWeight: isHeader ? 700 : 400,
                  color: isHeader ? 'var(--accent-color)' : 'var(--text-primary)',
                  fontSize: isHeader ? '16px' : '18px',
                  marginTop: isHeader ? '24px' : '0px',
                  letterSpacing: isHeader ? '1px' : 'normal',
                  textTransform: isHeader ? 'uppercase' : 'none',
                  opacity: isHeader ? 0.8 : 1
                }}
              >
                {line}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
