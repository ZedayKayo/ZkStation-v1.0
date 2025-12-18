from pydantic import BaseModel
from typing import List, Optional

class ChatMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]

class ChatResponse(BaseModel):
    message: str

class RedditFetchRequest(BaseModel):
    subreddit: Optional[str] = None  # Optional - used for subreddit mode
    search_query: Optional[str] = None  # Optional - used for search mode
    time_filter: str = "week"  # hour, day, week, month, year, all
    sort_by: str = "hot"  # hot, top, new, rising (search also supports 'relevance', 'comments')
    post_count: int = 10

class RedditPost(BaseModel):
    id: str
    title: str
    author: str
    upvotes: int
    comments: int
    timestamp: str
    url: str
    selftext: Optional[str] = None

class RedditFetchResponse(BaseModel):
    posts: List[RedditPost]

class RedditComment(BaseModel):
    id: str
    author: str
    body: str
    score: int
    created_utc: float
    timestamp: str

class RedditCommentsResponse(BaseModel):
    comments: List[dict]

# Image Generation Schemas
class ImageGenerateRequest(BaseModel):
    prompt: str
    model: str = "flux"  # Default model
    width: int = 1024
    height: int = 1024

class ImageGenerateResponse(BaseModel):
    image_url: str
    prompt: str

# Sticker Search Schemas
class StickerSearchRequest(BaseModel):
    query: str
    limit: int = 20
    offset: int = 0
    rating: str = "g"  # g, pg, pg-13, r

class StickerSearchResponse(BaseModel):
    stickers: List[dict]
    query: str

# Transcription Schemas
class TranscribeRequest(BaseModel):
    segmentation_mode: str = "auto"  # auto, word_count, sentence
    words_per_segment: int = 5  # Used when segmentation_mode is "word_count"

class CaptionSegment(BaseModel):
    id: str
    text: str
    start_time: float
    end_time: float

class TranscribeResponse(BaseModel):
    segments: List[CaptionSegment]
    language: str
    duration: float

# Asset Management Schemas
class AssetFile(BaseModel):
    filename: str
    category: str
    type: str  # 'json', 'audio', 'image', 'text'
    size: int
    timestamp: str
    assets_path: str
    full_path: str

class AssetListResponse(BaseModel):
    assets: List[AssetFile]
    total: int

class DualSaveResponse(BaseModel):
    assets_path: str
    remotion_path: str
    message: str

# Visual Analysis Schemas
class VisualAnalyzeRequest(BaseModel):
    captions: List[dict]  # List of caption dicts with 'text', 'startTime', 'endTime'
    max_keywords: int = 3
    gifs_per_segment: int = 3
    visual_type: str = "sticker"  # "gif" or "sticker"

class GIFSuggestion(BaseModel):
    id: str
    title: str
    url: str
    preview_url: str
    width: str
    height: str
    username: Optional[str] = None
    rating: Optional[str] = None

class AnalyzedSegment(BaseModel):
    text: str
    start_time: float
    end_time: float
    keywords: List[str]
    suggested_gifs: List[GIFSuggestion]
    error: Optional[str] = None

class VisualAnalyzeResponse(BaseModel):
    segments: List[AnalyzedSegment]
    total_segments: int

class VisualSearchRequest(BaseModel):
    keywords: List[str]
    limit: int = 5
    rating: str = "g"

class VisualSearchResponse(BaseModel):
    gifs: List[GIFSuggestion]
    keywords: List[str]

