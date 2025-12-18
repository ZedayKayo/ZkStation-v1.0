from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from enum import Enum

class PrivacyStatus(str, Enum):
    PUBLIC = "public"
    UNLISTED = "unlisted"
    PRIVATE = "private"

class UploadStatus(str, Enum):
    QUEUED = "queued"
    UPLOADING = "uploading"
    PROCESSING = "processing"
    PUBLISHED = "published"
    FAILED = "failed"
    CANCELLED = "cancelled"

# Authentication Schemas
class YouTubeAuthInit(BaseModel):
    redirect_uri: Optional[str] = None

class YouTubeAuthStatus(BaseModel):
    is_authenticated: bool
    channel_id: Optional[str] = None
    channel_title: Optional[str] = None
    channel_thumbnail: Optional[str] = None

class YouTubeAuthCallback(BaseModel):
    code: str
    state: Optional[str] = None

# Upload Schemas
class YouTubeUploadRequest(BaseModel):
    video_path: str = Field(..., description="Path to video file to upload")
    title: str = Field(..., min_length=1, max_length=100, description="Video title")
    description: Optional[str] = Field(None, max_length=5000, description="Video description")
    tags: Optional[List[str]] = Field(default_factory=list, max_items=500, description="Video tags")
    category_id: str = Field(default="22", description="YouTube category ID (22 = People & Blogs)")
    privacy_status: PrivacyStatus = Field(default=PrivacyStatus.PRIVATE, description="Privacy status")
    thumbnail_path: Optional[str] = Field(None, description="Path to thumbnail image")
    playlist_id: Optional[str] = Field(None, description="Playlist ID to add video to")
    scheduled_publish_time: Optional[datetime] = Field(None, description="Scheduled publish date/time")
    made_for_kids: bool = Field(default=False, description="Is video made for kids")

class YouTubeUploadResponse(BaseModel):
    upload_id: str
    status: UploadStatus
    message: str

class YouTubeUploadStatus(BaseModel):
    upload_id: str
    status: UploadStatus
    progress: float = Field(0.0, ge=0.0, le=100.0, description="Upload progress percentage")
    video_id: Optional[str] = None
    video_url: Optional[str] = None
    error: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    title: str
    privacy_status: str

class YouTubeUploadList(BaseModel):
    uploads: List[YouTubeUploadStatus]
    total: int

# Metadata Schemas
class YouTubeMetadataUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=5000)
    tags: Optional[List[str]] = Field(None, max_items=500)
    category_id: Optional[str] = None
    privacy_status: Optional[PrivacyStatus] = None

# Category Schema
class YouTubeCategory(BaseModel):
    id: str
    title: str

class YouTubeCategoryList(BaseModel):
    categories: List[YouTubeCategory]

# Playlist Schemas
class YouTubePlaylist(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    item_count: int

class YouTubePlaylistList(BaseModel):
    playlists: List[YouTubePlaylist]

# Channel Schema
class YouTubeChannel(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    custom_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    subscriber_count: Optional[int] = None
    video_count: Optional[int] = None
    view_count: Optional[int] = None

# Config Schemas
class YouTubeDefaultSettings(BaseModel):
    default_privacy: PrivacyStatus = PrivacyStatus.PRIVATE
    default_category: str = "22"
    default_tags: List[str] = Field(default_factory=list)
    made_for_kids: bool = False
