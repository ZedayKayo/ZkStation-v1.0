import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface YouTubeChannel {
    id: string;
    title: string;
    thumbnail: string;
}

interface YouTubeUpload {
    upload_id: string;
    status: string;
    progress: number;
    video_id?: string;
    video_url?: string;
    error?: string;
    created_at: string;
    updated_at: string;
    title: string;
    privacy_status: string;
}

interface YouTubeContextType {
    isAuthenticated: boolean;
    channel: YouTubeChannel | null;
    uploads: YouTubeUpload[];
    queueStatus: any;
    loading: boolean;
    error: string | null;
    checkAuthStatus: () => Promise<void>;
    initiateOAuth: () => Promise<void>;
    revokeAccess: () => Promise<void>;
    refreshUploads: () => Promise<void>;
    refreshQueueStatus: () => Promise<void>;
}

const YouTubeContext = createContext<YouTubeContextType | undefined>(undefined);

const API_BASE = 'http://localhost:8000';

export const YouTubeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [channel, setChannel] = useState<YouTubeChannel | null>(null);
    const [uploads, setUploads] = useState<YouTubeUpload[]>([]);
    const [queueStatus, setQueueStatus] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const checkAuthStatus = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE}/youtube/auth/status`);
            const data = await response.json();

            setIsAuthenticated(data.is_authenticated);

            if (data.is_authenticated && data.channel_id) {
                setChannel({
                    id: data.channel_id,
                    title: data.channel_title || '',
                    thumbnail: data.channel_thumbnail || ''
                });
            } else {
                setChannel(null);
            }

            setError(null);
        } catch (err) {
            console.error('Failed to check auth status:', err);
            setError('Failed to check authentication status');
        } finally {
            setLoading(false);
        }
    };

    const initiateOAuth = async () => {
        try {
            const response = await fetch(`${API_BASE}/youtube/auth/init`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });

            const data = await response.json();

            if (data.authorization_url) {
                // Open OAuth window
                const width = 600;
                const height = 700;
                const left = window.screen.width / 2 - width / 2;
                const top = window.screen.height / 2 - height / 2;

                const authWindow = window.open(
                    data.authorization_url,
                    'YouTube OAuth',
                    `width=${width},height=${height},left=${left},top=${top}`
                );

                // Poll for window close or listen for message
                const pollTimer = setInterval(() => {
                    if (authWindow?.closed) {
                        clearInterval(pollTimer);
                        checkAuthStatus();
                    }
                }, 500);
            }
        } catch (err) {
            console.error('Failed to initiate OAuth:', err);
            setError('Failed to start authentication');
        }
    };

    const revokeAccess = async () => {
        try {
            await fetch(`${API_BASE}/youtube/auth/revoke`, {
                method: 'POST'
            });

            setIsAuthenticated(false);
            setChannel(null);
            setUploads([]);
            setError(null);
        } catch (err) {
            console.error('Failed to revoke access:', err);
            setError('Failed to disconnect YouTube');
        }
    };

    const refreshUploads = async () => {
        if (!isAuthenticated) return;

        try {
            const response = await fetch(`${API_BASE}/youtube/uploads`);
            const data = await response.json();
            setUploads(data.uploads || []);
        } catch (err) {
            console.error('Failed to fetch uploads:', err);
        }
    };

    const refreshQueueStatus = async () => {
        try {
            const response = await fetch(`${API_BASE}/youtube/queue`);
            const data = await response.json();
            setQueueStatus(data);
        } catch (err) {
            console.error('Failed to fetch queue status:', err);
        }
    };

    // Check auth status on mount
    useEffect(() => {
        checkAuthStatus();
    }, []);

    // Refresh uploads and queue periodically if authenticated
    useEffect(() => {
        if (isAuthenticated) {
            refreshUploads();
            refreshQueueStatus();

            const interval = setInterval(() => {
                refreshUploads();
                refreshQueueStatus();
            }, 5000); // Refresh every 5 seconds

            return () => clearInterval(interval);
        }
    }, [isAuthenticated]);

    return (
        <YouTubeContext.Provider value={{
            isAuthenticated,
            channel,
            uploads,
            queueStatus,
            loading,
            error,
            checkAuthStatus,
            initiateOAuth,
            revokeAccess,
            refreshUploads,
            refreshQueueStatus
        }}>
            {children}
        </YouTubeContext.Provider>
    );
};

export const useYouTube = () => {
    const context = useContext(YouTubeContext);
    if (context === undefined) {
        throw new Error('useYouTube must be used within a YouTubeProvider');
    }
    return context;
};
