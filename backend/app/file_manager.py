"""
File Manager for Dual-Saving System
Handles saving files to both assets directory (for UI) and remotion folders (for video production)
"""

from pathlib import Path
from typing import Optional, Dict, List, Tuple
import shutil
import json
from datetime import datetime
import mimetypes

class FileManager:
    """Centralized file management for dual-saving architecture"""
    
    def __init__(self, assets_base: str = "assets", remotion_base: str = "../remotion/public"):
        """
        Initialize FileManager
        
        Args:
            assets_base: Base directory for assets (UI display)
            remotion_base: Base directory for remotion files (video production)
        """
        self.assets_base = Path(assets_base)
        self.remotion_base = Path(remotion_base)
        
        # Create base directories
        self.assets_base.mkdir(parents=True, exist_ok=True)
        self.remotion_base.mkdir(parents=True, exist_ok=True)
        
        # Category subdirectories (only for assets, not remotion)
        self.categories = ["scripts", "voices", "visuals", "captions", "music"]
        self._create_category_dirs()
    
    def _create_category_dirs(self):
        """Create category subdirectories in assets only (not remotion)"""
        for category in self.categories:
            (self.assets_base / category).mkdir(exist_ok=True)
            # Don't create category folders in remotion - use generations/ instead
    
    def _get_file_type(self, filename: str) -> str:
        """Determine file type from extension"""
        ext = Path(filename).suffix.lower()
        
        if ext in ['.json']:
            return 'json'
        elif ext in ['.wav', '.mp3', '.m4a', '.ogg', '.flac']:
            return 'audio'
        elif ext in ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']:
            return 'image'
        elif ext in ['.txt', '.md', '.srt']:
            return 'text'
        else:
            return 'unknown'
    
    def save_to_assets(self, content: bytes, filename: str, category: str) -> Path:
        """
        Save file to assets directory
        
        Args:
            content: File content as bytes
            filename: Name of the file
            category: Category (scripts, voices, visuals, captions, music)
            
        Returns:
            Path to saved file
        """
        if category not in self.categories:
            raise ValueError(f"Invalid category: {category}. Must be one of {self.categories}")
        
        file_path = self.assets_base / category / filename
        file_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(file_path, 'wb') as f:
            f.write(content)
        
        return file_path
    
    def save_to_remotion(self, content: bytes, filename: str, category: str) -> Path:
        """
        Save file to remotion directory using fixed folder structure
        
        Args:
            content: File content as bytes
            filename: Name of the file
            category: Category (scripts, voices, visuals, captions, music)
            
        Returns:
            Path to saved file
        """
        if category not in self.categories:
            raise ValueError(f"Invalid category: {category}. Must be one of {self.categories}")
        
        # Use fixed folder structure
        # Structure: remotion/public/[visual|audio|timeline|shared]/filename
        if category == "visuals":
            file_path = self.remotion_base / "visual" / filename
        elif category == "voices":
            file_path = self.remotion_base / "audio" / filename
        elif category == "captions":
            file_path = self.remotion_base / "timeline" / filename
        elif category == "scripts":
            file_path = self.remotion_base / "shared" / filename
        elif category == "music":
            file_path = self.remotion_base / "audio" / filename
        else:
            # Default to shared folder
            file_path = self.remotion_base / "shared" / filename
        
        file_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(file_path, 'wb') as f:
            f.write(content)
        
        return file_path
    
    def dual_save(self, content: bytes, filename: str, category: str) -> Tuple[Path, Path]:
        """
        Save file to both assets and remotion directories atomically
        
        Args:
            content: File content as bytes
            filename: Name of the file
            category: Category (scripts, voices, visuals, captions, music)
            
        Returns:
            Tuple of (assets_path, remotion_path)
        """
        try:
            assets_path = self.save_to_assets(content, filename, category)
            remotion_path = self.save_to_remotion(content, filename, category)
            return (assets_path, remotion_path)
        except Exception as e:
            # Rollback on failure
            if 'assets_path' in locals() and assets_path.exists():
                assets_path.unlink()
            if 'remotion_path' in locals() and remotion_path.exists():
                remotion_path.unlink()
            raise e
    
    def copy_file_dual_save(self, source_path: Path, filename: str, category: str) -> Tuple[Path, Path]:
        """
        Copy existing file to both locations
        
        Args:
            source_path: Path to source file
            filename: Destination filename
            category: Category
            
        Returns:
            Tuple of (assets_path, remotion_path)
        """
        with open(source_path, 'rb') as f:
            content = f.read()
        return self.dual_save(content, filename, category)
    
    def list_assets(self, category: Optional[str] = None) -> List[Dict]:
        """
        List all assets with metadata
        
        Args:
            category: Optional category filter
            
        Returns:
            List of asset dictionaries with metadata
        """
        assets = []
        
        categories_to_scan = [category] if category else self.categories
        
        for cat in categories_to_scan:
            cat_path = self.assets_base / cat
            if not cat_path.exists():
                continue
            
            for file_path in cat_path.rglob('*'):
                if file_path.is_file():
                    stat = file_path.stat()
                    assets.append({
                        'filename': file_path.name,
                        'category': cat,
                        'type': self._get_file_type(file_path.name),
                        'size': stat.st_size,
                        'timestamp': datetime.fromtimestamp(stat.st_mtime).isoformat(),
                        'assets_path': str(file_path.relative_to(self.assets_base)),
                        'full_path': str(file_path)
                    })
        
        # Sort by timestamp (newest first)
        assets.sort(key=lambda x: x['timestamp'], reverse=True)
        return assets
    
    def get_asset_info(self, filename: str, category: str) -> Optional[Dict]:
        """
        Get metadata for a specific asset
        
        Args:
            filename: Name of the file
            category: Category
            
        Returns:
            Asset metadata dictionary or None if not found
        """
        file_path = self.assets_base / category / filename
        
        if not file_path.exists():
            return None
        
        stat = file_path.stat()
        return {
            'filename': filename,
            'category': category,
            'type': self._get_file_type(filename),
            'size': stat.st_size,
            'timestamp': datetime.fromtimestamp(stat.st_mtime).isoformat(),
            'assets_path': str(file_path.relative_to(self.assets_base)),
            'full_path': str(file_path)
        }
    
    def delete_asset(self, filename: str, category: str, delete_remotion: bool = True) -> bool:
        """
        Delete asset file (and optionally remotion file)
        
        Args:
            filename: Name of the file
            category: Category
            delete_remotion: Whether to also delete from remotion
            
        Returns:
            True if deleted successfully
        """
        assets_path = self.assets_base / category / filename
        deleted = False
        
        if assets_path.exists():
            assets_path.unlink()
            deleted = True
        
        if delete_remotion:
            # Try to find and delete from remotion (may be in generation subfolder)
            remotion_cat_path = self.remotion_base / category
            for file_path in remotion_cat_path.rglob(filename):
                if file_path.is_file():
                    file_path.unlink()
                    # Remove empty parent directories
                    try:
                        file_path.parent.rmdir()
                    except OSError:
                        pass  # Directory not empty
        
        return deleted
    
    def get_asset_path(self, filename: str, category: str) -> Optional[Path]:
        """Get full path to asset file"""
        file_path = self.assets_base / category / filename
        return file_path if file_path.exists() else None
    
    def save_json(self, data: dict, filename: str, category: str) -> Tuple[Path, Path]:
        """
        Save JSON data to both locations
        
        Args:
            data: Dictionary to save as JSON
            filename: Filename (will add .json if not present)
            category: Category
            
        Returns:
            Tuple of (assets_path, remotion_path)
        """
        if not filename.endswith('.json'):
            filename += '.json'
        
        content = json.dumps(data, indent=2).encode('utf-8')
        return self.dual_save(content, filename, category)
    
    def cleanup_remotion(self) -> Dict[str, int]:
        """
        Clean up all files in remotion public folders
        Call this after video rendering to prepare for next generation
        
        Returns:
            Dictionary with count of files deleted per folder
        """
        folders = ["visual", "audio", "timeline", "shared"]
        deleted_counts = {}
        
        for folder in folders:
            folder_path = self.remotion_base / folder
            if not folder_path.exists():
                deleted_counts[folder] = 0
                continue
            
            count = 0
            for file_path in folder_path.rglob('*'):
                if file_path.is_file():
                    file_path.unlink()
                    count += 1
            deleted_counts[folder] = count
        
        return deleted_counts



# Global instance
file_manager = FileManager()
