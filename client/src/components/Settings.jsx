import React, { useState, useEffect } from 'react';
import { Save, Folder, RefreshCw, Moon, Sun, Monitor, ShieldAlert } from 'lucide-react';

export default function Settings({ settings, onSettingsChange }) {
  const [localSettings, setLocalSettings] = useState({
    themeMode: 'dark',
    playerSkin: 'normal',
    accentColor: 'blue',
    audioFormat: 'mp3',
    audioQuality: '320k',
    downloadsDir: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings);
    }
  }, [settings]);

  const handleChange = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setMessage({ text: '', type: '' });
    try {
      const res = await fetch('http://localhost:5000/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localSettings)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save settings');
      }

      const updated = await res.json();
      setLocalSettings(updated);
      onSettingsChange(updated);
      setMessage({ text: 'Settings saved successfully.', type: 'success' });
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const accents = [
    { name: 'blue', color: '#3b82f6', label: 'Electric Blue' },
    { name: 'pink', color: '#ec4899', label: 'Cyber Pink' },
    { name: 'green', color: '#10b981', label: 'Neon Green' },
    { name: 'orange', color: '#f97316', label: 'Sunset Orange' }
  ];

  return (
    <div className="settings-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800 }}>Settings</h1>
        <button 
          className="btn btn-primary" 
          onClick={handleSave} 
          disabled={isSaving}
        >
          {isSaving ? <RefreshCw className="spinning" size={18} /> : <Save size={18} />}
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {message.text && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '12px',
          marginBottom: '24px',
          backgroundColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          color: message.type === 'success' ? '#10b981' : '#ef4444',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '14px'
        }}>
          {message.type !== 'success' && <ShieldAlert size={16} />}
          {message.text}
        </div>
      )}

      {/* Interface Settings */}
      <div className="settings-group">
        <h2 className="settings-group-title">Aesthetics & Layout</h2>
        
        <div className="settings-row">
          <div>
            <div className="settings-label">Color Theme</div>
            <div className="settings-description">Toggle light or dark mode.</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`btn ${localSettings.themeMode === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleChange('themeMode', 'light')}
              style={{ padding: '8px 16px' }}
            >
              <Sun size={16} /> Light
            </button>
            <button 
              className={`btn ${localSettings.themeMode === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleChange('themeMode', 'dark')}
              style={{ padding: '8px 16px' }}
            >
              <Moon size={16} /> Dark
            </button>
          </div>
        </div>

        <div className="settings-row" style={{ marginTop: '24px' }}>
          <div>
            <div className="settings-label">Player Skin</div>
            <div className="settings-description">Select the player interface style.</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`btn ${localSettings.playerSkin === 'normal' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleChange('playerSkin', 'normal')}
              style={{ padding: '8px 16px' }}
            >
              Modern Minimal
            </button>
            <button 
              className={`btn ${localSettings.playerSkin === 'retro' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleChange('playerSkin', 'retro')}
              style={{ padding: '8px 16px' }}
            >
              Retro Cassette
            </button>
          </div>
        </div>

        <div className="settings-row" style={{ marginTop: '24px' }}>
          <div>
            <div className="settings-label">Accent Color</div>
            <div className="settings-description">Customize small UI buttons and highlights.</div>
          </div>
          <div className="accent-selector">
            {accents.map(acc => (
              <div
                key={acc.name}
                className={`accent-pill ${localSettings.accentColor === acc.name ? 'selected' : ''}`}
                style={{ backgroundColor: acc.color }}
                onClick={() => handleChange('accentColor', acc.name)}
                title={acc.label}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Downloader Settings */}
      <div className="settings-group">
        <h2 className="settings-group-title">Download Configuration</h2>

        <div className="settings-row">
          <div>
            <div className="settings-label">Audio Format</div>
            <div className="settings-description">MP3 is universally compatible, M4A is faster and native.</div>
          </div>
          <select 
            className="settings-select"
            value={localSettings.audioFormat}
            onChange={(e) => handleChange('audioFormat', e.target.value)}
          >
            <option value="mp3">MP3 (.mp3)</option>
            <option value="m4a">M4A / AAC (.m4a)</option>
          </select>
        </div>

        {localSettings.audioFormat === 'mp3' && (
          <div className="settings-row" style={{ marginTop: '24px' }}>
            <div>
              <div className="settings-label">Audio Quality</div>
              <div className="settings-description">Set preferred constant bitrate for MP3s.</div>
            </div>
            <select 
              className="settings-select"
              value={localSettings.audioQuality}
              onChange={(e) => handleChange('audioQuality', e.target.value)}
            >
              <option value="320k">320kbps (High Quality)</option>
              <option value="192k">192kbps (Standard Quality)</option>
            </select>
          </div>
        )}

        <div style={{ marginTop: '24px' }}>
          <div className="settings-label">Downloads Folder Path</div>
          <div className="settings-description" style={{ marginBottom: '10px' }}>
            Absolute path to save downloaded music files. Leave default to keep inside the project.
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              className="settings-input"
              style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '13px' }}
              value={localSettings.downloadsDir}
              onChange={(e) => handleChange('downloadsDir', e.target.value)}
              placeholder="e.g. C:\Users\Username\Music"
            />
            <div style={{ color: 'var(--text-muted)' }} title="Local storage folder">
              <Folder size={20} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
