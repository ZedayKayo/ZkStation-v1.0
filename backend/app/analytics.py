"""
Analytics service for tracking usage statistics and activity.
Stores data in-memory (resets on server restart).
"""
from datetime import datetime
from typing import Dict, List, Optional
from collections import defaultdict, deque
import time


class AnalyticsService:
    def __init__(self, max_activity_log: int = 100):
        """Initialize analytics service with in-memory storage"""
        self.max_activity_log = max_activity_log
        
        # Usage counters
        self.generation_counts = defaultdict(int)  # {type: count}
        self.api_call_counts = defaultdict(int)    # {api_name: count}
        
        # Activity log (recent actions)
        self.activity_log: deque = deque(maxlen=max_activity_log)
        
        # Processing times tracking
        self.processing_times = defaultdict(list)  # {type: [durations]}
        
        # Session start time
        self.session_start = datetime.now()
        
    def track_generation(self, gen_type: str, details: Optional[Dict] = None):
        """Track a generation event (script, voice, caption, visual)"""
        self.generation_counts[gen_type] += 1
        
        activity = {
            "type": "generation",
            "subtype": gen_type,
            "timestamp": datetime.now().isoformat(),
            "details": details or {}
        }
        self.activity_log.append(activity)
        
    def track_api_call(self, api_name: str, duration: Optional[float] = None, success: bool = True):
        """Track an API call (Gemini, Reddit, Giphy, etc.)"""
        self.api_call_counts[api_name] += 1
        
        if duration:
            self.processing_times[api_name].append(duration)
        
        activity = {
            "type": "api_call",
            "subtype": api_name,
            "timestamp": datetime.now().isoformat(),
            "duration": duration,
            "success": success
        }
        self.activity_log.append(activity)
        
    def track_processing(self, process_type: str, duration: float, success: bool = True):
        """Track a processing job (transcription, voice generation, etc.)"""
        self.processing_times[process_type].append(duration)
        
        activity = {
            "type": "processing",
            "subtype": process_type,
            "timestamp": datetime.now().isoformat(),
            "duration": duration,
            "success": success
        }
        self.activity_log.append(activity)
        
    def get_stats(self) -> Dict:
        """Get aggregated statistics"""
        total_generations = sum(self.generation_counts.values())
        total_api_calls = sum(self.api_call_counts.values())
        
        # Calculate time saved (rough estimates)
        time_saved_estimates = {
            "script": 15,      # 15 minutes per script
            "voice": 10,       # 10 minutes per voice generation
            "caption": 20,     # 20 minutes per caption generation
            "visual": 5,       # 5 minutes per visual generation
        }
        
        total_time_saved = sum(
            self.generation_counts.get(gen_type, 0) * minutes
            for gen_type, minutes in time_saved_estimates.items()
        )
        
        # Calculate average processing times
        avg_processing_times = {}
        for process_type, times in self.processing_times.items():
            if times:
                avg_processing_times[process_type] = sum(times) / len(times)
        
        # Session duration
        session_duration = (datetime.now() - self.session_start).total_seconds()
        
        return {
            "total_generations": total_generations,
            "generation_breakdown": dict(self.generation_counts),
            "total_api_calls": total_api_calls,
            "api_call_breakdown": dict(self.api_call_counts),
            "time_saved_minutes": total_time_saved,
            "avg_processing_times": avg_processing_times,
            "session_duration_seconds": session_duration,
            "session_start": self.session_start.isoformat(),
            "most_used_feature": max(self.generation_counts.items(), key=lambda x: x[1])[0] if self.generation_counts else None
        }
        
    def get_activity_log(self, limit: int = 50) -> List[Dict]:
        """Get recent activity log"""
        # Return most recent activities (newest first)
        activities = list(self.activity_log)
        activities.reverse()
        return activities[:limit]
        
    def get_recent_completions(self, limit: int = 10) -> List[Dict]:
        """Get recent completed processing jobs"""
        completions = [
            activity for activity in self.activity_log
            if activity["type"] == "processing"
        ]
        completions.reverse()
        return completions[:limit]


# Global analytics service instance
analytics_service = AnalyticsService()
