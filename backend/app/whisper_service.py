from faster_whisper import WhisperModel
import os
from pathlib import Path
from typing import List, Dict, Optional
import torch

class WhisperService:
    """
    Service for audio transcription using Faster Whisper.
    Uses lazy loading to free GPU memory when not in use.
    """
    
    def __init__(self, model_size: str = "base", device: str = None):
        """
        Initialize Whisper service (model loads on first use).
        
        Args:
            model_size: Model size (tiny, base, small, medium, large)
            device: Device to use (cuda, cpu, auto)
        """
        # Auto-detect device if not specified
        if device is None or device == "auto":
            device = "cuda" if torch.cuda.is_available() else "cpu"
        
        self.device = device
        self.model_size = model_size
        self.model = None  # Lazy load
        
        print(f"🎤 Whisper service initialized ({model_size}, {device}) - model will load on first use")
    
    def _load_model(self):
        """Load the Whisper model into memory."""
        if self.model is not None:
            return  # Already loaded
        
        print(f"📥 Loading Whisper model ({self.model_size}) on {self.device}...")
        
        # Clear GPU cache before loading if using CUDA
        if self.device == "cuda" and torch.cuda.is_available():
            torch.cuda.empty_cache()
        
        # Compute type based on device
        compute_type = "float16" if self.device == "cuda" else "int8"
        
        try:
            self.model = WhisperModel(
                self.model_size,
                device=self.device,
                compute_type=compute_type
            )
            print(f"✓ Whisper model loaded successfully!")
        except Exception as e:
            print(f"✗ Failed to load Whisper model: {e}")
            raise
    
    def _unload_model(self):
        """Unload the Whisper model from memory to free GPU."""
        if self.model is None:
            return  # Already unloaded
        
        print(f"📤 Unloading Whisper model to free GPU memory...")
        del self.model
        self.model = None
        
        # Clear GPU cache after unloading
        if self.device == "cuda" and torch.cuda.is_available():
            torch.cuda.empty_cache()
            free_mem_gb = torch.cuda.mem_get_info()[0] / 1024**3
            print(f"✓ Whisper unloaded (Free GPU memory: {free_mem_gb:.2f} GB)")
    
    def segment_by_word_count(self, words: List[Dict], words_per_segment: int) -> List[Dict]:
        """
        Segment words into captions by word count.
        
        Args:
            words: List of word dictionaries with 'word', 'start', 'end'
            words_per_segment: Number of words per segment
            
        Returns:
            List of caption segments
        """
        segments = []
        for i in range(0, len(words), words_per_segment):
            chunk = words[i:i + words_per_segment]
            if chunk:
                segments.append({
                    "id": str(len(segments) + 1),
                    "text": " ".join(w["word"] for w in chunk).strip(),
                    "start_time": round(chunk[0]["start"], 2),
                    "end_time": round(chunk[-1]["end"], 2)
                })
        return segments
    
    def segment_by_sentence(self, words: List[Dict]) -> List[Dict]:
        """
        Segment words into captions by sentence boundaries.
        
        Args:
            words: List of word dictionaries with 'word', 'start', 'end'
            
        Returns:
            List of caption segments
        """
        import re
        segments = []
        current_words = []
        
        for word in words:
            current_words.append(word)
            # Check if word ends with sentence-ending punctuation
            if re.search(r'[.!?]$', word["word"].strip()):
                if current_words:
                    segments.append({
                        "id": str(len(segments) + 1),
                        "text": " ".join(w["word"] for w in current_words).strip(),
                        "start_time": round(current_words[0]["start"], 2),
                        "end_time": round(current_words[-1]["end"], 2)
                    })
                    current_words = []
        
        # Add remaining words as final segment
        if current_words:
            segments.append({
                "id": str(len(segments) + 1),
                "text": " ".join(w["word"] for w in current_words).strip(),
                "start_time": round(current_words[0]["start"], 2),
                "end_time": round(current_words[-1]["end"], 2)
            })
        
        return segments

    def transcribe(
        self,
        audio_path: str,
        language: Optional[str] = None,
        word_timestamps: bool = True,
        segmentation_mode: str = "auto",
        words_per_segment: int = 5
    ) -> List[Dict]:
        """
        Transcribe audio file.
        
        Args:
            audio_path: Path to audio file
            language: Language code (e.g., 'en', 'es', 'fr'). None for auto-detect
            word_timestamps: Include word-level timestamps
            segmentation_mode: How to segment captions ("auto", "word_count", "sentence")
            words_per_segment: Number of words per segment (for "word_count" mode)
            
        Returns:
            List of caption segments with text, start_time, end_time
        """
        print(f"🎤 Transcribing: {audio_path} (mode: {segmentation_mode})")
        
        # Load model before use
        self._load_model()
        
        try:
            # Transcribe
            segments, info = self.model.transcribe(
                audio_path,
                language=language,
                word_timestamps=word_timestamps,
                vad_filter=True,  # Voice activity detection
                vad_parameters=dict(min_silence_duration_ms=500)
            )
            
            # Detected language
            detected_language = info.language
            print(f"✓ Detected language: {detected_language}")
            
            # If using custom segmentation, extract all words first
            if segmentation_mode in ["word_count", "sentence"]:
                all_words = []
                for segment in segments:
                    if hasattr(segment, 'words') and segment.words:
                        for word in segment.words:
                            all_words.append({
                                "word": word.word,
                                "start": word.start,
                                "end": word.end
                            })
                
                # Apply custom segmentation
                if segmentation_mode == "word_count":
                    captions = self.segment_by_word_count(all_words, words_per_segment)
                elif segmentation_mode == "sentence":
                    captions = self.segment_by_sentence(all_words)
            else:
                # Use default Whisper segmentation
                captions = []
                for i, segment in enumerate(segments):
                    captions.append({
                        "id": str(i + 1),
                        "text": segment.text.strip(),
                        "start_time": round(segment.start, 2),
                        "end_time": round(segment.end, 2)
                    })
            
            print(f"✓ Transcribed {len(captions)} segments")
            return captions
            
        except Exception as e:
            print(f"✗ Transcription failed: {e}")
            raise
        finally:
            # Always unload model after use to free GPU memory
            self._unload_model()
    
    def get_info(self) -> Dict:
        """Get model information."""
        return {
            "model_size": self.model_size,
            "device": self.device,
            "cuda_available": torch.cuda.is_available()
        }


# Global instance (initialized on startup)
whisper_service: Optional[WhisperService] = None


def initialize_whisper(model_size: str = "base", device: str = "auto"):
    """Initialize the global Whisper service."""
    global whisper_service
    whisper_service = WhisperService(model_size=model_size, device=device)
    return whisper_service


def get_whisper_service() -> WhisperService:
    """Get the global Whisper service instance."""
    if whisper_service is None:
        raise RuntimeError("Whisper service not initialized")
    return whisper_service
