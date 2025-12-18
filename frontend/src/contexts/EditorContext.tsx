import { createContext, useContext, useState, type ReactNode } from 'react';

interface GeneratedVoice {
    id: string;
    filename: string;
    url: string;
    text: string;
    timestamp: number;
    voice?: string;
}

interface EditorContextType {
    generatedVoices: GeneratedVoice[];
    addGeneratedVoice: (voice: GeneratedVoice) => void;
    selectedVoiceForCaption: GeneratedVoice | null;
    setSelectedVoiceForCaption: (voice: GeneratedVoice | null) => void;
    switchToTab: (tab: string) => void;
    pendingScript: string | null;
    setPendingScript: (script: string | null) => void;
    currentGenerationId: string | null;
    setCurrentGenerationId: (id: string | null) => void;
    startNewGeneration: () => void;
}

const EditorContext = createContext<EditorContextType | undefined>(undefined);

export function EditorProvider({
    children,
    tabSwitcher
}: {
    children: ReactNode;
    tabSwitcher?: (tab: string) => void;
}) {
    const [generatedVoices, setGeneratedVoices] = useState<GeneratedVoice[]>([]);
    const [selectedVoiceForCaption, setSelectedVoiceForCaption] = useState<GeneratedVoice | null>(null);
    const [pendingScript, setPendingScript] = useState<string | null>(null);

    // Generation ID management with localStorage persistence
    const [currentGenerationId, setCurrentGenerationId] = useState<string | null>(() => {
        return localStorage.getItem('currentGenerationId');
    });

    // Update localStorage when generation ID changes
    const updateGenerationId = (id: string | null) => {
        setCurrentGenerationId(id);
        if (id) {
            localStorage.setItem('currentGenerationId', id);
        } else {
            localStorage.removeItem('currentGenerationId');
        }
    };

    // Helper to start a new generation
    const startNewGeneration = () => {
        updateGenerationId(null);
        setPendingScript(null);
        setSelectedVoiceForCaption(null);
    };

    const addGeneratedVoice = (voice: GeneratedVoice) => {
        setGeneratedVoices(prev => [voice, ...prev].slice(0, 10)); // Keep last 10
    };

    const switchToTab = (tab: string) => {
        if (tabSwitcher) {
            tabSwitcher(tab);
        } else {
            // Fallback: update URL
            window.location.hash = `#/editor/new?tab=${tab}`;
        }
    };

    return (
        <EditorContext.Provider value={{
            generatedVoices,
            addGeneratedVoice,
            selectedVoiceForCaption,
            setSelectedVoiceForCaption,
            switchToTab,
            pendingScript,
            setPendingScript,
            currentGenerationId,
            setCurrentGenerationId: updateGenerationId,
            startNewGeneration
        }}>
            {children}
        </EditorContext.Provider>
    );
}

export function useEditor() {
    const context = useContext(EditorContext);
    if (!context) {
        throw new Error('useEditor must be used within EditorProvider');
    }
    return context;
}
