import { useState, useEffect } from 'react';
import { FileJson, FileAudio, FileImage, FileText, Trash2, RefreshCw, Search, ChevronDown, ChevronRight, X } from 'lucide-react';
import FilePreviewModal from './FilePreviewModal';
import './styles/AssetsPanel.css';

interface AssetFile {
  filename: string;
  category: string;
  type: string;
  size: number;
  timestamp: string;
  assets_path: string;
  full_path: string;
}

interface AssetsPanelProps {
  isOpen: boolean;
  onClose: () =\u003e void;
}

export default function AssetsPanel({ isOpen, onClose }: AssetsPanelProps) {
  const [assets, setAssets] = useState\u003cAssetFile[]\u003e([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState\u003cstring | null\u003e(null);
  const [previewFile, setPreviewFile] = useState\u003cAssetFile | null\u003e(null);
  const [expandedCategories, setExpandedCategories] = useState\u003cSet\u003cstring\u003e\u003e(new Set(['scripts', 'voices', 'visuals', 'captions']));

  const API_URL = 'http://localhost:8000';

  useEffect(() =\u003e {
    if(isOpen) {
      fetchAssets();
    }
  }, [isOpen, selectedCategory]);

  const fetchAssets = async() =\u003e {
    setLoading(true);
  try {
    const url = selectedCategory
      ? `${API_URL}/assets?category=${selectedCategory}`
      : `${API_URL}/assets`;

    const response = await fetch(url);
    const data = await response.json();
    setAssets(data.assets || []);
  } catch (err) {
    console.error('Failed to fetch assets:', err);
  } finally {
    setLoading(false);
  }
};

const handleDelete = async (file: AssetFile) =\u003e {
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

const getFileIcon = (type: string) =\u003e {
  switch (type) {
      case 'json': return \u003cFileJson size = { 18} className = "file-icon json" /\u003e;
      case 'audio': return \u003cFileAudio size = { 18} className = "file-icon audio" /\u003e;
      case 'image': return \u003cFileImage size = { 18} className = "file-icon image" /\u003e;
      case 'text': return \u003cFileText size = { 18} className = "file-icon text" /\u003e;
      default: return \u003cFileText size = { 18} className = "file-icon" /\u003e;
  }
  };

const formatSize = (bytes: number) =\u003e {
  if (bytes \u003c 1024) return `${bytes} B`;
if (bytes \u003c 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

const formatDate = (timestamp: string) =\u003e {
  const date = new Date(timestamp);
const now = new Date();
const diff = now.getTime() - date.getTime();
const minutes = Math.floor(diff / 60000);
const hours = Math.floor(diff / 3600000);
const days = Math.floor(diff / 86400000);

if (minutes \u003c 1) return 'Just now';
if (minutes \u003c 60) return `${minutes}m ago`;
if (hours \u003c 24) return `${hours}h ago`;
if (days \u003c 7) return `${days}d ago`;
return date.toLocaleDateString();
  };

const toggleCategory = (category: string) =\u003e {
  const newExpanded = new Set(expandedCategories);
if (newExpanded.has(category)) {
  newExpanded.delete(category);
} else {
  newExpanded.add(category);
}
setExpandedCategories(newExpanded);
  };

const groupedAssets = assets.reduce((acc, asset) =\u003e {
  if(!acc[asset.category]) acc[asset.category] = [];
acc[asset.category].push(asset);
return acc;
  }, { } as Record\u003cstring, AssetFile[]\u003e);

const filteredAssets = searchQuery
  ? assets.filter(asset =\u003e
      asset.filename.toLowerCase().includes(searchQuery.toLowerCase())
  )
  : assets;

const filteredGrouped = searchQuery
  ? { all: filteredAssets }
  : groupedAssets;

if (!isOpen) return null;

return (
\u003c\u003e
\u003cdiv className = "assets-panel"\u003e
\u003cdiv className = "panel-header"\u003e
\u003ch2\u003e📁 Assets\u003c / h2\u003e
\u003cdiv className = "header-actions"\u003e
\u003cbutton className = "icon-btn" onClick = { fetchAssets } title = "Refresh"\u003e
\u003cRefreshCw size = { 18} /\u003e
\u003c / button\u003e
\u003cbutton className = "icon-btn" onClick = { onClose } title = "Close"\u003e
\u003cX size = { 18} /\u003e
\u003c / button\u003e
\u003c / div\u003e
\u003c / div\u003e

\u003cdiv className = "panel-search"\u003e
\u003cSearch size = { 16} /\u003e
\u003cinput
type = "text"
placeholder = "Search assets..."
value = { searchQuery }
onChange = {(e) =\u003e setSearchQuery(e.target.value)}
          /\u003e
\u003c / div\u003e

\u003cdiv className = "panel-content"\u003e
{
  loading && (
  \u003cdiv className = "loading-state"\u003e
  \u003cdiv className = "spinner"\u003e\u003c / div\u003e
  \u003cp\u003eLoading assets...\u003c / p\u003e
  \u003c / div\u003e
          )
}

{
  !loading && filteredAssets.length === 0 && (
  \u003cdiv className = "empty-state"\u003e
  \u003cp\u003eNo assets found\u003c / p\u003e
  \u003csmall\u003eGenerated files will appear here\u003c / small\u003e
  \u003c / div\u003e
          )
}

{
  !loading && Object.entries(filteredGrouped).map(([category, files]) =\u003e(
    \u003cdiv key = { category } className = "category-group"\u003e
    \u003cdiv
                className = "category-header"
                onClick = {() =\u003e toggleCategory(category)}
\u003e
{ expandedCategories.has(category) ?\u003cChevronDown size = { 16} /\u003e: \u003cChevronRight size = { 16} /\u003e }
\u003cspan className = "category-name"\u003e{ category } \u003c / span\u003e
\u003cspan className = "category-count"\u003e{ files.length } \u003c / span\u003e
\u003c / div\u003e

{
  expandedCategories.has(category) && (
  \u003cdiv className = "file-list"\u003e
  {
    files.map((file) =\u003e(
      \u003cdiv
                      key = { file.full_path }
                      className = "file-item"
                      onClick = {() =\u003e setPreviewFile(file)}
  \u003e
  \u003cdiv className = "file-info"\u003e
  {
    file.type === 'image' ? (
    \u003cdiv className = "file-thumbnail"\u003e
    \u003cimg
    src = {`${API_URL}/assets/${file.category}/${file.filename}`
  }
  alt = { file.filename }
  loading = "lazy"
    /\u003e
  \u003c / div\u003e
                        ) : (
    getFileIcon(file.type)
  )
}
\u003cdiv className = "file-details"\u003e
\u003cdiv className = "file-name"\u003e{ file.filename } \u003c / div\u003e
\u003cdiv className = "file-meta"\u003e
{ formatSize(file.size) } • { formatDate(file.timestamp) }
\u003c / div\u003e
\u003c / div\u003e
\u003c / div\u003e
\u003cbutton
className = "delete-btn"
onClick = {(e) =\u003e {
  e.stopPropagation();
  handleDelete(file);
}}
title = "Delete"
\u003e
\u003cTrash2 size = { 14} /\u003e
\u003c / button\u003e
\u003c / div\u003e
                  ))}
\u003c / div\u003e
              )}
\u003c / div\u003e
          ))}
\u003c / div\u003e
\u003c / div\u003e

\u003cFilePreviewModal
file = { previewFile }
onClose = {() =\u003e setPreviewFile(null)}
      /\u003e

\u003c /\u003e
  );
}
