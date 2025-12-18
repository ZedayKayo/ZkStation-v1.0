import { useEffect, useState } from 'react';
import { Shield, CheckCircle, AlertCircle, XCircle, Cpu, HardDrive, Loader } from 'lucide-react';
import './styles/SystemHealth.css';

interface ServiceStatus {
    status: string;
    message: string;
}

interface SystemResources {
    cpu_percent: number;
    memory_percent: number;
    memory_available_gb: number;
    disk_percent: number;
    disk_free_gb: number;
}

interface GPUStatus {
    available: boolean;
    current_device: string;
    cuda_available: boolean;
}

interface HealthData {
    overall_status: string;
    health_score: number;
    services: Record<string, ServiceStatus>;
    system_resources: SystemResources;
    gpu: GPUStatus;
    active_jobs_count: number;
    recent_errors_count: number;
}

export default function SystemHealth() {
    const [health, setHealth] = useState<HealthData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchHealth = async () => {
        try {
            const response = await fetch('http://localhost:8000/system/health');
            const data = await response.json();
            setHealth(data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch health:', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHealth();
        const interval = setInterval(fetchHealth, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, []);

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'healthy':
                return <CheckCircle size={16} className="status-icon healthy" />;
            case 'warning':
                return <AlertCircle size={16} className="status-icon warning" />;
            case 'unavailable':
            case 'critical':
                return <XCircle size={16} className="status-icon error" />;
            default:
                return <AlertCircle size={16} className="status-icon" />;
        }
    };

    const getStatusClass = (status: string) => {
        switch (status) {
            case 'healthy':
                return 'healthy';
            case 'warning':
                return 'warning';
            case 'unavailable':
            case 'critical':
                return 'error';
            default:
                return '';
        }
    };

    const getResourceStatus = (percent: number) => {
        if (percent < 70) return 'healthy';
        if (percent < 85) return 'warning';
        return 'error';
    };

    if (loading) {
        return (
            <div className="system-health-panel">
                <div className="panel-header">
                    <Shield size={20} />
                    <h2>System Health</h2>
                </div>
                <div className="loading-state">
                    <Loader className="spin" size={24} />
                    <span>Checking system...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="system-health-panel">
            <div className="panel-header">
                <div className="header-content">
                    <Shield size={20} className="header-icon" />
                    <h2>System Health</h2>
                </div>
                <div className={`overall-status ${getStatusClass(health?.overall_status || '')}`}>
                    {getStatusIcon(health?.overall_status || '')}
                    <span>{health?.overall_status || 'Unknown'}</span>
                    <span className="health-score">{Math.round(health?.health_score || 0)}%</span>
                </div>
            </div>

            <div className="services-grid">
                {health && Object.entries(health.services).map(([key, service]) => (
                    <div key={key} className={`service-card ${getStatusClass(service.status)}`}>
                        {getStatusIcon(service.status)}
                        <div className="service-info">
                            <span className="service-name">{key.toUpperCase()}</span>
                            <span className="service-message">{service.message}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="resources-section">
                <h3 className="section-title">System Resources</h3>
                <div className="resource-items">
                    <div className="resource-item">
                        <div className="resource-header">
                            <Cpu size={16} />
                            <span>CPU</span>
                            <span className="resource-value">
                                {health?.system_resources.cpu_percent.toFixed(1)}%
                            </span>
                        </div>
                        <div className="resource-bar">
                            <div
                                className={`resource-fill ${getResourceStatus(health?.system_resources.cpu_percent || 0)}`}
                                style={{ width: `${health?.system_resources.cpu_percent || 0}%` }}
                            />
                        </div>
                    </div>

                    <div className="resource-item">
                        <div className="resource-header">
                            <HardDrive size={16} />
                            <span>Memory</span>
                            <span className="resource-value">
                                {health?.system_resources.memory_percent.toFixed(1)}%
                                <span className="resource-detail">
                                    ({health?.system_resources.memory_available_gb.toFixed(1)}GB free)
                                </span>
                            </span>
                        </div>
                        <div className="resource-bar">
                            <div
                                className={`resource-fill ${getResourceStatus(health?.system_resources.memory_percent || 0)}`}
                                style={{ width: `${health?.system_resources.memory_percent || 0}%` }}
                            />
                        </div>
                    </div>

                    <div className="resource-item">
                        <div className="resource-header">
                            <HardDrive size={16} />
                            <span>Disk</span>
                            <span className="resource-value">
                                {health?.system_resources.disk_percent.toFixed(1)}%
                                <span className="resource-detail">
                                    ({health?.system_resources.disk_free_gb.toFixed(1)}GB free)
                                </span>
                            </span>
                        </div>
                        <div className="resource-bar">
                            <div
                                className={`resource-fill ${getResourceStatus(health?.system_resources.disk_percent || 0)}`}
                                style={{ width: `${health?.system_resources.disk_percent || 0}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {health && health.recent_errors_count > 0 && (
                <div className="alert-card error">
                    <AlertCircle size={16} />
                    <span>{health.recent_errors_count} recent errors detected</span>
                </div>
            )}
        </div>
    );
}
