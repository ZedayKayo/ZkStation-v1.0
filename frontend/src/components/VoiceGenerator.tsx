import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, Settings, Sparkles, Clock, SendHorizontal, Trash2 } from 'lucide-react';
import { useEditor } from '../contexts/EditorContext';
import SaveButton from './SaveButton';
import './styles/VoiceGenerator.css';

interface Voice {
  name: string;
  id: string;
}

interface Preset {
  exaggeration: number;
  cfg_weight: number;
}

interface GeneratedVoice {
  id: string;
  filename: string;
  url: string;
  text: string;
  timestamp: number;
  voice: string;
}

export default function VoiceGenerator() {
  const [text, setText] = useState('');
  const [voices, setVoices] = useState<string[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [presets, setPresets] = useState<Record<string, Preset>>({});
  const [selectedPreset, setSelectedPreset] = useState('Narrator Standard');
  const [exaggeration, setExaggeration] = useState(0.5);
  const [cfgWeight, setCfgWeight] = useState(0.5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [history, setHistory] = useState<GeneratedVoice[]>(() => {
    const saved = localStorage.getItem('voiceHistory');
    return saved ? JSON.parse(saved) : [];
  });

  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [previewCache, setPreviewCache] = useState<Record<string, string>>({});
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string>('');

  const API_URL = 'http://localhost:8000';
  const audioRef = useRef<HTMLAudioElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const { addGeneratedVoice, switchToTab, pendingScript, setPendingScript, currentGenerationId, setCurrentGenerationId } = useEditor();

  // Handle pending script from ScriptEditor
  useEffect(() => {
    if (pendingScript) {
      try {
        // Try to parse as JSON
        const parsed = JSON.parse(pendingScript);

        // Extract text from JSON format (intro + content + outro)
        let extractedText = '';
        if (parsed.intro) extractedText += parsed.intro + '\n\n';
        if (parsed.content) extractedText += parsed.content + '\n\n';
        if (parsed.outro) extractedText += parsed.outro;

        // Set the text and clear pending script
        setText(extractedText.trim());
        setPendingScript(null);
      } catch (e) {
        // If not JSON, use as plain text
        setText(pendingScript);
        setPendingScript(null);
      }
    }
  }, [pendingScript, setPendingScript]);

  // Load state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem('voiceGeneratorState');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.text) setText(parsed.text);
        if (parsed.selectedVoice) setSelectedVoice(parsed.selectedVoice);
        if (parsed.selectedPreset) setSelectedPreset(parsed.selectedPreset);
        if (parsed.exaggeration !== undefined) setExaggeration(parsed.exaggeration);
        if (parsed.cfgWeight !== undefined) setCfgWeight(parsed.cfgWeight);
      } catch (e) {
        console.error('Failed to load saved state:', e);
      }
    }
  }, []);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    const stateToSave = {
      text,
      selectedVoice,
      selectedPreset,
      exaggeration,
      cfgWeight
    };
    localStorage.setItem('voiceGeneratorState', JSON.stringify(stateToSave));
  }, [text, selectedVoice, selectedPreset, exaggeration, cfgWeight]);

  useEffect(() => {
    fetchVoices();
    fetch(`${API_URL}/presets`)
      .then(res => res.json())
      .then(data => setPresets(data.presets))
      .catch(err => console.error('Failed to fetch presets:', err));
  }, []);

  useEffect(() => {
    localStorage.setItem('voiceHistory', JSON.stringify(history));
  }, [history]);

  const fetchVoices = () => {
    fetch(`${API_URL}/voices`)
      .then(res => res.json())
      .then(data => {
        setVoices(data.voices);
        if (data.voices.length > 0 && !selectedVoice) setSelectedVoice(data.voices[0]);
      })
      .catch(err => console.error('Failed to fetch voices:', err));
  };

  const handlePresetChange = (presetName: string) => {
    setSelectedPreset(presetName);
    if (presets[presetName]) {
      setExaggeration(presets[presetName].exaggeration);
      setCfgWeight(presets[presetName].cfg_weight);
    }
  };

  const handleGenerate = async () => {
    if (!text) return;

    setIsGenerating(true);
    setError(null);
    setAudioUrl(null);
    setStatusMessage('Starting...');

    try {
      const response = await fetch(`${API_URL}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voice: selectedVoice,
          exaggeration,
          cfg_weight: cfgWeight,
          generation_id: currentGenerationId  // Pass generation ID from context
        })
      });

      if (!response.ok) throw new Error('Generation failed');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Failed to read response stream');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.status === 'processing' || data.status === 'starting') {
              setStatusMessage(data.message);
            } else if (data.status === 'complete') {
              const fullAudioUrl = `${API_URL}${data.audio_url}`;
              setAudioUrl(fullAudioUrl);
              setStatusMessage('Done!');

              const newHistoryItem: GeneratedVoice = {
                id: Date.now().toString(),
                filename: `voice_${Date.now()}.wav`,
                url: fullAudioUrl,
                text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
                timestamp: Date.now(),
                voice: selectedVoice
              };

              const updatedHistory = [newHistoryItem, ...history].slice(0, 3);
              setHistory(updatedHistory);
            } else if (data.status === 'error') {
              throw new Error(data.message);
            }
          } catch (e) {
            console.error('Error parsing stream:', e);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
      setStatusMessage('');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAudio = async (location: 'assets' | 'remotion' | 'both') => {
    if (!audioUrl) return;

    setIsSaving(true);
    try {
      const filename = audioUrl.split('/').pop() || `voice_${Date.now()}.wav`;
      const sourcePath = audioUrl.replace(API_URL, '');

      const response = await fetch(`${API_URL}/assets/save-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_path: `backend${sourcePath}`,
          filename,
          category: 'voices',
          save_to: location,
          generation_id: currentGenerationId  // Pass generation ID
        })
      });

      if (response.ok) {
        setSaveMessage(`✅ Saved to ${location}!`);
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error('Save failed');
      }
    } catch (err) {
      console.error('Save error:', err);
      setSaveMessage('❌ Failed to save audio');
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreviewVoice = async (voiceName: string) => {
    if (previewingVoice === voiceName) {
      setPreviewingVoice(null);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.currentTime = 0;
      }
      return;
    }

    if (previewCache[voiceName]) {
      setPreviewingVoice(voiceName);
      if (previewAudioRef.current) {
        previewAudioRef.current.src = previewCache[voiceName];
        previewAudioRef.current.play().catch(err => console.error('Audio play failed:', err));
      }
      return;
    }

    setIsGeneratingPreview(true);
    setPreviewingVoice(voiceName);

    try {
      const previewName = voiceName
        .replace(/_voice\.(wav|mp3|m4a)$/i, '')
        .replace(/\.(wav|mp3|m4a)$/i, '')
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('_') + '.wav';

      const previewUrl = `${API_URL}/preview/${previewName}`;
      const response = await fetch(previewUrl);

      if (!response.ok) throw new Error('Preview file not found');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setPreviewCache(prev => ({ ...prev, [voiceName]: url }));

      if (previewAudioRef.current) {
        previewAudioRef.current.src = url;
        previewAudioRef.current.play().catch(err => console.error('Audio play failed:', err));
      }
    } catch (err: any) {
      console.error('Preview error:', err);
      setPreviewingVoice(null);
      setError('Preview not available for this voice');
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className="voice-generator card">
      <div className="vg-header">
        <h2>🎙️ Voice Generator</h2>
        {error && <div className="error-message-header">{error}</div>}
        {saveMessage && <div className="save-message-header">{saveMessage}</div>}
        <span className="status-badge">
          {isGenerating ? (statusMessage || 'Generating...') : 'Ready'}
        </span>
      </div>

      <div className="vg-split-layout">
        <div className="vg-left-panel">
          <div className="voice-preset-row">
            <div className="input-group">
              <label>Voice</label>
              <div className="voice-selector-wrapper">
                <select
                  className="voice-select"
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                >
                  {voices.map((v) => (
                    <option key={v} value={v}>
                      {v.replace(/_/g, ' ').replace(/\.(wav|mp3|m4a)$/i, '')}
                    </option>
                  ))}
                </select>
                <button
                  className="preview-btn"
                  onClick={() => handlePreviewVoice(selectedVoice)}
                  disabled={!selectedVoice || isGeneratingPreview}
                  title="Preview voice"
                >
                  {previewingVoice === selectedVoice ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
            </div>

            <div className="input-group">
              <label>Preset</label>
              <select value={selectedPreset} onChange={(e) => handlePresetChange(e.target.value)}>
                {Object.keys(presets).map((preset) => (
                  <option key={preset} value={preset}>{preset}</option>
                ))}
                <option value="Custom">Custom</option>
              </select>
            </div>
          </div>

          <div className="input-group">
            <label>Text to Narrate</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter text to narrate..."
              rows={8}
            />
          </div>

          <div className="sliders-group">
            <div className="slider-item">
              <label>Exaggeration: {exaggeration}</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={exaggeration}
                onChange={(e) => {
                  setExaggeration(parseFloat(e.target.value));
                  setSelectedPreset('Custom');
                }}
              />
            </div>
            <div className="slider-item">
              <label>Stability: {cfgWeight}</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={cfgWeight}
                onChange={(e) => {
                  setCfgWeight(parseFloat(e.target.value));
                  setSelectedPreset('Custom');
                }}
              />
            </div>
          </div>

          <button
            className="btn-primary generate-btn"
            onClick={handleGenerate}
            disabled={isGenerating || !text}
          >
            {isGenerating ? 'Generating Audio...' : '✨ Generate Voice'}
          </button>
        </div>

        <div className="vg-right-panel">
          <div className="output-container">
            {!audioUrl && !isGenerating && history.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🎵</div>
                <h3>No Audio Yet</h3>
                <p>Generate your first voice audio to see it here</p>
              </div>
            )}

            {isGenerating && (
              <div className="generating-state">
                <div className="spinner"></div>
                <h3>Generating Audio...</h3>
                <p>{statusMessage}</p>
              </div>
            )}

            {audioUrl && (
              <div className="audio-player">
                <h3>✨ Latest Generation</h3>
                <audio ref={audioRef} controls src={audioUrl} autoPlay />
                <button
                  className="btn-send-to-captions"
                  onClick={() => {
                    addGeneratedVoice({
                      id: Date.now().toString(),
                      filename: `voice_${Date.now()}.wav`,
                      url: audioUrl,
                      text: text,
                      timestamp: Date.now(),
                      voice: selectedVoice
                    });
                    switchToTab('captions');
                  }}
                >
                  <SendHorizontal size={16} />
                  Transcribe
                </button>
                <div style={{ marginTop: '0.75rem' }}>
                  <SaveButton
                    onSave={handleSaveAudio}
                    disabled={!audioUrl}
                    isSaving={isSaving}
                  />
                </div>
              </div>
            )}

            {history.length > 0 && (
              <div className="history-section">
                <h3>📜 Recent Generations</h3>
                <div className="history-list">
                  {history.map((item) => (
                    <div key={item.id} className="history-item">
                      <div className="history-info">
                        <div className="history-text">{item.text}</div>
                        <div className="history-meta">
                          <span className="history-voice">{item.voice.replace(/_/g, ' ').replace(/\.(wav|mp3|m4a)$/i, '')}</span>
                          <span className="history-time">{new Date(item.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>
                      <div className="history-audio-row">
                        <audio controls src={item.url} preload="none" />
                        <button
                          className="btn-send-caption-small"
                          onClick={() => {
                            addGeneratedVoice(item);
                            switchToTab('captions');
                          }}
                          title="Send to Captions & Transcribe"
                        >
                          <SendHorizontal size={14} />
                          <span>Transcribe</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <audio
        ref={previewAudioRef}
        onEnded={() => setPreviewingVoice(null)}
        style={{ display: 'none' }}
      />
    </div>
  );
}
