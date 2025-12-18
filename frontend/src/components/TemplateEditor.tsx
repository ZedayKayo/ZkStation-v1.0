import { useState, useEffect, useRef } from 'react';
import { X, Save, Download, RefreshCw, ChevronDown, ChevronUp, Copy, Zap, ZapOff, Undo, Redo, RotateCcw, Settings, Palette, Layers } from 'lucide-react';
import './TemplateEditor.css';
import './TemplateEditorModals.css';
import PresetManagerModal from './PresetManagerModal';
import ColorPaletteModal from './ColorPaletteModal';
import { HistoryManager, PresetManager, PaletteManager, PREVIEW_MODES } from './TemplateEditorUtils';
import type { CustomPreset, ColorPalette } from './TemplateEditorUtils';

interface TemplateEditorProps {
    templateId: string;
    onClose: () => void;
}

interface Generation {
    id: string;
    generationId: string;
    created?: string;
    duration?: number;
    hasAudio: boolean;
    hasStyling: boolean;
}

// Preset configurations
const PRESETS = {
    minimal: {
        name: 'Minimal',
        text: { fontSize: 48, fontWeight: 'normal', strokeWidth: 0, textTransform: 'none' },
        visuals: { defaultScale: 0.8, defaultOpacity: 0.5, defaultBlur: 0 },
        animations: { textEnter: 'fadeIn', textExit: 'fadeOut', duration: 8 },
    },
    bold: {
        name: 'Bold',
        text: { fontSize: 96, fontWeight: 'bold', strokeWidth: 5, textTransform: 'uppercase' },
        visuals: { defaultScale: 1.5, defaultOpacity: 0.9, defaultBlur: 0 },
        animations: { textEnter: 'scaleUp', textExit: 'scaleDown', duration: 12 },
    },
    cinematic: {
        name: 'Cinematic',
        text: { fontSize: 64, fontWeight: '600', strokeWidth: 2, textTransform: 'none' },
        visuals: { defaultScale: 1.2, defaultOpacity: 0.6, defaultBlur: 3 },
        animations: { textEnter: 'slideUp', textExit: 'fadeOut', duration: 15 },
    },
};

export default function TemplateEditor({ templateId, onClose }: TemplateEditorProps) {
    const [generations, setGenerations] = useState<Generation[]>([]);
    const [selectedGeneration, setSelectedGeneration] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [realTimePreview, setRealTimePreview] = useState(false);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Modal states
    const [showPresetManager, setShowPresetManager] = useState(false);
    const [showColorPalette, setShowColorPalette] = useState(false);
    const [showBatchApply, setShowBatchApply] = useState(false);

    // History manager for undo/redo
    const historyManager = useRef(new HistoryManager());
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [historyInfo, setHistoryInfo] = useState({ current: 0, total: 0 });

    // Preview mode
    const [previewMode, setPreviewMode] = useState<string>('16:9');

    // Batch apply
    const [selectedGenerations, setSelectedGenerations] = useState<string[]>([]);

    // Custom presets
    const [customPresets, setCustomPresets] = useState<CustomPreset[]>([]);

    // Collapsible sections
    const [expandedSections, setExpandedSections] = useState({
        text: true,
        visuals: true,
        animations: true,
        video: true,
    });

    // Configuration state
    const [textConfig, setTextConfig] = useState({
        fontFamily: 'Inter',
        fontSize: 72,
        fontWeight: 'bold',
        color: '#FFFFFF',
        strokeColor: '#000000',
        strokeWidth: 3,
        position: 'bottom-center', // New: position instead of x/y
        textTransform: 'none',
    });

    const [visualConfig, setVisualConfig] = useState({
        defaultScale: 1.0,
        defaultOpacity: 0.7,
        defaultBlur: 0,
        maxWidth: 800,
        maxHeight: 800,
    });

    const [animationConfig, setAnimationConfig] = useState({
        textEnter: 'fadeIn',
        textExit: 'fadeOut',
        visualEnter: 'scaleUp',
        visualExit: 'fadeOut',
        duration: 10,
    });

    const [videoConfig, setVideoConfig] = useState({
        backgroundColor: '#000000',
    });

    useEffect(() => {
        loadTimeline();
    }, []);

    const loadGenerations = async () => {
        // No longer needed - using fixed timeline
    };

    const loadTimeline = async () => {
        setLoading(true);
        setMessage('');
        try {
            const response = await fetch('http://localhost:8000/api/timeline/load');
            const data = await response.json();

            if (data.success && data.timeline) {
                const styling = data.timeline.styling || {};

                if (styling.text) setTextConfig({ ...textConfig, ...styling.text });
                if (styling.visuals) setVisualConfig({ ...visualConfig, ...styling.visuals });
                if (styling.animations) setAnimationConfig({ ...animationConfig, ...styling.animations });
                if (styling.video) setVideoConfig({ ...videoConfig, ...styling.video });

                setMessage('✓ Loaded');
                setTimeout(() => setMessage(''), 2000);
            }
        } catch (error) {
            console.error('Failed to load timeline:', error);
            setMessage('Failed to load');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerationChange = () => {
        // No longer needed - using fixed timeline
    };

    const handleSave = async () => {

        setSaving(true);
        setMessage('');

        try {
            const config = {
                styling: {
                    text: textConfig,
                    visuals: visualConfig,
                    animations: animationConfig,
                    video: videoConfig,
                },
            };

            const response = await fetch('http://localhost:8000/api/timeline/update-styling', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config),
            });

            const data = await response.json();

            if (data.success) {
                setMessage('✓ Saved!');
                setTimeout(() => setMessage(''), 2000);

                // Refresh preview iframe
                const iframe = document.querySelector('.preview-iframe') as HTMLIFrameElement;
                if (iframe) iframe.src = iframe.src;
            } else {
                setMessage('Save failed');
            }
        } catch (error) {
            console.error('Failed to save:', error);
            setMessage('Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleExport = () => {
        const config = {
            styling: {
                text: textConfig,
                visuals: visualConfig,
                animations: animationConfig,
                video: videoConfig,
            },
        };

        const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${templateId}-config.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const applyPreset = (presetKey: keyof typeof PRESETS) => {
        const preset = PRESETS[presetKey];
        setTextConfig({ ...textConfig, ...preset.text });
        setVisualConfig({ ...visualConfig, ...preset.visuals });
        setAnimationConfig({ ...animationConfig, ...preset.animations });
        setMessage(`✓ ${preset.name} preset applied`);
        setTimeout(() => setMessage(''), 2000);
    };

    const copyConfig = () => {
        const config = { text: textConfig, visuals: visualConfig, animations: animationConfig, video: videoConfig };
        navigator.clipboard.writeText(JSON.stringify(config, null, 2));
        setMessage('✓ Copied to clipboard');
        setTimeout(() => setMessage(''), 2000);
    };

    const toggleRealTimePreview = () => {
        setRealTimePreview(!realTimePreview);
        if (!realTimePreview) {
            setMessage('✓ Real-time preview enabled');
        } else {
            setMessage('Real-time preview disabled');
        }
        setTimeout(() => setMessage(''), 2000);
    };

    // Watch for config changes and update preview in real-time
    useEffect(() => {
        if (realTimePreview) {
            const timer = setTimeout(() => {
                handleSave();
            }, 1000); // Debounce 1 second
            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [textConfig, visualConfig, animationConfig, videoConfig, realTimePreview]);

    const toggleSection = (section: keyof typeof expandedSections) => {
        setExpandedSections({ ...expandedSections, [section]: !expandedSections[section] });
    };

    // Load custom presets on mount
    useEffect(() => {
        setCustomPresets(PresetManager.getCustomPresets());
    }, []);

    // Update history state
    const updateHistoryState = () => {
        setCanUndo(historyManager.current.canUndo());
        setCanRedo(historyManager.current.canRedo());
        setHistoryInfo(historyManager.current.getHistoryInfo());
    };

    // Save config to history
    const saveToHistory = () => {
        historyManager.current.push({
            text: textConfig,
            visuals: visualConfig,
            animations: animationConfig,
            video: videoConfig,
        });
        updateHistoryState();
    };

    // Undo
    const handleUndo = () => {
        const prevState = historyManager.current.undo();
        if (prevState) {
            setTextConfig(prevState.text);
            setVisualConfig(prevState.visuals);
            setAnimationConfig(prevState.animations);
            setVideoConfig(prevState.video);
            updateHistoryState();
            setMessage('✓ Undo');
            setTimeout(() => setMessage(''), 1000);
        }
    };

    // Redo
    const handleRedo = () => {
        const nextState = historyManager.current.redo();
        if (nextState) {
            setTextConfig(nextState.text);
            setVisualConfig(nextState.visuals);
            setAnimationConfig(nextState.animations);
            setVideoConfig(nextState.video);
            updateHistoryState();
            setMessage('✓ Redo');
            setTimeout(() => setMessage(''), 1000);
        }
    };

    // Apply preset
    const handleApplyPreset = (preset: CustomPreset) => {
        saveToHistory();
        setTextConfig({ ...textConfig, ...preset.config.text });
        setVisualConfig({ ...visualConfig, ...preset.config.visuals });
        setAnimationConfig({ ...animationConfig, ...preset.config.animations });
        setVideoConfig({ ...videoConfig, ...preset.config.video });
        setMessage(`✓ Applied "${preset.name}"`);
        setTimeout(() => setMessage(''), 2000);
        setShowPresetManager(false);
    };

    // Apply color palette
    const handleApplyPalette = (palette: ColorPalette) => {
        saveToHistory();
        setTextConfig({ ...textConfig, color: palette.colors.text, strokeColor: palette.colors.stroke });
        setVideoConfig({ ...videoConfig, backgroundColor: palette.colors.background });
        setMessage(`✓ Applied "${palette.name}" palette`);
        setTimeout(() => setMessage(''), 2000);
        setShowColorPalette(false);
    };

    // Reset to defaults
    const handleReset = () => {
        if (confirm('Reset all settings to default values?')) {
            saveToHistory();
            setTextConfig({
                fontFamily: 'Inter',
                fontSize: 72,
                fontWeight: 'bold',
                color: '#FFFFFF',
                strokeColor: '#000000',
                strokeWidth: 3,
                position: 'bottom-center',
                textTransform: 'none',
            });
            setVisualConfig({
                defaultScale: 1.0,
                defaultOpacity: 0.7,
                defaultBlur: 0,
                maxWidth: 800,
                maxHeight: 800,
            });
            setAnimationConfig({
                textEnter: 'fadeIn',
                textExit: 'fadeOut',
                visualEnter: 'scaleUp',
                visualExit: 'fadeOut',
                duration: 10,
            });
            setVideoConfig({
                backgroundColor: '#000000',
            });
            setMessage('✓ Reset to defaults');
            setTimeout(() => setMessage(''), 2000);
        }
    };

    // Batch apply to selected generations
    const handleBatchApply = async () => {
        if (selectedGenerations.length === 0) {
            setMessage('Select generations first');
            return;
        }

        setSaving(true);
        const config = {
            styling: {
                text: textConfig,
                visuals: visualConfig,
                animations: animationConfig,
                video: videoConfig,
            },
        };

        let successCount = 0;
        for (const genId of selectedGenerations) {
            try {
                const response = await fetch('http://localhost:8000/api/timeline/update-styling', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...config, generationId: genId }),
                });
                const data = await response.json();
                if (data.success) successCount++;
            } catch (error) {
                console.error(`Failed to apply to ${genId}:`, error);
            }
        }

        setSaving(false);
        setMessage(`✓ Applied to ${successCount}/${selectedGenerations.length} generations`);
        setTimeout(() => setMessage(''), 3000);
        setShowBatchApply(false);
        setSelectedGenerations([]);
    };

    // Toggle generation selection for batch apply
    const toggleGenerationSelection = (genId: string) => {
        setSelectedGenerations(prev =>
            prev.includes(genId)
                ? prev.filter(id => id !== genId)
                : [...prev, genId]
        );
    };


    const remotionPreviewUrl = `http://localhost:3000?compositionId=DynamicVideo`;

    return (
        <div className="template-editor-overlay">
            <div className="template-editor">
                {/* Header */}
                <div className="editor-header">
                    <div className="header-left">
                        <h2>{templateId}</h2>
                        {message && <span className="editor-message">{message}</span>}
                    </div>
                    <div className="editor-actions">
                        <button className="btn-icon" onClick={loadTimeline} title="Refresh">
                            <RefreshCw size={14} />
                        </button>

                        {/* Undo/Redo */}
                        <div className="history-controls">
                            <button
                                className="btn-icon"
                                onClick={handleUndo}
                                disabled={!canUndo}
                                title="Undo (Ctrl+Z)"
                            >
                                <Undo size={14} />
                            </button>
                            <button
                                className="btn-icon"
                                onClick={handleRedo}
                                disabled={!canRedo}
                                title="Redo (Ctrl+Y)"
                            >
                                <Redo size={14} />
                            </button>
                            {historyInfo.total > 0 && (
                                <span className="history-info">
                                    {historyInfo.current}/{historyInfo.total}
                                </span>
                            )}
                        </div>

                        <button className="btn-icon" onClick={copyConfig} title="Copy Config">
                            <Copy size={14} />
                        </button>
                        <button
                            className={`btn-icon ${realTimePreview ? 'active' : ''}`}
                            onClick={toggleRealTimePreview}
                            title="Toggle Real-time Preview"
                        >
                            {realTimePreview ? <Zap size={14} /> : <ZapOff size={14} />}
                        </button>
                        <button className="btn-icon" onClick={handleReset} title="Reset to Defaults">
                            <RotateCcw size={14} />
                        </button>
                        <button className="btn-icon" onClick={() => setShowColorPalette(true)} title="Color Palettes">
                            <Palette size={14} />
                        </button>
                        <button className="btn-icon" onClick={() => setShowBatchApply(true)} title="Batch Apply">
                            <Layers size={14} />
                        </button>
                        <button className="btn-icon" onClick={() => setShowPresetManager(true)} title="Manage Presets">
                            <Settings size={14} />
                        </button>
                        <button className="btn-secondary-sm" onClick={handleExport}>
                            <Download size={14} /> Export
                        </button>
                        <button className="btn-icon" onClick={onClose}>
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Presets Bar */}
                <div className="presets-bar">
                    {customPresets.length > 0 && (
                        <>
                            <span className="presets-label">Custom Presets:</span>
                            {customPresets.slice(0, 5).map((preset) => (
                                <button
                                    key={preset.id}
                                    className="preset-btn"
                                    onClick={() => handleApplyPreset(preset)}
                                    title={`Created: ${new Date(preset.created).toLocaleDateString()}`}
                                >
                                    {preset.name}
                                </button>
                            ))}
                            {customPresets.length > 5 && (
                                <span className="presets-label">+{customPresets.length - 5} more</span>
                            )}
                        </>
                    )}
                </div>

                {/* Main Content */}
                <div className="editor-main">
                    {/* Left: Compact Controls */}
                    <div className="editor-controls">
                        {/* Text Styling */}
                        <div className="config-panel-compact">
                            <div className="panel-header" onClick={() => toggleSection('text')}>
                                <h3>Text Styling</h3>
                                {expandedSections.text ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                            {expandedSections.text && (
                                <div className="panel-content">
                                    <div className="control-compact">
                                        <label>Font</label>
                                        <select
                                            value={textConfig.fontFamily}
                                            onChange={(e) => setTextConfig({ ...textConfig, fontFamily: e.target.value })}
                                            className="font-preview-select"
                                        >
                                            <option value="Inter" style={{ fontFamily: 'Inter' }}>Inter</option>
                                            <option value="Arial" style={{ fontFamily: 'Arial' }}>Arial</option>
                                            <option value="Helvetica" style={{ fontFamily: 'Helvetica' }}>Helvetica</option>
                                            <option value="Georgia" style={{ fontFamily: 'Georgia' }}>Georgia</option>
                                            <option value="Times New Roman" style={{ fontFamily: 'Times New Roman' }}>Times New Roman</option>
                                            <option value="Courier New" style={{ fontFamily: 'Courier New' }}>Courier New</option>
                                        </select>
                                    </div>

                                    <div className="control-compact">
                                        <label>Size: {textConfig.fontSize}px</label>
                                        <input type="range" min="12" max="200" value={textConfig.fontSize} onChange={(e) => setTextConfig({ ...textConfig, fontSize: parseInt(e.target.value) })} />
                                    </div>

                                    <div className="control-row-compact">
                                        <div className="control-compact">
                                            <label>Color</label>
                                            <input type="color" value={textConfig.color} onChange={(e) => setTextConfig({ ...textConfig, color: e.target.value })} />
                                        </div>
                                        <div className="control-compact">
                                            <label>Stroke</label>
                                            <input type="color" value={textConfig.strokeColor} onChange={(e) => setTextConfig({ ...textConfig, strokeColor: e.target.value })} />
                                        </div>
                                    </div>

                                    <div className="control-compact">
                                        <label>Stroke: {textConfig.strokeWidth}px</label>
                                        <input type="range" min="0" max="10" value={textConfig.strokeWidth} onChange={(e) => setTextConfig({ ...textConfig, strokeWidth: parseInt(e.target.value) })} />
                                    </div>

                                    <div className="control-compact">
                                        <label>Position</label>
                                        <select value={textConfig.position} onChange={(e) => setTextConfig({ ...textConfig, position: e.target.value })}>
                                            <option value="top-center">Top Center</option>
                                            <option value="center-center">Center Center</option>
                                            <option value="bottom-center">Bottom Center</option>
                                        </select>
                                    </div>

                                    <div className="control-compact">
                                        <label>Transform</label>
                                        <select value={textConfig.textTransform} onChange={(e) => setTextConfig({ ...textConfig, textTransform: e.target.value })}>
                                            <option value="none">None</option>
                                            <option value="uppercase">UPPERCASE</option>
                                            <option value="lowercase">lowercase</option>
                                            <option value="capitalize">Capitalize</option>
                                        </select>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Visual Configuration */}
                        <div className="config-panel-compact">
                            <div className="panel-header" onClick={() => toggleSection('visuals')}>
                                <h3>Visuals</h3>
                                {expandedSections.visuals ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                            {expandedSections.visuals && (
                                <div className="panel-content">
                                    <div className="control-compact">
                                        <label>Scale: {visualConfig.defaultScale.toFixed(1)}x</label>
                                        <input type="range" min="0.1" max="3.0" step="0.1" value={visualConfig.defaultScale} onChange={(e) => setVisualConfig({ ...visualConfig, defaultScale: parseFloat(e.target.value) })} />
                                    </div>

                                    <div className="control-compact">
                                        <label>Opacity: {(visualConfig.defaultOpacity * 100).toFixed(0)}%</label>
                                        <input type="range" min="0" max="1" step="0.1" value={visualConfig.defaultOpacity} onChange={(e) => setVisualConfig({ ...visualConfig, defaultOpacity: parseFloat(e.target.value) })} />
                                    </div>

                                    <div className="control-compact">
                                        <label>Blur: {visualConfig.defaultBlur}px</label>
                                        <input type="range" min="0" max="20" value={visualConfig.defaultBlur} onChange={(e) => setVisualConfig({ ...visualConfig, defaultBlur: parseInt(e.target.value) })} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Animations */}
                        <div className="config-panel-compact">
                            <div className="panel-header" onClick={() => toggleSection('animations')}>
                                <h3>Animations</h3>
                                {expandedSections.animations ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                            {expandedSections.animations && (
                                <div className="panel-content">
                                    <div className="control-row-compact">
                                        <div className="control-compact">
                                            <label>Text In</label>
                                            <select value={animationConfig.textEnter} onChange={(e) => setAnimationConfig({ ...animationConfig, textEnter: e.target.value })}>
                                                <option value="fadeIn">Fade In</option>
                                                <option value="slideUp">Slide Up</option>
                                                <option value="scaleUp">Scale Up</option>
                                                <option value="bounce">Bounce</option>
                                            </select>
                                        </div>
                                        <div className="control-compact">
                                            <label>Text Out</label>
                                            <select value={animationConfig.textExit} onChange={(e) => setAnimationConfig({ ...animationConfig, textExit: e.target.value })}>
                                                <option value="fadeOut">Fade Out</option>
                                                <option value="slideDown">Slide Down</option>
                                                <option value="scaleDown">Scale Down</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="control-compact">
                                        <label>Duration: {animationConfig.duration} frames</label>
                                        <input type="range" min="5" max="30" value={animationConfig.duration} onChange={(e) => setAnimationConfig({ ...animationConfig, duration: parseInt(e.target.value) })} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Video Settings */}
                        <div className="config-panel-compact">
                            <div className="panel-header" onClick={() => toggleSection('video')}>
                                <h3>Video</h3>
                                {expandedSections.video ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                            {expandedSections.video && (
                                <div className="panel-content">
                                    <div className="control-compact">
                                        <label>Background</label>
                                        <input type="color" value={videoConfig.backgroundColor} onChange={(e) => setVideoConfig({ ...videoConfig, backgroundColor: e.target.value })} />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Preview */}
                    <div className="editor-preview">
                        <div className="preview-header">
                            <h3>Live Preview</h3>
                            <div className="preview-controls-header">
                                {realTimePreview && <span className="realtime-badge">⚡ Real-time</span>}
                                <span className="preview-note">Reload after save</span>
                            </div>
                        </div>
                        <div className="preview-container">
                            <iframe
                                ref={iframeRef}
                                src={remotionPreviewUrl}
                                title="Remotion Preview"
                                className="preview-iframe"
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="editor-footer">
                    <button className="btn-secondary" onClick={onClose}>Cancel</button>
                    <button
                        className="btn-primary"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        <Save size={16} />
                        {saving ? 'Saving...' : 'Save & Apply'}
                    </button>
                </div>
            </div>

            {/* Modals */}
            <PresetManagerModal
                isOpen={showPresetManager}
                onClose={() => setShowPresetManager(false)}
                onApplyPreset={handleApplyPreset}
                currentConfig={{
                    text: textConfig,
                    visuals: visualConfig,
                    animations: animationConfig,
                    video: videoConfig,
                }}
            />

            <ColorPaletteModal
                isOpen={showColorPalette}
                onClose={() => setShowColorPalette(false)}
                onApplyPalette={handleApplyPalette}
                currentColors={{
                    text: textConfig.color,
                    stroke: textConfig.strokeColor,
                    background: videoConfig.backgroundColor,
                }}
            />

            {/* Batch Apply Modal */}
            {showBatchApply && (
                <div className="modal-overlay" onClick={() => setShowBatchApply(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Batch Apply to Generations</h2>
                            <button className="btn-icon" onClick={() => setShowBatchApply(false)}>
                                <X size={18} />
                            </button>
                        </div>

                        <div className="batch-apply-section">
                            <p>Select generations to apply current configuration:</p>
                            <div className="generation-checkbox-list">
                                {generations.map((gen) => (
                                    <div key={gen.id} className="generation-checkbox">
                                        <input
                                            type="checkbox"
                                            id={`gen-${gen.id}`}
                                            checked={selectedGenerations.includes(gen.id)}
                                            onChange={() => toggleGenerationSelection(gen.id)}
                                        />
                                        <label htmlFor={`gen-${gen.id}`}>
                                            {gen.id} {gen.hasStyling && '✓'}
                                        </label>
                                    </div>
                                ))}
                            </div>
                            <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                Selected: {selectedGenerations.length} / {generations.length}
                            </p>
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => setShowBatchApply(false)}>
                                Cancel
                            </button>
                            <button
                                className="btn-primary"
                                onClick={handleBatchApply}
                                disabled={selectedGenerations.length === 0 || saving}
                            >
                                {saving ? 'Applying...' : `Apply to ${selectedGenerations.length} Generation(s)`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
