import { useEffect, useState } from 'react';
import { Activity, CheckCircle, XCircle, Loader, Clock } from 'lucide-react';
import './styles/ProcessingQueue.css';

interface Job {
    id: string;
    type: string;
    status: string;
    progress: number;
    started_at: string;
    completed_at?: string;
    details?: any;
}

interface QueueData {
    active_jobs: Job[];
    active_count: number;
    recent_completions: any[];
    recent_errors: any[];
}

export default function ProcessingQueue() {
    const [queueData, setQueueData] = useState<QueueData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchQueue = async () => {
        try {
            const response = await fetch('http://localhost:8000/processing/queue');
            const data = await response.json();
            setQueueData(data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch queue:', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 3000); // Poll every 3 seconds
        return () => clearInterval(interval);
    }, []);

    const getJobIcon = (status: string) => {
        switch (status) {
            case 'processing':
                return <Loader className="spin" size={16} />;
            case 'completed':
                return <CheckCircle size={16} />;
            case 'failed':
                return <XCircle size={16} />;
            default:
                return <Clock size={16} />;
        }
    };

    const getJobTypeLabel = (type: string) => {
        const labels: Record<string, string> = {
            voice_generation: 'Voice Generation',
            transcription: 'Transcription',
            script_generation: 'Script Generation',
            image_generation: 'Image Generation'
        };
        return labels[type] || type;
    };

    const formatTime = (isoString: string) => {
        const date = new Date(isoString);
        const now = new Date();
        const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diff < 60) return `${diff}s ago`;
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        return `${Math.floor(diff / 3600)}h ago`;
    };

    if (loading) {
        return (
            <div className="processing-queue-panel">
                <div className="panel-header">
                    <Activity size={20} />
                    <h2>Processing Queue</h2>
                </div>
                <div className="loading-state">
                    <Loader className="spin" size={24} />
                    <span>Loading queue...</span>
                </div>
            </div>
        );
    }

    const activeJobs = queueData?.active_jobs.filter(j => j.status === 'processing') || [];
    const recentCompletions = queueData?.recent_completions.slice(0, 5) || [];

    return (
        <div className="processing-queue-panel">
            <div className="panel-header">
                <div className="header-content">
                    <Activity size={20} className="header-icon" />
                    <h2>Processing Queue</h2>
                </div>
                <div className="queue-badges">
                    {activeJobs.length > 0 && (
                        <span className="badge active">{activeJobs.length} active</span>
                    )}
                    <span className="badge">{recentCompletions.length} recent</span>
                </div>
            </div>

            {activeJobs.length > 0 ? (
                <div className="active-jobs">
                    <h3 className="section-title">Active Jobs</h3>
                    {activeJobs.map((job) => (
                        <div key={job.id} className="job-card processing">
                            <div className="job-header">
                                {getJobIcon(job.status)}
                                <span className="job-type">{getJobTypeLabel(job.type)}</span>
                                <span className="job-time">{formatTime(job.started_at)}</span>
                            </div>
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${job.progress}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <CheckCircle size={32} />
                    <p>No active jobs</p>
                    <span>All processing complete!</span>
                </div>
            )}

            {recentCompletions.length > 0 && (
                <div className="recent-completions">
                    <h3 className="section-title">Recent Completions</h3>
                    <div className="completions-list">
                        {recentCompletions.map((completion, index) => (
                            <div key={index} className="completion-item">
                                <CheckCircle size={14} className="success-icon" />
                                <span className="completion-type">
                                    {getJobTypeLabel(completion.subtype)}
                                </span>
                                <span className="completion-time">
                                    {completion.duration ? `${completion.duration.toFixed(1)}s` : ''}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
