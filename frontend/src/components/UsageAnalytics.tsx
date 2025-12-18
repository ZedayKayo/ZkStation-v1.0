import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Clock, Zap, Loader } from 'lucide-react';
import './styles/UsageAnalytics.css';

interface AnalyticsStats {
    total_generations: number;
    generation_breakdown: Record<string, number>;
    total_api_calls: number;
    api_call_breakdown: Record<string, number>;
    time_saved_minutes: number;
    avg_processing_times: Record<string, number>;
    session_duration_seconds: number;
    most_used_feature: string | null;
}

export default function UsageAnalytics() {
    const [stats, setStats] = useState<AnalyticsStats | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const response = await fetch('http://localhost:8000/analytics/stats');
            const data = await response.json();
            setStats(data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch analytics:', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, []);

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    };

    if (loading) {
        return (
            <div className="usage-analytics-panel">
                <div className="panel-header">
                    <BarChart3 size={20} />
                    <h2>Usage Analytics</h2>
                </div>
                <div className="loading-state">
                    <Loader className="spin" size={24} />
                    <span>Loading analytics...</span>
                </div>
            </div>
        );
    }

    const generationTypes = [
        { key: 'script', label: 'Scripts', color: '#646cff' },
        { key: 'voice', label: 'Voices', color: '#3b82f6' },
        { key: 'caption', label: 'Captions', color: '#10b981' },
        { key: 'visual', label: 'Visuals', color: '#ec4899' }
    ];

    const maxGenCount = Math.max(...generationTypes.map(t => stats?.generation_breakdown[t.key] || 0), 1);

    return (
        <div className="usage-analytics-panel">
            <div className="panel-header">
                <div className="header-content">
                    <BarChart3 size={20} className="header-icon" />
                    <h2>Usage Analytics</h2>
                </div>
                <span className="session-time">
                    <Clock size={14} />
                    Session: {formatDuration(stats?.session_duration_seconds || 0)}
                </span>
            </div>

            <div className="stats-grid">
                <div className="stat-card primary">
                    <div className="stat-icon">
                        <Zap size={20} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Total Generations</span>
                        <span className="stat-value animated-counter">
                            {stats?.total_generations || 0}
                        </span>
                    </div>
                </div>

                <div className="stat-card success">
                    <div className="stat-icon">
                        <Clock size={20} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Time Saved</span>
                        <span className="stat-value animated-counter">
                            {stats?.time_saved_minutes || 0}m
                        </span>
                    </div>
                </div>

                <div className="stat-card info">
                    <div className="stat-icon">
                        <TrendingUp size={20} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">API Calls</span>
                        <span className="stat-value animated-counter">
                            {stats?.total_api_calls || 0}
                        </span>
                    </div>
                </div>
            </div>

            <div className="generation-breakdown">
                <h3 className="section-title">Generation Breakdown</h3>
                <div className="chart">
                    {generationTypes.map((type) => {
                        const count = stats?.generation_breakdown[type.key] || 0;
                        const percentage = maxGenCount > 0 ? (count / maxGenCount) * 100 : 0;

                        return (
                            <div key={type.key} className="chart-row">
                                <span className="chart-label">{type.label}</span>
                                <div className="chart-bar-container">
                                    <div
                                        className="chart-bar"
                                        style={{
                                            width: `${percentage}%`,
                                            background: type.color
                                        }}
                                    />
                                </div>
                                <span className="chart-value">{count}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {stats?.most_used_feature && (
                <div className="insight-card">
                    <TrendingUp size={16} />
                    <span>
                        Most used: <strong>{stats.most_used_feature}</strong>
                    </span>
                </div>
            )}
        </div>
    );
}
