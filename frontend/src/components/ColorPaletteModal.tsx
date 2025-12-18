import { useState } from 'react';
import { X } from 'lucide-react';
import { PaletteManager } from './TemplateEditorUtils';
import type { ColorPalette } from './TemplateEditorUtils';

interface ColorPaletteModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApplyPalette: (palette: ColorPalette) => void;
    currentColors: {
        text: string;
        stroke: string;
        background: string;
    };
}

export default function ColorPaletteModal({ isOpen, onClose, onApplyPalette, currentColors }: ColorPaletteModalProps) {
    const [palettes] = useState<ColorPalette[]>(PaletteManager.getAllPalettes());
    const [newPaletteName, setNewPaletteName] = useState('');
    const [message, setMessage] = useState('');

    const handleSaveCurrentColors = () => {
        if (!newPaletteName.trim()) {
            setMessage('Please enter a palette name');
            return;
        }

        PaletteManager.savePalette(newPaletteName, currentColors);
        setNewPaletteName('');
        setMessage(`✓ Saved "${newPaletteName}"`);
        setTimeout(() => setMessage(''), 2000);
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content color-palette-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Color Palettes</h2>
                    <button className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                {message && <div className="modal-message">{message}</div>}

                {/* Save Current Colors */}
                <div className="palette-save-section">
                    <h3>Save Current Colors</h3>
                    <div className="current-colors-preview">
                        <div className="color-box" style={{ background: currentColors.text }} title="Text Color" />
                        <div className="color-box" style={{ background: currentColors.stroke }} title="Stroke Color" />
                        <div className="color-box" style={{ background: currentColors.background }} title="Background" />
                    </div>
                    <div className="palette-save-form">
                        <input
                            type="text"
                            placeholder="Palette name..."
                            value={newPaletteName}
                            onChange={(e) => setNewPaletteName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSaveCurrentColors()}
                            className="palette-name-input"
                        />
                        <button className="btn-primary" onClick={handleSaveCurrentColors}>
                            Save Palette
                        </button>
                    </div>
                </div>

                {/* Palette Grid */}
                <div className="palette-grid-section">
                    <h3>Available Palettes</h3>
                    <div className="palette-grid">
                        {palettes.map((palette) => (
                            <div
                                key={palette.id}
                                className="palette-card"
                                onClick={() => {
                                    onApplyPalette(palette);
                                    setMessage(`✓ Applied "${palette.name}"`);
                                    setTimeout(() => setMessage(''), 2000);
                                }}
                            >
                                <div className="palette-colors">
                                    <div className="color-box" style={{ background: palette.colors.text }} />
                                    <div className="color-box" style={{ background: palette.colors.stroke }} />
                                    <div className="color-box" style={{ background: palette.colors.background }} />
                                </div>
                                <span className="palette-name">{palette.name}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="btn-secondary" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
