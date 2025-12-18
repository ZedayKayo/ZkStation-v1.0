import { useState } from 'react';
import { X, Trash2, Edit2, Download, Upload } from 'lucide-react';
import { PresetManager } from './TemplateEditorUtils';
import type { CustomPreset } from './TemplateEditorUtils';

interface PresetManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApplyPreset: (preset: CustomPreset) => void;
    currentConfig: any;
}

export default function PresetManagerModal({ isOpen, onClose, onApplyPreset, currentConfig }: PresetManagerModalProps) {
    const [presets, setPresets] = useState<CustomPreset[]>(PresetManager.getCustomPresets());
    const [newPresetName, setNewPresetName] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');
    const [message, setMessage] = useState('');

    const refreshPresets = () => {
        setPresets(PresetManager.getCustomPresets());
    };

    const handleSaveNew = () => {
        if (!newPresetName.trim()) {
            setMessage('Please enter a preset name');
            return;
        }

        PresetManager.savePreset(newPresetName, currentConfig);
        setNewPresetName('');
        refreshPresets();
        setMessage(`✓ Saved "${newPresetName}"`);
        setTimeout(() => setMessage(''), 2000);
    };

    const handleDelete = (id: string) => {
        if (confirm('Delete this preset?')) {
            PresetManager.deletePreset(id);
            refreshPresets();
            setMessage('✓ Deleted');
            setTimeout(() => setMessage(''), 2000);
        }
    };

    const handleRename = (id: string) => {
        if (editName.trim()) {
            PresetManager.renamePreset(id, editName);
            setEditingId(null);
            setEditName('');
            refreshPresets();
            setMessage('✓ Renamed');
            setTimeout(() => setMessage(''), 2000);
        }
    };

    const handleExport = (preset: CustomPreset) => {
        PresetManager.exportPreset(preset);
        setMessage('✓ Exported');
        setTimeout(() => setMessage(''), 2000);
    };

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                await PresetManager.importPreset(file);
                refreshPresets();
                setMessage('✓ Imported');
                setTimeout(() => setMessage(''), 2000);
            } catch (error) {
                setMessage('✗ Import failed');
                setTimeout(() => setMessage(''), 2000);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content preset-manager-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Manage Presets</h2>
                    <button className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                {message && <div className="modal-message">{message}</div>}

                {/* Save New Preset */}
                <div className="preset-save-section">
                    <h3>Save Current Configuration</h3>
                    <div className="preset-save-form">
                        <input
                            type="text"
                            placeholder="Preset name..."
                            value={newPresetName}
                            onChange={(e) => setNewPresetName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSaveNew()}
                            className="preset-name-input"
                        />
                        <button className="btn-primary" onClick={handleSaveNew}>
                            Save Preset
                        </button>
                    </div>
                </div>

                {/* Import Preset */}
                <div className="preset-import-section">
                    <label className="btn-secondary" htmlFor="import-preset">
                        <Upload size={14} /> Import from File
                    </label>
                    <input
                        id="import-preset"
                        type="file"
                        accept=".json"
                        onChange={handleImport}
                        style={{ display: 'none' }}
                    />
                </div>

                {/* Preset List */}
                <div className="preset-list-section">
                    <h3>Saved Presets ({presets.length})</h3>
                    {presets.length === 0 ? (
                        <p className="empty-state">No custom presets yet. Save one above!</p>
                    ) : (
                        <div className="preset-list">
                            {presets.map((preset) => (
                                <div key={preset.id} className="preset-item">
                                    {editingId === preset.id ? (
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            onBlur={() => handleRename(preset.id)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleRename(preset.id)}
                                            autoFocus
                                            className="preset-edit-input"
                                        />
                                    ) : (
                                        <>
                                            <div className="preset-info">
                                                <span className="preset-name">{preset.name}</span>
                                                <span className="preset-date">
                                                    {new Date(preset.created).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="preset-actions">
                                                <button
                                                    className="btn-icon-sm"
                                                    onClick={() => onApplyPreset(preset)}
                                                    title="Apply"
                                                >
                                                    Apply
                                                </button>
                                                <button
                                                    className="btn-icon-sm"
                                                    onClick={() => {
                                                        setEditingId(preset.id);
                                                        setEditName(preset.name);
                                                    }}
                                                    title="Rename"
                                                >
                                                    <Edit2 size={12} />
                                                </button>
                                                <button
                                                    className="btn-icon-sm"
                                                    onClick={() => handleExport(preset)}
                                                    title="Export"
                                                >
                                                    <Download size={12} />
                                                </button>
                                                <button
                                                    className="btn-icon-sm danger"
                                                    onClick={() => handleDelete(preset.id)}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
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
