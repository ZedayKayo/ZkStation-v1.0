# ZkStation

A professional AI Voice & Video Generation platform powered by CloneVoices.

## 🌟 Features

- **AI Voice Generation**: Generate realistic speech from text using cloned voices.
- **Voice Cloning**: Use your own voice samples (placed in `backend/voices`).
- **YouTube Auto Uploader**: Automatically upload videos to YouTube with queue management.
- **Professional UI**: Modern, dark-themed web interface for easy interaction.
- **Customizable**: Adjust emotion (exaggeration) and stability (CFG weight).

## 📁 Project Structure

```
ZkStation/
├── backend/                # Python FastAPI Backend
│   ├── app/
│   │   ├── main.py         # API Server entry point
│   │   └── engine.py       # Core TTS logic
│   ├── voices/             # Voice samples (.wav files)
│   ├── static/             # Generated audio files
│   └── requirements.txt    # Python dependencies
├── frontend/               # React + Vite Frontend
│   ├── src/
│   │   ├── components/     # UI Components
│   │   └── App.tsx         # Main application
│   └── index.css           # Global styling
└── README.md               # This file
```

## 🚀 Getting Started

### Prerequisites

- Python 3.8+
- Node.js & npm
- CUDA-capable GPU (recommended) or CPU

### 1. Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
   *(Note: Ensure you have the `chatterbox` package installed as per the original project instructions)*

3. Start the API server:
   ```bash
   uvicorn app.main:app --reload
   ```
   The API will run at `http://localhost:8000`.

### 2. Frontend Setup

1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   The UI will run at `http://localhost:5173`.

## 📖 Usage

1. Open the Web UI (`http://localhost:5173`).
2. Select a **Voice Model** from the dropdown.
3. Choose a **Preset Style** or adjust the sliders manually.
4. Type your text in the **Script** box.
5. Click **Generate Voice**.
6. Listen to the result!

## 📺 YouTube Auto Upload

ZkStation includes an integrated YouTube auto uploader for seamless video publishing.

### Setup

1. **Configure Google OAuth** (one-time setup):
   - See [YouTube Setup Guide](backend/YOUTUBE_SETUP.md) for detailed instructions
   - Create OAuth credentials in Google Cloud Console
   - Add credentials to `backend/.env`
   - Restart the backend server

2. **Connect Your Channel**:
   - Go to YouTube settings page in ZkStation
   - Click "Connect YouTube Account"
   - Authorize ZkStation to upload videos

### Uploading Videos

1. After rendering a video, click the YouTube upload button
2. Fill in video details (title, description, tags, privacy, category)
3. Click "Upload to YouTube"
4. Monitor upload progress in the YouTube settings page

### Features

- **Queue Management**: Upload multiple videos in sequence
- **Progress Tracking**: See real-time upload progress
- **Retry Logic**: Automatically retry failed uploads
- **Metadata Control**: Customize title, description, tags, category, and privacy
- **Thumbnail Upload**: Include custom thumbnails
- **Playlist Support**: Add videos to playlists automatically

## 🛠️ Development

- **Adding Voices**: Place `.wav` files in `backend/voices`. They will automatically appear in the UI.
- **Styling**: Edit `frontend/src/index.css` for global styles.
