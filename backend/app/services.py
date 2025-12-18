import os
from dotenv import load_dotenv
import google.generativeai as genai
import praw
from datetime import datetime
from typing import List
from .schemas import ChatMessage, RedditPost, RedditComment

# Load environment variables
load_dotenv()

# Get API keys
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
# Note: Gemini API is configured per-request in GeminiService to support multiple keys

# Configure Reddit API
REDDIT_CLIENT_ID = os.getenv("REDDIT_CLIENT_ID")
REDDIT_CLIENT_SECRET = os.getenv("REDDIT_CLIENT_SECRET")
REDDIT_USER_AGENT = os.getenv("REDDIT_USER_AGENT", "ChatterBox/1.0")

class GeminiService:
    def __init__(self):
        """Initialize the Gemini service with API keys from environment."""
        # Get API keys using numbered format
        self.api_keys = self._get_api_keys()
        if not self.api_keys:
            raise ValueError("No Gemini API keys found in environment variables")
        
        self.current_key_index = 0
        # Use gemini-2.5-flash - the correct model
        self.model_name = 'gemini-2.5-flash'
        
        print(f"Initialized GeminiService with {len(self.api_keys)} API key(s) using model: {self.model_name}")
    
    def _get_api_keys(self) -> List[str]:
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
    
    async def generate_response(self, messages: List[ChatMessage]) -> str:
        """Generate a response using Gemini AI with automatic fallback"""
        last_error = None
        
        # Try each API key in rotation
        for attempt in range(len(self.api_keys)):
            try:
                key_index = (self.current_key_index + attempt) % len(self.api_keys)
                api_key = self.api_keys[key_index]
                
                # Configure API with this key
                genai.configure(api_key=api_key)
                model = genai.GenerativeModel(self.model_name)
                
                # Configure generation parameters
                generation_config = {
                    "temperature": 0.7,
                    "top_p": 0.8,
                    "top_k": 40,
                }
                
                # Configure safety settings
                safety_settings = [
                    {
                        "category": "HARM_CATEGORY_HARASSMENT",
                        "threshold": "BLOCK_ONLY_HIGH"
                    },
                    {
                        "category": "HARM_CATEGORY_HATE_SPEECH",
                        "threshold": "BLOCK_ONLY_HIGH"
                    },
                    {
                        "category": "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                        "threshold": "BLOCK_ONLY_HIGH"
                    },
                    {
                        "category": "HARM_CATEGORY_DANGEROUS_CONTENT",
                        "threshold": "BLOCK_ONLY_HIGH"
                    }
                ]
                
                # Convert messages to Gemini format
                chat_history = []
                for msg in messages[:-1]:  # All except the last message
                    chat_history.append({
                        "role": "user" if msg.role == "user" else "model",
                        "parts": [msg.content]
                    })
                
                # Start chat with history
                chat = model.start_chat(history=chat_history)
                
                # Send the latest message
                response = chat.send_message(
                    messages[-1].content,
                    generation_config=generation_config,
                    safety_settings=safety_settings
                )
                
                if response and response.text:
                    # Success! Update current key index for next request
                    self.current_key_index = key_index
                    print(f"✓ Successfully used API key #{key_index + 1}")
                    return response.text.strip()
                
            except Exception as e:
                error_msg = str(e)
                last_error = e
                
                print(f"✗ API key #{key_index + 1} error: {error_msg[:200]}")
                
                # Check if it's a rate limit error
                error_lower = error_msg.lower()
                is_rate_limit = (
                    'resource has been exhausted' in error_lower or
                    'quota exceeded' in error_lower or
                    '429' in error_msg or
                    'rate limit' in error_lower or
                    'too many requests' in error_lower
                )
                
                if is_rate_limit and attempt < len(self.api_keys) - 1:
                    print(f"  → Rate limit detected, trying next key...")
                    continue
                elif not is_rate_limit:
                    # If it's not a rate limit error, don't try other keys
                    raise Exception(f"Gemini API error: {error_msg}")
        
        # All keys failed
        raise Exception(f"All {len(self.api_keys)} API keys exhausted. Last error: {str(last_error)}")

class RedditService:
    def __init__(self):
        if not all([REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET]):
            self.reddit = None
        else:
            self.reddit = praw.Reddit(
                client_id=REDDIT_CLIENT_ID,
                client_secret=REDDIT_CLIENT_SECRET,
                user_agent=REDDIT_USER_AGENT
            )
    
    async def fetch_posts(
        self, 
        subreddit: str, 
        time_filter: str = "week",
        sort_by: str = "hot",
        post_count: int = 10
    ) -> List[RedditPost]:
        """Fetch posts from a subreddit"""
        if not self.reddit:
            raise Exception("Reddit API not configured. Please set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in .env")
        
        try:
            subreddit_obj = self.reddit.subreddit(subreddit)
            
            # Get posts based on sort method
            if sort_by == "hot":
                posts = subreddit_obj.hot(limit=post_count)
            elif sort_by == "top":
                posts = subreddit_obj.top(time_filter=time_filter, limit=post_count)
            elif sort_by == "new":
                posts = subreddit_obj.new(limit=post_count)
            elif sort_by == "rising":
                posts = subreddit_obj.rising(limit=post_count)
            else:
                posts = subreddit_obj.hot(limit=post_count)
            
            # Convert to RedditPost objects
            result = []
            for post in posts:
                # Calculate time ago
                created_time = datetime.fromtimestamp(post.created_utc)
                time_diff = datetime.now() - created_time
                
                if time_diff.days > 0:
                    time_ago = f"{time_diff.days} day{'s' if time_diff.days > 1 else ''} ago"
                elif time_diff.seconds >= 3600:
                    hours = time_diff.seconds // 3600
                    time_ago = f"{hours} hour{'s' if hours > 1 else ''} ago"
                else:
                    minutes = time_diff.seconds // 60
                    time_ago = f"{minutes} minute{'s' if minutes > 1 else ''} ago"
                
                result.append(RedditPost(
                    id=post.id,
                    title=post.title,
                    author=str(post.author),
                    upvotes=post.score,
                    comments=post.num_comments,
                    timestamp=time_ago,
                    url=post.url,
                    selftext=post.selftext if post.selftext else None
                ))
            
            return result
        except Exception as e:
            raise Exception(f"Reddit API error: {str(e)}")

    async def search_posts(
        self,
        query: str,
        time_filter: str = "week",
        sort_by: str = "relevance",
        post_count: int = 10
    ) -> List[RedditPost]:
        """Search for posts across all of Reddit using a query string"""
        if not self.reddit:
            raise Exception("Reddit API not configured. Please set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in .env")
        
        try:
            # Search across all of Reddit
            all_subreddit = self.reddit.subreddit('all')
            
            # Get posts based on sort method
            # Note: Reddit search supports 'relevance', 'hot', 'top', 'new', 'comments'
            posts = all_subreddit.search(
                query=query,
                sort=sort_by,
                time_filter=time_filter,
                limit=post_count
            )
            
            # Convert to RedditPost objects
            result = []
            for post in posts:
                # Calculate time ago
                created_time = datetime.fromtimestamp(post.created_utc)
                time_diff = datetime.now() - created_time
                
                if time_diff.days > 0:
                    time_ago = f"{time_diff.days} day{'s' if time_diff.days > 1 else ''} ago"
                elif time_diff.seconds >= 3600:
                    hours = time_diff.seconds // 3600
                    time_ago = f"{hours} hour{'s' if hours > 1 else ''} ago"
                else:
                    minutes = time_diff.seconds // 60
                    time_ago = f"{minutes} minute{'s' if minutes > 1 else ''} ago"
                
                result.append(RedditPost(
                    id=post.id,
                    title=post.title,
                    author=str(post.author),
                    upvotes=post.score,
                    comments=post.num_comments,
                    timestamp=time_ago,
                    url=post.url,
                    selftext=post.selftext if post.selftext else None
                ))
            
            return result
        except Exception as e:
            raise Exception(f"Reddit API error: {str(e)}")

    async def fetch_post_comments(self, post_id: str, limit: int = 10) -> List[RedditComment]:
        """Fetch top comments for a specific post"""
        if not self.reddit:
            raise Exception("Reddit API not configured")
            
        try:
            submission = self.reddit.submission(id=post_id)
            
            # Ensure comments are loaded and sorted by top
            submission.comment_sort = 'top'
            submission.comments.replace_more(limit=0) # Remove "load more comments" objects
            
            comments = []
            for comment in submission.comments[:limit]:
                # Calculate time ago
                created_time = datetime.fromtimestamp(comment.created_utc)
                time_diff = datetime.now() - created_time
                
                if time_diff.days > 0:
                    time_ago = f"{time_diff.days} day{'s' if time_diff.days > 1 else ''} ago"
                elif time_diff.seconds >= 3600:
                    hours = time_diff.seconds // 3600
                    time_ago = f"{hours} hour{'s' if hours > 1 else ''} ago"
                else:
                    minutes = time_diff.seconds // 60
                    time_ago = f"{minutes} minute{'s' if minutes > 1 else ''} ago"
                
                comments.append(RedditComment(
                    id=comment.id,
                    author=str(comment.author) if comment.author else "[deleted]",
                    body=comment.body,
                    score=comment.score,
                    created_utc=comment.created_utc,
                    timestamp=time_ago
                ))
                
            return comments
        except Exception as e:
            raise Exception(f"Error fetching comments: {str(e)}")

# Create service instances
gemini_service = GeminiService()
reddit_service = RedditService()
