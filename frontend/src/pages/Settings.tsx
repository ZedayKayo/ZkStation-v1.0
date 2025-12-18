import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSettings } from '../contexts/SettingsContext';
import { Settings as SettingsIcon, Cpu, Palette, Server, Mic, Volume2, Download, Upload, RotateCcw, Zap } from 'lucide-react';

export default function Settings() {
    const [searchParams] = useSearchParams();
    const { settings, updateSettings, resetSettings, exportSettings, importSettings, applyDeviceToAll } = useSettings();
    const [activeSection, setActiveSection] = useState('voice');
    const [deviceInfo, setDeviceInfo] = useState<any>(null);
    const [isSwitchingDevice, setIsSwitchingDevice] = useState(false);
    const [voices, setVoices] = useState<string[]>([]);
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploadName, setUploadName] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [editingVoice, setEditingVoice] = useState<string | null>(null);
    const [newVoiceName, setNewVoiceName] = useState('');

    // Fetch device info and voices on mount
    useEffect(() => {
        fetch('http://localhost:8000/device/info')
            .then(res => res.json())
            .then(data => setDeviceInfo(data))
            .catch(err => console.error('Failed to fetch device info:', err));

        fetchVoices();
    }, []);

    const fetchVoices = () => {
        fetch('http://localhost:8000/voices')
            .then(res => res.json())
            .then(data => setVoices(data.voices))
            .catch(err => console.error('Failed to fetch voices:', err));
    };

    // Handle URL section parameter
    useEffect(() => {
        const section = searchParams.get('section');
        if (section) {
            setActiveSection(section);
        }
    }, [searchParams]);

    const handleDeviceSwitch = async (device: 'cpu' | 'cuda') => {
        setIsSwitchingDevice(true);
        try {
            const response = await fetch('http://localhost:8000/device/switch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ device })
            });

            if (!response.ok) {
                throw new Error('Failed to switch device');
            }

            const data = await response.json();
            setDeviceInfo(data.device_info);
        } catch (error) {
            console.error('Device switch error:', error);
            alert('Failed to switch device');
        } finally {
            setIsSwitchingDevice(false);
        }
    };

    const handleDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files && files[0]) {
            const file = files[0];
            if (file.name.match(/\.(wav|mp3|m4a)$/i)) {
                setUploadFile(file);
                if (!uploadName) {
                    setUploadName(file.name.replace(/\.[^/.]+$/, "").replace(/_/g, ' '));
                }
            }
        }
    };

    const handleVoiceUpload = async () => {
        if (!uploadFile) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', uploadFile);
        if (uploadName) {
            formData.append('name', uploadName);
        }

        try {
            const response = await fetch('http://localhost:8000/voices/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Upload failed');
            }

            setUploadFile(null);
            setUploadName('');
            fetchVoices();
        } catch (err: any) {
            alert(err.message || 'Upload failed');
        } finally {
            setIsUploading(false);
        }
    };

    const handleExport = () => {
        const settingsJson = exportSettings();
        const blob = new Blob([settingsJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'zkstation-settings.json';
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e: any) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const success = importSettings(event.target?.result as string);
                    if (success) {
                        alert('Settings imported successfully!');
                    } else {
                        alert('Failed to import settings. Invalid file format.');
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    };

    const sections = [
        { id: 'voice', name: 'Voice Generation', icon: Volume2 },
        { id: 'performance', name: 'Performance', icon: Cpu },
        { id: 'appearance', name: 'Appearance', icon: Palette },
        { id: 'api', name: 'API & Backend', icon: Server },
        { id: 'audio', name: 'Audio & Transcription', icon: Mic },
    ];

    return (
        <div className="settings-page">
            <div className="settings-header">
                <div>
                    <h1><SettingsIcon size={28} /> Settings</h1>
                    <p>Configure your ZkStation preferences</p>
                </div>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={handleExport}>
                        <Download size={18} /> Export
                    </button>
                    <button className="btn-secondary" onClick={handleImport}>
                        <Upload size={18} /> Import
                    </button>
                    <button className="btn-secondary" onClick={resetSettings}>
                        <RotateCcw size={18} /> Reset
                    </button>
                </div>
            </div>

            <div className="settings-layout">
                {/* Sidebar */}
                <div className="settings-sidebar">
                    {sections.map(section => {
                        const Icon = section.icon;
                        return (
                            <button
                                key={section.id}
                                className={`sidebar-item ${activeSection === section.id ? 'active' : ''}`}
                                onClick={() => setActiveSection(section.id)}
                            >
                                <Icon size={20} />
                                {section.name}
                            </button>
                        );
                    })}
                </div>

                {/* Content */}
                <div className="settings-content">
                    {/* Voice Generation */}
                    {activeSection === 'voice' && (
                        <div className="settings-section">
                            <h2>Voice Generation</h2>

                            {/* Side-by-side layout for Upload and Available Voices */}
                            <div className="voice-management-layout">
                                {/* Upload New Voice */}
                                <div className="voice-upload-section">
                                    <h3>📤 Upload New Voice</h3>
                                    <p className="section-desc">Add custom voice samples for cloning</p>

                                    <div
                                        className={`upload-dropzone ${isDragging ? 'dragging' : ''} ${uploadFile ? 'has-file' : ''}`}
                                        onDragEnter={handleDragEnter}
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                        onClick={() => document.getElementById('voice-file-input')?.click()}
                                    >
                                        <input
                                            id="voice-file-input"
                                            type="file"
                                            accept=".wav,.mp3,.m4a"
                                            style={{ display: 'none' }}
                                            onChange={(e) => {
                                                if (e.target.files?.[0]) {
                                                    setUploadFile(e.target.files[0]);
                                                    if (!uploadName) {
                                                        setUploadName(e.target.files[0].name.replace(/\.[^/.]+$/, "").replace(/_/g, ' '));
                                                    }
                                                }
                                            }}
                                        />
                                        {!uploadFile ? (
                                            <>
                                                <div className="upload-icon">☁️</div>
                                                <div className="upload-text">
                                                    <strong>Drop your audio file here</strong>
                                                    <span>or click to browse</span>
                                                </div>
                                                <div className="upload-formats">.wav, .mp3, .m4a</div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="upload-icon">🎵</div>
                                                <div className="upload-text">
                                                    <strong>{uploadFile.name}</strong>
                                                    <span>{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</span>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {uploadFile && (
                                        <div className="upload-actions">
                                            <input
                                                type="text"
                                                className="voice-name-input"
                                                placeholder="Voice name (optional)"
                                                value={uploadName}
                                                onChange={(e) => setUploadName(e.target.value)}
                                            />
                                            <div className="upload-buttons">
                                                <button
                                                    className="btn-upload"
                                                    onClick={handleVoiceUpload}
                                                    disabled={isUploading}
                                                >
                                                    {isUploading ? '⏳ Uploading...' : '✨ Upload'}
                                                </button>
                                                <button
                                                    className="btn-cancel"
                                                    onClick={() => {
                                                        setUploadFile(null);
                                                        setUploadName('');
                                                    }}
                                                    disabled={isUploading}
                                                >
                                                    ✕ Clear
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Available Voices */}
                                <div className="voice-library-section">
                                    <div className="library-header-static">
                                        <h3>🎙️ Available Voices ({voices.length})</h3>
                                    </div>

                                    <div className="voice-library-list">
                                        {voices.map(voice => (
                                            <div key={voice} className="voice-card">
                                                {editingVoice === voice ? (
                                                    <div className="voice-edit-mode">
                                                        <input
                                                            type="text"
                                                            value={newVoiceName}
                                                            onChange={(e) => setNewVoiceName(e.target.value)}
                                                            className="voice-edit-input"
                                                            autoFocus
                                                        />
                                                        <button
                                                            className="btn-save"
                                                            onClick={() => {
                                                                // TODO: Implement rename API call
                                                                setEditingVoice(null);
                                                                setNewVoiceName('');
                                                            }}
                                                        >
                                                            ✓
                                                        </button>
                                                        <button
                                                            className="btn-cancel-edit"
                                                            onClick={() => {
                                                                setEditingVoice(null);
                                                                setNewVoiceName('');
                                                            }}
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="voice-info">
                                                            <span className="voice-icon">🎤</span>
                                                            <span className="voice-name">
                                                                {voice.replace(/_/g, ' ').replace(/\.(wav|mp3|m4a)$/i, '')}
                                                            </span>
                                                        </div>
                                                        <div className="voice-actions">
                                                            <button
                                                                className="btn-edit"
                                                                onClick={() => {
                                                                    setEditingVoice(voice);
                                                                    setNewVoiceName(voice.replace(/\.[^/.]+$/, ""));
                                                                }}
                                                                title="Rename voice"
                                                            >
                                                                ✏️
                                                            </button>
                                                            <button
                                                                className="btn-delete"
                                                                onClick={() => {
                                                                    if (confirm(`Delete ${voice}?`)) {
                                                                        // TODO: Implement delete API call
                                                                        fetchVoices();
                                                                    }
                                                                }}
                                                                title="Delete voice"
                                                            >
                                                                🗑️
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="setting-group" style={{ marginTop: '2rem' }}>
                                <label>Default Voice Model</label>
                                <input
                                    type="text"
                                    value={settings.defaultVoiceModel}
                                    onChange={(e) => updateSettings({ defaultVoiceModel: e.target.value })}
                                />
                            </div>

                            <div className="setting-group">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={settings.autoSaveVoices}
                                        onChange={(e) => updateSettings({ autoSaveVoices: e.target.checked })}
                                    />
                                    Auto-save Generated Voices
                                </label>
                                <p className="setting-description">Automatically save voice generations to recent voices list</p>
                            </div>

                            <div className="setting-group">
                                <label>Auto-save Interval (ms)</label>
                                <input
                                    type="number"
                                    value={settings.autoSaveInterval}
                                    onChange={(e) => updateSettings({ autoSaveInterval: parseInt(e.target.value) })}
                                    min="10000"
                                    step="10000"
                                />
                            </div>
                        </div>
                    )}

                    {/* Performance */}
                    {activeSection === 'performance' && (
                        <div className="settings-section">
                            <h2>Performance Settings</h2>

                            <div className="setting-group">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                    <div>
                                        <label>Device Settings by Operation</label>
                                        <p className="setting-description">Choose processing device for each operation independently</p>
                                    </div>
                                    <button
                                        className="btn-apply-all"
                                        onClick={() => {
                                            const device = settings.voiceGenerationDevice;
                                            applyDeviceToAll(device);
                                        }}
                                        title="Apply current voice device to all operations"
                                    >
                                        <Zap size={16} /> Apply to All
                                    </button>
                                </div>
                            </div>

                            {/* Voice Generation Device */}
                            <div className="setting-group">
                                <label>Voice Generation Device</label>
                                {deviceInfo && (
                                    <div className="device-selector">
                                        <button
                                            className={`device-btn ${settings.voiceGenerationDevice === 'cpu' ? 'active' : ''}`}
                                            onClick={async () => {
                                                await handleDeviceSwitch('cpu');
                                                updateSettings({ voiceGenerationDevice: 'cpu' });
                                            }}
                                            disabled={isSwitchingDevice}
                                        >
                                            💻 CPU
                                        </button>
                                        <button
                                            className={`device-btn ${settings.voiceGenerationDevice === 'cuda' ? 'active' : ''}`}
                                            onClick={async () => {
                                                await handleDeviceSwitch('cuda');
                                                updateSettings({ voiceGenerationDevice: 'cuda' });
                                            }}
                                            disabled={isSwitchingDevice || !deviceInfo.cuda_available}
                                            title={!deviceInfo.cuda_available ? 'GPU not available' : deviceInfo.cuda_device_name || ''}
                                        >
                                            🚀 GPU {deviceInfo.cuda_available && deviceInfo.cuda_device_name && `(${deviceInfo.cuda_device_name})`}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Transcription Device */}
                            <div className="setting-group">
                                <label>Transcription Device</label>
                                {deviceInfo && (
                                    <div className="device-selector">
                                        <button
                                            className={`device-btn ${settings.transcriptionDevice === 'cpu' ? 'active' : ''}`}
                                            onClick={() => updateSettings({ transcriptionDevice: 'cpu' })}
                                        >
                                            💻 CPU
                                        </button>
                                        <button
                                            className={`device-btn ${settings.transcriptionDevice === 'cuda' ? 'active' : ''}`}
                                            onClick={() => updateSettings({ transcriptionDevice: 'cuda' })}
                                            disabled={!deviceInfo.cuda_available}
                                            title={!deviceInfo.cuda_available ? 'GPU not available' : deviceInfo.cuda_device_name || ''}
                                        >
                                            🚀 GPU {deviceInfo.cuda_available && deviceInfo.cuda_device_name && `(${deviceInfo.cuda_device_name})`}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Remotion Device */}
                            <div className="setting-group">
                                <label>Remotion Rendering Device <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>(Future)</span></label>
                                {deviceInfo && (
                                    <div className="device-selector">
                                        <button
                                            className={`device-btn ${settings.remotionDevice === 'cpu' ? 'active' : ''}`}
                                            onClick={() => updateSettings({ remotionDevice: 'cpu' })}
                                        >
                                            💻 CPU
                                        </button>
                                        <button
                                            className={`device-btn ${settings.remotionDevice === 'cuda' ? 'active' : ''}`}
                                            onClick={() => updateSettings({ remotionDevice: 'cuda' })}
                                            disabled={!deviceInfo.cuda_available}
                                            title={!deviceInfo.cuda_available ? 'GPU not available' : deviceInfo.cuda_device_name || ''}
                                        >
                                            🚀 GPU {deviceInfo.cuda_available && deviceInfo.cuda_device_name && `(${deviceInfo.cuda_device_name})`}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {isSwitchingDevice && <div className="device-status">Switching device...</div>}
                        </div>
                    )}

                    {/* Appearance */}
                    {activeSection === 'appearance' && (
                        <div className="settings-section">
                            <h2>Appearance</h2>

                            <div className="setting-group">
                                <label>Theme</label>
                                <select value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as any })}>
                                    <option value="dark">Dark</option>
                                    <option value="light">Light</option>
                                    <option value="auto">Auto (System)</option>
                                </select>
                            </div>

                            <div className="setting-group">
                                <label>Accent Color</label>
                                <input
                                    type="color"
                                    value={settings.accentColor}
                                    onChange={(e) => updateSettings({ accentColor: e.target.value })}
                                />
                            </div>

                            <div className="setting-group">
                                <label>Font Size</label>
                                <select value={settings.fontSize} onChange={(e) => updateSettings({ fontSize: e.target.value as any })}>
                                    <option value="small">Small</option>
                                    <option value="medium">Medium</option>
                                    <option value="large">Large</option>
                                </select>
                            </div>

                            <div className="setting-group">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={settings.compactMode}
                                        onChange={(e) => updateSettings({ compactMode: e.target.checked })}
                                    />
                                    Compact Mode
                                </label>
                                <p className="setting-description">Reduce spacing and padding for a more compact interface</p>
                            </div>
                        </div>
                    )}

                    {/* API & Backend */}
                    {activeSection === 'api' && (
                        <div className="settings-section">
                            <h2>API & Backend</h2>

                            <div className="setting-group">
                                <label>API Base URL</label>
                                <input
                                    type="text"
                                    value={settings.apiBaseUrl}
                                    onChange={(e) => updateSettings({ apiBaseUrl: e.target.value })}
                                    placeholder="http://localhost:8000"
                                />
                            </div>

                            <div className="setting-group">
                                <label>Request Timeout (ms)</label>
                                <input
                                    type="number"
                                    value={settings.requestTimeout}
                                    onChange={(e) => updateSettings({ requestTimeout: parseInt(e.target.value) })}
                                    min="1000"
                                    step="1000"
                                />
                            </div>
                        </div>
                    )}

                    {/* Audio & Transcription */}
                    {activeSection === 'audio' && (
                        <div className="settings-section">
                            <h2>Audio & Transcription</h2>

                            <div className="setting-group">
                                <label>Default Language</label>
                                <select value={settings.defaultLanguage} onChange={(e) => updateSettings({ defaultLanguage: e.target.value })}>
                                    <option value="en">English</option>
                                    <option value="es">Spanish</option>
                                    <option value="fr">French</option>
                                    <option value="de">German</option>
                                    <option value="ja">Japanese</option>
                                    <option value="zh">Chinese</option>
                                </select>
                            </div>

                            <div className="setting-group">
                                <label>Default Segmentation Mode</label>
                                <select value={settings.defaultSegmentationMode} onChange={(e) => updateSettings({ defaultSegmentationMode: e.target.value as any })}>
                                    <option value="auto">Auto (Whisper Default)</option>
                                    <option value="word_count">By Word Count</option>
                                    <option value="sentence">By Sentence</option>
                                </select>
                            </div>

                            <div className="setting-group">
                                <label>Default Words per Segment: {settings.defaultWordsPerSegment}</label>
                                <input
                                    type="range"
                                    min="1"
                                    max="15"
                                    value={settings.defaultWordsPerSegment}
                                    onChange={(e) => updateSettings({ defaultWordsPerSegment: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>
                    )}


                </div>
            </div>

            <style>{`
        .settings-page {
          padding: 2rem;
          max-width: 1400px;
          margin: 0 auto;
        }

        .settings-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 2rem;
          padding-bottom: 1.5rem;
          border-bottom: 2px solid var(--border-color);
        }

        .settings-header h1 {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin: 0 0 0.5rem 0;
          font-size: 2rem;
        }

        .settings-header p {
          margin: 0;
          color: var(--text-secondary);
        }

        .header-actions {
          display: flex;
          gap: 0.75rem;
        }

        .settings-layout {
          display: grid;
          grid-template-columns: 250px 1fr;
          gap: 2rem;
        }

        .settings-sidebar {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .sidebar-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          background: var(--bg-tertiary);
          border: 2px solid transparent;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }

        .sidebar-item:hover {
          background: var(--bg-primary);
          color: var(--text-primary);
        }

        .sidebar-item.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        .settings-content {
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
          padding: 2rem;
        }

        .settings-section h2 {
          margin: 0 0 1.5rem 0;
          font-size: 1.5rem;
        }

        .setting-group {
          margin-bottom: 2rem;
        }

        .setting-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
          color: var(--text-primary);
        }

        .setting-description {
          margin: 0.5rem 0 0 0;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .setting-group input[type="text"],
        .setting-group input[type="number"],
        .setting-group select {
          width: 100%;
          max-width: 400px;
        }

        .setting-group input[type="range"] {
          width: 100%;
          max-width: 400px;
        }

        .setting-group input[type="color"] {
          width: 100px;
          height: 50px;
          border: 2px solid var(--border-color);
          border-radius: var(--radius-sm);
          cursor: pointer;
        }

        .setting-group input[type="checkbox"] {
          margin-right: 0.5rem;
        }

        .device-selector {
          display: flex;
          gap: 1rem;
          margin-top: 0.75rem;
        }

        .device-btn {
          flex: 1;
          max-width: 200px;
          padding: 1rem;
          background: var(--bg-primary);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .device-btn:hover:not(:disabled) {
          border-color: var(--primary);
          background: rgba(99, 102, 241, 0.1);
        }

        .device-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        .device-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .device-status {
          margin-top: 0.5rem;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }

        /* Voice Management Layout */
        .voice-management-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
          margin-bottom: 2rem;
        }

        /* Upload Section */
        .voice-upload-section h3 {
          margin: 0 0 0.5rem 0;
          font-size: 1.1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .section-desc {
          margin: 0 0 1rem 0;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .upload-dropzone {
          border: 2px dashed var(--border-color);
          border-radius: var(--radius-lg);
          padding: 2rem;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          background: var(--bg-primary);
        }

        .upload-dropzone:hover {
          border-color: var(--primary);
          background: rgba(99, 102, 241, 0.05);
        }

        .upload-dropzone.dragging {
          border-color: var(--primary);
          background: rgba(99, 102, 241, 0.1);
          border-style: solid;
          transform: scale(1.02);
        }

        .upload-dropzone.has-file {
          border-color: #10b981;
          background: rgba(16, 185, 129, 0.05);
        }

        .upload-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }

        .upload-text {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .upload-text strong {
          color: var(--text-primary);
          font-size: 1rem;
        }

        .upload-text span {
          color: var(--text-secondary);
          font-size: 0.85rem;
        }

        .upload-formats {
          margin-top: 0.75rem;
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .upload-actions {
          margin-top: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .voice-name-input {
          padding: 0.75rem;
          border-radius: var(--radius-md);
          border: 1px solid var(--border-color);
          background: var(--bg-primary);
          color: var(--text-primary);
          font-size: 0.9rem;
        }

        .upload-buttons {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 0.5rem;
        }

        .btn-upload {
          padding: 0.75rem 1.5rem;
          background: linear-gradient(135deg, var(--primary) 0%, #764ba2 100%);
          color: white;
          border-radius: var(--radius-md);
          font-weight: 600;
          transition: all 0.2s ease;
        }

        .btn-upload:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
        }

        .btn-upload:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-cancel {
          padding: 0.75rem 1rem;
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          border-radius: var(--radius-md);
          transition: all 0.2s ease;
        }

        .btn-cancel:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        /* Voice Library Section */
        .voice-library-section {
          background: var(--bg-primary);
          border-radius: var(--radius-lg);
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .library-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: pointer;
          user-select: none;
          margin-bottom: 1rem;
        }

        .library-header-static {
          display: flex;
          align-items: center;
          margin-bottom: 1rem;
        }

        .library-header h3, .library-header-static h3 {
          margin: 0;
          font-size: 1.1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .toggle-btn {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--bg-tertiary);
          color: var(--text-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          transition: all 0.2s ease;
        }

        .toggle-btn:hover {
          background: var(--primary);
          color: white;
        }

        .voice-library-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          max-height: 280px;
          overflow-y: auto;
          flex: 1;
        }

        .voice-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1rem;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          transition: all 0.2s ease;
        }

        .voice-card:hover {
          background: var(--bg-secondary);
          transform: translateX(4px);
        }

        .voice-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex: 1;
        }

        .voice-icon {
          font-size: 1.2rem;
        }

        .voice-name {
          font-size: 0.9rem;
          color: var(--text-primary);
          font-weight: 500;
        }

        .voice-actions {
          display: flex;
          gap: 0.5rem;
          opacity: 0.7;
          transition: opacity 0.2s ease;
        }

        .voice-card:hover .voice-actions {
          opacity: 1;
        }

        .btn-edit, .btn-delete {
          padding: 0.4rem 0.6rem;
          background: transparent;
          border-radius: var(--radius-sm);
          font-size: 1rem;
          transition: all 0.2s ease;
        }

        .btn-edit:hover {
          background: rgba(99, 102, 241, 0.1);
          transform: scale(1.1);
        }

        .btn-delete:hover {
          background: rgba(239, 68, 68, 0.1);
          transform: scale(1.1);
        }

        .voice-edit-mode {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          width: 100%;
        }

        .voice-edit-input {
          flex: 1;
          padding: 0.5rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--primary);
          background: var(--bg-primary);
          color: var(--text-primary);
          font-size: 0.9rem;
        }

        .btn-save, .btn-cancel-edit {
          padding: 0.4rem 0.6rem;
          border-radius: var(--radius-sm);
          font-size: 1rem;
          transition: all 0.2s ease;
        }

        .btn-save {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }

        .btn-save:hover {
          background: rgba(16, 185, 129, 0.2);
        }

        .btn-cancel-edit {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .btn-cancel-edit:hover {
          background: rgba(239, 68, 68, 0.2);
        }

        /* Responsive */
        @media (max-width: 968px) {
          .voice-management-layout {
            grid-template-columns: 1fr;
          }
        }

        .voice-upload-controls input[type="text"] {
          max-width: 100%;
        }

        .btn-apply-all {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          background: linear-gradient(135deg, var(--primary) 0%, #764ba2 100%);
          color: white;
          border-radius: var(--radius-md);
          font-size: 0.9rem;
          font-weight: 500;
          transition: all 0.2s ease;
        }

        .btn-apply-all:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
        }

        @media (max-width: 968px) {
          .settings-layout {
            grid-template-columns: 1fr;
          }

          .settings-sidebar {
            flex-direction: row;
            overflow-x: auto;
          }

          .sidebar-item {
            white-space: nowrap;
          }
        }
      `}</style>
        </div>
    );
}
