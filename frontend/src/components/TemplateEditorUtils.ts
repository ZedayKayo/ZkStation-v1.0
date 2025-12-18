// Preset Management Types and Utilities

export interface CustomPreset {
    id: string;
    name: string;
    isCustom: boolean;
    created: number;
    config: {
        text: any;
        visuals: any;
        animations: any;
        video: any;
    };
}

export interface ColorPalette {
    id: string;
    name: string;
    colors: {
        text: string;
        stroke: string;
        background: string;
    };
}

export interface ConfigHistory {
    text: any;
    visuals: any;
    animations: any;
    video: any;
    timestamp: number;
}

// LocalStorage keys
const STORAGE_KEYS = {
    PRESETS: 'templateEditor_customPresets',
    PALETTES: 'templateEditor_colorPalettes',
    HISTORY: 'templateEditor_history',
};

// Preset Management
export const PresetManager = {
    // Get all custom presets
    getCustomPresets(): CustomPreset[] {
        const stored = localStorage.getItem(STORAGE_KEYS.PRESETS);
        return stored ? JSON.parse(stored) : [];
    },

    // Save a new custom preset
    savePreset(name: string, config: any): CustomPreset {
        const presets = this.getCustomPresets();
        const newPreset: CustomPreset = {
            id: `preset_${Date.now()}`,
            name,
            isCustom: true,
            created: Date.now(),
            config,
        };
        presets.push(newPreset);
        localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
        return newPreset;
    },

    // Delete a custom preset
    deletePreset(id: string): void {
        const presets = this.getCustomPresets().filter(p => p.id !== id);
        localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
    },

    // Rename a preset
    renamePreset(id: string, newName: string): void {
        const presets = this.getCustomPresets();
        const preset = presets.find(p => p.id === id);
        if (preset) {
            preset.name = newName;
            localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
        }
    },

    // Export preset to JSON
    exportPreset(preset: CustomPreset): void {
        const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${preset.name.replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    // Import preset from JSON
    async importPreset(file: File): Promise<CustomPreset> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const preset = JSON.parse(e.target?.result as string);
                    preset.id = `preset_${Date.now()}`;
                    preset.created = Date.now();
                    const presets = this.getCustomPresets();
                    presets.push(preset);
                    localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
                    resolve(preset);
                } catch (error) {
                    reject(error);
                }
            };
            reader.readAsText(file);
        });
    },
};

// Color Palette Management
export const PaletteManager = {
    // Predefined palettes
    PREDEFINED: [
        {
            id: 'vibrant',
            name: 'Vibrant',
            colors: { text: '#FF6B6B', stroke: '#4ECDC4', background: '#1A1A2E' },
        },
        {
            id: 'pastel',
            name: 'Pastel',
            colors: { text: '#FFB6C1', stroke: '#B4E7CE', background: '#F8F9FA' },
        },
        {
            id: 'dark',
            name: 'Dark Mode',
            colors: { text: '#FFFFFF', stroke: '#00D9FF', background: '#0A0A0A' },
        },
        {
            id: 'sunset',
            name: 'Sunset',
            colors: { text: '#FF6B35', stroke: '#F7931E', background: '#1B1B3A' },
        },
        {
            id: 'ocean',
            name: 'Ocean',
            colors: { text: '#00B4D8', stroke: '#0077B6', background: '#03045E' },
        },
    ],

    // Get custom palettes
    getCustomPalettes(): ColorPalette[] {
        const stored = localStorage.getItem(STORAGE_KEYS.PALETTES);
        return stored ? JSON.parse(stored) : [];
    },

    // Save custom palette
    savePalette(name: string, colors: any): ColorPalette {
        const palettes = this.getCustomPalettes();
        const newPalette: ColorPalette = {
            id: `palette_${Date.now()}`,
            name,
            colors,
        };
        palettes.push(newPalette);
        localStorage.setItem(STORAGE_KEYS.PALETTES, JSON.stringify(palettes));
        return newPalette;
    },

    // Delete palette
    deletePalette(id: string): void {
        const palettes = this.getCustomPalettes().filter(p => p.id !== id);
        localStorage.setItem(STORAGE_KEYS.PALETTES, JSON.stringify(palettes));
    },

    // Get all palettes (predefined + custom)
    getAllPalettes(): ColorPalette[] {
        return [...this.PREDEFINED, ...this.getCustomPalettes()];
    },
};

// History Management (Undo/Redo)
export class HistoryManager {
    private history: ConfigHistory[] = [];
    private currentIndex: number = -1;
    private maxHistory: number = 20;

    constructor() {
        this.loadHistory();
    }

    private loadHistory(): void {
        const stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
        if (stored) {
            const data = JSON.parse(stored);
            this.history = data.history || [];
            this.currentIndex = data.currentIndex || -1;
        }
    }

    private saveHistory(): void {
        localStorage.setItem(
            STORAGE_KEYS.HISTORY,
            JSON.stringify({
                history: this.history,
                currentIndex: this.currentIndex,
            })
        );
    }

    push(config: any): void {
        // Remove any history after current index
        this.history = this.history.slice(0, this.currentIndex + 1);

        // Add new state
        this.history.push({
            ...config,
            timestamp: Date.now(),
        });

        // Keep only last maxHistory items
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        } else {
            this.currentIndex++;
        }

        this.saveHistory();
    }

    undo(): ConfigHistory | null {
        if (this.canUndo()) {
            this.currentIndex--;
            this.saveHistory();
            return this.history[this.currentIndex];
        }
        return null;
    }

    redo(): ConfigHistory | null {
        if (this.canRedo()) {
            this.currentIndex++;
            this.saveHistory();
            return this.history[this.currentIndex];
        }
        return null;
    }

    canUndo(): boolean {
        return this.currentIndex > 0;
    }

    canRedo(): boolean {
        return this.currentIndex < this.history.length - 1;
    }

    clear(): void {
        this.history = [];
        this.currentIndex = -1;
        this.saveHistory();
    }

    getHistoryInfo(): { current: number; total: number } {
        return {
            current: this.currentIndex + 1,
            total: this.history.length,
        };
    }
}

// Preview Mode Utilities
export const PREVIEW_MODES = {
    '16:9': { name: '16:9 Landscape', width: 1920, height: 1080 },
    '9:16': { name: '9:16 Portrait', width: 1080, height: 1920 },
    '1:1': { name: '1:1 Square', width: 1080, height: 1080 },
    '4:5': { name: '4:5 Instagram', width: 1080, height: 1350 },
    '21:9': { name: '21:9 Ultrawide', width: 2560, height: 1080 },
};

// Animation Preview Data
export const ANIMATION_PREVIEWS = {
    fadeIn: { description: 'Fade in smoothly', icon: '🌅' },
    fadeOut: { description: 'Fade out smoothly', icon: '🌆' },
    slideUp: { description: 'Slide up from bottom', icon: '⬆️' },
    slideDown: { description: 'Slide down from top', icon: '⬇️' },
    scaleUp: { description: 'Scale up from small', icon: '🔍' },
    scaleDown: { description: 'Scale down to small', icon: '🔎' },
    bounce: { description: 'Bounce in', icon: '🎾' },
};
