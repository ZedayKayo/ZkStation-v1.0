import { Player } from '@remotion/player';
import { useEffect, useState } from 'react';
import DynamicVideo from './DynamicVideo';
import { TimelineData } from './types';

export default function PlayerPage() {
    const [timeline, setTimeline] = useState<TimelineData | null>(null);
    const [error, setError] = useState<string>('');

    useEffect(() => {
        // Get timeline file from URL params
        const params = new URLSearchParams(window.location.search);
        const timelineFile = params.get('timeline') || 'timeline/timeline.json';

        // Load timeline
        fetch(`/${timelineFile}`)
            .then((res) => res.json())
            .then((data) => {
                setTimeline(data);
            })
            .catch((err) => {
                console.error('Failed to load timeline:', err);
                setError('Failed to load timeline');
            });
    }, []);

    if (error) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100vh',
                background: '#000',
                color: '#fff',
                fontFamily: 'system-ui',
            }}>
                <div>
                    <h2>Error</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (!timeline) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100vh',
                background: '#000',
                color: '#fff',
                fontFamily: 'system-ui',
            }}>
                <p>Loading...</p>
            </div>
        );
    }

    // Calculate duration from timeline
    const lastCaption = timeline.captions[timeline.captions.length - 1];
    const durationInSeconds = lastCaption ? lastCaption.endTime : 10;
    const fps = 30;
    const durationInFrames = Math.ceil(durationInSeconds * fps);

    return (
        <div style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#000',
        }}>
            <Player
                component={DynamicVideo}
                inputProps={{ timeline }}
                durationInFrames={durationInFrames}
                fps={fps}
                compositionWidth={1920}
                compositionHeight={1080}
                style={{
                    width: '100%',
                    height: '100%',
                }}
                controls
                loop
            />
        </div>
    );
}
