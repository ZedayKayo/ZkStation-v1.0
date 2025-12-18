import React from 'react';
import {
    AbsoluteFill,
    useCurrentFrame,
    useVideoConfig,
    Sequence,
    staticFile,
} from 'remotion';

interface VideoTemplate {
    meta: {
        version: string;
        project_name: string;
    };
    settings: {
        resolution: { width: number; height: number };
        fps: number;
        background: { type: string; color: string };
        default_text_style: {
            font_family: string;
            font_size: number;
            color: string;
            alignment: string;
        };
    };
    timeline: TimelineBlock[];
}

interface TimelineBlock {
    id: string;
    type: 'intro' | 'scene' | 'outro';
    duration_ms: number | 'auto';
    layers: Layer[];
}

interface Layer {
    type: string;
    content?: string;
    style?: any;
    position?: { x: string; y: string };
    start_ms?: number;
    end_ms?: number;
    trigger_keyword?: string;
    source?: any;
}

export const TemplateVideo: React.FC = () => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    // Load the template JSON
    const [template, setTemplate] = React.useState<VideoTemplate | null>(null);

    React.useEffect(() => {
        fetch(staticFile('template.json'))
            .then((res) => res.json())
            .then((data) => setTemplate(data))
            .catch((err) => console.error('Failed to load template:', err));
    }, []);

    if (!template) {
        return (
            <AbsoluteFill
                style={{
                    backgroundColor: '#000',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#fff',
                }}
            >
                <h1>Loading template...</h1>
            </AbsoluteFill>
        );
    }

    const { settings, timeline } = template;
    const currentTimeMs = (frame / fps) * 1000;

    // Calculate cumulative start times for each block
    let cumulativeTime = 0;
    const blocksWithTiming = timeline.map((block) => {
        const duration =
            block.duration_ms === 'auto' ? 3000 : block.duration_ms; // Default 3s for auto
        const startTime = cumulativeTime;
        cumulativeTime += duration;
        return { ...block, startTime, duration };
    });

    return (
        <AbsoluteFill
            style={{
                backgroundColor: settings.background.color,
                fontFamily: settings.default_text_style.font_family,
            }}
        >
            {blocksWithTiming.map((block, index) => {
                const startFrame = Math.floor((block.startTime / 1000) * fps);
                const durationFrames = Math.floor((block.duration / 1000) * fps);

                return (
                    <Sequence
                        key={block.id}
                        from={startFrame}
                        durationInFrames={durationFrames}
                    >
                        <BlockRenderer block={block} settings={settings} />
                    </Sequence>
                );
            })}
        </AbsoluteFill>
    );
};

const BlockRenderer: React.FC<{
    block: TimelineBlock & { startTime: number; duration: number };
    settings: VideoTemplate['settings'];
}> = ({ block, settings }) => {
    const frame = useCurrentFrame();

    return (
        <AbsoluteFill>
            {block.layers.map((layer, index) => (
                <LayerRenderer
                    key={index}
                    layer={layer}
                    settings={settings}
                    frame={frame}
                />
            ))}
        </AbsoluteFill>
    );
};

const LayerRenderer: React.FC<{
    layer: Layer;
    settings: VideoTemplate['settings'];
    frame: number;
}> = ({ layer, settings, frame }) => {
    if (layer.type === 'text') {
        const fontSize = layer.style?.font_size || settings.default_text_style.font_size;
        const color = layer.style?.color || settings.default_text_style.color;
        const position = layer.position || { x: '50%', y: '50%' };

        // Simple fade-in animation
        const opacity = Math.min(frame / 15, 1);

        return (
            <AbsoluteFill
                style={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    top: position.y,
                    left: position.x,
                    transform: 'translate(-50%, -50%)',
                    position: 'absolute',
                }}
            >
                <h1
                    style={{
                        fontSize,
                        color,
                        margin: 0,
                        opacity,
                        textAlign: 'center',
                        textShadow: '0px 4px 10px rgba(0,0,0,0.5)',
                    }}
                >
                    {layer.content}
                </h1>
            </AbsoluteFill>
        );
    }

    if (layer.type === 'graphic_dynamic') {
        // Placeholder for dynamic graphics
        const position = layer.position || { x: '50%', y: '50%' };
        const scale = Math.min(frame / 10, 1);

        return (
            <AbsoluteFill
                style={{
                    top: position.y,
                    left: position.x,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                    position: 'absolute',
                    width: '400px',
                    height: '400px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}
            >
                <div
                    style={{
                        width: '200px',
                        height: '200px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        color: '#fff',
                        fontSize: '24px',
                    }}
                >
                    {layer.trigger_keyword || '🎬'}
                </div>
            </AbsoluteFill>
        );
    }

    return null;
};
