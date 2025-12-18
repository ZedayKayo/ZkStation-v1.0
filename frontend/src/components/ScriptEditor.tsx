import { useState, useEffect } from 'react';
import { Sparkles, Search, Send, Filter, TrendingUp, Clock, Hash, Users, X, MessageSquare, ExternalLink, Mic } from 'lucide-react';
import { useEditor } from '../contexts/EditorContext';
import SaveButton from './SaveButton';
import './styles/ScriptEditor.css';

type ScriptMode = 'ai-generation' | 'reddit-fetching';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface RedditComment {
    id: string;
    author: string;
    body: string;
    score: number;
    timestamp: string;
}

interface RedditPost {
    id: string;
    title: string;
    author: string;
    upvotes: number;
    comments: number;
    timestamp: string;
    url: string;
    selftext?: string;
}

export default function ScriptEditor() {
    const [mode, setMode] = useState<ScriptMode>('reddit-fetching');
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Reddit fetching state
    const [subreddit, setSubreddit] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchMode, setSearchMode] = useState<'subreddit' | 'search'>('subreddit');
    const [timeFilter, setTimeFilter] = useState('week');
    const [postCount, setPostCount] = useState(10);
    const [sortBy, setSortBy] = useState('hot');
    const [redditPosts, setRedditPosts] = useState<RedditPost[]>([]);

    // Filter state
    const [minWordCount, setMinWordCount] = useState(0);
    const [minCharCount, setMinCharCount] = useState(0);

    // Preview Modal state
    const [selectedPost, setSelectedPost] = useState<RedditPost | null>(null);
    const [postComments, setPostComments] = useState<RedditComment[]>([]);
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<string>('');

    // Get editor context for sending to voice generator
    const { setPendingScript, switchToTab } = useEditor();

    // Handle sending script to voice generator
    const handleSendToVoice = () => {
        // Find the last assistant message
        const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
        if (!lastAssistantMessage) return;

        let scriptContent = lastAssistantMessage.content;

        // Cleanup formatting if it's wrapped in code blocks
        if (scriptContent.includes('```json')) {
            scriptContent = scriptContent.replace(/```json\n|\n```/g, '');
        } else if (scriptContent.includes('```')) {
            scriptContent = scriptContent.replace(/```\n|\n```/g, '');
        }

        // Set the pending script and switch to voice tab
        setPendingScript(scriptContent);
        switchToTab('voice');
    };

    // Load state from localStorage on mount
    useEffect(() => {
        const savedState = localStorage.getItem('scriptEditorState');
        if (savedState) {
            try {
                const parsed = JSON.parse(savedState);
                if (parsed.mode) setMode(parsed.mode);
                if (parsed.messages) setMessages(parsed.messages);
                if (parsed.subreddit) setSubreddit(parsed.subreddit);
                if (parsed.searchQuery) setSearchQuery(parsed.searchQuery);
                if (parsed.searchMode) setSearchMode(parsed.searchMode);
                if (parsed.timeFilter) setTimeFilter(parsed.timeFilter);
                if (parsed.postCount) setPostCount(parsed.postCount);
                if (parsed.sortBy) setSortBy(parsed.sortBy);
                if (parsed.redditPosts) setRedditPosts(parsed.redditPosts);
                if (parsed.minWordCount) setMinWordCount(parsed.minWordCount);
                if (parsed.minCharCount) setMinCharCount(parsed.minCharCount);
            } catch (e) {
                console.error('Failed to load saved state:', e);
            }
        }
    }, []);

    // Save state to localStorage whenever it changes
    useEffect(() => {
        const stateToSave = {
            mode,
            messages,
            subreddit,
            searchQuery,
            searchMode,
            timeFilter,
            postCount,
            sortBy,
            redditPosts,
            minWordCount,
            minCharCount
        };
        localStorage.setItem('scriptEditorState', JSON.stringify(stateToSave));
    }, [mode, messages, subreddit, searchQuery, searchMode, timeFilter, postCount, sortBy, redditPosts, minWordCount, minCharCount]);

    const handleSaveScript = async (location: 'assets' | 'remotion' | 'both') => {
        // Find the last assistant message
        const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
        if (!lastAssistantMessage) {
            setSaveMessage('❌ No script to save');
            setTimeout(() => setSaveMessage(''), 3000);
            return;
        }

        let scriptContent = lastAssistantMessage.content;

        // Cleanup formatting if it's wrapped in code blocks
        if (scriptContent.includes('```json')) {
            scriptContent = scriptContent.replace(/```json\n|\n```/g, '');
        } else if (scriptContent.includes('```')) {
            scriptContent = scriptContent.replace(/```\n|\n```/g, '');
        }

        setIsSaving(true);
        setSaveMessage('');

        try {
            // Validate JSON
            let scriptJson;
            try {
                scriptJson = JSON.parse(scriptContent);
            } catch (e) {
                // If not valid JSON, save as plain text structure
                scriptJson = { content: scriptContent };
            }

            const response = await fetch('http://localhost:8000/assets/save-script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    script: scriptJson,
                    location
                })
            });

            if (!response.ok) throw new Error('Failed to save');

            setSaveMessage(`✅ Saved to ${location}!`);
            setTimeout(() => setSaveMessage(''), 3000);
        } catch (error) {
            console.error('Save error:', error);
            setSaveMessage('❌ Save failed');
            setTimeout(() => setSaveMessage(''), 3000);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isLoading) return;

        const newMessages = [...messages, { role: 'user' as const, content: inputMessage }];
        setMessages(newMessages);
        setInputMessage('');
        setIsLoading(true);

        try {
            const response = await fetch('http://localhost:8000/chat/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messages: newMessages }),
            });

            if (!response.ok) {
                throw new Error('Failed to generate response');
            }

            const data = await response.json();
            setMessages([...newMessages, { role: 'assistant' as const, content: data.message }]);
        } catch (error) {
            console.error('Error generating response:', error);
            setMessages([...newMessages, {
                role: 'assistant' as const,
                content: 'Sorry, I encountered an error. Please make sure the Gemini API key is configured in the backend .env file.'
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRedditFetch = async () => {
        // Validate input based on mode
        if (searchMode === 'subreddit' && !subreddit.trim()) {
            alert('Please enter a subreddit name');
            return;
        }
        if (searchMode === 'search' && !searchQuery.trim()) {
            alert('Please enter a search query');
            return;
        }

        try {
            const requestBody: any = {
                time_filter: timeFilter,
                sort_by: sortBy,
                post_count: postCount,
            };

            // Add either subreddit or search_query based on mode
            if (searchMode === 'subreddit') {
                requestBody.subreddit = subreddit;
            } else {
                requestBody.search_query = searchQuery;
            }

            const response = await fetch('http://localhost:8000/reddit/fetch', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });

            if (!response.ok) {
                throw new Error('Failed to fetch Reddit posts');
            }

            const data = await response.json();
            setRedditPosts(data.posts);
        } catch (error) {
            console.error('Error fetching Reddit posts:', error);
            alert('Failed to fetch posts. Please make sure Reddit API credentials are configured in the backend .env file.');
        }
    };

    const generateScriptFromPost = async (post: RedditPost, existingComments?: RedditComment[]) => {
        setIsLoading(true);
        setMode('ai-generation');
        setShowPreviewModal(false); // Close modal if open

        try {
            let comments = existingComments;

            // If comments weren't passed, fetch them
            if (!comments) {
                const response = await fetch(`http://localhost:8000/reddit/comments/${post.id}`);
                if (response.ok) {
                    const data = await response.json();
                    comments = data.comments;
                } else {
                    comments = [];
                }
            }

            // Construct the JSON input
            const inputData = {
                post: {
                    title: post.title,
                    author: post.author,
                    content: post.selftext || '[No content]'
                },
                comments: comments?.map(c => ({
                    author: c.author,
                    score: c.score,
                    body: c.body
                })) || []
            };

            // Construct the prompt
            const prompt = `You are an expert YouTube script writer specializing in high-retention content. I'm providing you with a Reddit post and its top comments as source material.

**Source Material (JSON):**
\`\`\`json
${JSON.stringify(inputData, null, 2)}
\`\`\`

**Critical Rules for YouTube Scripts:**
1. **Capture attention immediately** - First 3-5 seconds must create curiosity, tension, or a question
2. **Deliver the topic early** - State what the video is about within 10-15 seconds
3. **Keep pacing tight** - Every 20-30 seconds, introduce something new to avoid drop-off
4. **Add micro-hooks** - End sections with small cliffhangers ("but here's the strange part...")
5. **Maintain clear structure** - Intro → content → outro
6. **Speak to one viewer** - Use "you," not "you guys"
7. **Keep language simple** - Short sentences, easy to follow
8. **Avoid repetition** - Say each idea once, clearly
9. **Include emotional elements** - Curiosity, surprise, humor, or tension
10. **End with a payoff** - Viewer must feel they learned or discovered something

**Your Task:**
Synthesize the Reddit post and comments into an ORIGINAL, engaging YouTube script. Write in your own words as if you're a YouTuber narrating to your audience. Use comments as inspiration, not direct quotes (unless exceptionally impactful).

**Output Format (ONLY valid JSON):**
\`\`\`json
{
  "intro": "A powerful 2-3 sentence hook that immediately grabs attention and clearly states what this video is about. Must create curiosity or tension in the first sentence.",
  "content": "The main narration - tell the story or explain the topic with tight pacing. Break information into digestible chunks. Add micro-hooks between sections. Keep it conversational and direct. Speak to 'you' not 'you guys'. Include emotional elements (surprise, curiosity, humor). This should be 3-5 paragraphs that flow naturally.",
  "outro": "A satisfying conclusion that delivers the payoff - what did we learn? End with ONE random call-to-action: either 'subscribe for more content like this', 'drop a comment with your thoughts', or 'hit that like button if you found this interesting'. Pick ONE randomly."
}
\`\`\`

**Important:**
- Do NOT use the old format with scenes array
- Do NOT copy-paste from the Reddit post
- DO write original, engaging narration
- DO keep sentences short and punchy
- DO include micro-hooks throughout the content
- DO make the intro immediately compelling

Return ONLY the JSON object, no other text.`;

            // Add user message to chat
            const newMessages = [...messages, { role: 'user' as const, content: prompt }];
            setMessages(newMessages);

            // Call AI API
            const response = await fetch('http://localhost:8000/chat/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messages: newMessages }),
            });

            if (!response.ok) {
                throw new Error('Failed to generate response');
            }

            const data = await response.json();

            // Try to parse the response as JSON to ensure it's valid, but display as code block
            let formattedResponse = data.message;
            try {
                // If the response is a JSON string, format it nicely
                const jsonResponse = JSON.parse(data.message);
                formattedResponse = "```json\n" + JSON.stringify(jsonResponse, null, 2) + "\n```";
            } catch (e) {
                // If not valid JSON, just show as is (or wrap in code block if it looks like code)
                if (!formattedResponse.startsWith('```')) {
                    formattedResponse = "```json\n" + formattedResponse + "\n```";
                }
            }

            setMessages([...newMessages, { role: 'assistant' as const, content: formattedResponse }]);
        } catch (error) {
            console.error('Error generating script:', error);
            setMessages(prev => [...prev, {
                role: 'assistant' as const,
                content: 'Sorry, I encountered an error while generating the script from the Reddit post.'
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePreviewPost = async (post: RedditPost) => {
        setSelectedPost(post);
        setShowPreviewModal(true);
        setIsLoadingComments(true);
        setPostComments([]);

        try {
            const response = await fetch(`http://localhost:8000/reddit/comments/${post.id}`);

            if (!response.ok) {
                throw new Error('Failed to fetch comments');
            }

            const data = await response.json();
            setPostComments(data.comments);
        } catch (error) {
            console.error('Error fetching comments:', error);
        } finally {
            setIsLoadingComments(false);
        }
    };

    const closePreviewModal = () => {
        setShowPreviewModal(false);
        setSelectedPost(null);
        setPostComments([]);
    };

    // Filter posts based on word and character count
    const filteredPosts = redditPosts.filter(post => {
        // If no filters are set, show all posts
        if (minWordCount === 0 && minCharCount === 0) {
            return true;
        }

        // If filters are set but post has no selftext, exclude it
        if (!post.selftext) {
            return false;
        }

        const wordCount = post.selftext.trim().split(/\s+/).length;
        const charCount = post.selftext.length;

        return wordCount >= minWordCount && charCount >= minCharCount;
    });

    return (
        <div className="script-editor-container">
            {/* Mode Selector */}
            <div className="mode-selector">
                <button
                    className={`mode-btn ${mode === 'ai-generation' ? 'active' : ''}`}
                    onClick={() => setMode('ai-generation')}
                >
                    <Sparkles size={18} />
                    AI Generation
                </button>
                <button
                    className={`mode-btn ${mode === 'reddit-fetching' ? 'active' : ''}`}
                    onClick={() => setMode('reddit-fetching')}
                >
                    <Search size={18} />
                    Reddit Fetching
                </button>
                {saveMessage && <div className="save-message-header">{saveMessage}</div>}
            </div>

            {/* AI Generation Mode */}
            {mode === 'ai-generation' && (
                <div className="ai-generation-mode">
                    <div className="chat-container">
                        <div className="chat-messages">
                            {messages.length === 0 ? (
                                <div className="empty-state">
                                    <Sparkles size={48} className="empty-icon" />
                                    <h3>AI Script Generator</h3>
                                    <p>Start a conversation to generate your script with AI assistance</p>
                                </div>
                            ) : (
                                <>
                                    {messages.map((msg, idx) => (
                                        <div key={idx} className={`message ${msg.role}`}>
                                            <div className="message-content">
                                                {msg.content}
                                            </div>
                                        </div>
                                    ))}
                                    {isLoading && (
                                        <div className="message assistant">
                                            <div className="message-content typing-indicator">
                                                <span></span>
                                                <span></span>
                                                <span></span>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="chat-input-container">
                            <input
                                type="text"
                                className="chat-input"
                                placeholder="Describe the script you want to create..."
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
                                disabled={isLoading}
                            />
                            <button
                                className="send-btn"
                                onClick={handleSendMessage}
                                disabled={isLoading || !inputMessage.trim()}
                            >
                                <Send size={20} />
                            </button>
                            <SaveButton
                                onSave={handleSaveScript}
                                disabled={messages.length === 0 || isLoading}
                                isSaving={isSaving}
                            />
                            <button
                                className="send-to-voice-btn"
                                onClick={handleSendToVoice}
                                disabled={messages.length === 0 || isLoading}
                                title="Send to Voice Generator"
                            >
                                <Mic size={18} />
                                Voice
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Reddit Fetching Mode */}
            {mode === 'reddit-fetching' && (
                <div className="reddit-fetching-mode">
                    {/* Left Side - Controls */}
                    <div className="reddit-left-panel">
                        <div className="reddit-controls">
                            <h3 className="panel-title">Search Parameters</h3>

                            {/* Search Mode Toggle */}
                            <div className="control-group">
                                <label>Search Mode</label>
                                <div className="mode-toggle-group">
                                    <button
                                        className={`mode-toggle-btn ${searchMode === 'subreddit' ? 'active' : ''}`}
                                        onClick={() => setSearchMode('subreddit')}
                                    >
                                        <Hash size={16} />
                                        Subreddit
                                    </button>
                                    <button
                                        className={`mode-toggle-btn ${searchMode === 'search' ? 'active' : ''}`}
                                        onClick={() => setSearchMode('search')}
                                    >
                                        <Search size={16} />
                                        Search All
                                    </button>
                                </div>
                            </div>

                            {/* Conditional Input - Subreddit or Search Query */}
                            {searchMode === 'subreddit' ? (
                                <div className="control-group">
                                    <label>
                                        <Hash size={16} />
                                        Subreddit
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g., AskReddit, todayilearned"
                                        value={subreddit}
                                        onChange={(e) => setSubreddit(e.target.value)}
                                        className="reddit-input"
                                    />
                                </div>
                            ) : (
                                <div className="control-group">
                                    <label>
                                        <Search size={16} />
                                        Search Query
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g., facts about the moon"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="reddit-input"
                                    />
                                </div>
                            )}

                            <div className="two-column-grid">
                                <div className="control-group">
                                    <label>
                                        <Clock size={16} />
                                        Time Period
                                    </label>
                                    <select
                                        value={timeFilter}
                                        onChange={(e) => setTimeFilter(e.target.value)}
                                        className="reddit-select"
                                        disabled={sortBy !== 'top'}
                                        title={sortBy !== 'top' ? 'Time filter only works with "Top" sort' : ''}
                                    >
                                        <option value="hour">Past Hour</option>
                                        <option value="day">Past Day</option>
                                        <option value="week">Past Week</option>
                                        <option value="month">Past Month</option>
                                        <option value="year">Past Year</option>
                                        <option value="all">All Time</option>
                                    </select>
                                    {sortBy !== 'top' && (
                                        <span className="filter-note">Only available with "Top" sort</span>
                                    )}
                                </div>

                                <div className="control-group">
                                    <label>
                                        <TrendingUp size={16} />
                                        Sort By
                                    </label>
                                    <select
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value)}
                                        className="reddit-select"
                                    >
                                        <option value="hot">Hot</option>
                                        <option value="top">Top</option>
                                        <option value="new">New</option>
                                        <option value="rising">Rising</option>
                                    </select>
                                </div>
                            </div>

                            <div className="three-column-grid">
                                <div className="control-group">
                                    <label>
                                        <Filter size={16} />
                                        Post Count
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        value={postCount}
                                        onChange={(e) => setPostCount(parseInt(e.target.value))}
                                        className="reddit-input"
                                    />
                                </div>

                                <div className="control-group">
                                    <label>
                                        <Filter size={16} />
                                        Min Words
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={minWordCount}
                                        onChange={(e) => setMinWordCount(parseInt(e.target.value) || 0)}
                                        className="reddit-input"
                                        placeholder="0"
                                    />
                                </div>

                                <div className="control-group">
                                    <label>
                                        <Filter size={16} />
                                        Min Chars
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={minCharCount}
                                        onChange={(e) => setMinCharCount(parseInt(e.target.value) || 0)}
                                        className="reddit-input"
                                        placeholder="0"
                                    />
                                </div>
                            </div>

                            <button className="fetch-btn" onClick={handleRedditFetch}>
                                <Search size={18} />
                                Fetch Posts
                            </button>
                        </div>
                    </div>

                    {/* Right Side - Results */}
                    <div className="reddit-right-panel">
                        <div className="reddit-results">
                            {redditPosts.length === 0 ? (
                                <div className="empty-state">
                                    <Search size={48} className="empty-icon" />
                                    <h3>Reddit Content Fetcher</h3>
                                    <p>Configure your search parameters and fetch posts to generate scripts</p>
                                </div>
                            ) : (
                                <>
                                    {filteredPosts.length > 0 && (
                                        <div className="filter-stats">
                                            Showing {filteredPosts.length} of {redditPosts.length} posts
                                            {(minWordCount > 0 || minCharCount > 0) && (
                                                <span className="filter-active">
                                                    {minWordCount > 0 && ` • Min ${minWordCount} words`}
                                                    {minCharCount > 0 && ` • Min ${minCharCount} chars`}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    <div className="posts-list">
                                        {filteredPosts.length === 0 ? (
                                            <div className="empty-state">
                                                <Filter size={48} className="empty-icon" />
                                                <h3>No posts match your filters</h3>
                                                <p>Try reducing the minimum word or character count</p>
                                            </div>
                                        ) : (
                                            filteredPosts.map((post) => (
                                                <div key={post.id} className="reddit-post">
                                                    <div className="post-header">
                                                        <h4>{post.title}</h4>
                                                        <span className="post-time">{post.timestamp}</span>
                                                    </div>
                                                    {post.selftext && (
                                                        <div className="post-stats-bar">
                                                            <span className="content-stat">
                                                                {post.selftext.trim().split(/\s+/).length} words
                                                            </span>
                                                            <span className="content-stat">
                                                                {post.selftext.length} characters
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className="post-meta">
                                                        <span className="post-stat">
                                                            <TrendingUp size={14} />
                                                            {post.upvotes}
                                                        </span>
                                                        <span className="post-stat">
                                                            <Users size={14} />
                                                            {post.comments} comments
                                                        </span>
                                                        <span className="post-author">u/{post.author}</span>
                                                    </div>
                                                    <div className="post-actions">
                                                        <button
                                                            className="preview-btn"
                                                            onClick={() => handlePreviewPost(post)}
                                                        >
                                                            Preview
                                                        </button>
                                                        <a
                                                            href={post.url.startsWith('http') ? post.url : `https://reddit.com/r/${subreddit}/comments/${post.id}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="reddit-link"
                                                        >
                                                            View on Reddit <ExternalLink size={14} />
                                                        </a>
                                                        <button
                                                            className="use-post-btn"
                                                            onClick={() => generateScriptFromPost(post)}
                                                        >
                                                            Use This Post
                                                        </button>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Preview Modal */}
            {showPreviewModal && selectedPost && (
                <div className="modal-overlay" onClick={closePreviewModal}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Post Preview</h3>
                            <button className="close-btn" onClick={closePreviewModal}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="preview-post">
                                <h2>{selectedPost.title}</h2>
                                <div className="preview-meta">
                                    <span>u/{selectedPost.author}</span>
                                    <span>•</span>
                                    <span>{selectedPost.timestamp}</span>
                                </div>
                                {selectedPost.selftext && (
                                    <div className="preview-text">
                                        {selectedPost.selftext}
                                    </div>
                                )}
                            </div>

                            <div className="preview-comments-section">
                                <h4>
                                    <MessageSquare size={16} />
                                    Top Comments
                                </h4>
                                {isLoadingComments ? (
                                    <div className="comments-loading">
                                        <div className="typing-indicator">
                                            <span></span>
                                            <span></span>
                                            <span></span>
                                        </div>
                                        <p>Loading comments...</p>
                                    </div>
                                ) : (
                                    <div className="comments-list">
                                        {postComments.length === 0 ? (
                                            <p className="no-comments">No comments found.</p>
                                        ) : (
                                            postComments.map(comment => (
                                                <div key={comment.id} className="comment-item">
                                                    <div className="comment-header">
                                                        <span className="comment-author">u/{comment.author}</span>
                                                        <span className="comment-score">{comment.score} points</span>
                                                        <span className="comment-time">{comment.timestamp}</span>
                                                    </div>
                                                    <div className="comment-body">
                                                        {comment.body}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="use-post-btn large"
                                onClick={() => selectedPost && generateScriptFromPost(selectedPost, postComments)}
                            >
                                Use This Post & Comments
                            </button>
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
}
