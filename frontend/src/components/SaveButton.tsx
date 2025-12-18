import { useState } from 'react';
import { Save, FolderOpen, Layers, Check } from 'lucide-react';
import './styles/SaveButton.css';

interface SaveButtonProps {
  onSave: (location: 'assets' | 'remotion' | 'both') => void;
  disabled?: boolean;
  isSaving?: boolean;
}

export default function SaveButton({ onSave, disabled, isSaving }: SaveButtonProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [savedTo, setSavedTo] = useState<string | null>(null);

  const handleSave = (location: 'assets' | 'remotion' | 'both') => {
    onSave(location);
    setSavedTo(location);
    setShowOptions(false);

    // Reset saved state after 2 seconds
    setTimeout(() => setSavedTo(null), 2000);
  };

  return (
    <div className="save-button-container">
      <button
        className="btn-save-main"
        onClick={() => setShowOptions(!showOptions)}
        disabled={disabled || isSaving}
      >
        {isSaving ? (
          <>
            <div className="spinner-small"></div>
            Saving...
          </>
        ) : savedTo ? (
          <>
            <Check size={18} />
            Saved to {savedTo}!
          </>
        ) : (
          <>
            <Save size={18} />
            Save
          </>
        )}
      </button>

      {showOptions && !isSaving && (
        <div className="save-options">
          <button
            className="save-option"
            onClick={() => handleSave('assets')}
          >
            <FolderOpen size={16} />
            <div>
              <div className="option-title">Assets Only</div>
              <div className="option-desc">For UI display</div>
            </div>
          </button>
          <button
            className="save-option"
            onClick={() => handleSave('remotion')}
          >
            <Layers size={16} />
            <div>
              <div className="option-title">Remotion Only</div>
              <div className="option-desc">For video production</div>
            </div>
          </button>
          <button
            className="save-option highlight"
            onClick={() => handleSave('both')}
          >
            <Save size={16} />
            <div>
              <div className="option-title">Both</div>
              <div className="option-desc">Recommended</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
