import React from 'react';
import { useCurrentFrame, Img } from 'remotion';
import { interpolateOpacity } from '../utils/timelineUtils';
import { Visual, VisualStyle } from '../types';

interface VisualElementProps {
    visual: Visual;
    startFrame: number;
    endFrame: number;
    defaultStyle?: VisualStyle; // Global visual styling
}

export const VisualElement: React.FC<VisualElementProps> = ({
    visual,
    startFrame,
    endFrame,
    defaultStyle,
}) => {
    const frame = useCurrentFrame();

    // Calculate opacity with fade in/out
    const baseOpacity = visual.opacity ?? defaultStyle?.defaultOpacity ?? 0.7;
    const opacity = interpolateOpacity(
        frame,
        startFrame,
        endFrame,
        baseOpacity,
        8 // fade duration in frames
    );

    // Get scale (visual-specific or default)
    const scale = visual.scale ?? defaultStyle?.defaultScale ?? 1.0;

    // Get blur (visual-specific or default)
    const blur = visual.blur ?? defaultStyle?.defaultBlur ?? 0;

    // Position styles
    const getPositionStyles = (): React.CSSProperties => {
        const baseStyles: React.CSSProperties = {
            filter: blur > 0 ? `blur(${blur}px)` : 'none',
        };

        // Custom width/height override scale
        if (visual.width || visual.height) {
            baseStyles.width = visual.width ? `${visual.width}px` : 'auto';
            baseStyles.height = visual.height ? `${visual.height}px` : 'auto';
        } else if (scale !== 1.0) {
            baseStyles.transform = `scale(${scale})`;
        }

        // Apply rotation if specified
        if (visual.rotation) {
            const existingTransform = baseStyles.transform || '';
            baseStyles.transform = `${existingTransform} rotate(${visual.rotation}deg)`.trim();
        }

        // Position-based styles
        switch (visual.position) {
            case 'background':
                return {
                    ...baseStyles,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain' as any,
                };
            case 'center':
                return {
                    ...baseStyles,
                    position: 'absolute',
                    left: visual.x !== undefined ? `${visual.x}px` : '50%',
                    top: visual.y !== undefined ? `${visual.y}px` : '50%',
                    transform: `translate(-50%, -50%) ${baseStyles.transform || ''}`.trim(),
                    maxWidth: defaultStyle?.maxWidth ? `${defaultStyle.maxWidth}px` : '100%',
                    maxHeight: defaultStyle?.maxHeight ? `${defaultStyle.maxHeight}px` : '100%',
                    objectFit: 'contain' as any,
                };
            case 'foreground':
                return {
                    ...baseStyles,
                    position: 'absolute',
                    left: visual.x !== undefined ? `${visual.x}px` : '50%',
                    top: visual.y !== undefined ? `${visual.y}px` : '50%',
                    transform: `translate(-50%, -50%) ${baseStyles.transform || ''}`.trim(),
                    maxWidth: defaultStyle?.maxWidth ? `${defaultStyle.maxWidth}px` : '100%',
                    maxHeight: defaultStyle?.maxHeight ? `${defaultStyle.maxHeight}px` : '100%',
                    objectFit: 'contain' as any,
                };
            case 'overlay':
                return {
                    ...baseStyles,
                    position: 'absolute',
                    right: visual.x !== undefined ? `${visual.x}px` : '5%',
                    bottom: visual.y !== undefined ? `${visual.y}px` : '5%',
                    // NO max constraints
                };
            default:
                return {
                    ...baseStyles,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain' as any,
                };
        }
    };

    return (
        <div
            style={{
                position: visual.position === 'background' ? 'absolute' : 'absolute',
                width: visual.position === 'background' ? '100%' : '100%',
                height: visual.position === 'background' ? '100%' : '100%',
                opacity,
                transition: 'opacity 0.3s ease',
                zIndex: visual.position === 'background' ? 1 : 10,
                pointerEvents: 'none', // Don't block interactions
            }}
        >
            <Img
                src={visual.url}
                style={getPositionStyles()}
                onError={(e) => {
                    console.error('Failed to load visual:', visual.url);
                    // Hide image on error
                    (e.target as HTMLImageElement).style.display = 'none';
                }}
            />
        </div>
    );
};
