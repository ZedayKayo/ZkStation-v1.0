/**
 * Path Utilities
 * Helper functions for resolving asset paths in fixed folder structure
 */

/**
 * Get timeline path (fixed location)
 */
export const getTimelinePath = (): string => {
    return 'timeline/timeline.json';
};

/**
 * Get audio path (fixed location)
 */
export const getAudioPath = (filename: string = 'voice.wav'): string => {
    return `audio/${filename}`;
};

/**
 * Get visuals folder path (fixed location)
 */
export const getVisualsPath = (): string => {
    return 'visual';
};

/**
 * Get visual asset path
 */
export const getVisualAssetPath = (filename: string): string => {
    return `${getVisualsPath()}/${filename}`;
};

/**
 * Get shared asset path
 */
export const getSharedPath = (filename: string): string => {
    return `shared/${filename}`;
};

// Legacy functions for backward compatibility (deprecated)
export const getGenerationPath = (generationId: string): string => {
    console.warn('getGenerationPath is deprecated - using fixed paths now');
    return '';
};

export const getAssetPath = (generationId: string, filename: string): string => {
    console.warn('getAssetPath is deprecated - use specific path functions');
    return filename;
};
