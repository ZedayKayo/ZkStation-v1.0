/**
 * Template Configuration
 * Default styles, animations, and constants for video templates
 */

export const TEMPLATE_CONFIG = {
    // Video settings
    fps: 30,
    defaultDuration: 10, // seconds

    // Text styling
    text: {
        fontFamily: 'Inter, Arial, sans-serif',
        fontSize: 72,
        color: '#FFFFFF',
        strokeColor: '#000000',
        strokeWidth: 3,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'center' as const,
        textShadow: '0px 4px 12px rgba(0, 0, 0, 0.8)',
    },

    // Animation settings
    animation: {
        fadeFrames: 8, // frames for fade in/out
        defaultEnter: 'fadeIn' as const,
        defaultExit: 'fadeOut' as const,
        easingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },

    // Visual settings
    visual: {
        defaultOpacity: 0.7,
        maxWidth: 800,
        maxHeight: 800,
        blurBackground: false,
        blurAmount: 10,
    },

    // Position presets
    positions: {
        center: { x: '50%', y: '50%' },
        top: { x: '50%', y: '20%' },
        bottom: { x: '50%', y: '80%' },
        topLeft: { x: '20%', y: '20%' },
        topRight: { x: '80%', y: '20%' },
        bottomLeft: { x: '20%', y: '80%' },
        bottomRight: { x: '80%', y: '80%' },
    },

    // Background settings
    background: {
        color: '#000000',
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    },
};

/**
 * Get position style from preset or custom values
 */
export const getPositionStyle = (
    position: string | { x: string; y: string }
): { left: string; top: string } => {
    if (typeof position === 'string') {
        const preset = TEMPLATE_CONFIG.positions[position as keyof typeof TEMPLATE_CONFIG.positions];
        return preset ? { left: preset.x, top: preset.y } : { left: TEMPLATE_CONFIG.positions.center.x, top: TEMPLATE_CONFIG.positions.center.y };
    }
    return { left: position.x, top: position.y };
};
