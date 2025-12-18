import React, { useEffect, useState } from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { TimelineData, TemplateProps } from './types';
import { getTemplate } from './templates';

/**
 * Dynamic Video Renderer
 * Loads timeline JSON and renders using the appropriate template
 */
export const DynamicVideo: React.FC<TemplateProps> = ({ timelineFile = "timeline/timeline.json" }) => {
    const [timeline, setTimeline] = useState<TimelineData | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch(staticFile(timelineFile))
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`Failed to load: ${res.statusText}`);
                }
                return res.json();
            })
            .then((data: TimelineData) => {
                setTimeline(data);
            })
            .catch((err) => {
                setError(err.message);
            });
    }, [timelineFile]);

    if (error) {
        return (
            <AbsoluteFill
                style={{
                    backgroundColor: '#000',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#f00',
                }}
            >
                <h1>Error: {error}</h1>
            </AbsoluteFill>
        );
    }

    if (!timeline) {
        return (
            <AbsoluteFill
                style={{
                    backgroundColor: '#000',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#fff',
                }}
            >
                <h1>Loading...</h1>
            </AbsoluteFill>
        );
    }

    // Get template component based on metadata
    const templateId = timeline.metadata.templateId || 'caption-visuals-v1';
    const TemplateComponent = getTemplate(templateId);

    return <TemplateComponent timelineFile={timelineFile} />;
};

// Default export for PlayerPage
export default DynamicVideo;
