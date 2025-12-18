import { Caption, Visual } from '../types';

/**
 * Convert seconds to frames based on FPS
 */
export const secondsToFrames = (seconds: number, fps: number): number => {
    return Math.floor(seconds * fps);
};

/**
 * Convert frames to seconds based on FPS
 */
export const framesToSeconds = (frames: number, fps: number): number => {
    return frames / fps;
};

/**
 * Calculate total video duration from captions
 */
export const calculateDuration = (captions: Caption[]): number => {
    if (!captions || captions.length === 0) return 0;

    const lastCaption = captions.reduce((max, caption) =>
        caption.endTime > max.endTime ? caption : max
    );

    return lastCaption.endTime;
};

/**
 * Get visuals that should be active at a given frame
 */
export const getActiveVisuals = (
    currentSeconds: number,
    visuals: Visual[]
): Visual[] => {
    return visuals.filter(
        visual => currentSeconds >= visual.start && currentSeconds <= visual.end
    );
};

/**
 * Interpolate opacity for smooth fade in/out
 */
export const interpolateOpacity = (
    frame: number,
    startFrame: number,
    endFrame: number,
    baseOpacity: number = 1,
    fadeFrames: number = 10
): number => {
    const totalFrames = endFrame - startFrame;
    const relativeFrame = frame - startFrame;

    // Fade in
    if (relativeFrame < fadeFrames) {
        return (relativeFrame / fadeFrames) * baseOpacity;
    }

    // Fade out
    if (relativeFrame > totalFrames - fadeFrames) {
        const fadeOutProgress = (totalFrames - relativeFrame) / fadeFrames;
        return fadeOutProgress * baseOpacity;
    }

    // Full opacity
    return baseOpacity;
};

/**
 * Get animation transform based on progress
 */
export const getAnimationTransform = (
    progress: number,
    type: 'fadeIn' | 'fadeOut' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scaleUp' | 'scaleDown' | 'bounce' | 'spin' | 'none'
): { opacity: number; transform: string } => {
    switch (type) {
        case 'fadeIn':
        case 'fadeOut':
            return {
                opacity: progress,
                transform: 'none',
            };
        case 'slideUp':
            return {
                opacity: progress,
                transform: `translateY(${(1 - progress) * 50}px)`,
            };
        case 'slideDown':
            return {
                opacity: progress,
                transform: `translateY(${-(1 - progress) * 50}px)`,
            };
        case 'slideLeft':
            return {
                opacity: progress,
                transform: `translateX(${(1 - progress) * 50}px)`,
            };
        case 'slideRight':
            return {
                opacity: progress,
                transform: `translateX(${-(1 - progress) * 50}px)`,
            };
        case 'scaleUp':
        case 'scaleDown':
            return {
                opacity: progress,
                transform: `scale(${0.8 + progress * 0.2})`,
            };
        case 'bounce':
            // Bounce effect using sine wave
            const bounceProgress = Math.sin(progress * Math.PI);
            return {
                opacity: progress,
                transform: `translateY(${-bounceProgress * 20}px) scale(${0.9 + bounceProgress * 0.1})`,
            };
        case 'spin':
            return {
                opacity: progress,
                transform: `rotate(${progress * 360}deg)`,
            };
        case 'none':
        default:
            return {
                opacity: 1,
                transform: 'none',
            };
    }
};
