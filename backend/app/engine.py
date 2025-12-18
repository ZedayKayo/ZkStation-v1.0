import os
import torchaudio as ta
from chatterbox.tts import ChatterboxTTS
from pathlib import Path
import json
from datetime import datetime
import torch
import re
from typing import List, Dict, Optional, Union

# Set PyTorch memory optimization to reduce fragmentation
os.environ['PYTORCH_CUDA_ALLOC_CONF'] = 'expandable_segments:True'

class ChatterBoxEngine:
    """
    Professional ChatterBox TTS engine.
    Handles voice generation, story narration, and voice management.
    """
    
    def __init__(self, device: str = None, voices_dir: str = "../voices"):
        """
        Initialize the engine.
        
        Args:
            device: "cpu" or "cuda". If None, auto-detect (prefer GPU if available)
            voices_dir: Path to the directory containing voice samples.
        """
        # Auto-detect device if not specified
        if device is None:
            device = "cuda" if torch.cuda.is_available() else "cpu"
        
        print(f"🌌 Initializing ChatterBox Engine on {device}...")
        try:
            self.model = ChatterboxTTS.from_pretrained(device=device)
            self.device = device
            self.voices_dir = Path(voices_dir)
            print("✓ Model loaded successfully!")
        except Exception as e:
            print(f"✗ Failed to load model: {e}")
            raise
    
    def switch_device(self, device: str) -> bool:
        """
        Switch the model to a different device (cpu/cuda).
        
        Args:
            device: "cpu" or "cuda"
            
        Returns:
            True if successful, False otherwise
        """
        if device == self.device:
            return True
            
        try:
            print(f"🔄 Switching to {device}...")
            self.model = ChatterboxTTS.from_pretrained(device=device)
            self.device = device
            print(f"✓ Switched to {device}")
            return True
        except Exception as e:
            print(f"✗ Failed to switch to {device}: {e}")
            return False
    
    @staticmethod
    def is_cuda_available() -> bool:
        """Check if CUDA/GPU is available."""
        return torch.cuda.is_available()
    
    def get_device_info(self) -> Dict[str, any]:
        """Get current device information."""
        return {
            "current_device": self.device,
            "cuda_available": torch.cuda.is_available(),
            "cuda_device_count": torch.cuda.device_count() if torch.cuda.is_available() else 0,
            "cuda_device_name": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None
        }

    def get_available_voices(self) -> List[str]:
        """List available voice files in the voices directory."""
        if not self.voices_dir.exists():
            return []
        
        # extensions = ['.wav', '.mp3', '.m4a']
        # voices = [f.name for f in self.voices_dir.iterdir() if f.suffix.lower() in extensions]
        # return sorted(voices)
        # Actually, let's return full paths or relative paths? Just names for the UI.
        return sorted([f.name for f in self.voices_dir.iterdir() if f.is_file() and f.suffix.lower() in ['.wav', '.mp3', '.m4a']])

    def _split_text_into_chunks(self, text: str, max_chars: int = 200) -> List[str]:
        """
        Split text into smaller chunks at sentence boundaries.
        
        Args:
            text: Text to split
            max_chars: Maximum characters per chunk
            
        Returns:
            List of text chunks
        """
        # Split by sentences (., !, ?)
        sentences = re.split(r'([.!?]+\s*)', text)
        
        chunks = []
        current_chunk = ""
        
        for i in range(0, len(sentences), 2):
            sentence = sentences[i]
            punctuation = sentences[i + 1] if i + 1 < len(sentences) else ""
            full_sentence = sentence + punctuation
            
            # If adding this sentence exceeds max_chars, save current chunk
            if current_chunk and len(current_chunk) + len(full_sentence) > max_chars:
                chunks.append(current_chunk.strip())
                current_chunk = full_sentence
            else:
                current_chunk += full_sentence
        
        # Add remaining text
        if current_chunk.strip():
            chunks.append(current_chunk.strip())
        
        return chunks if chunks else [text]
    
    def generate_audio(
        self,
        text: str,
        voice_name: Optional[str] = None,
        output_path: str = "output.wav",
        exaggeration: float = 0.5,
        cfg_weight: float = 0.5,
        save_config: bool = False
    ) -> str:
        """
        Generate audio from text.
        
        Args:
            text: The text to speak.
            voice_name: The name of the voice file in voices_dir (e.g., "narrator.wav").
            output_path: Path to save the generated audio.
            exaggeration: Emotion intensity (0.0-1.0).
            cfg_weight: Prompt adherence (0.0-1.0).
            save_config: Whether to save a JSON config file.
            
        Returns:
            Path to the generated audio file.
        """
        # Check if text is too long and needs chunking
        MAX_CHUNK_SIZE = 200  # characters
        
        if len(text) > MAX_CHUNK_SIZE:
            print(f"📝 Text is long ({len(text)} chars), splitting into chunks...")
            chunks = self._split_text_into_chunks(text, MAX_CHUNK_SIZE)
            print(f"✂️ Split into {len(chunks)} chunks")
            
            # Generate audio for each chunk
            chunk_wavs = []
            temp_dir = Path(output_path).parent / "temp_chunks"
            temp_dir.mkdir(parents=True, exist_ok=True)
            
            try:
                for i, chunk in enumerate(chunks):
                    print(f"🎤 Generating chunk {i+1}/{len(chunks)}: '{chunk[:30]}...'")
                    
                    # Generate this chunk
                    chunk_output = temp_dir / f"chunk_{i}.wav"
                    
                    audio_prompt_path = None
                    if voice_name:
                        audio_prompt_path = self.voices_dir / voice_name
                        if not audio_prompt_path.exists():
                            raise FileNotFoundError(f"Voice file not found: {audio_prompt_path}")
                        audio_prompt_path = str(audio_prompt_path)
                    
                    # Clear GPU cache before each chunk
                    if self.device == "cuda" and torch.cuda.is_available():
                        torch.cuda.empty_cache()
                    
                    try:
                        wav = self.model.generate(
                            text=chunk,
                            audio_prompt_path=audio_prompt_path,
                            exaggeration=exaggeration,
                            cfg_weight=cfg_weight
                        )
                        chunk_wavs.append(wav)
                        
                        # Clear GPU cache after each chunk
                        if self.device == "cuda" and torch.cuda.is_available():
                            torch.cuda.empty_cache()
                        
                    except RuntimeError as e:
                        if "CUDA out of memory" in str(e) or "out of memory" in str(e).lower():
                            if torch.cuda.is_available():
                                torch.cuda.empty_cache()
                            error_msg = f"GPU out of memory even with chunking. Try switching to CPU in Settings."
                            print(f"✗ {error_msg}")
                            raise RuntimeError(error_msg) from e
                        raise
                
                # Concatenate all chunks
                print(f"🔗 Concatenating {len(chunk_wavs)} audio chunks...")
                combined_wav = torch.cat(chunk_wavs, dim=-1)
                
                # Save combined audio
                output_path_obj = Path(output_path)
                output_path_obj.parent.mkdir(parents=True, exist_ok=True)
                ta.save(str(output_path_obj), combined_wav, self.model.sr)
                print(f"✓ Saved combined audio to: {output_path}")
                
                if save_config:
                    config = {
                        "text": text,
                        "voice": voice_name,
                        "exaggeration": exaggeration,
                        "cfg_weight": cfg_weight,
                        "timestamp": datetime.now().isoformat(),
                        "device": self.device,
                        "chunks": len(chunks)
                    }
                    with open(output_path_obj.with_suffix('.json'), 'w') as f:
                        json.dump(config, f, indent=2)
                
                return str(output_path_obj)
                
            finally:
                # Clean up temp chunks
                import shutil
                if temp_dir.exists():
                    shutil.rmtree(temp_dir)
        
        else:
            # Original single-chunk generation for short text
            print(f"🎤 Generating: '{text[:30]}...' with voice '{voice_name}'")
            
            audio_prompt_path = None
            if voice_name:
                audio_prompt_path = self.voices_dir / voice_name
                if not audio_prompt_path.exists():
                    raise FileNotFoundError(f"Voice file not found: {audio_prompt_path}")
                audio_prompt_path = str(audio_prompt_path)

            # Clear GPU cache before generation if using CUDA
            if self.device == "cuda" and torch.cuda.is_available():
                torch.cuda.empty_cache()
                free_mem_gb = torch.cuda.mem_get_info()[0] / 1024**3
                print(f"🧹 Cleared GPU cache (Free memory: {free_mem_gb:.2f} GB)")

            try:
                wav = self.model.generate(
                    text=text,
                    audio_prompt_path=audio_prompt_path,
                    exaggeration=exaggeration,
                    cfg_weight=cfg_weight
                )
                
                output_path_obj = Path(output_path)
                output_path_obj.parent.mkdir(parents=True, exist_ok=True)
                
                ta.save(str(output_path_obj), wav, self.model.sr)
                print(f"✓ Saved to: {output_path}")
                
                # Clear GPU cache after generation
                if self.device == "cuda" and torch.cuda.is_available():
                    torch.cuda.empty_cache()
                
                if save_config:
                    config = {
                        "text": text,
                        "voice": voice_name,
                        "exaggeration": exaggeration,
                        "cfg_weight": cfg_weight,
                        "timestamp": datetime.now().isoformat(),
                        "device": self.device
                    }
                    with open(output_path_obj.with_suffix('.json'), 'w') as f:
                        json.dump(config, f, indent=2)
                        
                return str(output_path_obj)
                
            except RuntimeError as e:
                # Check if it's a CUDA out of memory error
                if "CUDA out of memory" in str(e) or "out of memory" in str(e).lower():
                    # Clear GPU cache
                    if torch.cuda.is_available():
                        torch.cuda.empty_cache()
                    
                    error_msg = (
                        f"GPU out of memory. Please switch to CPU in Settings or close other GPU applications. "
                        f"Original error: {str(e)}"
                    )
                    print(f"✗ {error_msg}")
                    raise RuntimeError(error_msg) from e
                else:
                    # Re-raise if it's not a memory error
                    print(f"✗ Error generating audio: {e}")
                    raise
            except Exception as e:
                print(f"✗ Error generating audio: {e}")
                raise

    def generate_story(self, segments: List[Dict], output_dir: str = "story_output") -> List[str]:
        """
        Generate a sequence of audio segments.
        
        Args:
            segments: List of dicts containing 'text', 'voice', etc.
            output_dir: Directory to save segments.
            
        Returns:
            List of generated file paths.
        """
        output_dir_path = Path(output_dir)
        output_dir_path.mkdir(parents=True, exist_ok=True)
        
        generated_files = []
        
        for i, segment in enumerate(segments, 1):
            text = segment.get("text")
            voice = segment.get("voice")
            exaggeration = segment.get("exaggeration", 0.5)
            cfg_weight = segment.get("cfg_weight", 0.5)
            
            output_filename = f"segment_{i:03d}.wav"
            output_path = output_dir_path / output_filename
            
            try:
                file_path = self.generate_audio(
                    text=text,
                    voice_name=voice,
                    output_path=str(output_path),
                    exaggeration=exaggeration,
                    cfg_weight=cfg_weight
                )
                generated_files.append(file_path)
            except Exception as e:
                print(f"Skipping segment {i} due to error: {e}")
                
        return generated_files

PRESETS = {
    "Narrator Calm": {"exaggeration": 0.3, "cfg_weight": 0.5},
    "Narrator Standard": {"exaggeration": 0.5, "cfg_weight": 0.5},
    "Action Intense": {"exaggeration": 0.8, "cfg_weight": 0.3},
    "Whisper Mysterious": {"exaggeration": 0.4, "cfg_weight": 0.6},
    "Character Excited": {"exaggeration": 0.7, "cfg_weight": 0.4},
    "Dramatic Slow": {"exaggeration": 0.7, "cfg_weight": 0.3},
}
