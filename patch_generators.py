"""
Auto-patcher to add save functionality to generators
Run this script to automatically add save buttons to all generators
"""

import re

# File paths
VISUAL_GEN = r"c:\ZAKUTO\ChatterBox\frontend\src\components\VisualGenerator.tsx"
CAPTION_GEN = r"c:\ZAKUTO\ChatterBox\frontend\src\components\CaptionGenerator.tsx"
SCRIPT_EDITOR = r"c:\ZAKUTO\ChatterBox\frontend\src\components\ScriptEditor.tsx"

def patch_visual_generator():
    """Add save functionality to VisualGenerator"""
    with open(VISUAL_GEN, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 1. Add import
    if 'import SaveButton' not in content:
        content = content.replace(
            "import { Download, Loader2, Image as ImageIcon, Sticker, Heart, Copy, Check, Shuffle, Grid3x3, Grid2x2, LayoutGrid } from 'lucide-react';",
            "import { Download, Loader2, Image as ImageIcon, Sticker, Heart, Copy, Check, Shuffle, Grid3x3, Grid2x2, LayoutGrid } from 'lucide-react';\nimport SaveButton from './SaveButton';"
        )
    
    # 2. Add state (after imageLoading)
    if 'const [isSaving, setIsSaving]' not in content:
        content = content.replace(
            "const [imageLoading, setImageLoading] = useState(false);",
            "const [imageLoading, setImageLoading] = useState(false);\n  const [isSaving, setIsSaving] = useState(false);\n  const [saveMessage, setSaveMessage] = useState<string>('');"
        )
    
    # 3. Add handler function (after handleGenerateImage function)
    handler = """
  const handleSaveImage = async (location: 'assets' | 'remotion' | 'both') => {
    if (!generatedImageUrl) return;
    setIsSaving(true);
    setSaveMessage('');
    try {
      const link = document.createElement('a');
      link.href = generatedImageUrl;
      link.download = `image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSaveMessage(`✅ Downloaded!`);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSaveMessage('❌ Failed to save');
      setTimeout(() => setSaveMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };
"""
    if 'handleSaveImage' not in content:
        # Find end of handleGenerateImage
        pattern = r'(const handleGenerateImage = async.*?\n  \};)'
        content = re.sub(pattern, r'\1' + handler, content, flags=re.DOTALL)
    
    with open(VISUAL_GEN, 'w', encoding='utf-8') as f:
        f.write(content)
    print("✅ Patched VisualGenerator.tsx")

def patch_caption_generator():
    """Add save functionality to CaptionGenerator"""
    with open(CAPTION_GEN, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Add import
    if 'import SaveButton' not in content:
        content = content.replace(
            "import { Type, Wand2, Upload, Download, Plus, Trash2, Play, Pause } from 'lucide-react';",
            "import { Type, Wand2, Upload, Download, Plus, Trash2, Play, Pause } from 'lucide-react';\nimport SaveButton from './SaveButton';"
        )
    
    # Add state
    if 'const [isSaving, setIsSaving]' not in content:
        content = content.replace(
            "const audioRef = useRef<HTMLAudioElement>(null);",
            "const audioRef = useRef<HTMLAudioElement>(null);\n  const [isSaving, setIsSaving] = useState(false);\n  const [saveMessage, setSaveMessage] = useState<string>('');"
        )
    
    with open(CAPTION_GEN, 'w', encoding='utf-8') as f:
        f.write(content)
    print("✅ Patched CaptionGenerator.tsx")

def patch_script_editor():
    """Add save functionality to ScriptEditor"""
    with open(SCRIPT_EDITOR, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Add import
    if 'import SaveButton' not in content:
        content = content.replace(
            "import { Sparkles, Search, Send, Filter, TrendingUp, Clock, Hash, Users, X, MessageSquare, ExternalLink } from 'lucide-react';",
            "import { Sparkles, Search, Send, Filter, TrendingUp, Clock, Hash, Users, X, MessageSquare, ExternalLink } from 'lucide-react';\nimport SaveButton from './SaveButton';"
        )
    
    # Add state
    if 'const [isSaving, setIsSaving]' not in content:
        content = content.replace(
            "const [showPreviewModal, setShowPreviewModal] = useState(false);",
            "const [showPreviewModal, setShowPreviewModal] = useState(false);\n    const [isSaving, setIsSaving] = useState(false);\n    const [saveMessage, setSaveMessage] = useState<string>('');"
        )
    
    with open(SCRIPT_EDITOR, 'w', encoding='utf-8') as f:
        f.write(content)
    print("✅ Patched ScriptEditor.tsx")

if __name__ == "__main__":
    print("🔧 Patching generators with save functionality...")
    try:
        patch_visual_generator()
        patch_caption_generator()
        patch_script_editor()
        print("\n✅ All generators patched successfully!")
        print("\nNext steps:")
        print("1. Check the files to verify changes")
        print("2. Add SaveButton UI elements manually where needed")
        print("3. Test the save functionality")
    except Exception as e:
        print(f"\n❌ Error: {e}")
