import React from 'react';
import { useCurrentFrame } from 'remotion';
import { getAnimationTransform } from '../utils/timelineUtils';
import { TEMPLATE_CONFIG } from '../config/templates';
import { AnimationType, TextStyle } from '../types';

interface AnimatedTextProps {
    text: string;
    startFrame: number;
    durationInFrames: number;
    textStyle?: TextStyle; // NEW: Text styling configuration
    textPosition?: { x: number; y: number }; // NEW: Calculated position
    animation?: AnimationType;
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
    text,
    startFrame,
    durationInFrames,
    textStyle,
    textPosition,
    animation = 'fadeIn',
}) => {
    const frame = useCurrentFrame();
    const relativeFrame = frame - startFrame;

    // Merge with defaults
    const fontSize = textStyle?.fontSize ?? TEMPLATE_CONFIG.text.fontSize;
    const color = textStyle?.color ?? TEMPLATE_CONFIG.text.color;
    const strokeWidth = textStyle?.strokeWidth ?? TEMPLATE_CONFIG.text.strokeWidth;
    const strokeColor = textStyle?.strokeColor ?? TEMPLATE_CONFIG.text.strokeColor;
    const fontFamily = textStyle?.fontFamily ?? TEMPLATE_CONFIG.text.fontFamily;
    const fontWeight = textStyle?.fontWeight ?? 'bold';
    const textShadow = textStyle?.textShadow ?? TEMPLATE_CONFIG.text.textShadow;
    const lineHeight = textStyle?.lineHeight ?? TEMPLATE_CONFIG.text.lineHeight;
    const letterSpacing = textStyle?.letterSpacing ?? TEMPLATE_CONFIG.text.letterSpacing;
    const textTransform = textStyle?.textTransform ?? 'none';
    const backgroundColor = textStyle?.backgroundColor;

    // X/Y positioning - textPosition takes priority over deprecated x/y in textStyle
    // This ensures the position selector works correctly even if old x/y values exist
    const x = textPosition?.x ?? textStyle?.x ?? 960; // Center of 1920px width
    const y = textPosition?.y ?? textStyle?.y ?? 900; // Near bottom of 1080px height

    // Debug logging
    if (text.includes("today")) {
        console.log("AnimatedText Debug:", {
            text: text.substring(0, 30),
            textPosition,
            textStyleX: textStyle?.x,
            textStyleY: textStyle?.y,
            finalX: x,
            finalY: y
        });
    }

    // Calculate animation progress (0 to 1)
    const fadeFrames = TEMPLATE_CONFIG.animation.fadeFrames;
    const enterProgress = Math.min(relativeFrame / fadeFrames, 1);
    const exitProgress = Math.min((durationInFrames - relativeFrame) / fadeFrames, 1);
    const progress = Math.min(enterProgress, exitProgress);

    // Animation transform
    const animationStyle = getAnimationTransform(progress, animation);

    // Debug: Log final position being used
    if (text.includes("today")) {
        console.log("AnimatedText Rendering:", { text: text.substring(0, 30), x, y });
    }

    return (
        <div
            style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${y}px`,
                transform: `translateY(-50%)`,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                opacity: animationStyle.opacity,
                zIndex: 100,
            }}
        >
            <h1
                style={{
                    fontFamily,
                    fontSize: `${fontSize}px`,
                    fontWeight,
                    color,
                    margin: 0,
                    padding: backgroundColor ? '10px 20px' : 0,
                    textAlign: 'center',
                    textShadow,
                    lineHeight,
                    letterSpacing: `${letterSpacing}px`,
                    textTransform: textTransform as any,
                    WebkitTextStroke: `${strokeWidth}px ${strokeColor}`,
                    paintOrder: 'stroke fill',
                    whiteSpace: 'normal',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    display: 'block',
                    width: 'auto',
                    maxWidth: '90%',
                    backgroundColor: backgroundColor || 'transparent',
                }}
            >
                {text}
            </h1>
        </div>
    );
};
