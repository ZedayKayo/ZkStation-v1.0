from fastapi import FastAPI, HTTPException, Body, UploadFile, File, Form, Request
from fastapi.responses import StreamingResponse
import shutil
import asyncio
import json
import concurrent.futures
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from pathlib import Path
import os
import urllib.parse
import httpx
from dotenv import load_dotenv

from app.engine import ChatterBoxEngine, PRESETS
from app.schemas import (
    ChatRequest, ChatResponse, RedditFetchRequest, RedditFetchResponse, RedditCommentsResponse,
    ImageGenerateRequest, ImageGenerateResponse, StickerSearchRequest, StickerSearchResponse,
    TranscribeResponse, AssetFile, AssetListResponse, DualSaveResponse,
    VisualAnalyzeRequest, VisualAnalyzeResponse, VisualSearchRequest, VisualSearchResponse,
    AnalyzedSegment, GIFSuggestion
)
from app.services import gemini_service, reddit_service
from app.file_manager import file_manager
from app.analytics import analytics_service
from app.system_monitor import system_monitor

# YouTube imports (optional feature)
YOUTUBE_ENABLED = False
try:
    from app.youtube_schemas import (
        YouTubeAuthInit, YouTubeAuthStatus, YouTubeUploadRequest, YouTubeUploadResponse,
        YouTubeUploadStatus, YouTubeUploadList, YouTubeCategory, YouTubeCategoryList,
        YouTubePlaylist, YouTubePlaylistList, YouTubeChannel, YouTubeDefaultSettings
    )
    from app.youtube_service import youtube_service
    from app.youtube_queue import youtube_queue
    from app.youtube_database import youtube_db
    YOUTUBE_ENABLED = True
    print("✓ YouTube uploader module loaded")
except ImportError as e:
    print(f"⚠️ YouTube uploader not available: {e}")
    print("   Install dependencies: pip install google-api-python-client google-auth-oauthlib google-auth-httplib2 aiosqlite")
    print("   Core features will work normally.")

# Load environment variables
load_dotenv()

app = FastAPI(title="ChatterBox API", description="API for CloneVoices/ChatterBox Voice Generation")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Engine
# We initialize it globally. In a real app, might use dependency injection or lifespan events.
# Assuming voices are in backend/voices relative to where we run this.
# If running from backend/, then voices is ./voices.
try:
    engine = ChatterBoxEngine(voices_dir="voices")
except Exception as e:
    print(f"Warning: Engine failed to initialize: {e}")
    engine = None

# Initialize Whisper Service (optional, non-blocking)
whisper_service_available = False
try:
    from app.whisper_service import initialize_whisper
    whisper_model_size = os.getenv("WHISPER_MODEL_SIZE", "base")
    whisper_device = os.getenv("WHISPER_DEVICE", "auto")
    
    print(f"🎤 Initializing Whisper service...")
    initialize_whisper(model_size=whisper_model_size, device=whisper_device)
    whisper_service_available = True
    print(f"✓ Whisper service ready!")
except Exception as e:
    print(f"⚠️ Warning: Whisper service failed to initialize: {e}")
    print(f"   Transcription features will not be available.")
    print(f"   Voice generation will still work normally.")

# Initialize Visual Service (optional, non-blocking)
visual_service_available = False
try:
    from app.visual_service import initialize_visual_service
    
    print(f"🎨 Initializing Visual service...")
    initialize_visual_service()
    visual_service_available = True
    print(f"✓ Visual service ready!")
except Exception as e:
    print(f"⚠️ Warning: Visual service failed to initialize: {e}")
    print(f"   Visual analysis features will not be available.")
    print(f"   Other features will still work normally.")

# Import timeline router
from app.routes.timeline import router as timeline_router

# Initialize YouTube Database
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    if YOUTUBE_ENABLED:
        try:
            await youtube_db.initialize()
        except Exception as e:
            print(f"⚠️ Warning: YouTube database initialization failed: {e}")

# Include routers
app.include_router(timeline_router)


# Models
class GenerateRequest(BaseModel):
    text: str
    voice: Optional[str] = None
    exaggeration: float = 0.5
    cfg_weight: float = 0.5


class GenerateResponse(BaseModel):
    audio_url: str
    message: str

# Routes
@app.get("/voices")
async def get_voices():
    if not engine:
        raise HTTPException(status_code=500, detail="Engine not initialized")
    return {"voices": engine.get_available_voices()}

@app.post("/voices/upload")
async def upload_voice(file: UploadFile = File(...), name: Optional[str] = Form(None)):
    if not engine:
        raise HTTPException(status_code=500, detail="Engine not initialized")
    
    # Determine filename
    filename = file.filename
    if name:
        # Keep original extension
        ext = Path(filename).suffix
        filename = f"{name}{ext}"
    
    # Sanitize filename (basic)
    filename = "".join(c for c in filename if c.isalnum() or c in "._- ")
    
    file_path = engine.voices_dir / filename
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        return {"message": "Voice uploaded successfully", "voice": filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save voice: {str(e)}")

@app.get("/preview/{voice_name}")
async def get_preview(voice_name: str):
    """Serve preview audio files"""
    # Preview folder is now in backend directory
    preview_dir = Path("preview")
    preview_path = preview_dir / voice_name
    
    if not preview_path.exists():
        raise HTTPException(status_code=404, detail=f"Preview file not found: {preview_path}")
    
    return FileResponse(preview_path, media_type="audio/wav")


@app.get("/presets")
async def get_presets():
    return {"presets": PRESETS}

@app.get("/device/info")
async def get_device_info():
    """Get current device information and GPU availability"""
    if not engine:
        raise HTTPException(status_code=500, detail="Engine not initialized")
    return engine.get_device_info()

@app.post("/device/switch")
async def switch_device(device: str = Body(..., embed=True)):
    """Switch between CPU and GPU (cuda)"""
    if not engine:
        raise HTTPException(status_code=500, detail="Engine not initialized")
    
    if device not in ["cpu", "cuda"]:
        raise HTTPException(status_code=400, detail="Device must be 'cpu' or 'cuda'")
    
    if device == "cuda" and not engine.is_cuda_available():
        raise HTTPException(status_code=400, detail="CUDA is not available on this system")
    
    success = engine.switch_device(device)
    if not success:
        raise HTTPException(status_code=500, detail=f"Failed to switch to {device}")
    
    return {"message": f"Switched to {device}", "device_info": engine.get_device_info()}


@app.post("/generate")
async def generate_voice(request: GenerateRequest):
    if not engine:
        raise HTTPException(status_code=500, detail="Engine not initialized")
    
    # Create a unique filename or temp file
    output_dir = Path("static/generated")
    output_dir.mkdir(parents=True, exist_ok=True)
    
    import time
    import random
    
    # Use fixed filename
    filename = "voice.wav"
    output_path = output_dir / filename
    
    # Add job to system monitor
    job_id = f"voice_gen_{int(time.time())}"
    job = system_monitor.add_job(
        job_id,
        "voice_generation",
        {"text_length": len(request.text), "voice": request.voice}
    )
    
    async def status_generator():
        start_time = time.time()
        yield json.dumps({"status": "starting", "message": "Initializing generation..."}) + "\n"
        
        loop = asyncio.get_running_loop()
        executor = concurrent.futures.ThreadPoolExecutor(max_workers=1)
        
        # Smart messages to cycle through
        smart_messages = [
            "Aligning tensors...", 
            "Synthesizing waveforms...", 
            "Applying vocoder...", 
            "Optimizing prosody...", 
            "Normalizing audio...", 
            "Checking for artifacts...", 
            "Polishing output...",
            "Analyzing text structure...",
            "Loading voice embeddings..."
        ]
        
        try:
            # Run the blocking generation in a separate thread
            future = loop.run_in_executor(
                executor, 
                lambda: engine.generate_audio(
                    text=request.text,
                    voice_name=request.voice,
                    output_path=str(output_path),
                    exaggeration=request.exaggeration,
                    cfg_weight=request.cfg_weight
                )
            )
            
            # While the task is running, yield status updates
            while not future.done():
                msg = random.choice(smart_messages)
                yield json.dumps({"status": "processing", "message": msg}) + "\n"
                await asyncio.sleep(0.8) # Update every 800ms
                
            # Get the result (will raise exception if generation failed)
            await future
            
            # Track analytics
            duration = time.time() - start_time
            analytics_service.track_generation("voice", {
                "voice": request.voice,
                "text_length": len(request.text),
                "duration": duration
            })
            analytics_service.track_processing("voice_generation", duration, True)
            
            # Update job status
            system_monitor.update_job(job_id, progress=100, status="completed")
            
            # Return success message with URL
            yield json.dumps({
                "status": "complete", 
                "message": "Audio generated successfully!",
                "audio_url": f"/static/generated/{filename}"
            }) + "\n"
            
        except Exception as e:
            # Track error
            duration = time.time() - start_time
            analytics_service.track_processing("voice_generation", duration, False)
            system_monitor.update_job(job_id, status="failed")
            system_monitor.log_error("voice_generation", str(e))
            
            yield json.dumps({"status": "error", "message": str(e)}) + "\n"
        finally:
            executor.shutdown(wait=False)
            # Remove job after a delay
            await asyncio.sleep(5)
            system_monitor.remove_job(job_id)

    return StreamingResponse(status_generator(), media_type="application/x-ndjson")

# Chat/AI Generation Endpoints
@app.post("/chat/generate", response_model=ChatResponse)
async def chat_generate(request: ChatRequest):
    """Generate AI response using Gemini"""
    import time
    start_time = time.time()
    try:
        response_text = await gemini_service.generate_response(request.messages)
        
        # Track analytics
        duration = time.time() - start_time
        analytics_service.track_api_call("gemini", duration, True)
        analytics_service.track_generation("script", {"message_count": len(request.messages)})
        
        return ChatResponse(message=response_text)
    except Exception as e:
        duration = time.time() - start_time
        analytics_service.track_api_call("gemini", duration, False)
        system_monitor.log_error("gemini_api", str(e))
        raise HTTPException(status_code=500, detail=str(e))

# Reddit Fetching Endpoints
@app.post("/reddit/fetch", response_model=RedditFetchResponse)
async def reddit_fetch(request: RedditFetchRequest):
    """Fetch posts from Reddit - supports both subreddit and search modes"""
    try:
        # Validate that either subreddit or search_query is provided
        if not request.subreddit and not request.search_query:
            raise HTTPException(
                status_code=400, 
                detail="Either 'subreddit' or 'search_query' must be provided"
            )
        
        # If search_query is provided, use search mode
        if request.search_query:
            posts = await reddit_service.search_posts(
                query=request.search_query,
                time_filter=request.time_filter,
                sort_by=request.sort_by,
                post_count=request.post_count
            )
        # Otherwise use subreddit mode
        else:
            posts = await reddit_service.fetch_posts(
                subreddit=request.subreddit,
                time_filter=request.time_filter,
                sort_by=request.sort_by,
                post_count=request.post_count
            )
        
        return RedditFetchResponse(posts=posts)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/reddit/comments/{post_id}", response_model=RedditCommentsResponse)
async def reddit_comments(post_id: str):
    """Fetch comments for a specific Reddit post"""
    try:
        comments = await reddit_service.fetch_post_comments(post_id)
        return RedditCommentsResponse(comments=comments)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Visual Generation Endpoints
@app.post("/visuals/generate-image", response_model=ImageGenerateResponse)
async def generate_image(request: ImageGenerateRequest):
    """Generate an image using Pollinations AI"""
    try:
        # URL encode the prompt
        encoded_prompt = urllib.parse.quote(request.prompt)
        
        # Construct Pollinations AI URL
        api_url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?model={request.model}&width={request.width}&height={request.height}"
        
        # Track analytics
        analytics_service.track_generation("visual", {"prompt": request.prompt[:50], "model": request.model})
        analytics_service.track_api_call("pollinations", None, True)
        
        return ImageGenerateResponse(
            image_url=api_url,
            prompt=request.prompt
        )
    except Exception as e:
        analytics_service.track_api_call("pollinations", None, False)
        system_monitor.log_error("image_generation", str(e))
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

@app.post("/visuals/search-stickers", response_model=StickerSearchResponse)
async def search_stickers(request: StickerSearchRequest):
    """Search for stickers using Giphy API"""
    import time
    start_time = time.time()
    try:
        giphy_api_key = os.getenv("GIPHY_API_KEY")
        if not giphy_api_key:
            raise HTTPException(status_code=500, detail="GIPHY_API_KEY not configured")
        
        # Construct Giphy API URL
        giphy_url = "https://api.giphy.com/v1/stickers/search"
        params = {
            "api_key": giphy_api_key,
            "q": request.query,
            "limit": request.limit,
            "offset": request.offset,
            "rating": request.rating
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.get(giphy_url, params=params)
            response.raise_for_status()
            data = response.json()
        
        # Extract relevant sticker information
        stickers = []
        for item in data.get("data", []):
            stickers.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "url": item.get("images", {}).get("original", {}).get("url"),
                "preview_url": item.get("images", {}).get("fixed_height", {}).get("url"),
                "width": item.get("images", {}).get("original", {}).get("width"),
                "height": item.get("images", {}).get("original", {}).get("height"),
                "username": item.get("username", "Unknown"),
                "rating": item.get("rating", "").upper(),
                "source": item.get("source_tld", ""),
                "import_datetime": item.get("import_datetime", ""),
                "trending_datetime": item.get("trending_datetime", "")
            })
        
        # Track analytics
        duration = time.time() - start_time
        analytics_service.track_api_call("giphy", duration, True)
        
        return StickerSearchResponse(
            stickers=stickers,
            query=request.query
        )
    except httpx.HTTPError as e:
        duration = time.time() - start_time
        analytics_service.track_api_call("giphy", duration, False)
        system_monitor.log_error("giphy_api", str(e))
        raise HTTPException(status_code=500, detail=f"Giphy API request failed: {str(e)}")
    except Exception as e:
        analytics_service.track_api_call("giphy", None, False)
        system_monitor.log_error("sticker_search", str(e))
        raise HTTPException(status_code=500, detail=f"Sticker search failed: {str(e)}")

# Visual Analysis Endpoints
@app.post("/visuals/analyze", response_model=VisualAnalyzeResponse)
async def analyze_captions_for_visuals(request: VisualAnalyzeRequest):
    """
    Analyze caption segments and suggest relevant GIFs using AI.
    
    Args:
        request: Contains captions list and analysis parameters
        
    Returns:
        Analyzed segments with keywords and GIF suggestions
    """
    from app.visual_service import get_visual_service
    import time
    
    try:
        # Get visual service
        visual_service = get_visual_service()
    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="Visual service not available. Please check server logs."
        )
    
    start_time = time.time()
    job_id = f"visual_analysis_{int(start_time)}"
    
    # Add job to system monitor
    system_monitor.add_job(job_id, "visual_analysis", {
        "segment_count": len(request.captions)
    })
    
    try:
        # Analyze captions
        analyzed_segments = await visual_service.analyze_captions(
            captions=request.captions,
            max_keywords=request.max_keywords,
            gifs_per_segment=request.gifs_per_segment,
            visual_type=request.visual_type  # Pass visual type
        )
        
        # Convert to response format
        segments = []
        for seg in analyzed_segments:
            gifs = [GIFSuggestion(**gif) for gif in seg.get("suggested_gifs", [])]
            segments.append(AnalyzedSegment(
                text=seg["text"],
                start_time=seg["start_time"],
                end_time=seg["end_time"],
                keywords=seg["keywords"],
                suggested_gifs=gifs,
                error=seg.get("error")
            ))
        
        # Track analytics
        duration = time.time() - start_time
        analytics_service.track_generation("visual_analysis", {
            "segment_count": len(request.captions),
            "total_keywords": sum(len(s.keywords) for s in segments),
            "total_gifs": sum(len(s.suggested_gifs) for s in segments)
        })
        analytics_service.track_processing("visual_analysis", duration, True)
        system_monitor.update_job(job_id, progress=100, status="completed")
        
        return VisualAnalyzeResponse(
            segments=segments,
            total_segments=len(segments)
        )
        
    except Exception as e:
        duration = time.time() - start_time
        analytics_service.track_processing("visual_analysis", duration, False)
        system_monitor.update_job(job_id, status="failed")
        system_monitor.log_error("visual_analysis", str(e))
        raise HTTPException(status_code=500, detail=f"Visual analysis failed: {str(e)}")
    finally:
        # Remove job after a delay
        await asyncio.sleep(5)
        system_monitor.remove_job(job_id)

@app.post("/visuals/search-gifs", response_model=VisualSearchResponse)
async def search_gifs_by_keywords(request: VisualSearchRequest):
    """
    Search for GIFs based on keywords.
    
    Args:
        request: Contains keywords and search parameters
        
    Returns:
        List of GIF suggestions
    """
    from app.visual_service import get_visual_service
    import time
    
    try:
        visual_service = get_visual_service()
    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="Visual service not available. Please check server logs."
        )
    
    start_time = time.time()
    
    try:
        # Search for GIFs
        gifs = await visual_service.search_gifs(
            keywords=request.keywords,
            limit=request.limit,
            rating=request.rating
        )
        
        # Track analytics
        duration = time.time() - start_time
        analytics_service.track_api_call("giphy", duration, True)
        
        return VisualSearchResponse(
            gifs=[GIFSuggestion(**gif) for gif in gifs],
            keywords=request.keywords
        )
        
    except Exception as e:
        duration = time.time() - start_time
        analytics_service.track_api_call("giphy", duration, False)
        system_monitor.log_error("gif_search", str(e))
        raise HTTPException(status_code=500, detail=f"GIF search failed: {str(e)}")


# Transcription endpoint
@app.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
    segmentation_mode: str = Form("auto"),
    words_per_segment: int = Form(5)
):
    """
    Transcribe audio file using Faster Whisper.
    
    Args:
        file: Audio file (WAV, MP3, M4A, etc.)
        language: Language code (e.g., 'en', 'es', 'fr'). None for auto-detect
        segmentation_mode: How to segment captions ("auto", "word_count", "sentence")
        words_per_segment: Number of words per segment (for "word_count" mode)
        
    Returns:
        Transcription segments with timestamps
    """
    from app.whisper_service import get_whisper_service
    import time
    
    try:
        # Get Whisper service
        whisper = get_whisper_service()
    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="Whisper service not available. Please check server logs."
        )
    
    # Create temp directory if it doesn't exist
    temp_dir = Path("temp")
    temp_dir.mkdir(exist_ok=True)
    
    # Save uploaded file temporarily
    temp_file = temp_dir / f"temp_audio_{int(time.time())}_{file.filename}"
    job_id = f"transcribe_{int(time.time())}"
    
    # Add job to system monitor
    system_monitor.add_job(job_id, "transcription", {"filename": file.filename})
    
    try:
        # Save file
        with temp_file.open("wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Transcribe
        print(f"📝 Transcribing: {file.filename}")
        start_time = time.time()
        
        segments = whisper.transcribe(
            str(temp_file),
            language=language,
            segmentation_mode=segmentation_mode,
            words_per_segment=words_per_segment
        )
        
        duration = time.time() - start_time
        print(f"✓ Transcription complete in {duration:.2f}s")
        
        # Track analytics
        analytics_service.track_generation("caption", {
            "filename": file.filename,
            "language": language,
            "segment_count": len(segments)
        })
        analytics_service.track_processing("transcription", duration, True)
        system_monitor.update_job(job_id, progress=100, status="completed")
        
        # Get detected language (from first segment if available)
        detected_lang = language or "en"
        if segments:
            # Whisper service returns language in the response
            detected_lang = language or "auto-detected"
        
        return TranscribeResponse(
            segments=segments,
            language=detected_lang,
            duration=round(duration, 2)
        )
        
    except Exception as e:
        print(f"✗ Transcription error: {e}")
        analytics_service.track_processing("transcription", 0, False)
        system_monitor.update_job(job_id, status="failed")
        system_monitor.log_error("transcription", str(e))
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")
    
    finally:
        # Clean up temp file
        if temp_file.exists():
            temp_file.unlink()

# ==================== YouTube Upload Endpoints ====================

# Only register YouTube endpoints if the module is available
if YOUTUBE_ENABLED:
    # Authentication Endpoints
    @app.post("/youtube/auth/init")
    async def youtube_auth_init(request: YouTubeAuthInit):
        """Initialize OAuth flow - returns authorization URL"""
        try:
            auth_url = youtube_service.get_authorization_url()
            return {"authorization_url": auth_url}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    @app.get("/youtube/auth/callback")
    async def youtube_auth_callback(code: str, state: Optional[str] = None):
        """OAuth callback handler"""
        try:
            result = await youtube_service.handle_oauth_callback(code)
            
            # Redirect to frontend success page
            return {
                "success": True,
                "message": "Successfully connected to YouTube!",
                "channel": result.get("channel")
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"OAuth failed: {str(e)}")

@app.get("/youtube/auth/status", response_model=YouTubeAuthStatus)
async def youtube_auth_status(user_id: str = "default"):
    """Check if user is authenticated"""
    try:
        is_authenticated = await youtube_service.is_authenticated(user_id)
        
        if is_authenticated:
            channel_info = await youtube_service.get_channel_info(user_id)
            return YouTubeAuthStatus(
                is_authenticated=True,
                channel_id=channel_info.get("id") if channel_info else None,
                channel_title=channel_info.get("title") if channel_info else None,
                channel_thumbnail=channel_info.get("thumbnail") if channel_info else None
            )
        else:
            return YouTubeAuthStatus(is_authenticated=False)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/youtube/auth/revoke")
async def youtube_auth_revoke(user_id: str = "default"):
    """Revoke YouTube access"""
    try:
        await youtube_service.revoke_access(user_id)
        return {"message": "YouTube access revoked successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Upload Endpoints
@app.post("/youtube/upload", response_model=YouTubeUploadResponse)
async def youtube_upload(request: YouTubeUploadRequest, user_id: str = "default"):
    """Queue a video for upload to YouTube"""
    try:
        # Check authentication
        if not await youtube_service.is_authenticated(user_id):
            raise HTTPException(status_code=401, detail="Not authenticated. Please connect your YouTube account.")
        
        # Add to queue
        upload_id = await youtube_queue.add_to_queue(
            video_path=request.video_path,
            title=request.title,
            description=request.description,
            tags=request.tags,
            category_id=request.category_id,
            privacy_status=request.privacy_status.value,
            thumbnail_path=request.thumbnail_path,
            playlist_id=request.playlist_id,
            scheduled_publish_time=request.scheduled_publish_time,
            made_for_kids=request.made_for_kids,
            user_id=user_id
        )
        
        return YouTubeUploadResponse(
            upload_id=upload_id,
            status="queued",
            message="Video added to upload queue"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/youtube/upload/{upload_id}", response_model=YouTubeUploadStatus)
async def youtube_get_upload_status(upload_id: str):
    """Get status of a specific upload"""
    try:
        upload = await youtube_db.get_upload(upload_id)
        
        if not upload:
            raise HTTPException(status_code=404, detail="Upload not found")
        
        return YouTubeUploadStatus(
            upload_id=upload['id'],
            status=upload['status'],
            progress=upload['progress'],
            video_id=upload.get('video_id'),
            video_url=upload.get('video_url'),
            error=upload.get('error'),
            created_at=upload['created_at'],
            updated_at=upload['updated_at'],
            title=upload['title'],
            privacy_status=upload['privacy_status']
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/youtube/uploads", response_model=YouTubeUploadList)
async def youtube_list_uploads(
    user_id: str = "default",
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    """List all uploads with optional filtering"""
    try:
        uploads = await youtube_db.get_uploads(user_id, status, limit, offset)
        
        upload_statuses = []
        for upload in uploads:
            upload_statuses.append(YouTubeUploadStatus(
                upload_id=upload['id'],
                status=upload['status'],
                progress=upload['progress'],
                video_id=upload.get('video_id'),
                video_url=upload.get('video_url'),
                error=upload.get('error'),
                created_at=upload['created_at'],
                updated_at=upload['updated_at'],
                title=upload['title'],
                privacy_status=upload['privacy_status']
            ))
        
        return YouTubeUploadList(uploads=upload_statuses, total=len(upload_statuses))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/youtube/upload/{upload_id}")
async def youtube_cancel_upload(upload_id: str):
    """Cancel a pending upload"""
    try:
        cancelled = await youtube_queue.cancel_upload(upload_id)
        
        if cancelled:
            return {"message": "Upload cancelled successfully"}
        else:
            raise HTTPException(status_code=400, detail="Upload cannot be cancelled (may already be in progress or completed)")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/youtube/upload/{upload_id}/retry")
async def youtube_retry_upload(upload_id: str):
    """Retry a failed upload"""
    try:
        retried = await youtube_queue.retry_upload(upload_id)
        
        if retried:
            return {"message": "Upload re-queued for retry"}
        else:
            raise HTTPException(status_code=400, detail="Upload cannot be retried (not in failed status)")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/youtube/queue")
async def youtube_get_queue_status():
    """Get current queue status"""
    try:
        status = await youtube_queue.get_queue_status()
        return status
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Helper Endpoints
@app.get("/youtube/categories", response_model=YouTubeCategoryList)
async def youtube_get_categories(user_id: str = "default", region: str = "US"):
    """Get available YouTube categories"""
    try:
        if not await youtube_service.is_authenticated(user_id):
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        categories = await youtube_service.get_categories(user_id, region)
        
        return YouTubeCategoryList(categories=[
            YouTubeCategory(id=cat['id'], title=cat['title'])
            for cat in categories
        ])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/youtube/playlists", response_model=YouTubePlaylistList)
async def youtube_get_playlists(user_id: str = "default"):
    """Get user's playlists"""
    try:
        if not await youtube_service.is_authenticated(user_id):
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        playlists = await youtube_service.get_playlists(user_id)
        
        return YouTubePlaylistList(playlists=[
            YouTubePlaylist(
                id=pl['id'],
                title=pl['title'],
                description=pl.get('description'),
                item_count=pl['item_count']
            )
            for pl in playlists
        ])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/youtube/channel")
async def youtube_get_channel(user_id: str = "default"):
    """Get channel information"""
    try:
        if not await youtube_service.is_authenticated(user_id):
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        channel_info = await youtube_service.get_channel_info(user_id)
        
        if not channel_info:
            raise HTTPException(status_code=404, detail="Channel information not found")
        
        return channel_info
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== Analytics & Monitoring Endpoints ====================

@app.get("/analytics/stats")
async def get_analytics_stats():
    """Get usage statistics and analytics"""
    try:
        stats = analytics_service.get_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/activity")
async def get_analytics_activity(limit: int = 50):
    """Get recent activity log"""
    try:
        activity = analytics_service.get_activity_log(limit)
        return {"activity": activity, "total": len(activity)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/system/health")
async def get_system_health():
    """Get comprehensive system health status"""
    try:
        health = system_monitor.get_system_health(
            engine=engine,
            whisper_available=whisper_service_available,
            youtube_enabled=YOUTUBE_ENABLED
        )
        return health
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/processing/queue")
async def get_processing_queue():
    """Get active processing jobs and recent completions"""
    try:
        active_jobs = system_monitor.get_active_jobs()
        recent_completions = analytics_service.get_recent_completions(10)
        error_log = system_monitor.get_error_log(10)
        
        return {
            "active_jobs": active_jobs,
            "active_count": len([j for j in active_jobs if j["status"] == "processing"]),
            "recent_completions": recent_completions,
            "recent_errors": error_log
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== Asset Management Endpoints ====================

@app.get("/assets", response_model=AssetListResponse)
async def list_assets(category: Optional[str] = None):
    """List all assets with optional category filter"""
    try:
        assets = file_manager.list_assets(category)
        return AssetListResponse(
            assets=[AssetFile(**asset) for asset in assets],
            total=len(assets)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/assets/{category}/{filename}")
async def get_asset(category: str, filename: str):
    """Serve a specific asset file"""
    try:
        file_path = file_manager.get_asset_path(filename, category)
        if not file_path or not file_path.exists():
            raise HTTPException(status_code=404, detail="Asset not found")
        
        from fastapi.responses import FileResponse
        return FileResponse(file_path)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/assets/{category}/{filename}")
async def delete_asset(category: str, filename: str, delete_remotion: bool = True):
    """Delete an asset file"""
    try:
        success = file_manager.delete_asset(filename, category, delete_remotion)
        if not success:
            raise HTTPException(status_code=404, detail="Asset not found")
        return {"message": "Asset deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assets/save-file")
async def save_file(
    source_path: str = Body(...),
    filename: str = Body(...),
    category: str = Body(...),
    save_to: str = Body(...)  # "assets", "remotion", or "both"
):
    """Save file to assets, remotion, or both"""
    try:
        # Check if source_path is a URL
        if source_path.startswith('http://') or source_path.startswith('https://'):
            async with httpx.AsyncClient() as client:
                response = await client.get(source_path)
                if response.status_code != 200:
                    raise HTTPException(status_code=400, detail=f"Failed to download from URL: {source_path}")
                content = response.content
        else:
            # Clean up source path - remove 'backend/' prefix if present
            source_path = source_path.replace('backend/', '').replace('backend\\', '')
            
            # Read source file
            source = Path(source_path)
            if not source.exists():
                raise HTTPException(status_code=404, detail=f"Source file not found: {source_path}")
            
            with open(source, 'rb') as f:
                content = f.read()
        
        assets_path = None
        remotion_path = None
        
        if save_to == "assets" or save_to == "both":
            assets_path = file_manager.save_to_assets(content, filename, category)
        
        if save_to == "remotion" or save_to == "both":
            remotion_path = file_manager.save_to_remotion(content, filename, category)
        
        return {
            "message": f"File saved to {save_to}",
            "assets_path": str(assets_path) if assets_path else None,
            "remotion_path": str(remotion_path) if remotion_path else None
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assets/save-script", response_model=DualSaveResponse)
async def save_script(data: dict = Body(...)):
    """Save script JSON to both locations"""
    try:
        # Use consistent filename
        filename = "script.json"
        
        assets_path, remotion_path = file_manager.save_json(
            data, filename, "scripts"
        )
        
        return DualSaveResponse(
            assets_path=str(assets_path),
            remotion_path=str(remotion_path),
            message="Script saved successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assets/save-captions", response_model=DualSaveResponse)
async def save_captions(data: dict = Body(...)):
    """Save captions JSON to both locations"""
    try:
        import time
        filename = f"captions_{int(time.time())}.json"
        
        assets_path, remotion_path = file_manager.save_json(
            data, filename, "captions"
        )
        
        return DualSaveResponse(
            assets_path=str(assets_path),
            remotion_path=str(remotion_path),
            message="Captions saved successfully"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assets/save-timeline")
async def save_timeline(request: Request):
    """
    Save visual timeline data (captions with visual metadata) to assets and/or remotion directories.
    Uses fixed folder structure.
    """
    try:
        data = await request.json()
        caption_data = data.get("data", {})
        save_to = data.get("save_to", "both")  # "assets", "remotion", or "both"
        
        filename = "timeline.json"
        
        # Convert to JSON bytes
        json_content = json.dumps(caption_data, indent=2).encode('utf-8')
        
        result = {}
        
        # Save to assets directory (captions folder for UI)
        if save_to in ["assets", "both"]:
            assets_path = file_manager.save_to_assets(
                json_content,
                filename,
                "captions"
            )
            result["assets_path"] = str(assets_path)
        
        # Save to remotion directory (timeline/ folder)
        if save_to in ["remotion", "both"]:
            remotion_path = file_manager.save_to_remotion(
                json_content,
                filename,
                "captions"
            )
            result["remotion_path"] = str(remotion_path)
        
        print(f"✓ Timeline saved successfully to: {result}")
        return {"message": "Timeline saved successfully", "paths": result}
        
    except Exception as e:
        print(f"✗ Error saving timeline: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to save timeline: {str(e)}")

@app.post("/assets/cleanup-remotion")
async def cleanup_remotion():
    """
    Clean up all files in remotion public folders
    Call this after video rendering to prepare for next generation
    """
    try:
        deleted_counts = file_manager.cleanup_remotion()
        total_deleted = sum(deleted_counts.values())
        
        return {
            "message": f"Cleaned up {total_deleted} files from remotion folders",
            "deleted_counts": deleted_counts
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Mount static files for serving generated audio
app.mount("/static", StaticFiles(directory="static"), name="static")

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
