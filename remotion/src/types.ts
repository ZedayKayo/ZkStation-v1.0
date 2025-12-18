/**
 * Timeline JSON Structure Types
 * Supports caption-based video templates with synchronized visuals
 */

export interface TimelineData {
    captions: Caption[];
    audio?: AudioTrack;
    styling?: StylingConfig; // NEW: Global styling configuration
    metadata: TimelineMetadata;
}

export interface Caption {
    id: string;
    text: string;
    startTime: number; // in seconds
    endTime: number; // in seconds
    visuals: Visual[];
    textStyle?: TextStyle; // NEW: Per-caption text styling override
}

export interface Visual {
    type: 'sticker' | 'gif' | 'image';
    keywords: string[];
    url: string;
    start: number; // in seconds
    end: number; // in seconds
    position: 'background' | 'foreground' | 'overlay' | 'center';
    opacity: number; // 0.0 to 1.0
    scale?: number; // NEW: Size multiplier (1.0 = 100%, 0.5 = 50%, 2.0 = 200%)
    width?: number; // NEW: Fixed width in pixels (overrides scale)
    height?: number; // NEW: Fixed height in pixels (overrides scale)
    x?: number; // NEW: Custom X position (pixels or percentage string)
    y?: number; // NEW: Custom Y position (pixels or percentage string)
    rotation?: number; // NEW: Rotation in degrees
    blur?: number; // NEW: Blur amount in pixels
    animation?: AnimationConfig; // NEW: Per-visual animation override
}

export interface AudioTrack {
    narration?: string;
    music?: string;
    musicVolume?: number; // 0.0 to 1.0
    narrationVolume?: number; // 0.0 to 1.0
    musicStartTime?: number; // NEW: When music starts (seconds)
    musicLoop?: boolean; // NEW: Loop background music
}

export interface StylingConfig {
    text?: TextStyle; // Default text styling
    visuals?: VisualStyle; // Default visual styling
    animations?: AnimationStyle; // Default animation settings
    video?: VideoStyle; // Video-level settings
}

export interface TextStyle {
    fontFamily?: string; // e.g., "Inter", "Arial"
    fontSize?: number; // in pixels
    fontWeight?: number | string; // 400, 700, "bold"
    color?: string; // hex color
    strokeColor?: string; // outline color
    strokeWidth?: number; // outline width
    textShadow?: string; // CSS text-shadow
    backgroundColor?: string; // background behind text
    position?: string; // NEW: Position preset (top-center, center-center, bottom-center)
    padding?: number; // padding around text
    x?: number; // DEPRECATED: Use position instead
    y?: number; // DEPRECATED: Use position instead
    lineHeight?: number; // line spacing multiplier
    letterSpacing?: number; // letter spacing in pixels
    textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
}

export interface VisualStyle {
    defaultScale?: number; // Default scale for all visuals
    defaultOpacity?: number; // Default opacity
    defaultBlur?: number; // Default blur
    maxWidth?: number; // Max width constraint
    maxHeight?: number; // Max height constraint
    fitMode?: 'cover' | 'contain' | 'fill'; // How visuals fit their container
}

export interface AnimationStyle {
    textEnter?: AnimationType; // Default text enter animation
    textExit?: AnimationType; // Default text exit animation
    visualEnter?: AnimationType; // Default visual enter animation
    visualExit?: AnimationType; // Default visual exit animation
    duration?: number; // Default animation duration in frames
    easing?: 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
}

export interface VideoStyle {
    backgroundColor?: string; // Background color
    backgroundImage?: string; // Background image URL
    backgroundBlur?: number; // Background blur amount
    aspectRatio?: '16:9' | '9:16' | '1:1' | '4:3'; // Video aspect ratio
    quality?: 'low' | 'medium' | 'high'; // Rendering quality
}

export interface TimelineMetadata {
    created: string;
    count: number;
    duration: number;
    hasVisuals: boolean;
    templateId?: string;
}

/**
 * Template Component Props
 */
export interface TemplateProps {
    timelineFile?: string;
}

/**
 * Animation Types
 */
export type AnimationType =
    | 'fadeIn'
    | 'fadeOut'
    | 'slideUp'
    | 'slideDown'
    | 'slideLeft'
    | 'slideRight'
    | 'scaleUp'
    | 'scaleDown'
    | 'bounce'
    | 'spin'
    | 'none';

export interface AnimationConfig {
    enter: AnimationType;
    exit: AnimationType;
    duration: number; // in frames
    delay?: number; // delay before animation starts (frames)
    easing?: string; // CSS easing function
}

