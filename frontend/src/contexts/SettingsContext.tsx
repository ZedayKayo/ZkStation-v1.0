import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

// Settings interface
export interface AppSettings {
    // Performance - Granular device control per operation
    voiceGenerationDevice: 'cpu' | 'cuda';
    transcriptionDevice: 'cpu' | 'cuda';
    remotionDevice: 'cpu' | 'cuda';

    // Appearance
    theme: 'light' | 'dark' | 'auto';
    accentColor: string;
    fontSize: 'small' | 'medium' | 'large';
    compactMode: boolean;

    // API
    apiBaseUrl: string;
    requestTimeout: number;

    // Audio & Transcription
    defaultLanguage: string;
    defaultSegmentationMode: 'auto' | 'word_count' | 'sentence';
    defaultWordsPerSegment: number;

    // Voice Generation
    defaultVoiceModel: string;
    autoSaveVoices: boolean;

    // Application
    autoSaveInterval: number;
}

// Default settings
const defaultSettings: AppSettings = {
    // Performance - Granular device control
    voiceGenerationDevice: 'cpu',
    transcriptionDevice: 'cpu',
    remotionDevice: 'cpu',

    // Appearance
    theme: 'dark',
    accentColor: '#6366f1',
    fontSize: 'medium',
    compactMode: false,

    // API
    apiBaseUrl: 'http://localhost:8000',
    requestTimeout: 30000,

    // Audio & Transcription
    defaultLanguage: 'en',
    defaultSegmentationMode: 'auto',
    defaultWordsPerSegment: 5,

    // Voice Generation
    defaultVoiceModel: 'tts_models/en/ljspeech/tacotron2-DDC',
    autoSaveVoices: true,

    // Application
    autoSaveInterval: 60000, // 1 minute
};

interface SettingsContextType {
    settings: AppSettings;
    updateSettings: (updates: Partial<AppSettings>) => void;
    resetSettings: () => void;
    exportSettings: () => string;
    importSettings: (settingsJson: string) => boolean;
    applyDeviceToAll: (device: 'cpu' | 'cuda') => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = 'zkstation_settings';

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<AppSettings>(() => {
        // Load settings from localStorage on init
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                // Merge with defaults to ensure all keys exist
                return { ...defaultSettings, ...parsed };
            }
        } catch (error) {
            console.error('Failed to load settings from localStorage:', error);
        }
        return defaultSettings;
    });

    // Save settings to localStorage whenever they change
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch (error) {
            console.error('Failed to save settings to localStorage:', error);
        }
    }, [settings]);

    // Apply theme to document
    useEffect(() => {
        const root = document.documentElement;

        if (settings.theme === 'auto') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            root.setAttribute('data-theme', settings.theme);
        }

        // Apply accent color
        root.style.setProperty('--primary', settings.accentColor);

        // Apply font size
        const fontSizeMap = {
            small: '14px',
            medium: '16px',
            large: '18px'
        };
        root.style.setProperty('--base-font-size', fontSizeMap[settings.fontSize]);
    }, [settings.theme, settings.accentColor, settings.fontSize]);

    const updateSettings = (updates: Partial<AppSettings>) => {
        setSettings(prev => ({ ...prev, ...updates }));
    };

    const resetSettings = () => {
        setSettings(defaultSettings);
    };

    const exportSettings = (): string => {
        return JSON.stringify(settings, null, 2);
    };

    const importSettings = (settingsJson: string): boolean => {
        try {
            const parsed = JSON.parse(settingsJson);
            // Validate that it has the right structure
            if (typeof parsed === 'object' && parsed !== null) {
                setSettings({ ...defaultSettings, ...parsed });
                return true;
            }
            return false;
        } catch (error) {
            console.error('Failed to import settings:', error);
            return false;
        }
    };

    const applyDeviceToAll = (device: 'cpu' | 'cuda') => {
        setSettings(prev => ({
            ...prev,
            voiceGenerationDevice: device,
            transcriptionDevice: device,
            remotionDevice: device
        }));
    };

    return (
        <SettingsContext.Provider value={{ settings, updateSettings, resetSettings, exportSettings, importSettings, applyDeviceToAll }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
}
