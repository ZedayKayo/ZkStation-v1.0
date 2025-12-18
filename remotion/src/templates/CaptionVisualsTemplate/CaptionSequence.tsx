import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { Caption, TextStyle, VisualStyle } from '../../types';
import { secondsToFrames } from '../../utils/timelineUtils';
import { AnimatedText } from '../../components/AnimatedText';
import { VisualElement } from '../../components/VisualElement';

interface CaptionSequenceProps {
    caption: Caption;
    fps: number;
    defaultTextStyle?: TextStyle; // Global text styling
    defaultVisualStyle?: VisualStyle; // Global visual styling
    textPosition?: { x: number; y: number }; // Calculated text position
}

export const CaptionSequence: React.FC<CaptionSequenceProps> = ({
    caption,
    fps,
    defaultTextStyle,
    defaultVisualStyle,
    textPosition,
}) => {
    const startFrame = secondsToFrames(caption.startTime, fps);
    const endFrame = secondsToFrames(caption.endTime, fps);
    const durationInFrames = endFrame - startFrame;

    // Merge caption-specific text style with defaults
    const textStyle = caption.textStyle ? { ...defaultTextStyle, ...caption.textStyle } : defaultTextStyle;

    return (
        <Sequence from={startFrame} durationInFrames={durationInFrames}>
            <AbsoluteFill>
                {/* Render background visuals first */}
                {caption.visuals
                    .filter((v) => v.position === 'background')
                    .map((visual, index) => {
                        const visualStartFrame = secondsToFrames(visual.start, fps);
                        const visualEndFrame = secondsToFrames(visual.end, fps);
                        const visualDuration = visualEndFrame - visualStartFrame;

                        return (
                            <Sequence
                                key={`visual-bg-${index}`}
                                from={visualStartFrame - startFrame}
                                durationInFrames={visualDuration}
                            >
                                <VisualElement
                                    visual={visual}
                                    startFrame={0}
                                    endFrame={visualDuration}
                                    defaultStyle={defaultVisualStyle}
                                />
                            </Sequence>
                        );
                    })}

                {/* Render caption text */}
                <AnimatedText
                    text={caption.text}
                    startFrame={0}
                    durationInFrames={durationInFrames}
                    textStyle={textStyle}
                    textPosition={textPosition}
                    animation="fadeIn"
                />

                {/* Render foreground/overlay visuals */}
                {caption.visuals
                    .filter((v) => v.position !== 'background')
                    .map((visual, index) => {
                        const visualStartFrame = secondsToFrames(visual.start, fps);
                        const visualEndFrame = secondsToFrames(visual.end, fps);
                        const visualDuration = visualEndFrame - visualStartFrame;

                        return (
                            <Sequence
                                key={`visual-fg-${index}`}
                                from={visualStartFrame - startFrame}
                                durationInFrames={visualDuration}
                            >
                                <VisualElement
                                    visual={visual}
                                    startFrame={0}
                                    endFrame={visualDuration}
                                    defaultStyle={defaultVisualStyle}
                                />
                            </Sequence>
                        );
                    })}
            </AbsoluteFill>
        </Sequence>
    );
};

