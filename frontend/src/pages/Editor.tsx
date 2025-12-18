import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import VoiceGenerator from '../components/VoiceGenerator';
import ScriptEditor from '../components/ScriptEditor';
import VisualGenerator from '../components/VisualGenerator';
import CaptionGenerator from '../components/CaptionGenerator';
import { EditorProvider } from '../contexts/EditorContext';
import { FileText, Mic, Image as ImageIcon, Music, Film, Type, ChevronDown, ChevronUp } from 'lucide-react';

export default function Editor() {
    const [searchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState('voice');
    const [isTimelineMinimized, setIsTimelineMinimized] = useState(true);

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab) {
            setActiveTab(tab);
        }
    }, [searchParams]);

    return (
        <EditorProvider tabSwitcher={setActiveTab}>
            <div className="editor-page">
                <div className="editor-header">
                    <div className="project-meta">
                        <input type="text" defaultValue="Untitled Project" className="project-title-input" />
                        <span className="save-status">Autosaved</span>
                    </div>
                    <div className="editor-actions">
                        <button className="btn-secondary">Export</button>
                        <button className="btn-primary">Render Video</button>
                    </div>
                </div>

                <div className="editor-layout">
                    {/* Navigation Tabs */}
                    <div className="editor-tabs">
                        <button
                            className={`tab-btn ${activeTab === 'script' ? 'active' : ''}`}
                            onClick={() => setActiveTab('script')}
                        >
                            <FileText size={18} /> Script
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'voice' ? 'active' : ''}`}
                            onClick={() => setActiveTab('voice')}
                        >
                            <Mic size={18} /> Voice
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'visuals' ? 'active' : ''}`}
                            onClick={() => setActiveTab('visuals')}
                        >
                            <ImageIcon size={18} /> Visuals
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'music' ? 'active' : ''}`}
                            onClick={() => setActiveTab('music')}
                        >
                            <Music size={18} /> Music
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'captions' ? 'active' : ''}`}
                            onClick={() => setActiveTab('captions')}
                        >
                            <Type size={18} /> Captions
                        </button>
                    </div>

                    {/* Main Workspace */}
                    <div className="workspace">
                        {activeTab === 'script' && (
                            <div className="script-workspace">
                                <ScriptEditor />
                            </div>
                        )}

                        {activeTab === 'voice' && (
                            <div className="voice-workspace">
                                <VoiceGenerator />
                            </div>
                        )}

                        {activeTab === 'visuals' && (
                            <div className="visuals-workspace">
                                <VisualGenerator />
                            </div>
                        )}

                        {activeTab === 'music' && (
                            <div className="music-editor card">
                                <h3>Music & Audio</h3>
                                <div className="upload-zone">Drag & drop beats here</div>
                            </div>
                        )}

                        {activeTab === 'captions' && (
                            <div className="captions-workspace">
                                <CaptionGenerator />
                            </div>
                        )}
                    </div>

                    {/* Timeline (Always Visible at bottom) */}
                    <div className={`timeline-panel ${isTimelineMinimized ? 'minimized' : ''}`}>
                        <div className="timeline-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Film size={16} /> Timeline
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <span className="time-code">00:00:00:00</span>
                                <button
                                    className="timeline-toggle-btn"
                                    onClick={() => setIsTimelineMinimized(!isTimelineMinimized)}
                                    title={isTimelineMinimized ? 'Expand Timeline' : 'Minimize Timeline'}
                                >
                                    {isTimelineMinimized ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </button>
                            </div>
                        </div>
                        <div className="timeline-tracks">
                            <div className="track video">Video Track</div>
                            <div className="track audio">Audio Track</div>
                        </div>
                    </div>
                </div>

                <style>{`
            .editor-page {
              height: 100%;
              display: flex;
              flex-direction: column;
            }

            .editor-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 1rem;
              padding-bottom: 1rem;
              border-bottom: 1px solid var(--border-color);
            }

            .project-title-input {
              background: transparent;
              border: none;
              font-size: 1.2rem;
              font-weight: 600;
              color: var(--text-primary);
              width: 300px;
            }
            .save-status { font-size: 0.8rem; color: var(--text-secondary); margin-left: 1rem; }

            .editor-actions { display: flex; gap: 1rem; }
            .btn-secondary { background: var(--bg-tertiary); color: var(--text-primary); padding: 0.5rem 1rem; border-radius: var(--radius-md); }

            .editor-layout {
              flex: 1;
              display: flex;
              flex-direction: column;
              gap: 1rem;
              overflow: hidden;
            }

            .editor-tabs {
              display: flex;
              gap: 0.5rem;
              border-bottom: 1px solid var(--border-color);
              padding-bottom: 0.5rem;
            }

            .tab-btn {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              padding: 0.5rem 1rem;
              background: transparent;
              color: var(--text-secondary);
              border-radius: var(--radius-sm);
            }
            .tab-btn:hover { background: var(--bg-tertiary); color: var(--text-primary); }
            .tab-btn.active { background: var(--bg-tertiary); color: var(--accent-primary); font-weight: 500; }

            .workspace {
              flex: 1;
              overflow-y: auto;
              padding-bottom: 1rem;
            }

            .script-workspace,
            .voice-workspace,
            .visuals-workspace,
            .captions-workspace {
              height: 100%;
              display: flex;
              flex-direction: column;
            }

            .timeline-panel {
              height: 200px;
              background: var(--bg-secondary);
              border-top: 1px solid var(--border-color);
              padding: 1rem;
              transition: height 0.3s ease, padding 0.3s ease;
              overflow: hidden;
            }
            .timeline-panel.minimized {
              height: 50px;
              padding: 0.75rem 1rem;
            }
            .timeline-panel.minimized .timeline-tracks {
              display: none;
            }
            .timeline-header { 
              display: flex; 
              justify-content: space-between; 
              align-items: center;
              color: var(--text-secondary); 
              margin-bottom: 0.5rem; 
            }
            .timeline-panel.minimized .timeline-header {
              margin-bottom: 0;
            }
            .timeline-toggle-btn {
              background: transparent;
              color: var(--text-secondary);
              padding: 0.25rem;
              border-radius: var(--radius-sm);
              display: flex;
              align-items: center;
              justify-content: center;
              transition: all 0.2s ease;
            }
            .timeline-toggle-btn:hover {
              background: var(--bg-tertiary);
              color: var(--text-primary);
            }
            .timeline-tracks { display: flex; flex-direction: column; gap: 0.5rem; }
            .track { height: 40px; background: var(--bg-tertiary); border-radius: var(--radius-sm); display: flex; align-items: center; padding: 0 1rem; font-size: 0.8rem; color: var(--text-secondary); }
            .track.video { border-left: 4px solid #3b82f6; }
            .track.audio { border-left: 4px solid #10b981; }

            .presets-grid { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 1rem; }
            .preset-chip { padding: 0.5rem 1rem; background: var(--bg-tertiary); border-radius: 20px; font-size: 0.9rem; cursor: pointer; }
            .preset-chip:hover { background: var(--accent-primary); color: white; }
          `}</style>
            </div>
        </EditorProvider>
    );
}
