import React, { useState, useEffect } from 'react';
import { useYouTube } from '../contexts/YouTubeContext';

const YouTubeSettings: React.FC = () => {
    const {
        isAuthenticated,
        channel,
        uploads,
        loading,
        error,
        initiateOAuth,
        revokeAccess
    } = useYouTube();

    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; size: number; duration: number }>>([]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    const createParticles = (e: React.MouseEvent) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const newParticles = Array.from({ length: 8 }, (_, i) => ({
            id: Date.now() + i,
            x,
            y,
            size: Math.random() * 4 + 2,
            duration: Math.random() * 1 + 0.5
        }));

        setParticles(prev => [...prev, ...newParticles]);
        setTimeout(() => {
            setParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
        }, 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen p-8 bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 relative overflow-hidden">
                {/* Animated grid background */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: 'linear-gradient(rgba(168, 85, 247, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(168, 85, 247, 0.3) 1px, transparent 1px)',
                        backgroundSize: '50px 50px',
                        animation: 'grid-move 20s linear infinite'
                    }}></div>
                </div>

                <div className="max-w-7xl mx-auto min-h-[60vh] flex items-center justify-center relative z-10">
                    <div className="flex flex-col items-center gap-6">
                        <div className="relative">
                            <div className="flex items-center space-x-3">
                                <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-pink-500 rounded-full animate-bounce shadow-lg shadow-red-500/50" style={{ animationDelay: '0ms' }}></div>
                                <div className="w-4 h-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full animate-bounce shadow-lg shadow-purple-500/50" style={{ animationDelay: '150ms' }}></div>
                                <div className="w-4 h-4 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-bounce shadow-lg shadow-blue-500/50" style={{ animationDelay: '300ms' }}></div>
                            </div>
                            <div className="absolute inset-0 blur-xl opacity-50 animate-pulse">
                                <div className="flex items-center space-x-3">
                                    <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-pink-500 rounded-full"></div>
                                    <div className="w-4 h-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full"></div>
                                    <div className="w-4 h-4 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                        <span className="text-2xl font-bold bg-gradient-to-r from-red-400 via-purple-400 to-blue-400 bg-clip-text text-transparent animate-pulse">
                            Loading YouTube Studio...
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    const statsCards = isAuthenticated && channel ? [
        { label: 'Total Uploads', value: uploads.length, gradient: 'from-red-500 via-pink-500 to-red-600', bgGradient: 'from-red-500/10 to-pink-500/10', icon: '📹', glowColor: 'red' },
        { label: 'Published', value: uploads.filter(u => u.status === 'published').length, gradient: 'from-green-500 via-emerald-500 to-green-600', bgGradient: 'from-green-500/10 to-emerald-500/10', icon: '✓', glowColor: 'green' },
        { label: 'In Progress', value: uploads.filter(u => ['uploading', 'processing', 'queued'].includes(u.status)).length, gradient: 'from-blue-500 via-cyan-500 to-blue-600', bgGradient: 'from-blue-500/10 to-cyan-500/10', icon: '⟳', glowColor: 'blue' },
        { label: 'Failed', value: uploads.filter(u => u.status === 'failed').length, gradient: 'from-orange-500 via-red-500 to-red-600', bgGradient: 'from-orange-500/10 to-red-500/10', icon: '⚠', glowColor: 'orange' }
    ] : [];

    return (
        <div className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 relative overflow-hidden">
            {/* Animated grid background */}
            <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0" style={{
                    backgroundImage: 'linear-gradient(rgba(168, 85, 247, 0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(168, 85, 247, 0.5) 1px, transparent 1px)',
                    backgroundSize: '50px 50px',
                    animation: 'grid-move 20s linear infinite'
                }}></div>
            </div>

            {/* Spotlight effect that follows cursor */}
            <div
                className="absolute w-96 h-96 rounded-full pointer-events-none transition-all duration-300 ease-out"
                style={{
                    left: mousePosition.x - 192,
                    top: mousePosition.y - 192,
                    background: 'radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, transparent 70%)',
                    filter: 'blur(40px)'
                }}
            ></div>

            {/* Animated Background Blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <style>{`
                @keyframes grid-move {
                    0% { transform: translate(0, 0); }
                    100% { transform: translate(50px, 50px); }
                }
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                @keyframes glow-pulse {
                    0%, 100% {
                        box-shadow: 0 0 20px rgba(168, 85, 247, 0.4),
                                    0 0 40px rgba(168, 85, 247, 0.2),
                                    inset 0 0 20px rgba(168, 85, 247, 0.1);
                    }
                    50% {
                        box-shadow: 0 0 30px rgba(168, 85, 247, 0.6),
                                    0 0 60px rgba(168, 85, 247, 0.3),
                                    inset 0 0 30px rgba(168, 85, 247, 0.2);
                    }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-20px); }
                }
                @keyframes rotate-border {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                @keyframes particle-burst {
                    0% {
                        opacity: 1;
                        transform: translate(0, 0) scale(1);
                    }
                    100% {
                        opacity: 0;
                        transform: translate(var(--tx), var(--ty)) scale(0);
                    }
                }
                @keyframes neon-pulse {
                    0%, 100% {
                        filter: drop-shadow(0 0 2px currentColor) drop-shadow(0 0 10px currentColor);
                    }
                    50% {
                        filter: drop-shadow(0 0 5px currentColor) drop-shadow(0 0 20px currentColor) drop-shadow(0 0 30px currentColor);
                    }
                }
                @keyframes tilt-shaking {
                    0%, 100% { transform: perspective(1000px) rotateX(0deg) rotateY(0deg); }
                    25% { transform: perspective(1000px) rotateX(2deg) rotateY(-2deg); }
                    75% { transform: perspective(1000px) rotateX(-2deg) rotateY(2deg); }
                }
                .glass-morphism {
                    background: linear-gradient(135deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02));
                    backdrop-filter: blur(20px) saturate(180%);
                    border: 1px solid rgba(255, 255, 255, 0.125);
                    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
                    position: relative;
                }
                .glass-morphism::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    border-radius: inherit;
                    padding: 2px;
                    background: linear-gradient(45deg, transparent, rgba(168, 85, 247, 0.3), transparent);
                    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
                    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
                    -webkit-mask-composite: xor;
                    mask-composite: exclude;
                    opacity: 0;
                    transition: opacity 0.3s;
                }
                .glass-morphism:hover::before {
                    opacity: 1;
                    animation: rotate-border 3s linear infinite;
                }
                .glass-morphism:hover {
                    background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.04));
                    border: 1px solid rgba(255, 255, 255, 0.18);
                    transform: translateY(-4px) scale(1.02);
                    box-shadow: 0 12px 48px 0 rgba(0, 0, 0, 0.5);
                }
                .premium-card {
                    background: linear-gradient(135deg, rgba(17, 24, 39, 0.8), rgba(31, 41, 55, 0.6));
                    backdrop-filter: blur(16px);
                    border: 1px solid rgba(139, 92, 246, 0.3);
                    box-shadow: 0 4px 24px rgba(139, 92, 246, 0.15);
                    position: relative;
                    overflow: hidden;
                }
                .premium-card::after {
                    content: '';
                    position: absolute;
                    top: -50%;
                    left: -50%;
                    width: 200%;
                    height: 200%;
                    background: linear-gradient(45deg, transparent, rgba(168, 85, 247, 0.1), transparent);
                    transform: rotate(45deg);
                    animation: shine 3s infinite;
                }
                @keyframes shine {
                    0% { transform: translateX(-100%) translateY(-100%) rotate(45deg); }
                    100% { transform: translateX(100%) translateY(100%) rotate(45deg); }
                }
                .premium-card:hover {
                    border: 1px solid rgba(139, 92, 246, 0.5);
                    box-shadow: 0 8px 32px rgba(139, 92, 246, 0.25);
                    transform: translateY(-2px);
                }
                .stat-card {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .stat-card:hover {
                    animation: tilt-shaking 0.3s ease-in-out;
                }
                .neon-text {
                    animation: neon-pulse 2s ease-in-out infinite;
                }
                .particle {
                    position: absolute;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(168, 85, 247, 1), transparent);
                    pointer-events: none;
                    animation: particle-burst var(--duration) ease-out forwards;
                }
            `}</style>

            <div className="max-w-7xl mx-auto relative z-10">
                {/* Particles container */}
                <div className="fixed inset-0 pointer-events-none z-50">
                    {particles.map(particle => (
                        <div
                            key={particle.id}
                            className="particle"
                            style={{
                                left: particle.x,
                                top: particle.y,
                                width: particle.size,
                                height: particle.size,
                                '--duration': `${particle.duration}s`,
                                '--tx': `${(Math.random() - 0.5) * 200}px`,
                                '--ty': `${(Math.random() - 0.5) * 200}px`,
                            } as React.CSSProperties}
                        />
                    ))}
                </div>

                {/* Header with Gradient */}
                <div className="mb-12 text-center relative">
                    <div className="inline-block relative mb-4" style={{ animation: 'float 3s ease-in-out infinite' }}>
                        <h1 className="text-6xl md:text-7xl font-black mb-4 bg-gradient-to-r from-red-500 via-purple-500 to-blue-500 bg-clip-text text-transparent drop-shadow-2xl neon-text">
                            YouTube Studio
                        </h1>
                        <div className="absolute -inset-4 bg-gradient-to-r from-red-500/20 via-purple-500/20 to-blue-500/20 blur-2xl -z-10 animate-pulse"></div>
                        {/* Sparkles around title */}
                        <div className="absolute -top-2 -left-2 text-yellow-400 text-2xl animate-ping">✨</div>
                        <div className="absolute -top-2 -right-2 text-purple-400 text-2xl animate-ping" style={{ animationDelay: '0.5s' }}>✨</div>
                        <div className="absolute -bottom-2 left-1/2 text-blue-400 text-2xl animate-ping" style={{ animationDelay: '1s' }}>✨</div>
                    </div>
                    <p className="text-gray-300 text-xl font-medium">Manage your channel and uploads with premium style</p>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="glass-morphism mb-8 p-6 border-l-4 !border-red-500 rounded-2xl animate-in slide-in-from-top transition-all duration-300">
                        <div className="flex items-center gap-4">
                            <div className="text-4xl animate-bounce">⚠️</div>
                            <div>
                                <h3 className="font-bold text-red-400 text-lg mb-1">Error Occurred</h3>
                                <p className="text-red-200">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Stats Cards */}
                {isAuthenticated && statsCards.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        {statsCards.map((stat, index) => (
                            <div
                                key={stat.label}
                                className="glass-morphism stat-card rounded-2xl p-6 group cursor-pointer transition-all duration-300"
                                style={{ animationDelay: `${index * 100}ms` }}
                                onClick={createParticles}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-4xl group-hover:scale-125 transition-transform duration-300 filter drop-shadow-lg">{stat.icon}</span>
                                    <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${stat.gradient} group-hover:w-4 group-hover:h-4 transition-all shadow-lg animate-pulse`}></div>
                                </div>
                                <div className={`text-4xl font-black mb-2 bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent relative`}>
                                    <span className="relative z-10">{stat.value}</span>
                                    <span className={`absolute inset-0 blur-xl bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent opacity-50`}>{stat.value}</span>
                                </div>
                                <div className="text-sm text-gray-400 font-semibold uppercase tracking-wide">{stat.label}</div>
                                {/* Floating badge */}
                                {stat.value > 0 && (
                                    <div className="absolute -top-2 -right-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold text-white shadow-lg" style={{ animation: 'float 2s ease-in-out infinite' }}>
                                        {stat.value}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Authentication Section */}
                <div className="premium-card mb-8 rounded-3xl overflow-hidden transition-all duration-300">
                    <div className="p-8 md:p-10 relative z-10">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="text-5xl" style={{ animation: 'float 2s ease-in-out infinite' }}>🎬</div>
                            <h2 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-red-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                                YouTube Account
                            </h2>
                        </div>

                        {!isAuthenticated ? (
                            <div className="text-center py-12">
                                <div className="mb-8">
                                    <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-500/30 to-purple-500/30 flex items-center justify-center relative" style={{ animation: 'float 3s ease-in-out infinite' }}>
                                        <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 to-purple-500/20 rounded-full blur-xl animate-pulse"></div>
                                        <span className="text-7xl relative z-10">📱</span>
                                        {/* Orbiting dots */}
                                        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
                                            <div className="absolute top-0 left-1/2 w-2 h-2 bg-purple-500 rounded-full -ml-1"></div>
                                        </div>
                                        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDirection: 'reverse' }}>
                                            <div className="absolute bottom-0 left-1/2 w-2 h-2 bg-pink-500 rounded-full -ml-1"></div>
                                        </div>
                                    </div>
                                    <p className="text-gray-200 text-2xl font-bold mb-3">
                                        Connect your YouTube account
                                    </p>
                                    <p className="text-gray-400 text-lg">
                                        Enable automatic video uploads and channel management
                                    </p>
                                </div>
                                <button
                                    onClick={(e) => {
                                        createParticles(e);
                                        initiateOAuth();
                                    }}
                                    className="relative group px-10 py-5 bg-gradient-to-r from-red-600 via-red-500 to-pink-600 rounded-2xl font-bold text-white text-lg overflow-hidden transition-all hover:scale-105 hover:shadow-2xl hover:shadow-red-500/50"
                                >
                                    <span className="relative z-10 flex items-center gap-3">
                                        <span className="text-2xl">🔗</span>
                                        Connect YouTube Account
                                    </span>
                                    <div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}></div>
                                </button>
                            </div>
                        ) : (
                            <div>
                                <div className="glass-morphism rounded-3xl p-8 transition-all duration-300" onClick={createParticles}>
                                    <div className="flex flex-col md:flex-row items-center gap-6">
                                        <div className="relative">
                                            {channel?.thumbnail && (
                                                <div className="relative" style={{ animation: 'float 3s ease-in-out infinite' }}>
                                                    <img
                                                        src={channel.thumbnail}
                                                        alt={channel.title}
                                                        className="w-28 h-28 rounded-full ring-4 ring-purple-500/60 shadow-xl shadow-purple-500/30"
                                                    />
                                                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center ring-4 ring-slate-900 shadow-lg animate-bounce">
                                                        <span className="text-white text-lg font-bold">✓</span>
                                                    </div>
                                                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full blur-xl animate-pulse"></div>
                                                    {/* Rotating ring */}
                                                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-purple-400/30 animate-spin" style={{ animationDuration: '10s' }}></div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 text-center md:text-left">
                                            <h3 className="text-3xl font-black mb-2 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">{channel?.title}</h3>
                                            <div className="flex items-center gap-2 justify-center md:justify-start">
                                                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-lg shadow-green-400/50"></div>
                                                <p className="text-sm text-green-400 font-bold uppercase tracking-wider">Connected & Active</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                createParticles(e);
                                                revokeAccess();
                                            }}
                                            className="px-8 py-4 bg-slate-800/80 hover:bg-gradient-to-r hover:from-red-600 hover:to-red-700 text-white rounded-xl transition-all hover:scale-105 font-bold shadow-lg hover:shadow-xl"
                                        >
                                            Disconnect
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Upload History Section */}
                {isAuthenticated && (
                    <div className="premium-card rounded-3xl overflow-hidden transition-all duration-300">
                        <div className="p-8 md:p-10 relative z-10">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                                <div className="flex items-center gap-4">
                                    <span className="text-5xl" style={{ animation: 'float 2.5s ease-in-out infinite' }}>📚</span>
                                    <h2 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
                                        Upload History
                                    </h2>
                                </div>
                                <span className="glass-morphism px-6 py-3 rounded-full text-sm font-bold text-gray-300">
                                    {uploads.length} Total Videos
                                </span>
                            </div>

                            {uploads.length === 0 ? (
                                <div className="text-center py-20">
                                    <div className="w-40 h-40 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center relative" style={{ animation: 'float 3s ease-in-out infinite' }}>
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-2xl animate-pulse"></div>
                                        <span className="text-8xl relative z-10">🎥</span>
                                    </div>
                                    <p className="text-gray-300 text-2xl font-bold mb-2">No uploads yet</p>
                                    <p className="text-gray-500 text-lg">Your uploaded videos will appear here</p>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    {uploads.map((upload, index) => {
                                        const statusConfig = {
                                            published: { gradient: 'from-green-500 to-emerald-500', icon: '✓', label: 'Published', shadow: 'shadow-green-500/30' },
                                            uploading: { gradient: 'from-blue-500 to-cyan-500', icon: '↑', label: 'Uploading', shadow: 'shadow-blue-500/30' },
                                            queued: { gradient: 'from-yellow-500 to-orange-500', icon: '⏱', label: 'Queued', shadow: 'shadow-yellow-500/30' },
                                            failed: { gradient: 'from-red-500 to-pink-500', icon: '✕', label: 'Failed', shadow: 'shadow-red-500/30' },
                                            processing: { gradient: 'from-purple-500 to-pink-500', icon: '⚙', label: 'Processing', shadow: 'shadow-purple-500/30' }
                                        };
                                        const config = statusConfig[upload.status as keyof typeof statusConfig] || statusConfig.queued;

                                        return (
                                            <div
                                                key={upload.upload_id}
                                                className="glass-morphism rounded-2xl p-6 group transition-all duration-300"
                                                style={{ animationDelay: `${index * 50}ms` }}
                                                onClick={createParticles}
                                            >
                                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                    <div className="flex-1">
                                                        <h3 className="text-xl font-bold mb-3 group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-pink-400 group-hover:bg-clip-text group-hover:text-transparent transition-all">
                                                            {upload.title}
                                                        </h3>
                                                        <div className="flex items-center gap-3 flex-wrap">
                                                            <span className={`px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r ${config.gradient} text-white flex items-center gap-2 shadow-lg ${config.shadow} ${upload.status === 'uploading' ? 'animate-pulse' : ''}`}>
                                                                <span className="text-base">{config.icon}</span>
                                                                {config.label}
                                                            </span>
                                                            {upload.status === 'uploading' && (
                                                                <span className="text-base font-black bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent animate-pulse">
                                                                    {Math.round(upload.progress)}%
                                                                </span>
                                                            )}
                                                            <span className="px-4 py-2 rounded-xl text-sm bg-slate-700/70 text-gray-200 capitalize font-semibold">
                                                                {upload.privacy_status}
                                                            </span>
                                                        </div>
                                                        {upload.error && (
                                                            <div className="mt-4 p-4 bg-red-500/20 border border-red-500/40 rounded-xl animate-pulse">
                                                                <p className="text-red-300 text-sm font-semibold flex items-center gap-2">
                                                                    <span className="text-lg animate-bounce">⚠️</span>
                                                                    {upload.error}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {upload.video_url && (
                                                        <a
                                                            href={upload.video_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="px-8 py-4 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-500 hover:to-pink-500 text-white rounded-xl transition-all hover:scale-105 font-bold flex items-center gap-3 shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/50 relative overflow-hidden group"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                createParticles(e);
                                                            }}
                                                        >
                                                            <span className="text-xl relative z-10">▶</span>
                                                            <span className="relative z-10">View Video</span>
                                                            <div className="absolute inset-0 bg-white/20 translate-x-full group-hover:translate-x-0 transition-transform duration-300"></div>
                                                        </a>
                                                    )}
                                                </div>

                                                {/* Enhanced Progress Bar */}
                                                {upload.status === 'uploading' && (
                                                    <div className="mt-5">
                                                        <div className="h-3 bg-slate-800/80 rounded-full overflow-hidden shadow-inner relative">
                                                            <div
                                                                className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500 transition-all duration-500 relative overflow-hidden shadow-lg"
                                                                style={{ width: `${upload.progress}%`, backgroundSize: '200% 100%', animation: 'gradient-shift 3s ease infinite' }}
                                                            >
                                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent" style={{ animation: 'shimmer 2s infinite linear' }}></div>
                                                                {/* Glowing dot at progress end */}
                                                                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full animate-pulse shadow-lg shadow-cyan-400/50"></div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Setup Instructions */}
                {!isAuthenticated && (
                    <div className="glass-morphism rounded-3xl p-8 md:p-10 mt-8 border-l-4 !border-blue-500 transition-all duration-300">
                        <div className="flex items-center gap-4 mb-8">
                            <span className="text-5xl" style={{ animation: 'float 2s ease-in-out infinite' }}>📖</span>
                            <h3 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Setup Instructions</h3>
                        </div>
                        <ol className="space-y-5">
                            {[
                                { text: 'Go to', link: { url: 'https://console.cloud.google.com/', label: 'Google Cloud Console' } },
                                { text: 'Create a new project or select an existing one' },
                                { text: 'Enable the', strong: 'YouTube Data API v3' },
                                { text: 'Create OAuth 2.0 credentials (Web application type)' },
                                { text: 'Add authorized redirect URI:', code: 'http://localhost:8000/youtube/oauth/callback' },
                                { text: 'Update your', code: '.env', text2: ' file with credentials' },
                                { text: 'Restart the backend server' }
                            ].map((step, i) => (
                                <li key={i} className="flex items-start gap-4 text-gray-200 text-base">
                                    <span className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-black text-white shadow-lg animate-pulse" style={{ animationDelay: `${i * 0.1}s` }}>
                                        {i + 1}
                                    </span>
                                    <span className="pt-1">
                                        {step.text}{' '}
                                        {step.link && (
                                            <a href={step.link.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline font-bold">
                                                {step.link.label}
                                            </a>
                                        )}
                                        {step.strong && <strong className="text-white font-black">{step.strong}</strong>}
                                        {step.code && <code className="bg-slate-800/90 px-3 py-1.5 rounded-lg text-sm text-cyan-400 font-mono font-bold">{step.code}</code>}
                                        {step.text2}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                )}
            </div>
        </div>
    );
};

export default YouTubeSettings;
