import aiosqlite
import json
from pathlib import Path
from typing import Optional, List, Dict, Any
from datetime import datetime
from contextlib import asynccontextmanager

DB_PATH = Path("backend/youtube.db")

class YouTubeDatabase:
    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = db_path
        
    @asynccontextmanager
    async def get_connection(self):
        """Get database connection with context manager"""
        conn = await aiosqlite.connect(self.db_path)
        conn.row_factory = aiosqlite.Row
        try:
            yield conn
        finally:
            await conn.close()
    
    async def initialize(self):
        """Initialize database tables"""
        async with await aiosqlite.connect(self.db_path) as db:
            # YouTube tokens table
            await db.execute("""
                CREATE TABLE IF NOT EXISTS youtube_tokens (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT UNIQUE DEFAULT 'default',
                    access_token TEXT NOT NULL,
                    refresh_token TEXT NOT NULL,
                    token_uri TEXT,
                    client_id TEXT,
                    client_secret TEXT,
                    scopes TEXT,
                    expiry TEXT,
                    channel_id TEXT,
                    channel_title TEXT,
                    channel_thumbnail TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            """)
            
            # YouTube uploads table
            await db.execute("""
                CREATE TABLE IF NOT EXISTS youtube_uploads (
                    id TEXT PRIMARY KEY,
                    user_id TEXT DEFAULT 'default',
                    video_path TEXT NOT NULL,
                    title TEXT NOT NULL,
                    description TEXT,
                    tags TEXT,
                    category_id TEXT,
                    privacy_status TEXT NOT NULL,
                    thumbnail_path TEXT,
                    playlist_id TEXT,
                    scheduled_publish_time TEXT,
                    made_for_kids INTEGER DEFAULT 0,
                    status TEXT NOT NULL,
                    progress REAL DEFAULT 0.0,
                    video_id TEXT,
                    video_url TEXT,
                    error TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            """)
            
            # YouTube queue table
            await db.execute("""
                CREATE TABLE IF NOT EXISTS youtube_queue (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    upload_id TEXT NOT NULL UNIQUE,
                    priority INTEGER DEFAULT 0,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (upload_id) REFERENCES youtube_uploads(id)
                )
            """)
            
            # YouTube config table
            await db.execute("""
                CREATE TABLE IF NOT EXISTS youtube_config (
                    user_id TEXT PRIMARY KEY DEFAULT 'default',
                    default_privacy TEXT DEFAULT 'private',
                    default_category TEXT DEFAULT '22',
                    default_tags TEXT,
                    made_for_kids INTEGER DEFAULT 0,
                    updated_at TEXT NOT NULL
                )
            """)
            
            await db.commit()
            print("✓ YouTube database initialized")
    
    # Token Operations
    async def save_token(self, user_id: str, token_data: Dict[str, Any], channel_info: Optional[Dict] = None):
        """Save or update OAuth token"""
        now = datetime.utcnow().isoformat()
        
        async with await aiosqlite.connect(self.db_path) as db:
            # Check if token exists
            cursor = await db.execute(
                "SELECT id FROM youtube_tokens WHERE user_id = ?",
                (user_id,)
            )
            exists = await cursor.fetchone()
            
            if exists:
                # Update existing token
                await db.execute("""
                    UPDATE youtube_tokens
                    SET access_token = ?, refresh_token = ?, token_uri = ?,
                        client_id = ?, client_secret = ?, scopes = ?, expiry = ?,
                        channel_id = ?, channel_title = ?, channel_thumbnail = ?,
                        updated_at = ?
                    WHERE user_id = ?
                """, (
                    token_data.get("token"),
                    token_data.get("refresh_token"),
                    token_data.get("token_uri"),
                    token_data.get("client_id"),
                    token_data.get("client_secret"),
                    json.dumps(token_data.get("scopes", [])),
                    token_data.get("expiry"),
                    channel_info.get("id") if channel_info else None,
                    channel_info.get("title") if channel_info else None,
                    channel_info.get("thumbnail") if channel_info else None,
                    now,
                    user_id
                ))
            else:
                # Insert new token
                await db.execute("""
                    INSERT INTO youtube_tokens
                    (user_id, access_token, refresh_token, token_uri, client_id, client_secret,
                     scopes, expiry, channel_id, channel_title, channel_thumbnail, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    user_id,
                    token_data.get("token"),
                    token_data.get("refresh_token"),
                    token_data.get("token_uri"),
                    token_data.get("client_id"),
                    token_data.get("client_secret"),
                    json.dumps(token_data.get("scopes", [])),
                    token_data.get("expiry"),
                    channel_info.get("id") if channel_info else None,
                    channel_info.get("title") if channel_info else None,
                    channel_info.get("thumbnail") if channel_info else None,
                    now,
                    now
                ))
            
            await db.commit()
    
    async def get_token(self, user_id: str = "default") -> Optional[Dict[str, Any]]:
        """Get OAuth token for user"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute(
                "SELECT * FROM youtube_tokens WHERE user_id = ?",
                (user_id,)
            )
            row = await cursor.fetchone()
            
            if row:
                return dict(row)
            return None
    
    async def delete_token(self, user_id: str = "default"):
        """Delete OAuth token"""
        async with await aiosqlite.connect(self.db_path) as db:
            await db.execute("DELETE FROM youtube_tokens WHERE user_id = ?", (user_id,))
            await db.commit()
    
    # Upload Operations
    async def create_upload(self, upload_data: Dict[str, Any]) -> str:
        """Create new upload record"""
        now = datetime.utcnow().isoformat()
        upload_id = upload_data["id"]
        
        async with await aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                INSERT INTO youtube_uploads
                (id, user_id, video_path, title, description, tags, category_id,
                 privacy_status, thumbnail_path, playlist_id, scheduled_publish_time,
                 made_for_kids, status, progress, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                upload_id,
                upload_data.get("user_id", "default"),
                upload_data["video_path"],
                upload_data["title"],
                upload_data.get("description"),
                json.dumps(upload_data.get("tags", [])),
                upload_data.get("category_id", "22"),
                upload_data["privacy_status"],
                upload_data.get("thumbnail_path"),
                upload_data.get("playlist_id"),
                upload_data.get("scheduled_publish_time"),
                1 if upload_data.get("made_for_kids", False) else 0,
                upload_data["status"],
                upload_data.get("progress", 0.0),
                now,
                now
            ))
            await db.commit()
        
        return upload_id
    
    async def update_upload(self, upload_id: str, updates: Dict[str, Any]):
        """Update upload record"""
        now = datetime.utcnow().isoformat()
        updates["updated_at"] = now
        
        # Build UPDATE query dynamically
        fields = ", ".join([f"{k} = ?" for k in updates.keys()])
        values = list(updates.values()) + [upload_id]
        
        async with await aiosqlite.connect(self.db_path) as db:
            await db.execute(
                f"UPDATE youtube_uploads SET {fields} WHERE id = ?",
                values
            )
            await db.commit()
    
    async def get_upload(self, upload_id: str) -> Optional[Dict[str, Any]]:
        """Get upload by ID"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute(
                "SELECT * FROM youtube_uploads WHERE id = ?",
                (upload_id,)
            )
            row = await cursor.fetchone()
            
            if row:
                data = dict(row)
                # Parse JSON fields
                if data.get("tags"):
                    data["tags"] = json.loads(data["tags"])
                return data
            return None
    
    async def get_uploads(
        self,
        user_id: str = "default",
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Get uploads with optional filtering"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            
            query = "SELECT * FROM youtube_uploads WHERE user_id = ?"
            params = [user_id]
            
            if status:
                query += " AND status = ?"
                params.append(status)
            
            query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
            params.extend([limit, offset])
            
            cursor = await db.execute(query, params)
            rows = await cursor.fetchall()
            
            uploads = []
            for row in rows:
                data = dict(row)
                if data.get("tags"):
                    data["tags"] = json.loads(data["tags"])
                uploads.append(data)
            
            return uploads
    
    async def delete_upload(self, upload_id: str):
        """Delete upload record"""
        async with await aiosqlite.connect(self.db_path) as db:
            await db.execute("DELETE FROM youtube_uploads WHERE id = ?", (upload_id,))
            await db.execute("DELETE FROM youtube_queue WHERE upload_id = ?", (upload_id,))
            await db.commit()
    
    # Queue Operations
    async def enqueue_upload(self, upload_id: str, priority: int = 0):
        """Add upload to queue"""
        now = datetime.utcnow().isoformat()
        
        async with await aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                INSERT INTO youtube_queue (upload_id, priority, created_at)
                VALUES (?, ?, ?)
            """, (upload_id, priority, now))
            await db.commit()
    
    async def dequeue_upload(self) -> Optional[str]:
        """Get next upload from queue"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT upload_id FROM youtube_queue
                ORDER BY priority DESC, created_at ASC
                LIMIT 1
            """)
            row = await cursor.fetchone()
            
            if row:
                upload_id = row["upload_id"]
                await db.execute("DELETE FROM youtube_queue WHERE upload_id = ?", (upload_id,))
                await db.commit()
                return upload_id
            return None
    
    async def get_queue(self) -> List[str]:
        """Get all queued upload IDs"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT upload_id FROM youtube_queue
                ORDER BY priority DESC, created_at ASC
            """)
            rows = await cursor.fetchall()
            return [row["upload_id"] for row in rows]
    
    # Config Operations
    async def get_config(self, user_id: str = "default") -> Optional[Dict[str, Any]]:
        """Get user's YouTube config"""
        async with await aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute(
                "SELECT * FROM youtube_config WHERE user_id = ?",
                (user_id,)
            )
            row = await cursor.fetchone()
            
            if row:
                data = dict(row)
                if data.get("default_tags"):
                    data["default_tags"] = json.loads(data["default_tags"])
                return data
            return None
    
    async def save_config(self, user_id: str, config: Dict[str, Any]):
        """Save user's YouTube config"""
        now = datetime.utcnow().isoformat()
        
        async with await aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_id FROM youtube_config WHERE user_id = ?",
                (user_id,)
            )
            exists = await cursor.fetchone()
            
            if exists:
                await db.execute("""
                    UPDATE youtube_config
                    SET default_privacy = ?, default_category = ?,
                        default_tags = ?, made_for_kids = ?, updated_at = ?
                    WHERE user_id = ?
                """, (
                    config.get("default_privacy", "private"),
                    config.get("default_category", "22"),
                    json.dumps(config.get("default_tags", [])),
                    1 if config.get("made_for_kids", False) else 0,
                    now,
                    user_id
                ))
            else:
                await db.execute("""
                    INSERT INTO youtube_config
                    (user_id, default_privacy, default_category, default_tags, made_for_kids, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (
                    user_id,
                    config.get("default_privacy", "private"),
                    config.get("default_category", "22"),
                    json.dumps(config.get("default_tags", [])),
                    1 if config.get("made_for_kids", False) else 0,
                    now
                ))
            
            await db.commit()

# Global database instance
youtube_db = YouTubeDatabase()
