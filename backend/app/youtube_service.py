import os
import json
import uuid
import asyncio
from pathlib import Path
from typing import Optional, Dict, Any, List
from datetime import datetime

from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from googleapiclient.errors import HttpError
import httplib2

from app.youtube_database import youtube_db
from app.youtube_schemas import UploadStatus, PrivacyStatus

# OAuth 2.0 scopes
SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube',
    'https://www.googleapis.com/auth/youtube.force-ssl'
]

class YouTubeService:
    def __init__(self):
        self.client_id = os.getenv("YOUTUBE_CLIENT_ID")
        self.client_secret = os.getenv("YOUTUBE_CLIENT_SECRET")
        self.redirect_uri = os.getenv("YOUTUBE_REDIRECT_URI", "http://localhost:8000/youtube/oauth/callback")
        
        if not self.client_id or not self.client_secret:
            print("⚠️ Warning: YouTube credentials not configured")
            print("   Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in .env")
    
    def _create_client_config(self) -> Dict[str, Any]:
        """Create client configuration for OAuth flow"""
        return {
            "web": {
                "client_id": self.client_id,
                "client_secret": self.client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [self.redirect_uri]
            }
        }
    
    def get_authorization_url(self, state: Optional[str] = None) -> str:
        """Generate OAuth authorization URL"""
        if not state:
            state = str(uuid.uuid4())
        
        flow = Flow.from_client_config(
            self._create_client_config(),
            scopes=SCOPES,
            redirect_uri=self.redirect_uri
        )
        
        authorization_url, _ = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            state=state,
            prompt='consent'  # Force consent to get refresh token
        )
        
        return authorization_url
    
    async def handle_oauth_callback(self, code: str, user_id: str = "default") -> Dict[str, Any]:
        """Handle OAuth callback and save credentials"""
        flow = Flow.from_client_config(
            self._create_client_config(),
            scopes=SCOPES,
            redirect_uri=self.redirect_uri
        )
        
        # Exchange authorization code for tokens
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        # Get channel information
        youtube = build('youtube', 'v3', credentials=credentials)
        
        try:
            channel_response = youtube.channels().list(
                part='snippet,statistics',
                mine=True
            ).execute()
            
            if channel_response.get('items'):
                channel = channel_response['items'][0]
                channel_info = {
                    "id": channel['id'],
                    "title": channel['snippet']['title'],
                    "thumbnail": channel['snippet']['thumbnails']['default']['url'],
                    "description": channel['snippet'].get('description', ''),
                    "subscriber_count": channel['statistics'].get('subscriberCount', 0),
                    "video_count": channel['statistics'].get('videoCount', 0),
                    "view_count": channel['statistics'].get('viewCount', 0)
                }
            else:
                channel_info = None
        except HttpError as e:
            print(f"Error fetching channel info: {e}")
            channel_info = None
        
        # Save credentials to database
        token_data = {
            "token": credentials.token,
            "refresh_token": credentials.refresh_token,
            "token_uri": credentials.token_uri,
            "client_id": credentials.client_id,
            "client_secret": credentials.client_secret,
            "scopes": credentials.scopes,
            "expiry": credentials.expiry.isoformat() if credentials.expiry else None
        }
        
        await youtube_db.save_token(user_id, token_data, channel_info)
        
        return {
            "authenticated": True,
            "channel": channel_info
        }
    
    async def get_credentials(self, user_id: str = "default") -> Optional[Credentials]:
        """Get stored credentials for user"""
        token_data = await youtube_db.get_token(user_id)
        
        if not token_data:
            return None
        
        # Parse scopes from JSON string
        scopes = json.loads(token_data.get('scopes', '[]'))
        
        # Create credentials object
        credentials = Credentials(
            token=token_data['access_token'],
            refresh_token=token_data['refresh_token'],
            token_uri=token_data.get('token_uri'),
            client_id=token_data.get('client_id'),
            client_secret=token_data.get('client_secret'),
            scopes=scopes
        )
        
        # Refresh if expired
        if credentials.expired and credentials.refresh_token:
            try:
                credentials.refresh(httplib2.Http())
                
                # Update stored token
                updated_token_data = {
                    "token": credentials.token,
                    "refresh_token": credentials.refresh_token,
                    "token_uri": credentials.token_uri,
                    "client_id": credentials.client_id,
                    "client_secret": credentials.client_secret,
                    "scopes": credentials.scopes,
                    "expiry": credentials.expiry.isoformat() if credentials.expiry else None
                }
                await youtube_db.save_token(user_id, updated_token_data)
            except Exception as e:
                print(f"Error refreshing credentials: {e}")
                return None
        
        return credentials
    
    async def revoke_access(self, user_id: str = "default"):
        """Revoke OAuth access and delete stored credentials"""
        await youtube_db.delete_token(user_id)
    
    async def is_authenticated(self, user_id: str = "default") -> bool:
        """Check if user is authenticated"""
        credentials = await self.get_credentials(user_id)
        return credentials is not None
    
    async def get_channel_info(self, user_id: str = "default") -> Optional[Dict[str, Any]]:
        """Get authenticated user's channel information"""
        token_data = await youtube_db.get_token(user_id)
        
        if not token_data:
            return None
        
        return {
            "id": token_data.get('channel_id'),
            "title": token_data.get('channel_title'),
            "thumbnail": token_data.get('channel_thumbnail')
        }
    
    async def upload_video(
        self,
        upload_id: str,
        video_path: str,
        title: str,
        description: Optional[str] = None,
        tags: Optional[List[str]] = None,
        category_id: str = "22",
        privacy_status: str = "private",
        made_for_kids: bool = False,
        user_id: str = "default",
        progress_callback: Optional[callable] = None
    ) -> Dict[str, Any]:
        """
        Upload video to YouTube with progress tracking
        
        Returns:
            Dict with video_id and video_url
        """
        credentials = await self.get_credentials(user_id)
        
        if not credentials:
            raise Exception("Not authenticated. Please connect your YouTube account.")
        
        # Verify video file exists
        video_file = Path(video_path)
        if not video_file.exists():
            raise FileNotFoundError(f"Video file not found: {video_path}")
        
        # Update status to uploading
        await youtube_db.update_upload(upload_id, {
            "status": UploadStatus.UPLOADING.value,
            "progress": 0.0
        })
        
        try:
            # Build YouTube client
            youtube = build('youtube', 'v3', credentials=credentials)
            
            # Prepare video metadata
            body = {
                'snippet': {
                    'title': title,
                    'description': description or '',
                    'tags': tags or [],
                    'categoryId': category_id
                },
                'status': {
                    'privacyStatus': privacy_status,
                    'selfDeclaredMadeForKids': made_for_kids
                }
            }
            
            # Create media upload with progress tracking
            media = MediaFileUpload(
                str(video_file),
                chunksize=5*1024*1024,  # 5MB chunks
                resumable=True
            )
            
            # Initialize upload request
            request = youtube.videos().insert(
                part=','.join(body.keys()),
                body=body,
                media_body=media
            )
            
            # Upload with chunked progress
            response = None
            while response is None:
                status, response = request.next_chunk()
                
                if status:
                    progress = int(status.progress() * 100)
                    await youtube_db.update_upload(upload_id, {"progress": float(progress)})
                    
                    if progress_callback:
                        await progress_callback(upload_id, progress)
                    
                    print(f"Upload progress: {progress}%")
            
            video_id = response['id']
            video_url = f"https://www.youtube.com/watch?v={video_id}"
            
            # Update status to processing
            await youtube_db.update_upload(upload_id, {
                "status": UploadStatus.PROCESSING.value,
                "progress": 100.0,
                "video_id": video_id,
                "video_url": video_url
            })
            
            print(f"✓ Video uploaded successfully: {video_url}")
            
            return {
                "video_id": video_id,
                "video_url": video_url
            }
            
        except HttpError as e:
            error_msg = f"YouTube API error: {e}"
            print(f"✗ Upload failed: {error_msg}")
            
            await youtube_db.update_upload(upload_id, {
                "status": UploadStatus.FAILED.value,
                "error": error_msg
            })
            
            raise Exception(error_msg)
        
        except Exception as e:
            error_msg = str(e)
            print(f"✗ Upload failed: {error_msg}")
            
            await youtube_db.update_upload(upload_id, {
                "status": UploadStatus.FAILED.value,
                "error": error_msg
            })
            
            raise
    
    async def upload_thumbnail(
        self,
        video_id: str,
        thumbnail_path: str,
        user_id: str = "default"
    ):
        """Upload custom thumbnail for video"""
        credentials = await self.get_credentials(user_id)
        
        if not credentials:
            raise Exception("Not authenticated")
        
        thumbnail_file = Path(thumbnail_path)
        if not thumbnail_file.exists():
            raise FileNotFoundError(f"Thumbnail file not found: {thumbnail_path}")
        
        youtube = build('youtube', 'v3', credentials=credentials)
        
        try:
            youtube.thumbnails().set(
                videoId=video_id,
                media_body=MediaFileUpload(str(thumbnail_file))
            ).execute()
            
            print(f"✓ Thumbnail uploaded for video: {video_id}")
            
        except HttpError as e:
            print(f"✗ Thumbnail upload failed: {e}")
            raise Exception(f"Thumbnail upload failed: {e}")
    
    async def add_to_playlist(
        self,
        video_id: str,
        playlist_id: str,
        user_id: str = "default"
    ):
        """Add video to playlist"""
        credentials = await self.get_credentials(user_id)
        
        if not credentials:
            raise Exception("Not authenticated")
        
        youtube = build('youtube', 'v3', credentials=credentials)
        
        try:
            youtube.playlistItems().insert(
                part='snippet',
                body={
                    'snippet': {
                        'playlistId': playlist_id,
                        'resourceId': {
                            'kind': 'youtube#video',
                            'videoId': video_id
                        }
                    }
                }
            ).execute()
            
            print(f"✓ Video added to playlist: {playlist_id}")
            
        except HttpError as e:
            print(f"✗ Failed to add to playlist: {e}")
            raise Exception(f"Failed to add to playlist: {e}")
    
    async def get_categories(self, user_id: str = "default", region_code: str = "US") -> List[Dict[str, Any]]:
        """Get available video categories"""
        credentials = await self.get_credentials(user_id)
        
        if not credentials:
            raise Exception("Not authenticated")
        
        youtube = build('youtube', 'v3', credentials=credentials)
        
        try:
            response = youtube.videoCategories().list(
                part='snippet',
                regionCode=region_code
            ).execute()
            
            categories = []
            for item in response.get('items', []):
                if item['snippet']['assignable']:
                    categories.append({
                        'id': item['id'],
                        'title': item['snippet']['title']
                    })
            
            return categories
            
        except HttpError as e:
            print(f"Error fetching categories: {e}")
            return []
    
    async def get_playlists(self, user_id: str = "default") -> List[Dict[str, Any]]:
        """Get user's playlists"""
        credentials = await self.get_credentials(user_id)
        
        if not credentials:
            raise Exception("Not authenticated")
        
        youtube = build('youtube', 'v3', credentials=credentials)
        
        try:
            response = youtube.playlists().list(
                part='snippet,contentDetails',
                mine=True,
                maxResults=50
            ).execute()
            
            playlists = []
            for item in response.get('items', []):
                playlists.append({
                    'id': item['id'],
                    'title': item['snippet']['title'],
                    'description': item['snippet'].get('description', ''),
                    'item_count': item['contentDetails']['itemCount']
                })
            
            return playlists
            
        except HttpError as e:
            print(f"Error fetching playlists: {e}")
            return []

# Global service instance
youtube_service = YouTubeService()
