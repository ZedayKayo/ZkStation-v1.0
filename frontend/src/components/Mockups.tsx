import React from 'react';

export const MediaUploader = () => (
    <div className="card mockup-card">
        <div className="mockup-header">📂 Media Assets</div>
        <div className="mockup-content">
            <div className="upload-zone">
                <span>Drag & Drop Images/Videos</span>
            </div>
            <div className="assets-grid">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="asset-placeholder" />
                ))}
            </div>
        </div>
        <style>{`
      .mockup-card { height: 100%; display: flex; flex-direction: column; gap: 1rem; }
      .mockup-header { font-weight: 600; color: var(--text-secondary); }
      .upload-zone {
        border: 2px dashed var(--border-color);
        border-radius: var(--radius-md);
        height: 80px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-secondary);
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
      }
      .upload-zone:hover { border-color: var(--accent-primary); color: var(--accent-primary); }
      .assets-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; flex: 1; }
      .asset-placeholder {
        background: var(--bg-tertiary);
        border-radius: var(--radius-sm);
        aspect-ratio: 16/9;
      }
    `}</style>
    </div>
);

export const Timeline = () => (
    <div className="card timeline-card">
        <div className="mockup-header">⏱️ Timeline</div>
        <div className="timeline-tracks">
            <div className="track video-track">Video Track</div>
            <div className="track audio-track">Audio Track</div>
        </div>
        <style>{`
      .timeline-card { margin-top: 2rem; }
      .timeline-tracks { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem; }
      .track {
        height: 40px;
        background: var(--bg-tertiary);
        border-radius: var(--radius-sm);
        display: flex;
        align-items: center;
        padding: 0 1rem;
        font-size: 0.8rem;
        color: var(--text-secondary);
      }
      .video-track { border-left: 4px solid #3b82f6; }
      .audio-track { border-left: 4px solid #10b981; }
    `}</style>
    </div>
);

export const Settings = () => (
    <div className="card mockup-card">
        <div className="mockup-header">⚙️ Project Settings</div>
        <div className="settings-list">
            <div className="setting-item">
                <label>Resolution</label>
                <select disabled><option>1080p (HD)</option></select>
            </div>
            <div className="setting-item">
                <label>Aspect Ratio</label>
                <select disabled><option>16:9 (Landscape)</option></select>
            </div>
        </div>
        <style>{`
      .settings-list { display: flex; flex-direction: column; gap: 1rem; margin-top: 1rem; }
      .setting-item label { display: block; font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.3rem; }
    `}</style>
    </div>
);
