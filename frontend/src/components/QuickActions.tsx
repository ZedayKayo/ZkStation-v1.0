import { Zap, FileText, Mic, Image, Type, Rocket, Clock, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import './styles/QuickActions.css';

export default function QuickActions() {
    const workflows = [
        {
            icon: <Rocket size={20} />,
            title: 'Full Workflow',
            description: 'Script → Voice → Captions',
            path: '/editor/new',
            color: 'purple'
        },
        {
            icon: <FileText size={20} />,
            title: 'Quick Script',
            description: 'AI-powered script generation',
            path: '/editor/new?tab=script',
            color: 'blue'
        },
        {
            icon: <Mic size={20} />,
            title: 'Voice Only',
            description: 'Text-to-speech generation',
            path: '/editor/new?tab=voice',
            color: 'green'
        },
        {
            icon: <Type size={20} />,
            title: 'Caption Only',
            description: 'Auto-transcription',
            path: '/editor/new?tab=captions',
            color: 'orange'
        },
        {
            icon: <Image size={20} />,
            title: 'Visuals Only',
            description: 'AI image & stickers',
            path: '/editor/new?tab=visuals',
            color: 'pink'
        }
    ];

    return (
        <div className="quick-actions-panel">
            <div className="panel-header">
                <div className="header-content">
                    <Zap className="header-icon" size={20} />
                    <h2>Quick Actions</h2>
                </div>
                <span className="badge">5 shortcuts</span>
            </div>

            <div className="workflows-grid">
                {workflows.map((workflow, index) => (
                    <Link
                        key={index}
                        to={workflow.path}
                        className={`workflow-card ${workflow.color}`}
                    >
                        <div className="workflow-icon">
                            {workflow.icon}
                        </div>
                        <div className="workflow-info">
                            <h3>{workflow.title}</h3>
                            <p>{workflow.description}</p>
                        </div>
                        <Sparkles className="sparkle-icon" size={16} />
                    </Link>
                ))}
            </div>

            <div className="quick-stats">
                <div className="stat-item">
                    <Clock size={16} />
                    <span>Avg. 2min per workflow</span>
                </div>
            </div>
        </div>
    );
}
