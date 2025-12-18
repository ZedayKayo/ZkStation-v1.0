"""
System health monitoring service.
Checks status of various services and system resources.
"""
import psutil
import os
from pathlib import Path
from typing import Dict, List, Optional
from datetime import datetime
import asyncio


class SystemMonitor:
    def __init__(self):
        """Initialize system monitor"""
        self.active_jobs: List[Dict] = []
        self.error_log: List[Dict] = []
        self.max_error_log = 50
        
    def add_job(self, job_id: str, job_type: str, details: Optional[Dict] = None):
        """Add an active processing job"""
        job = {
            "id": job_id,
            "type": job_type,
            "status": "processing",
            "progress": 0,
            "started_at": datetime.now().isoformat(),
            "details": details or {}
        }
        self.active_jobs.append(job)
        return job
        
    def update_job(self, job_id: str, progress: int = None, status: str = None):
        """Update job progress or status"""
        for job in self.active_jobs:
            if job["id"] == job_id:
                if progress is not None:
                    job["progress"] = progress
                if status is not None:
                    job["status"] = status
                if status in ["completed", "failed"]:
                    job["completed_at"] = datetime.now().isoformat()
                return job
        return None
        
    def remove_job(self, job_id: str):
        """Remove a job from active jobs"""
        self.active_jobs = [job for job in self.active_jobs if job["id"] != job_id]
        
    def get_active_jobs(self) -> List[Dict]:
        """Get all active processing jobs"""
        # Clean up old completed jobs (older than 5 minutes)
        current_time = datetime.now()
        self.active_jobs = [
            job for job in self.active_jobs
            if job["status"] == "processing" or 
            (job.get("completed_at") and 
             (current_time - datetime.fromisoformat(job["completed_at"])).total_seconds() < 300)
        ]
        return self.active_jobs
        
    def log_error(self, error_type: str, message: str, details: Optional[Dict] = None):
        """Log an error"""
        error = {
            "type": error_type,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "details": details or {}
        }
        self.error_log.append(error)
        
        # Keep only recent errors
        if len(self.error_log) > self.max_error_log:
            self.error_log = self.error_log[-self.max_error_log:]
            
    def get_error_log(self, limit: int = 20) -> List[Dict]:
        """Get recent errors"""
        return self.error_log[-limit:]
        
    def get_system_health(self, engine=None, whisper_available: bool = False, youtube_enabled: bool = False) -> Dict:
        """Get comprehensive system health status"""
        
        # CPU and Memory
        cpu_percent = psutil.cpu_percent(interval=0.1)
        memory = psutil.virtual_memory()
        
        # Disk space
        disk = psutil.disk_usage('.')
        
        # GPU status (if engine available)
        gpu_status = {
            "available": False,
            "current_device": "cpu",
            "cuda_available": False
        }
        
        if engine:
            try:
                gpu_status["cuda_available"] = engine.is_cuda_available()
                device_info = engine.get_device_info()
                gpu_status["current_device"] = device_info.get("current_device", "cpu")
                gpu_status["available"] = device_info.get("cuda_available", False)
            except:
                pass
        
        # Service statuses
        services = {
            "backend": {
                "status": "healthy",
                "message": "Backend API running"
            },
            "whisper": {
                "status": "healthy" if whisper_available else "unavailable",
                "message": "Transcription service ready" if whisper_available else "Whisper not initialized"
            },
            "youtube": {
                "status": "healthy" if youtube_enabled else "unavailable",
                "message": "YouTube uploader ready" if youtube_enabled else "YouTube module not loaded"
            },
            "gpu": {
                "status": "healthy" if gpu_status["available"] else "unavailable",
                "message": f"Using {gpu_status['current_device']}"
            }
        }
        
        # Overall health score
        healthy_services = sum(1 for s in services.values() if s["status"] == "healthy")
        total_services = len(services)
        health_score = (healthy_services / total_services) * 100
        
        return {
            "overall_status": "healthy" if health_score >= 75 else "warning" if health_score >= 50 else "critical",
            "health_score": health_score,
            "services": services,
            "system_resources": {
                "cpu_percent": cpu_percent,
                "memory_percent": memory.percent,
                "memory_available_gb": round(memory.available / (1024**3), 2),
                "disk_percent": disk.percent,
                "disk_free_gb": round(disk.free / (1024**3), 2)
            },
            "gpu": gpu_status,
            "active_jobs_count": len([j for j in self.active_jobs if j["status"] == "processing"]),
            "recent_errors_count": len(self.error_log),
            "timestamp": datetime.now().isoformat()
        }


# Global system monitor instance
system_monitor = SystemMonitor()
