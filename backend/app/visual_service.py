import os
from typing import List, Dict, Optional
import google.generativeai as genai
import httpx
from dotenv import load_dotenv
import json

load_dotenv()

class VisualService:
    """
    Service for analyzing captions and suggesting relevant GIFs/visuals.
    Uses Gemini AI for keyword extraction and Giphy API for GIF search.
    """
    
    def __init__(self):
        """Initialize the Visual service with API keys from environment."""
        # Get Gemini API keys
        self.gemini_api_keys = self._get_gemini_api_keys()
        if not self.gemini_api_keys:
            raise ValueError("No Gemini API keys found in environment variables")
        
        self.current_key_index = 0
        self.model_name = 'gemini-2.5-flash'
        
        # Get Giphy API key
        self.giphy_api_key = os.getenv("GIPHY_API_KEY")
        if not self.giphy_api_key:
            raise ValueError("GIPHY_API_KEY not found in environment variables")
        
        # Cache for GIF search results
        self.search_cache: Dict[str, List[Dict]] = {}
        
        print(f"✓ VisualService initialized with {len(self.gemini_api_keys)} Gemini key(s) and Giphy API")
    
    def _get_gemini_api_keys(self) -> List[str]:
        """Get all available Gemini API keys from environment variables."""
        keys = []
        i = 1
        while True:
            key = os.getenv(f'GEMINI_API_KEY_{i}')
            if not key:
                break
            if key.strip():
                keys.append(key.strip())
            i += 1
        return keys
    
    async def extract_keywords_batch(self, texts: List[str], max_keywords: int = 5) -> List[List[str]]:
        """
        Extract relevant keywords from multiple caption texts using a single Gemini AI call.
        This is much more efficient than calling extract_keywords multiple times.
        
        Args:
            texts: List of caption texts to analyze
            max_keywords: Maximum number of keywords to extract per text
            
        Returns:
            List of keyword lists, one for each input text
        """
        last_error = None
        
        # Try each API key in rotation
        for attempt in range(len(self.gemini_api_keys)):
            try:
                key_index = (self.current_key_index + attempt) % len(self.gemini_api_keys)
                api_key = self.gemini_api_keys[key_index]
                
                # Configure API with this key
                genai.configure(api_key=api_key)
                model = genai.GenerativeModel(self.model_name)
                
                # Create batch prompt for keyword extraction
                texts_formatted = "\n".join([f'{i+1}. "{text}"' for i, text in enumerate(texts)])
                
                prompt = f"""Extract {max_keywords} highly visual, concrete keywords from each of these {len(texts)} texts that would be perfect for finding relevant GIFs or animated images. Focus on:
- Actions (verbs like "dancing", "running", "celebrating")
- Objects (nouns like "moon", "earth", "cat", "dog")
- Emotions (like "happy", "sad", "excited")
- Visual concepts that translate well to GIFs

Texts:
{texts_formatted}

Return ONLY a JSON array of arrays, where each inner array contains keywords for the corresponding text. Example format:
[
  ["moon", "earth", "space"],
  ["cat", "jumping", "playful"],
  ["sunset", "ocean", "peaceful"]
]"""
                
                # Generate response
                response = model.generate_content(
                    prompt,
                    generation_config={
                        "temperature": 0.3,  # Lower temperature for more focused results
                        "top_p": 0.8,
                        "top_k": 40,
                    }
                )
                
                if response and response.text:
                    # Parse JSON response
                    keywords_text = response.text.strip()
                    # Remove markdown code blocks if present
                    if keywords_text.startswith("```"):
                        keywords_text = keywords_text.split("```")[1]
                        if keywords_text.startswith("json"):
                            keywords_text = keywords_text[4:]
                        keywords_text = keywords_text.strip()
                    
                    all_keywords = json.loads(keywords_text)
                    
                    # Ensure we have the right number of results
                    if len(all_keywords) != len(texts):
                        print(f"⚠️ Warning: Expected {len(texts)} keyword sets, got {len(all_keywords)}")
                        # Pad with empty lists if needed
                        while len(all_keywords) < len(texts):
                            all_keywords.append([])
                    
                    # Trim each keyword list to max_keywords
                    all_keywords = [kw[:max_keywords] for kw in all_keywords]
                    
                    # Update current key index for next request
                    self.current_key_index = key_index
                    print(f"✓ Extracted keywords for {len(texts)} captions using API key #{key_index + 1} in ONE call")
                    return all_keywords
                
            except Exception as e:
                error_msg = str(e)
                last_error = e
                
                print(f"✗ Gemini API key #{key_index + 1} error: {error_msg[:200]}")
                
                # Check if it's a rate limit error
                error_lower = error_msg.lower()
                is_rate_limit = (
                    'resource has been exhausted' in error_lower or
                    'quota exceeded' in error_lower or
                    '429' in error_msg or
                    'rate limit' in error_lower or
                    'too many requests' in error_lower
                )
                
                if is_rate_limit and attempt < len(self.gemini_api_keys) - 1:
                    print(f"  → Rate limit detected, trying next key...")
                    continue
                elif not is_rate_limit:
                    # If it's not a rate limit error, don't try other keys
                    raise Exception(f"Gemini API error: {error_msg}")
        
        # All keys failed
        raise Exception(f"All {len(self.gemini_api_keys)} API keys exhausted. Last error: {str(last_error)}")
    
    async def extract_keywords(self, text: str, max_keywords: int = 5) -> List[str]:
        """
        Extract relevant keywords from caption text using Gemini AI.
        
        Args:
            text: Caption text to analyze
            max_keywords: Maximum number of keywords to extract
            
        Returns:
            List of extracted keywords
        """
        last_error = None
        
        # Try each API key in rotation
        for attempt in range(len(self.gemini_api_keys)):
            try:
                key_index = (self.current_key_index + attempt) % len(self.gemini_api_keys)
                api_key = self.gemini_api_keys[key_index]
                
                # Configure API with this key
                genai.configure(api_key=api_key)
                model = genai.GenerativeModel(self.model_name)
                
                # Create prompt for keyword extraction
                prompt = f"""Extract {max_keywords} highly visual, concrete keywords from this text that would be perfect for finding relevant GIFs or animated images. Focus on:
- Actions (verbs like "dancing", "running", "celebrating")
- Objects (nouns like "moon", "earth", "cat", "dog")
- Emotions (like "happy", "sad", "excited")
- Visual concepts that translate well to GIFs

Text: "{text}"

Return ONLY a JSON array of keywords, nothing else. Example: ["moon", "earth", "space", "astronomy", "night"]"""
                
                # Generate response
                response = model.generate_content(
                    prompt,
                    generation_config={
                        "temperature": 0.3,  # Lower temperature for more focused results
                        "top_p": 0.8,
                        "top_k": 40,
                    }
                )
                
                if response and response.text:
                    # Parse JSON response
                    keywords_text = response.text.strip()
                    # Remove markdown code blocks if present
                    if keywords_text.startswith("```"):
                        keywords_text = keywords_text.split("```")[1]
                        if keywords_text.startswith("json"):
                            keywords_text = keywords_text[4:]
                        keywords_text = keywords_text.strip()
                    
                    keywords = json.loads(keywords_text)
                    
                    # Update current key index for next request
                    self.current_key_index = key_index
                    print(f"✓ Extracted keywords using API key #{key_index + 1}: {keywords}")
                    return keywords[:max_keywords]
                
            except Exception as e:
                error_msg = str(e)
                last_error = e
                
                print(f"✗ Gemini API key #{key_index + 1} error: {error_msg[:200]}")
                
                # Check if it's a rate limit error
                error_lower = error_msg.lower()
                is_rate_limit = (
                    'resource has been exhausted' in error_lower or
                    'quota exceeded' in error_lower or
                    '429' in error_msg or
                    'rate limit' in error_lower or
                    'too many requests' in error_lower
                )
                
                if is_rate_limit and attempt < len(self.gemini_api_keys) - 1:
                    print(f"  → Rate limit detected, trying next key...")
                    continue
                elif not is_rate_limit:
                    # If it's not a rate limit error, don't try other keys
                    raise Exception(f"Gemini API error: {error_msg}")
        
        # All keys failed
        raise Exception(f"All {len(self.gemini_api_keys)} API keys exhausted. Last error: {str(last_error)}")
    
    async def search_gifs(
        self, 
        keywords: List[str], 
        limit: int = 5,
        rating: str = "g",
        visual_type: str = "sticker"  # "gif" or "sticker"
    ) -> List[Dict]:
        """
        Search for GIFs or stickers using Giphy API based on keywords.
        
        Args:
            keywords: List of keywords to search for
            limit: Number of results to return per keyword
            rating: Content rating (g, pg, pg-13, r)
            visual_type: Type of visual to search for ("gif" or "sticker")
            
        Returns:
            List of GIF/sticker metadata dictionaries
        """
        if not keywords:
            return []
        
        # Use the first keyword only for better results
        # Combining multiple keywords often returns 0 results
        query = keywords[0]
        
        # Create cache key
        cache_key = f"{visual_type}-{query}_{limit}_{rating}"
        
        # Check cache first
        if cache_key in self.search_cache:
            print(f"✓ Using cached {visual_type} results for: {query}")
            return self.search_cache[cache_key]
        
        try:
            # Use appropriate Giphy endpoint based on visual type
            if visual_type == "sticker":
                giphy_url = "https://api.giphy.com/v1/stickers/search"
            else:
                giphy_url = "https://api.giphy.com/v1/gifs/search"
            
            params = {
                "api_key": self.giphy_api_key,
                "q": query,
                "limit": limit,
                "rating": rating,
                "lang": "en"
            }
            
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(giphy_url, params=params)
                response.raise_for_status()
                data = response.json()
            
            # Extract relevant GIF/sticker information
            results = []
            for item in data.get("data", []):
                results.append({
                    "id": item.get("id"),
                    "title": item.get("title"),
                    "url": item.get("images", {}).get("original", {}).get("url"),
                    "preview_url": item.get("images", {}).get("fixed_height", {}).get("url"),
                    "width": item.get("images", {}).get("original", {}).get("width"),
                    "height": item.get("images", {}).get("original", {}).get("height"),
                    "username": item.get("username", "Unknown"),
                    "rating": item.get("rating", "").upper()
                })
            
            # Cache results
            self.search_cache[cache_key] = results
            
            print(f"✓ Found {len(results)} {visual_type}s for keyword: '{query}' (from {keywords})")
            return results
            
        except httpx.HTTPError as e:
            raise Exception(f"Giphy API request failed: {str(e)}")
        except Exception as e:
            raise Exception(f"{visual_type.capitalize()} search failed: {str(e)}")

    
    async def analyze_caption_segment(
        self,
        caption_text: str,
        start_time: float,
        end_time: float,
        max_keywords: int = 3,
        gifs_per_segment: int = 3
    ) -> Dict:
        """
        Analyze a single caption segment and suggest GIFs.
        
        Args:
            caption_text: Text of the caption
            start_time: Start time in seconds
            end_time: End time in seconds
            max_keywords: Maximum keywords to extract
            gifs_per_segment: Number of GIF suggestions
            
        Returns:
            Dictionary with keywords and GIF suggestions
        """
        # Extract keywords
        keywords = await self.extract_keywords(caption_text, max_keywords)
        
        # Search for GIFs
        gifs = await self.search_gifs(keywords, limit=gifs_per_segment)
        
        return {
            "text": caption_text,
            "start_time": start_time,
            "end_time": end_time,
            "keywords": keywords,
            "suggested_gifs": gifs
        }
    
    async def analyze_captions(
        self,
        captions: List[Dict],
        max_keywords: int = 3,
        gifs_per_segment: int = 3,
        visual_type: str = "sticker"  # "gif" or "sticker"
    ) -> List[Dict]:
        """
        Analyze all caption segments and suggest GIFs/stickers for each.
        Uses batch keyword extraction for efficiency (1 API call instead of N calls).
        
        Args:
            captions: List of caption dictionaries with 'text', 'startTime', 'endTime'
            max_keywords: Maximum keywords per caption
            gifs_per_segment: Number of visual suggestions per caption
            visual_type: Type of visual to search for ("gif" or "sticker")
            
        Returns:
            List of analyzed segments with visual suggestions
        """
        if not captions:
            return []
        
        analyzed_segments = []
        
        try:
            # Extract all keywords in ONE batch API call
            caption_texts = [cap.get("text", "") for cap in captions]
            all_keywords = await self.extract_keywords_batch(caption_texts, max_keywords)
            
            # Now search GIFs/stickers for each caption's keywords
            for i, caption in enumerate(captions):
                try:
                    keywords = all_keywords[i] if i < len(all_keywords) else []
                    
                    # Search for GIFs/stickers using the extracted keywords
                    visuals = await self.search_gifs(
                        keywords, 
                        limit=gifs_per_segment,
                        visual_type=visual_type
                    ) if keywords else []
                    
                    analyzed_segments.append({
                        "text": caption.get("text", ""),
                        "start_time": caption.get("startTime", 0),
                        "end_time": caption.get("endTime", 0),
                        "keywords": keywords,
                        "suggested_gifs": visuals
                    })
                except Exception as e:
                    print(f"✗ Error searching {visual_type}s for caption '{caption.get('text', '')}': {e}")
                    # Add result with keywords but no visuals
                    analyzed_segments.append({
                        "text": caption.get("text", ""),
                        "start_time": caption.get("startTime", 0),
                        "end_time": caption.get("endTime", 0),
                        "keywords": all_keywords[i] if i < len(all_keywords) else [],
                        "suggested_gifs": [],
                        "error": str(e)
                    })
                    
        except Exception as e:
            print(f"✗ Error in batch keyword extraction: {e}")
            # Fallback: return empty results for all captions
            for caption in captions:
                analyzed_segments.append({
                    "text": caption.get("text", ""),
                    "start_time": caption.get("startTime", 0),
                    "end_time": caption.get("endTime", 0),
                    "keywords": [],
                    "suggested_gifs": [],
                    "error": str(e)
                })
        
        return analyzed_segments

# Create service instance
visual_service: Optional[VisualService] = None

def initialize_visual_service():
    """Initialize the global Visual service."""
    global visual_service
    try:
        visual_service = VisualService()
        return visual_service
    except Exception as e:
        print(f"⚠️ Warning: Visual service failed to initialize: {e}")
        print(f"   Visual analysis features will not be available.")
        return None

def get_visual_service() -> VisualService:
    """Get the global Visual service instance."""
    if visual_service is None:
        raise RuntimeError("Visual service not initialized")
    return visual_service
