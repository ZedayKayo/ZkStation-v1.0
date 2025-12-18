from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import json
import os
from pathlib import Path

router = APIRouter(prefix="/api/timeline", tags=["timeline"])

# Base path for timeline files
REMOTION_PUBLIC = Path(__file__).parent.parent.parent.parent / "remotion" / "public"
GENERATIONS_PATH = REMOTION_PUBLIC / "generations"

class TimelineConfig(BaseModel):
    styling: Optional[Dict[str, Any]] = None
    audio: Optional[Dict[str, Any]] = None

class SaveTimelineRequest(BaseModel):
    generationId: str
    timeline: Dict[str, Any]

@router.get("/list")
async def list_timelines():
    """List all available timeline generations"""
    try:
        if not GENERATIONS_PATH.exists():
            return {"generations": []}
        
        generations = []
        for gen_dir in GENERATIONS_PATH.iterdir():
            if gen_dir.is_dir() and gen_dir.name.startswith("gen_"):
                timeline_file = gen_dir / "timeline.json"
                if timeline_file.exists():
                    with open(timeline_file, 'r') as f:
                        data = json.load(f)
                        generations.append({
                            "id": gen_dir.name,
                            "generationId": data.get("metadata", {}).get("generationId", gen_dir.name),
                            "created": data.get("metadata", {}).get("created"),
                            "duration": data.get("metadata", {}).get("duration"),
                            "hasAudio": "audio" in data,
                            "hasStyling": "styling" in data,
                        })
        
        return {"generations": sorted(generations, key=lambda x: x.get("created", ""), reverse=True)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/load")
async def load_timeline():
    """Load the timeline JSON from fixed location"""
    try:
        timeline_path = REMOTION_PUBLIC / "timeline" / "timeline.json"
        
        if not timeline_path.exists():
            raise HTTPException(status_code=404, detail="Timeline not found")
        
        with open(timeline_path, 'r') as f:
            timeline_data = json.load(f)
        
        return {
            "success": True,
            "timeline": timeline_data
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/save")
async def save_timeline(request: SaveTimelineRequest):
    """Save timeline JSON configuration"""
    try:
        generation_path = GENERATIONS_PATH / request.generationId
        
        if not generation_path.exists():
            raise HTTPException(status_code=404, detail=f"Generation folder not found: {request.generationId}")
        
        timeline_path = generation_path / "timeline.json"
        
        # Write the timeline JSON
        with open(timeline_path, 'w') as f:
            json.dump(request.timeline, f, indent=2)
        
        return {
            "success": True,
            "message": f"Timeline saved successfully",
            "generationId": request.generationId,
            "path": str(timeline_path)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/update-styling")
async def update_styling(config: TimelineConfig):
    """Update only the styling section of the fixed timeline"""
    try:
        timeline_path = REMOTION_PUBLIC / "timeline" / "timeline.json"
        
        if not timeline_path.exists():
            raise HTTPException(status_code=404, detail="Timeline not found")
        
        # Load existing timeline
        with open(timeline_path, 'r') as f:
            timeline_data = json.load(f)
        
        # Update styling
        if config.styling:
            timeline_data["styling"] = config.styling
        
        # Update audio if provided
        if config.audio:
            timeline_data["audio"] = config.audio
        
        # Save back
        with open(timeline_path, 'w') as f:
            json.dump(timeline_data, f, indent=2)
        
        return {
            "success": True,
            "message": "Styling updated successfully",
            "timeline": timeline_data
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
