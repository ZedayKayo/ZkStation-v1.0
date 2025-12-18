import { useState, useEffect } from 'react';
import { Upload, Search, Filter, RefreshCw, FileJson, FileAudio, FileImage, FileText, Trash2, Download, ChevronDown, ChevronRight } from 'lucide-react';
import FilePreviewModal from '../components/FilePreviewModal';

interface AssetFile {
  filename: string;
  category: string;
  type: string;
  size: number;
  timestamp: string;
  assets_path: string;
  full_path: string;
}

export default function Assets() {
  const [assets, setAssets] = useState<AssetFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<AssetFile | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['scripts', 'voices', 'visuals', 'captions']));
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const API_URL = 'http://localhost:8000';

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/assets`);
      const data = await response.json();
      setAssets(data.assets || []);
    } catch (err) {
      console.error('Failed to fetch assets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (file: AssetFile) => {
    if (!confirm(`Delete ${file.filename}?`)) return;

    try {
      await fetch(`${API_URL}/assets/${file.category}/${file.filename}`, {
        method: 'DELETE'
      });
      fetchAssets();
    } catch (err) {
      console.error('Failed to delete asset:', err);
      alert('Failed to delete file');
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'json': return <FileJson size={24} className="file-icon json" />;
      case 'audio': return <FileAudio size={24} className="file-icon audio" />;
      case 'image': return <FileImage size={24} className="file-icon image" />;
      case 'text': return <FileText size={24} className="file-icon text" />;
      default: return <FileText size={24} className="file-icon" />;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const groupedAssets = assets.reduce((acc, asset) => {
    if (!acc[asset.category]) acc[asset.category] = [];
    acc[asset.category].push(asset);
    return acc;
  }, {} as Record<string, AssetFile[]>);

  const filteredAssets = searchQuery
    ? assets.filter(asset =>
      asset.filename.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : assets;

  const filteredGrouped = searchQuery
    ? { all: filteredAssets }
    : groupedAssets;

  const categories = ['scripts', 'voices', 'visuals', 'captions', 'music'];

  return (
    <>
      <div className="assets-page">
        <header className="page-header">
          <div>
            <h1>📁 Asset Manager</h1>
            <p className="subtitle">{assets.length} total assets</p>
          </div>
          <div className="header-actions">
            <button className="btn-secondary" onClick={fetchAssets}>
              <RefreshCw size={18} />
              Refresh
            </button>
          </div>
        </header>

        <div className="assets-toolbar">
          <div className="search-bar">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="category-filters">
            <button
              className={`filter-btn ${!selectedCategory ? 'active' : ''}`}
              onClick={() => setSelectedCategory(null)}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading assets...</p>
          </div>
        )}

        {!loading && filteredAssets.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">📂</div>
            <h3>No Assets Found</h3>
            <p>Generated files will appear here automatically</p>
          </div>
        )}

        {!loading && filteredAssets.length > 0 && (
          <div className="assets-content">
            {Object.entries(filteredGrouped).map(([category, files]) => (
              <div key={category} className="category-section">
                <div
                  className="category-header"
                  onClick={() => toggleCategory(category)}
                >
                  {expandedCategories.has(category) ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                  <h2>{category}</h2>
                  <span className="count">{files.length} files</span>
                </div>

                {expandedCategories.has(category) && (
                  <div className={viewMode === 'grid' ? 'assets-grid' : 'assets-list'}>
                    {files.map((file) => (
                      <div
                        key={file.full_path}
                        className="asset-card"
                        onClick={() => setPreviewFile(file)}
                      >
                        <div className="asset-preview">
                          {file.type === 'image' ? (
                            <img src={`${API_URL}/assets/${file.category}/${file.filename}`} alt={file.filename} />
                          ) : (
                            <div className="icon-preview">
                              {getFileIcon(file.type)}
                            </div>
                          )}
                        </div>
                        <div className="asset-info">
                          <div className="asset-name" title={file.filename}>{file.filename}</div>
                          <div className="asset-meta">
                            {formatSize(file.size)} • {formatDate(file.timestamp)}
                          </div>
                        </div>
                        <div className="asset-actions">
                          <button
                            className="action-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(file);
                            }}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                          <button
                            className="action-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              const link = document.createElement('a');
                              link.href = `${API_URL}/assets/${file.category}/${file.filename}`;
                              link.download = file.filename;
                              link.click();
                            }}
                            title="Download"
                          >
                            <Download size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />

      <style>{`
        .assets-page {
          max-width: 1400px;
          margin: 0 auto;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 2rem;
        }

        .page-header h1 {
          margin: 0 0 0.5rem 0;
          font-size: 2rem;
        }

        .subtitle {
          color: var(--text-secondary);
          margin: 0;
        }

        .header-actions {
          display: flex;
          gap: 0.75rem;
        }

        .assets-toolbar {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .search-bar {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: var(--bg-secondary);
          padding: 0.75rem 1.25rem;
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
        }

        .search-bar input {
          background: transparent;
          border: none;
          outline: none;
          width: 100%;
          color: var(--text-primary);
          font-size: 0.95rem;
        }

        .category-filters {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .filter-btn {
          padding: 0.5rem 1rem;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-weight: 500;
          text-transform: capitalize;
          transition: all 0.2s ease;
        }

        .filter-btn:hover {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .filter-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        .loading-state, .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem 2rem;
          text-align: center;
        }

        .spinner {
          width: 50px;
          height: 50px;
          border: 4px solid var(--border-color);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1.5rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .empty-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
          opacity: 0.5;
        }

        .empty-state h3 {
          margin: 0 0 0.5rem 0;
          color: var(--text-primary);
        }

        .empty-state p {
          margin: 0;
          color: var(--text-secondary);
        }

        .category-section {
          margin-bottom: 2rem;
        }

        .category-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          background: var(--bg-secondary);
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all 0.2s ease;
          user-select: none;
          margin-bottom: 1rem;
        }

        .category-header:hover {
          background: var(--bg-tertiary);
        }

        .category-header h2 {
          flex: 1;
          margin: 0;
          font-size: 1.25rem;
          text-transform: capitalize;
        }

        .category-header .count {
          font-size: 0.9rem;
          color: var(--text-secondary);
          background: var(--bg-primary);
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
        }

        .assets-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 1.5rem;
        }

        .asset-card {
          background: var(--bg-secondary);
          border-radius: var(--radius-lg);
          overflow: hidden;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid var(--border-color);
        }

        .asset-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
          border-color: var(--primary);
        }

        .asset-preview {
          height: 150px;
          background: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .asset-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .icon-preview {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
        }

        .file-icon {
          flex-shrink: 0;
        }

        .file-icon.json { color: #f59e0b; }
        .file-icon.audio { color: #8b5cf6; }
        .file-icon.image { color: #10b981; }
        .file-icon.text { color: #3b82f6; }

        .asset-info {
          padding: 1rem;
        }

        .asset-name {
          font-weight: 500;
          color: var(--text-primary);
          margin-bottom: 0.5rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .asset-meta {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .asset-actions {
          display: flex;
          gap: 0.5rem;
          padding: 0 1rem 1rem 1rem;
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .asset-card:hover .asset-actions {
          opacity: 1;
        }

        .action-btn {
          flex: 1;
          padding: 0.5rem;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .action-btn:hover {
          background: var(--primary);
          color: white;
        }
      `}</style>
    </>
  );
}
