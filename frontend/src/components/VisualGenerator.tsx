import { useState, useEffect } from 'react';
import { Loader2, Image as ImageIcon, Sticker, Sparkles, Search, X, Check } from 'lucide-react';
import { useEditor } from '../contexts/EditorContext';
import SaveButton from './SaveButton';
import './styles/VisualGenerator.css';

interface Caption {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
}

interface GIFItem {
  id: string;
  title: string;
  url: string;
  preview_url: string;
  width: string;
  height: string;
  username?: string;
  rating?: string;
}

interface VisualMetadata {
  type: string;
  keywords: string[];
  url: string;
  localPath?: string;
  start: number;
  end: number;
  position: string;
  opacity: number;
}

interface CaptionWithVisuals extends Caption {
  visuals?: VisualMetadata[];
  keywords?: string[];
  suggested_gifs?: GIFItem[];
}

export default function VisualGenerator() {
  const [activeSubTab, setActiveSubTab] = useState<'timeline' | 'image' | 'sticker'>('timeline');
  const { generatedVoices } = useEditor();

  // Timeline State
  const [captions, setCaptions] = useState<CaptionWithVisuals[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GIFItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [visualType, setVisualType] = useState<'gif' | 'sticker'>('sticker'); // Default to sticker

  // Image Generation State (keeping existing functionality)
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageModel, setImageModel] = useState('flux');
  const [imageWidth, setImageWidth] = useState(1024);
  const [imageHeight, setImageHeight] = useState(1024);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  // Sticker Search State (keeping existing functionality)
  const [stickerQuery, setStickerQuery] = useState('');
  const [stickers, setStickers] = useState<GIFItem[]>([]);
  const [isSearchingStickers, setIsSearchingStickers] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<GIFItem | null>(null);
  const [stickerRating, setStickerRating] = useState<'g' | 'pg' | 'pg-13' | 'r'>('g');
  const [stickerLimit, setStickerLimit] = useState(20);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const API_URL = 'http://localhost:8000';

  const imageModels = [
    { value: 'flux', label: 'Flux (Default)' },
    { value: 'flux-realism', label: 'Flux Realism' },
    { value: 'flux-anime', label: 'Flux Anime' },
    { value: 'flux-3d', label: 'Flux 3D' },
  ];

  const dimensionPresets = [
    { width: 1024, height: 1024, label: 'Square (1024x1024)' },
    { width: 1920, height: 1080, label: 'Landscape (1920x1080)' },
    { width: 1080, height: 1920, label: 'Portrait (1080x1920)' },
  ];

  // Load captions from recent voice generation
  useEffect(() => {
    if (generatedVoices.length > 0 && captions.length === 0) {
      // Try to load captions from localStorage (from CaptionGenerator)
      const savedCaptions = localStorage.getItem('captionGeneratorState');
      if (savedCaptions) {
        try {
          const parsed = JSON.parse(savedCaptions);
          if (parsed.transcriptionResult && parsed.transcriptionResult.length > 0) {
            setCaptions(parsed.transcriptionResult.map((cap: any) => ({
              id: cap.id,
              text: cap.text,
              startTime: cap.startTime,
              endTime: cap.endTime,
              visuals: [],
              keywords: [],
              suggested_gifs: []
            })));
          }
        } catch (e) {
          console.error('Failed to load captions:', e);
        }
      }
    }
  }, [generatedVoices, captions.length]);

  const handleAnalyzeCaptions = async () => {
    if (captions.length === 0) {
      setError('No captions to analyze. Please generate captions first.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/visuals/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          captions: captions.map(c => ({
            text: c.text,
            startTime: c.startTime,
            endTime: c.endTime
          })),
          max_keywords: 3,
          gifs_per_segment: 3
        })
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const data = await response.json();

      // Update captions with analysis results
      const updatedCaptions = captions.map((cap, index) => {
        const analyzed = data.segments[index];
        return {
          ...cap,
          keywords: analyzed.keywords,
          suggested_gifs: analyzed.suggested_gifs
        };
      });

      setCaptions(updatedCaptions);
      console.log('✓ Analysis complete:', data);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze captions');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearchGIFs = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setError(null);

    try {
      // Use different endpoint based on visual type
      const endpoint = visualType === 'sticker'
        ? `${API_URL}/visuals/search-stickers`
        : `${API_URL}/visuals/search-gifs`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          visualType === 'sticker'
            ? {
              query: searchQuery,
              limit: 10,
              offset: 0,
              rating: 'g'
            }
            : {
              keywords: [searchQuery],
              limit: 10,
              rating: 'g'
            }
        )
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setSearchResults(visualType === 'sticker' ? data.stickers : data.gifs);
    } catch (err: any) {
      setError(err.message || `Failed to search ${visualType}s`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAssignGIF = (gif: GIFItem) => {
    if (!selectedSegmentId) return;

    const updatedCaptions = captions.map(cap => {
      if (cap.id === selectedSegmentId) {
        const visual: VisualMetadata = {
          type: visualType, // Use selected visual type
          keywords: cap.keywords || [],
          url: gif.url,
          start: cap.startTime,
          end: cap.endTime,
          position: 'background',
          opacity: 0.7
        };
        return {
          ...cap,
          visuals: [visual]
        };
      }
      return cap;
    });

    setCaptions(updatedCaptions);
    setSearchResults([]);
    setSearchQuery('');
  };

  const handleRemoveGIF = (captionId: string) => {
    const updatedCaptions = captions.map(cap => {
      if (cap.id === captionId) {
        return {
          ...cap,
          visuals: []
        };
      }
      return cap;
    });
    setCaptions(updatedCaptions);
  };

  const handleSaveVisuals = async (location: 'assets' | 'remotion' | 'both') => {
    if (captions.length === 0) return;

    setIsSaving(true);
    setSaveMessage('');

    try {
      // Calculate duration from captions
      const calculatedDuration = captions.length > 0
        ? Math.max(...captions.map(c => c.endTime))
        : 0;

      const enhancedData = {
        data: {
          captions: captions.map(cap => ({
            id: cap.id,
            text: cap.text,
            startTime: cap.startTime,
            endTime: cap.endTime,
            visuals: cap.visuals || []
          })),
          audio: {
            narration: "audio.wav",
            musicVolume: 0.1,
            narrationVolume: 0.5
          },
          metadata: {
            created: new Date().toISOString(),
            count: captions.length,
            duration: calculatedDuration,
            hasVisuals: captions.some(c => c.visuals && c.visuals.length > 0)
          }
        },
        save_to: location
      };

      // Use save-timeline endpoint for visual timeline data
      const response = await fetch(`${API_URL}/assets/save-timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enhancedData)
      });

      if (response.ok) {
        setSaveMessage(`✅ Saved to ${location}!`);
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error('Save failed');
      }
    } catch (err) {
      console.error('Save error:', err);
      setSaveMessage('❌ Failed to save');
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSegment = captions.find(c => c.id === selectedSegmentId);

  // Image generation handlers (keeping existing functionality)
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;

    setIsGeneratingImage(true);
    setImageError(null);
    setGeneratedImageUrl(null);

    try {
      const response = await fetch(`${API_URL}/visuals/generate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          model: imageModel,
          width: imageWidth,
          height: imageHeight
        })
      });

      if (!response.ok) throw new Error('Image generation failed');

      const data = await response.json();
      setGeneratedImageUrl(data.image_url);
      setImageLoading(true);
    } catch (err: any) {
      setImageError(err.message || 'Failed to generate image');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSaveImage = async (location: 'assets' | 'remotion' | 'both') => {
    if (!generatedImageUrl) return;
    setIsSaving(true);
    setSaveMessage('');
    try {
      const filename = `image_${Date.now()}.png`;
      const response = await fetch(`${API_URL}/assets/save-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_path: generatedImageUrl,
          filename: filename,
          category: 'visuals',
          save_to: location
        })
      });

      if (!response.ok) throw new Error('Failed to save');

      setSaveMessage(`✅ Saved to ${location}!`);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err: any) {
      setSaveMessage(`❌ ${err.message || 'Failed to save'}`)
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  // Sticker search handlers (keeping existing functionality)
  const handleSearchStickers = async () => {
    if (!stickerQuery.trim()) return;

    setIsSearchingStickers(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/visuals/search-stickers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: stickerQuery,
          limit: stickerLimit,
          offset: 0,
          rating: stickerRating
        })
      });

      if (!response.ok) throw new Error('Sticker search failed');

      const data = await response.json();
      setStickers(data.stickers);
    } catch (err: any) {
      setError(err.message || 'Failed to search stickers');
    } finally {
      setIsSearchingStickers(false);
    }
  };

  const handleSaveSticker = async (location: 'assets' | 'remotion' | 'both') => {
    if (!selectedSticker) return;
    setIsSaving(true);
    setSaveMessage('');
    try {
      const ext = selectedSticker.url.split('.').pop()?.split(/[?#]/)[0] || 'gif';
      const filename = `sticker_${selectedSticker.id}_${Date.now()}.${ext}`;

      const response = await fetch(`${API_URL}/assets/save-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_path: selectedSticker.url,
          filename: filename,
          category: 'visuals',
          save_to: location
        })
      });

      if (!response.ok) throw new Error('Failed to save sticker');

      setSaveMessage(`✅ Sticker saved to ${location}!`);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err: any) {
      setSaveMessage(`❌ ${err.message || 'Failed to save sticker'}`);
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="visual-generator">
      {/* Sub-tabs */}
      <div className="visual-sub-tabs">
        <button
          className={`sub-tab-btn ${activeSubTab === 'timeline' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('timeline')}
        >
          <Sparkles size={18} />
          Visual Timeline
        </button>
        <button
          className={`sub-tab-btn ${activeSubTab === 'image' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('image')}
        >
          <ImageIcon size={18} />
          Image Generation
        </button>
        <button
          className={`sub-tab-btn ${activeSubTab === 'sticker' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('sticker')}
        >
          <Sticker size={18} />
          Sticker Search
        </button>
        {saveMessage && <div className="save-message-header">{saveMessage}</div>}
      </div>

      {/* Visual Timeline Tab */}
      {activeSubTab === 'timeline' && (
        <div className="visual-content split-layout">
          {/* LEFT - Caption Timeline */}
          <div className="controls-panel">
            <div className="timeline-header">
              <h3>📝 Caption Segments ({captions.length})</h3>
              <button
                className="btn-primary"
                onClick={handleAnalyzeCaptions}
                disabled={isAnalyzing || captions.length === 0}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={16} className="spinning" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Analyze with AI
                  </>
                )}
              </button>
            </div>

            {/* Visual Type Selector */}
            <div className="visual-type-selector">
              <label>Visual Type:</label>
              <div className="type-toggle">
                <button
                  className={`type-btn ${visualType === 'sticker' ? 'active' : ''}`}
                  onClick={() => setVisualType('sticker')}
                >
                  <Sticker size={16} />
                  Sticker
                </button>
                <button
                  className={`type-btn ${visualType === 'gif' ? 'active' : ''}`}
                  onClick={() => setVisualType('gif')}
                >
                  <ImageIcon size={16} />
                  GIF
                </button>
              </div>
            </div>

            {error && <div className="error-msg">{error}</div>}

            {captions.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">💬</div>
                <h3>No Captions Found</h3>
                <p>Generate captions in the Captions tab first</p>
              </div>
            )}

            <div className="caption-timeline">
              {captions.map((caption) => (
                <div
                  key={caption.id}
                  className={`timeline-segment ${selectedSegmentId === caption.id ? 'selected' : ''} ${caption.visuals && caption.visuals.length > 0 ? 'has-visual' : ''}`}
                  onClick={() => setSelectedSegmentId(caption.id)}
                >
                  <div className="segment-time">
                    {caption.startTime.toFixed(1)}s - {caption.endTime.toFixed(1)}s
                  </div>
                  <div className="segment-text">{caption.text}</div>
                  {caption.keywords && caption.keywords.length > 0 && (
                    <div className="segment-keywords">
                      {caption.keywords.map((kw, i) => (
                        <span key={i} className="keyword-tag">{kw}</span>
                      ))}
                    </div>
                  )}
                  {caption.visuals && caption.visuals.length > 0 && (
                    <div className="segment-visual-indicator">
                      <Check size={14} /> {visualType === 'sticker' ? 'Sticker' : 'GIF'} Assigned
                    </div>
                  )}
                </div>
              ))}
            </div>

            {captions.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <SaveButton
                  onSave={handleSaveVisuals}
                  disabled={isSaving}
                  isSaving={isSaving}
                />
              </div>
            )}
          </div>

          {/* RIGHT - GIF Selection */}
          <div className="result-panel">
            {selectedSegment ? (
              <div className="gif-selection">
                <div className="selection-header">
                  <h3>{visualType === 'sticker' ? '🎭' : '🎬'} {visualType.toUpperCase()} for: "{selectedSegment.text.substring(0, 40)}..."</h3>
                  {selectedSegment.visuals && selectedSegment.visuals.length > 0 && (
                    <button
                      className="btn-secondary"
                      onClick={() => handleRemoveGIF(selectedSegment.id)}
                    >
                      <X size={16} />
                      Remove {visualType === 'sticker' ? 'Sticker' : 'GIF'}
                    </button>
                  )}
                </div>

                {/* Current GIF */}
                {selectedSegment.visuals && selectedSegment.visuals.length > 0 && (
                  <div className="current-gif">
                    <h4>✅ Assigned {visualType === 'sticker' ? 'Sticker' : 'GIF'}</h4>
                    <img src={selectedSegment.visuals[0].url} alt={`Assigned ${visualType}`} />
                  </div>
                )}

                {/* Manual Search */}
                <div className="manual-search">
                  <h4>🔍 Search for Different {visualType === 'sticker' ? 'Sticker' : 'GIF'}</h4>
                  <div className="search-input-group">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearchGIFs()}
                      placeholder={`Search ${visualType}s...`}
                    />
                    <button
                      className="btn-primary"
                      onClick={handleSearchGIFs}
                      disabled={isSearching || !searchQuery.trim()}
                    >
                      {isSearching ? <Loader2 size={16} className="spinning" /> : <Search size={16} />}
                    </button>
                  </div>
                </div>

                {/* AI Suggested GIFs */}
                {selectedSegment.suggested_gifs && selectedSegment.suggested_gifs.length > 0 && (
                  <div className="suggested-gifs">
                    <h4>✨ AI Suggested {visualType === 'sticker' ? 'Stickers' : 'GIFs'}</h4>
                    <div className="gif-grid">
                      {selectedSegment.suggested_gifs.map((gif) => (
                        <div
                          key={gif.id}
                          className="gif-item"
                          onClick={() => handleAssignGIF(gif)}
                        >
                          <img src={gif.preview_url} alt={gif.title} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="search-results">
                    <h4>🔍 Search Results</h4>
                    <div className="gif-grid">
                      {searchResults.map((gif) => (
                        <div
                          key={gif.id}
                          className="gif-item"
                          onClick={() => handleAssignGIF(gif)}
                        >
                          <img src={gif.preview_url} alt={gif.title} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">👈</div>
                <h3>Select a Caption Segment</h3>
                <p>Click on a caption to assign {visualType}s</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Generation Tab (existing functionality) */}
      {activeSubTab === 'image' && (
        <div className="visual-content split-layout">
          <div className="controls-panel">
            <div className="input-group">
              <label>Prompt</label>
              <textarea
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                rows={5}
              />
            </div>

            <div className="input-group">
              <label>Model</label>
              <select value={imageModel} onChange={(e) => setImageModel(e.target.value)}>
                {imageModels.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Dimensions</label>
              <div className="dimension-presets">
                {dimensionPresets.map(preset => (
                  <button
                    key={preset.label}
                    className={`preset-btn ${imageWidth === preset.width && imageHeight === preset.height ? 'active' : ''}`}
                    onClick={() => {
                      setImageWidth(preset.width);
                      setImageHeight(preset.height);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {imageError && <div className="error-msg">{imageError}</div>}

            <button
              className="btn-primary generate-btn"
              onClick={handleGenerateImage}
              disabled={isGeneratingImage || !imagePrompt.trim()}
            >
              {isGeneratingImage ? (
                <>
                  <Loader2 size={18} className="spinning" />
                  Generating...
                </>
              ) : (
                '✨ Generate Image'
              )}
            </button>
          </div>

          <div className="result-panel">
            {!generatedImageUrl && !isGeneratingImage && (
              <div className="empty-state">
                <div className="empty-icon">🖼️</div>
                <h3>No Image Yet</h3>
                <p>Generate an image to see it here</p>
              </div>
            )}

            {isGeneratingImage && (
              <div className="loading-state">
                <Loader2 size={50} className="spinning" />
                <p>Generating your image...</p>
              </div>
            )}

            {generatedImageUrl && (
              <div className="image-preview">
                <img
                  src={generatedImageUrl}
                  alt="Generated"
                  onLoad={() => setImageLoading(false)}
                />
                <SaveButton
                  onSave={handleSaveImage}
                  disabled={imageLoading || !generatedImageUrl}
                  isSaving={isSaving}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sticker Search Tab (enhanced functionality) */}
      {activeSubTab === 'sticker' && (
        <div className="visual-content split-layout">
          <div className="controls-panel">
            <div className="input-group">
              <label>Search Query</label>
              <input
                type="text"
                value={stickerQuery}
                onChange={(e) => setStickerQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearchStickers()}
                placeholder="Search for stickers..."
              />
            </div>

            {/* Advanced Filters */}
            <div className="section">
              <h3>🎛️ Advanced Filters</h3>

              <div className="input-group">
                <label>Content Rating</label>
                <div className="rating-selector">
                  {['g', 'pg', 'pg-13', 'r'].map((rating) => (
                    <button
                      key={rating}
                      className={`rating-btn ${stickerRating === rating ? 'active' : ''}`}
                      onClick={() => setStickerRating(rating as 'g' | 'pg' | 'pg-13' | 'r')}
                    >
                      {rating.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label>Results Limit: {stickerLimit}</label>
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="10"
                  value={stickerLimit}
                  onChange={(e) => setStickerLimit(parseInt(e.target.value))}
                />
                <div className="range-labels">
                  <span>10</span>
                  <span>50</span>
                </div>
              </div>
            </div>

            <button
              className="btn-primary search-btn"
              onClick={handleSearchStickers}
              disabled={isSearchingStickers || !stickerQuery.trim()}
            >
              {isSearchingStickers ? (
                <>
                  <Loader2 size={18} className="spinning" />
                  Searching...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Search Stickers
                </>
              )}
            </button>

            {/* Popular Searches */}
            <div className="section">
              <h3>🔥 Popular Searches</h3>
              <div className="popular-tags">
                {['happy', 'excited', 'thumbs up', 'celebration', 'thinking', 'love'].map((tag) => (
                  <button
                    key={tag}
                    className="tag-btn"
                    onClick={() => {
                      setStickerQuery(tag);
                      handleSearchStickers();
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {selectedSticker && (
              <div className="selected-sticker-info">
                <h4>Selected Sticker</h4>
                <div className="sticker-preview-large">
                  <img src={selectedSticker.preview_url} alt={selectedSticker.title} />
                  <div className="sticker-details">
                    <p className="sticker-title">{selectedSticker.title}</p>
                    {selectedSticker.username && (
                      <p className="sticker-author">by {selectedSticker.username}</p>
                    )}
                  </div>
                </div>
                <SaveButton
                  onSave={handleSaveSticker}
                  disabled={isSaving}
                  isSaving={isSaving}
                />
              </div>
            )}
          </div>

          <div className="result-panel">
            {stickers.length === 0 && !isSearchingStickers && (
              <div className="empty-state">
                <div className="empty-icon">🎭</div>
                <h3>Search for Stickers</h3>
                <p>Enter a query or try a popular search</p>
              </div>
            )}

            {isSearchingStickers && (
              <div className="loading-state">
                <Loader2 size={50} className="spinning" />
                <p>Searching for stickers...</p>
              </div>
            )}

            {stickers.length > 0 && (
              <>
                <div className="results-header">
                  <h3>Found {stickers.length} stickers</h3>
                </div>
                <div className="stickers-grid enhanced">
                  {stickers.map((sticker) => (
                    <div
                      key={sticker.id}
                      className={`sticker-item ${selectedSticker?.id === sticker.id ? 'selected' : ''}`}
                      onClick={() => setSelectedSticker(sticker)}
                    >
                      <div className="sticker-image-wrapper">
                        <img src={sticker.preview_url} alt={sticker.title} loading="lazy" />
                        {selectedSticker?.id === sticker.id && (
                          <div className="selected-badge">
                            <Check size={20} />
                          </div>
                        )}
                      </div>
                      <div className="sticker-hover-info">
                        <p className="sticker-hover-title">{sticker.title}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

