# Public Folder Structure

This folder uses a **generation-centric** organization where each generation contains all its related assets.

## Structure

```
public/
├── generations/
│   ├── gen_1765390671/           # Example generation
│   │   ├── timeline.json         # Timeline data with captions & visuals
│   │   ├── audio.mp3             # Narration/voice audio (optional)
│   │   ├── music.mp3             # Background music (optional)
│   │   └── visuals/              # Downloaded stickers/GIFs
│   │       ├── visual_0.gif
│   │       └── visual_1.gif
│   └── gen_TIMESTAMP/            # Each generation gets its own folder
│       └── ...
├── templates/
│   └── *.json                    # Template configurations
└── shared/                        # Shared assets across all generations
    ├── fonts/
    ├── logos/
    └── music/                     # Reusable background music library
```

## Timeline JSON Format

```json
{
  "captions": [...],
  "audio": {
    "narration": "audio.mp3",      // Relative path within generation folder
    "music": "music.mp3",           // Optional background music
    "musicVolume": 0.3,             // 0.0 to 1.0
    "narrationVolume": 1.0          // 0.0 to 1.0
  },
  "metadata": {
    "generationId": "gen_1765390671",  // REQUIRED: Used for path resolution
    "templateId": "caption-visuals-v1",
    "created": "2025-12-10T18:17:50.721Z",
    "count": 8,
    "duration": 3.78,
    "hasVisuals": true
  }
}
```

## Usage

### Creating a New Generation

1. Create folder: `generations/gen_TIMESTAMP/`
2. Save timeline: `generations/gen_TIMESTAMP/timeline.json`
3. Save audio: `generations/gen_TIMESTAMP/audio.mp3` (if applicable)
4. Save visuals: `generations/gen_TIMESTAMP/visuals/*.gif`

### Audio Integration

**Narration Only:**
```json
"audio": {
  "narration": "audio.mp3",
  "narrationVolume": 1.0
}
```

**Background Music Only:**
```json
"audio": {
  "music": "music.mp3",
  "musicVolume": 0.3
}
```

**Both:**
```json
"audio": {
  "narration": "audio.mp3",
  "music": "music.mp3",
  "musicVolume": 0.3,
  "narrationVolume": 1.0
}
```

### Cleanup

To remove a generation, simply delete its folder:
```bash
rm -rf public/generations/gen_TIMESTAMP
```

## Benefits

✅ **Organization**: All assets for one generation in one place
✅ **Atomic Operations**: Delete folder = remove entire generation
✅ **No Conflicts**: Unique generation IDs prevent overwrites
✅ **Easy Backup**: Backup/restore entire generations
✅ **Scalable**: Handles thousands of generations efficiently
