import { useState, useRef, useEffect } from 'react';
import { useEditor } from '../contexts/EditorContext';
import { Wand2, Upload, Play, Pause } from 'lucide-react';
import SaveButton from './SaveButton';
import './styles/CaptionGenerator.css';

interface Caption {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
}

export default function CaptionGenerator() {
  // Auto-Transcription State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionResult, setTranscriptionResult] = useState<Caption[] | null>(null);
  const [language, setLanguage] = useState('en');
  const [showUpload, setShowUpload] = useState(true);
  const [segmentationMode, setSegmentationMode] = useState('auto');
  const [wordsPerSegment, setWordsPerSegment] = useState(5);

  // Preview Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [activeCaptionId, setActiveCaptionId] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string>('');
  const captionListRef = useRef<HTMLDivElement>(null);

  // Access shared editor context
  const { generatedVoices } = useEditor();

  // Load state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem('captionGeneratorState');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.segmentationMode) setSegmentationMode(parsed.segmentationMode);
        if (parsed.wordsPerSegment) setWordsPerSegment(parsed.wordsPerSegment);
        if (parsed.transcriptionResult) setTranscriptionResult(parsed.transcriptionResult);
      } catch (e) {
        console.error('Failed to load saved state:', e);
      }
    }
  }, []);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    const stateToSave = {
      language,
      segmentationMode,
      wordsPerSegment,
      transcriptionResult
    };
    localStorage.setItem('captionGeneratorState', JSON.stringify(stateToSave));
  }, [language, segmentationMode, wordsPerSegment, transcriptionResult]);

  // Create audio URL when audioFile changes
  useEffect(() => {
    if (audioFile) {
      const url = URL.createObjectURL(audioFile);
      setAudioUrl(url);

      // Cleanup function to revoke the URL when component unmounts or audioFile changes
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setAudioUrl(null);
    }
  }, [audioFile]);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudioFile(file);
    }
  };

  const handleTranscribe = async () => {
    if (!audioFile) return;

    setIsTranscribing(true);
    setTranscriptionResult(null);

    try {
      // Create FormData to send audio file
      const formData = new FormData();
      formData.append('file', audioFile);
      if (language !== 'en') {
        formData.append('language', language);
      }
      formData.append('segmentation_mode', segmentationMode);
      formData.append('words_per_segment', wordsPerSegment.toString());

      // Call transcription API
      const response = await fetch('http://localhost:8000/transcribe', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Transcription failed: ${response.statusText}`);
      }

      const data = await response.json();

      // Convert API response to Caption format
      const captions: Caption[] = data.segments.map((seg: any) => ({
        id: seg.id,
        text: seg.text,
        startTime: seg.start_time,
        endTime: seg.end_time
      }));

      setTranscriptionResult(captions);
      console.log(`✓ Transcribed ${captions.length} segments in ${data.duration}s`);

    } catch (err) {
      console.error('Transcription error:', err);
      alert(`Transcription failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSaveCaptions = async (location: 'assets' | 'remotion' | 'both') => {
    const captionsToSave = transcriptionResult;
    if (!captionsToSave || captionsToSave.length === 0) return;

    setIsSaving(true);
    setSaveMessage('');
    try {
      const captionData = {
        captions: captionsToSave,
        metadata: {
          created: new Date().toISOString(),
          count: captionsToSave.length,
          duration: duration
        }
      };

      const response = await fetch('http://localhost:8000/assets/save-captions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: captionData,
          save_to: location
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
      setSaveMessage('❌ Failed to save captions');
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  // Preview Player Handlers
  const handlePlayPause = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current || !transcriptionResult) return;

    const time = audioRef.current.currentTime;
    setCurrentTime(time);

    // Find active caption based on current time
    const activeCaption = transcriptionResult.find(
      cap => time >= cap.startTime && time <= cap.endTime
    );

    if (activeCaption && activeCaption.id !== activeCaptionId) {
      setActiveCaptionId(activeCaption.id);

      // Auto-scroll to active caption
      if (captionListRef.current) {
        const activeCaptionElement = captionListRef.current.querySelector(
          `[data-caption-id="${activeCaption.id}"]`
        );
        if (activeCaptionElement) {
          activeCaptionElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const newTime = parseFloat(e.target.value);
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleSpeedChange = (speed: number) => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const handleCaptionClick = (caption: Caption) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = caption.startTime;
    setCurrentTime(caption.startTime);
  };

  // Effect to handle audio ended
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
    };

    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  return (
    <div className="caption-generator">
      {/* Header */}
      <div className="caption-header">
        <div className="header-title">
          <Wand2 size={20} />
          <h2>Auto-Transcribe Captions</h2>
        </div>
        {saveMessage && <div className="save-message-header">{saveMessage}</div>}
        <div style={{ marginLeft: 'auto' }}>
          <SaveButton
            onSave={handleSaveCaptions}
            disabled={!transcriptionResult || transcriptionResult.length === 0}
            isSaving={isSaving}
          />
        </div>
      </div>

      <div className="caption-content split-layout">
        {/* LEFT - Upload & Settings */}
        <div className="controls-panel">
          {/* Upload Audio - Collapsible Row Layout */}
          <div className="section">
            <div className="section-header" onClick={() => setShowUpload(!showUpload)}>
              <h3>📁 Audio & Language</h3>
              <button className="toggle-btn">{showUpload ? '−' : '+'}</button>
            </div>
            {showUpload && (
              <div className="upload-row">
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Language</label>
                  <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ja">Japanese</option>
                    <option value="zh">Chinese</option>
                  </select>
                </div>

                <div className="upload-zone-compact" style={{ flex: 1 }}>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioUpload}
                    id="audio-upload"
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="audio-upload" className="upload-label-compact">
                    <Upload size={20} />
                    <span>{audioFile ? (audioFile.name.length > 12 ? audioFile.name.substring(0, 12) + '...' : audioFile.name) : 'Choose File'}</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Segmentation Controls */}
          <div className="section">
            <div className="input-group">
              <label>Segmentation Mode</label>
              <select value={segmentationMode} onChange={(e) => setSegmentationMode(e.target.value)}>
                <option value="auto">Auto (Whisper Default)</option>
                <option value="word_count">By Word Count</option>
                <option value="sentence">By Sentence</option>
              </select>
            </div>

            {segmentationMode === 'word_count' && (
              <div className="input-group">
                <label>Words per Segment: {wordsPerSegment}</label>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={wordsPerSegment}
                  onChange={(e) => setWordsPerSegment(parseInt(e.target.value))}
                />
              </div>
            )}
          </div>

          {/* Segmentation Info */}
          <div className="section">
            <h3>ℹ️ Segmentation Info</h3>
            <div className="info-box">
              {segmentationMode === 'auto' && (
                <p>Whisper will automatically segment based on natural speech pauses and context.</p>
              )}
              {segmentationMode === 'word_count' && (
                <p>Captions will be split every {wordsPerSegment} word{wordsPerSegment !== 1 ? 's' : ''}.</p>
              )}
              {segmentationMode === 'sentence' && (
                <p>Captions will be split at sentence boundaries (periods, exclamation marks, question marks).</p>
              )}
            </div>
          </div>

          {/* Recent Voice Generations */}
          <div className="section">
            <h3>🎤 Recent Voices ({generatedVoices.length})</h3>
            {generatedVoices.length === 0 ? (
              <div className="empty-voices-state">
                <p>No voices yet</p>
                <small>Generate in Voice tab → Send to Captions</small>
              </div>
            ) : (
              <div className="recent-voices-list">
                {generatedVoices.slice(0, 5).map((voice) => (
                  <div
                    key={voice.id}
                    className="recent-voice-item"
                    onClick={() => {
                      // Create a File object from the URL
                      fetch(voice.url)
                        .then(res => res.blob())
                        .then(blob => {
                          const file = new File([blob], voice.filename, { type: 'audio/wav' });
                          setAudioFile(file);
                        });
                    }}
                  >
                    <div className="voice-text">{voice.text.substring(0, 35)}{voice.text.length > 35 ? '...' : ''}</div>
                    <audio controls src={voice.url} preload="none" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {audioFile && (
            <div className="selected-file-info">
              <span className="file-icon">🎵</span>
              <span className="file-name">{audioFile.name}</span>
            </div>
          )}

          <button
            className="btn-primary generate-btn"
            onClick={handleTranscribe}
            disabled={!audioFile || isTranscribing}
          >
            {isTranscribing ? '🔄 Transcribing...' : '✨ Transcribe Audio'}
          </button>
        </div>

        {/* RIGHT - Results */}
        <div className="result-panel">
          {!transcriptionResult && !isTranscribing && (
            <div className="empty-state">
              <div className="empty-icon">🎤</div>
              <h3>No Transcription Yet</h3>
              <p>Upload audio and click transcribe</p>
            </div>
          )}

          {isTranscribing && (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Transcribing audio...</p>
            </div>
          )}

          {transcriptionResult && (
            <div className="transcription-result">
              {/* Preview Player */}
              <div className="preview-player">
                <h3>🎧 Preview & Test Sync</h3>

                {/* Hidden Audio Element */}
                {audioUrl && (
                  <audio
                    ref={audioRef}
                    src={audioUrl}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                  />
                )}

                {/* Playback Controls */}
                <div className="audio-controls">
                  <button
                    className="control-btn play-pause-btn"
                    onClick={handlePlayPause}
                  >
                    {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                  </button>

                  {/* Seek Bar */}
                  <div className="seek-container">
                    <span className="time-display">{formatTime(currentTime)}</span>
                    <input
                      type="range"
                      className="seek-bar"
                      min="0"
                      max={duration || 0}
                      step="0.1"
                      value={currentTime}
                      onChange={handleSeek}
                    />
                    <span className="time-display">{formatTime(duration)}</span>
                  </div>

                  {/* Playback Speed */}
                  <select
                    className="speed-selector"
                    value={playbackSpeed}
                    onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                  >
                    <option value="0.5">0.5x</option>
                    <option value="0.75">0.75x</option>
                    <option value="1">1x</option>
                    <option value="1.25">1.25x</option>
                    <option value="1.5">1.5x</option>
                    <option value="2">2x</option>
                  </select>
                </div>
              </div>

              {/* Caption List with Sync */}
              <div className="result-header">
                <h3>Captions ({transcriptionResult.length})</h3>
              </div>

              <div className="caption-preview-list" ref={captionListRef}>
                {transcriptionResult.map((caption) => (
                  <div
                    key={caption.id}
                    data-caption-id={caption.id}
                    className={`caption-preview-item ${activeCaptionId === caption.id ? 'active' : ''}`}
                    onClick={() => handleCaptionClick(caption)}
                  >
                    <div className="caption-preview-time">
                      {caption.startTime.toFixed(1)}s - {caption.endTime.toFixed(1)}s
                    </div>
                    <div className="caption-preview-text">{caption.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
