# Timeline JSON Configuration Guide

Complete reference for all configuration options in timeline JSON files.

## 📋 **Full Schema**

```json
{
  "captions": [...],
  "audio": {...},
  "styling": {...},  // ← NEW: Global styling configuration
  "metadata": {...}
}
```

---

## 🎨 **Styling Configuration**

### **Global Styling**

Configure default styles for the entire video:

```json
"styling": {
  "text": {
    "fontFamily": "Inter",
    "fontSize": 72,
    "fontWeight": "bold",
    "color": "#FFFFFF",
    "strokeColor": "#000000",
    "strokeWidth": 3,
    "textShadow": "0px 4px 12px rgba(0, 0, 0, 0.8)",
    "position": "bottom",
    "alignment": "center",
    "textTransform": "uppercase"
  },
  "visuals": {
    "defaultScale": 1.2,
    "defaultOpacity": 0.7,
    "maxWidth": 800,
    "maxHeight": 800,
    "fitMode": "contain"
  },
  "animations": {
    "textEnter": "fadeIn",
    "textExit": "fadeOut",
    "visualEnter": "scaleUp",
    "visualExit": "fadeOut",
    "duration": 10,
    "easing": "ease-in-out"
  },
  "video": {
    "backgroundColor": "#000000",
    "aspectRatio": "16:9"
  }
}
```

---

## 🖼️ **Visual Configuration**

### **Per-Visual Settings**

Each visual can have custom sizing and positioning:

```json
{
  "type": "sticker",
  "url": "https://...",
  "position": "background",
  "opacity": 0.7,
  
  // SIZE OPTIONS
  "scale": 1.5,           // 150% size (1.0 = 100%)
  "width": 400,           // Fixed width in pixels
  "height": 300,          // Fixed height in pixels
  
  // POSITION OPTIONS
  "x": 100,               // X position in pixels
  "y": 200,               // Y position in pixels
  
  // EFFECTS
  "rotation": 45,         // Rotate 45 degrees
  "blur": 5,              // Blur amount in pixels
  
  // ANIMATION
  "animation": {
    "enter": "bounce",
    "exit": "fadeOut",
    "duration": 15
  }
}
```

### **Size Examples**

```json
// Small sticker (50% size)
"scale": 0.5

// Large sticker (200% size)
"scale": 2.0

// Fixed size (400x400px)
"width": 400,
"height": 400

// Use global default
// (omit scale/width/height)
```

---

## 📝 **Text Configuration**

### **Per-Caption Override**

Override text styling for specific captions:

```json
{
  "id": "1",
  "text": "Special Caption",
  "textStyle": {
    "fontSize": 96,
    "color": "#FF0000",
    "fontWeight": "bold",
    "textTransform": "uppercase"
  }
}
```

### **Text Style Options**

| Property | Type | Example | Description |
|----------|------|---------|-------------|
| `fontFamily` | string | `"Inter"` | Font name |
| `fontSize` | number | `72` | Size in pixels |
| `fontWeight` | string/number | `"bold"`, `700` | Font weight |
| `color` | string | `"#FFFFFF"` | Text color |
| `strokeColor` | string | `"#000000"` | Outline color |
| `strokeWidth` | number | `3` | Outline width |
| `textShadow` | string | `"0px 4px 12px rgba(0,0,0,0.8)"` | CSS shadow |
| `position` | string | `"bottom"` | `top`, `center`, `bottom` |
| `alignment` | string | `"center"` | `left`, `center`, `right` |
| `textTransform` | string | `"uppercase"` | Text case |

---

## 🎵 **Audio Configuration**

```json
"audio": {
  "narration": "audio.wav",
  "music": "../shared/music/fav_music.mp3",
  "musicVolume": 0.1,
  "narrationVolume": 0.5,
  "musicStartTime": 0,    // When music starts (seconds)
  "musicLoop": true       // Loop background music
}
```

---

## 🎬 **Animation Types**

Available animations:
- `fadeIn` / `fadeOut`
- `slideUp` / `slideDown` / `slideLeft` / `slideRight`
- `scaleUp` / `scaleDown`
- `bounce`
- `spin`
- `none`

---

## 🎯 **Frontend UI Integration**

### **Recommended UI Structure**

```
Video Editor UI
├── Timeline Panel
│   ├── Caption List
│   └── Visual Timeline
├── Styling Panel
│   ├── Text Tab
│   │   ├── Font Selector
│   │   ├── Size Slider
│   │   ├── Color Picker
│   │   └── Position Selector
│   ├── Visuals Tab
│   │   ├── Scale Slider
│   │   ├── Opacity Slider
│   │   └── Position Controls
│   └── Animations Tab
│       ├── Enter Animation Dropdown
│       ├── Exit Animation Dropdown
│       └── Duration Slider
└── Preview Panel
    └── Live Preview
```

### **Save Flow**

```typescript
// 1. User edits in UI
const config = {
  styling: {
    text: { fontSize: 72, color: '#FFFFFF' },
    visuals: { defaultScale: 1.5 }
  }
};

// 2. Save to timeline JSON
await fetch('/api/save-timeline', {
  method: 'POST',
  body: JSON.stringify({
    generationId: 'gen_123',
    timeline: config
  })
});

// 3. Remotion automatically picks up changes
```

---

## 📦 **Example: Complete Timeline**

See `templates/example-config.json` for a full example with all options configured.

---

## 💡 **Best Practices**

1. **Use Global Defaults**: Set common styles in `styling` section
2. **Override Sparingly**: Only override per-caption/visual when needed
3. **Consistent Sizing**: Use `scale` for relative sizing, `width/height` for fixed
4. **Test Animations**: Preview different animation combinations
5. **Save Presets**: Create template JSONs for different video styles
