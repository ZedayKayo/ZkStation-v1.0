import asyncio
import uuid
from typing import Optional, Dict, Any
from datetime import datetime

from app.youtube_database import youtube_db
from app.youtube_service import youtube_service
from app.youtube_schemas import UploadStatus

class YouTubeQueueManager:
    def __init__(self):
        self.processing = False
        self.current_upload_id: Optional[str] = None
        self.progress_callbacks = {}  # upload_id -> callback function
    
    async def add_to_queue(
        self,
        video_path: str,
        title: str,
        description: Optional[str] = None,
        tags: Optional[list] = None,
        category_id: str = "22",
        privacy_status: str = "private",
        thumbnail_path: Optional[str] = None,
        playlist_id: Optional[str] = None,
        scheduled_publish_time: Optional[datetime] = None,
        made_for_kids: bool = False,
        user_id: str = "default",
        priority: int = 0
    ) -> str:
        """
        Add a video upload to the queue
        
        Returns:
            upload_id
        """
        upload_id = str(uuid.uuid4())
        
        # Create upload record
        upload_data = {
            "id": upload_id,
            "user_id": user_id,
            "video_path": video_path,
            "title": title,
            "description": description,
            "tags": tags or [],
            "category_id": category_id,
            "privacy_status": privacy_status,
            "thumbnail_path": thumbnail_path,
            "playlist_id": playlist_id,
            "scheduled_publish_time": scheduled_publish_time.isoformat() if scheduled_publish_time else None,
            "made_for_kids": made_for_kids,
            "status": UploadStatus.QUEUED.value,
            "progress": 0.0
        }
        
        await youtube_db.create_upload(upload_data)
        await youtube_db.enqueue_upload(upload_id, priority)
        
        print(f"Added upload to queue: {upload_id} - {title}")
        
        # Start processing if not already running
        if not self.processing:
            asyncio.create_task(self.process_queue())
        
        return upload_id
    
    async def process_queue(self):
        """Process uploads from the queue"""
        if self.processing:
            print("Queue processor already running")
            return
        
        self.processing = True
        print("Starting queue processor...")
        
        try:
            while True:
                # Get next upload from queue
                upload_id = await youtube_db.dequeue_upload()
                
                if not upload_id:
                    # Queue is empty
                    print("Queue is empty, stopping processor")
                    break
                
                self.current_upload_id = upload_id
                
                # Get upload details
                upload = await youtube_db.get_upload(upload_id)
                if not upload:
                    print(f"Upload not found: {upload_id}")
                    continue
                
                print(f"Processing upload: {upload_id} - {upload['title']}")
                
                try:
                    # Upload video
                    result = await youtube_service.upload_video(
                        upload_id=upload_id,
                        video_path=upload['video_path'],
                        title=upload['title'],
                        description=upload.get('description'),
                        tags=upload.get('tags', []),
                        category_id=upload.get('category_id', '22'),
                        privacy_status=upload['privacy_status'],
                        made_for_kids=bool(upload.get('made_for_kids', 0)),
                        user_id=upload.get('user_id', 'default'),
                        progress_callback=self._get_progress_callback(upload_id)
                    )
                    
                    video_id = result['video_id']
                    
                    # Upload thumbnail if provided
                    if upload.get('thumbnail_path'):
                        try:
                            await youtube_service.upload_thumbnail(
                                video_id=video_id,
                                thumbnail_path=upload['thumbnail_path'],
                                user_id=upload.get('user_id', 'default')
                            )
                        except Exception as e:
                            print(f"Failed to upload thumbnail: {e}")
                    
                    # Add to playlist if specified
                    if upload.get('playlist_id'):
                        try:
                            await youtube_service.add_to_playlist(
                                video_id=video_id,
                                playlist_id=upload['playlist_id'],
                                user_id=upload.get('user_id', 'default')
                            )
                        except Exception as e:
                            print(f"Failed to add to playlist: {e}")
                    
                    # Mark as published
                    await youtube_db.update_upload(upload_id, {
                        "status": UploadStatus.PUBLISHED.value
                    })
                    
                    print(f"✓ Upload completed: {upload_id}")
                    
                except Exception as e:
                    print(f"✗ Upload failed: {upload_id} - {e}")
                    # Error already recorded in youtube_service.upload_video
                
                finally:
                    self.current_upload_id = None
                
                # Small delay between uploads
                await asyncio.sleep(2)
        
        finally:
            self.processing = False
            print("Queue processor stopped")
    
    def _get_progress_callback(self, upload_id: str):
        """Get progress callback for an upload"""
        return self.progress_callbacks.get(upload_id)
    
    def register_progress_callback(self, upload_id: str, callback):
        """Register a progress callback for an upload"""
        self.progress_callbacks[upload_id] = callback
    
    def unregister_progress_callback(self, upload_id: str):
        """Unregister a progress callback"""
        if upload_id in self.progress_callbacks:
            del self.progress_callbacks[upload_id]
    
    async def cancel_upload(self, upload_id: str) -> bool:
        """
        Cancel a queued or in-progress upload
        
        Returns:
            True if cancelled, False if couldn't cancel
        """
        upload = await youtube_db.get_upload(upload_id)
        
        if not upload:
            return False
        
        # Can only cancel queued uploads (uploading ones are harder to stop mid-process)
        if upload['status'] == UploadStatus.QUEUED.value:
            await youtube_db.update_upload(upload_id, {
                "status": UploadStatus.CANCELLED.value,
                "error": "Cancelled by user"
            })
            
            # Remove from queue
            queue = await youtube_db.get_queue()
            if upload_id in queue:
                # SQLite doesn't have a direct way to remove specific items,
                # but the dequeue will skip cancelled items
                pass
            
            print(f"Upload cancelled: {upload_id}")
            return True
        
        return False
    
    async def retry_upload(self, upload_id: str) -> bool:
        """
        Retry a failed upload
        
        Returns:
            True if re-queued, False if not eligible for retry
        """
        upload = await youtube_db.get_upload(upload_id)
        
        if not upload:
            return False
        
        # Can only retry failed uploads
        if upload['status'] == UploadStatus.FAILED.value:
            # Reset status
            await youtube_db.update_upload(upload_id, {
                "status": UploadStatus.QUEUED.value,
                "progress": 0.0,
                "error": None
            })
            
            # Add back to queue
            await youtube_db.enqueue_upload(upload_id, priority=10)  # High priority for retries
            
            # Start processing if not running
            if not self.processing:
                asyncio.create_task(self.process_queue())
            
            print(f"Upload re-queued for retry: {upload_id}")
            return True
        
        return False
    
    async def get_queue_status(self) -> Dict[str, Any]:
        """Get current queue status"""
        queue = await youtube_db.get_queue()
        
        return {
            "processing": self.processing,
            "current_upload_id": self.current_upload_id,
            "queued_count": len(queue),
            "queued_ids": queue
        }

# Global queue manager instance
youtube_queue = YouTubeQueueManager()
