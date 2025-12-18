import React, { useEffect, useState } from 'react';
import { AbsoluteFill, staticFile, useVideoConfig, Audio } from 'remotion';
import { TimelineData, TemplateProps } from '../../types';
import { CaptionSequence } from './CaptionSequence';
import { TEMPLATE_CONFIG } from '../../config/templates';
import { getAudioPath } from '../../utils/pathUtils';

/**
 * Caption + Visuals Template
 * Renders captions with synchronized stickers/GIFs as backgrounds
 */
export const CaptionVisualsTemplate: React.FC<TemplateProps> = ({
    timelineFile = "timeline/timeline.json",
}) => {
    const { fps } = useVideoConfig();
    const [timeline, setTimeline] = useState<TimelineData | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Load timeline JSON
        fetch(staticFile(timelineFile))
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`Failed to load timeline: ${res.statusText}`);
                }
                return res.json();
            })
            .then((data: TimelineData) => {
                console.log('Timeline loaded:', data);
                setTimeline(data);
            })
            .catch((err) => {
                console.error('Error loading timeline:', err);
                setError(err.message);
            });
    }, [timelineFile]);

    // Loading state
    if (!timeline && !error) {
        return (
            <AbsoluteFill
                style={{
                    backgroundColor: TEMPLATE_CONFIG.background.color,
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#fff',
                }}
            >
                <h1>Loading timeline...</h1>
            </AbsoluteFill>
        );
    }

    // Error state
    if (error) {
        return (
            <AbsoluteFill
                style={{
                    backgroundColor: '#1a1a1a',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#ff4444',
                    padding: '40px',
                }}
            >
                <h1>Error Loading Timeline</h1>
                <p style={{ fontSize: '24px', marginTop: '20px' }}>{error}</p>
                <p style={{ fontSize: '18px', marginTop: '10px', color: '#888' }}>
                    File: {timelineFile}
                </p>
            </AbsoluteFill>
        );
    }

    // Get styling configuration (with defaults)
    const textStyle = timeline!.styling?.text;
    const visualStyle = timeline!.styling?.visuals;
    const videoStyle = timeline!.styling?.video;

    // Calculate position from position string
    const calculatePosition = (position?: string): { x: number; y: number } => {
        const width = 1920;
        const height = 1080;

        // If position is provided, use it
        if (position) {
            switch (position) {
                case 'top-center':
                    return { x: width / 2, y: 100 };
                case 'center-center':
                    return { x: width / 2, y: height / 2 };
                case 'bottom-center':
                    return { x: width / 2, y: height - 150 };
            }
        }

        // Default to bottom-center
        return { x: width / 2, y: height - 150 };
    };

    const textPosition = calculatePosition(textStyle?.position);

    // Debug: Log the calculated position
    console.log("Position Debug:", {
        positionString: textStyle?.position,
        calculatedPosition: textPosition,
        textStyleHasX: !!textStyle?.x,
        textStyleHasY: !!textStyle?.y
    });

    return (
        <AbsoluteFill style={{ backgroundColor: videoStyle?.backgroundColor || '#000000' }}>
            {/* Background Music */}
            {timeline!.audio?.music && (
                <Audio
                    src={staticFile(getAudioPath(timeline!.audio.music))}
                    volume={timeline!.audio.musicVolume ?? 0.3}
                />
            )}

            {/* Narration Audio */}
            {timeline!.audio?.narration && (
                <Audio
                    src={staticFile(getAudioPath(timeline!.audio.narration))}
                    volume={timeline!.audio.narrationVolume ?? 1.0}
                />
            )}

            {/* Render each caption segment */}
            {timeline!.captions.map((caption) => (
                <CaptionSequence
                    key={caption.id}
                    caption={caption}
                    fps={fps}
                    defaultTextStyle={textStyle}
                    defaultVisualStyle={visualStyle}
                    textPosition={textPosition}
                />
            ))}
        </AbsoluteFill>
    );
};
