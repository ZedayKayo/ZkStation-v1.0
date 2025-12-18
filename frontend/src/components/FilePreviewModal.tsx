import { useState, useEffect } from 'react';
import { X, FileJson, FileAudio, FileImage, FileText, Download } from 'lucide-react';

interface AssetFile {
    filename: string;
    category: string;
    type: string;
    size: number;
    timestamp: string;
    assets_path: string;
    full_path: string;
}

interface FilePreviewModalProps {
    file: AssetFile | null;
    onClose: () => void;
}

export function FilePreviewModal({ file, onClose }: FilePreviewModalProps) {
    const [content, setContent] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!file) return;

        const loadContent = async () => {
            setLoading(true);
            try {
                if (file.type === 'json' || file.type === 'text') {
                    const response = await fetch(`http://localhost:8000/assets/${file.category}/${file.filename}`);
                    const text = await response.text();
                    setContent(text);
                }
            } catch (err) {
                console.error('Failed to load file content:', err);
            } finally {
                setLoading(false);
            }
        };

        loadContent();
    }, [file]);

    if (!file) return null;

    const fileUrl = `http://localhost:8000/assets/${file.category}/${file.filename}`;

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = file.filename;
        link.click();
    };

    const handleCopy = () => {
        if (content) {
            navigator.clipboard.writeText(content);
            alert('Copied to clipboard!');
        }
    };

    const getFileIcon = () => {
        switch (file.type) {
            case 'json': return <FileJson size={24} />;
            case 'audio': return <FileAudio size={24} />;
            case 'image': return <FileImage size={24} />;
            case 'text': return <FileText size={24} />;
            default: return <FileText size={24} />;
        }
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-title">
                        {getFileIcon()}
                        <div>
                            <h3>{file.filename}</h3>
                            <p className="file-meta">{file.category} • {formatSize(file.size)} • {new Date(file.timestamp).toLocaleString()}</p>
                        </div>
                    </div>
                    <button className="close-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    {loading && <div className="loading">Loading...</div>}

                    {!loading && file.type === 'image' && (
                        <div className="image-preview">
                            <img src={fileUrl} alt={file.filename} />
                        </div>
                    )}

                    {!loading && file.type === 'audio' && (
                        <div className="audio-preview">
                            <audio controls src={fileUrl} />
                        </div>
                    )}

                    {!loading && (file.type === 'json' || file.type === 'text') && content && (
                        <div className="text-preview">
                            <pre>{file.type === 'json' ? JSON.stringify(JSON.parse(content), null, 2) : content}</pre>
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    {(file.type === 'json' || file.type === 'text') && (
                        <button className="btn-secondary" onClick={handleCopy}>
                            Copy to Clipboard
                        </button>
                    )}
                    <button className="btn-primary" onClick={handleDownload}>
                        <Download size={16} />
                        Download
                    </button>
                </div>
            </div>

            <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          background: var(--bg-secondary);
          border-radius: var(--radius-lg);
          width: 90%;
          max-width: 800px;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          animation: modalSlideIn 0.3s ease;
        }

        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 1.5rem;
          border-bottom: 1px solid var(--border-color);
        }

        .modal-title {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
        }

        .modal-title h3 {
          margin: 0;
          font-size: 1.1rem;
          color: var(--text-primary);
        }

        .file-meta {
          margin: 0.25rem 0 0 0;
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .close-btn {
          padding: 0.5rem;
          background: transparent;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          transition: all 0.2s ease;
        }

        .close-btn:hover {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .modal-body {
          flex: 1;
          overflow: auto;
          padding: 1.5rem;
        }

        .loading {
          text-align: center;
          padding: 2rem;
          color: var(--text-secondary);
        }

        .image-preview {
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .image-preview img {
          max-width: 100%;
          max-height: 60vh;
          border-radius: var(--radius-md);
        }

        .audio-preview {
          display: flex;
          justify-content: center;
          padding: 2rem;
        }

        .audio-preview audio {
          width: 100%;
          max-width: 500px;
        }

        .text-preview {
          background: var(--bg-primary);
          border-radius: var(--radius-md);
          padding: 1rem;
          overflow: auto;
          max-height: 50vh;
        }

        .text-preview pre {
          margin: 0;
          font-family: 'Courier New', monospace;
          font-size: 0.85rem;
          line-height: 1.5;
          color: var(--text-primary);
          white-space: pre-wrap;
          word-wrap: break-word;
        }

        .modal-footer {
          display: flex;
          gap: 0.75rem;
          justify-content: flex-end;
          padding: 1.5rem;
          border-top: 1px solid var(--border-color);
        }

        .btn-secondary, .btn-primary {
          padding: 0.75rem 1.5rem;
          border-radius: var(--radius-md);
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          transition: all 0.2s ease;
        }

        .btn-secondary {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .btn-secondary:hover {
          background: var(--bg-primary);
        }

        .btn-primary {
          background: var(--primary);
          color: white;
        }

        .btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
      `}</style>
        </div>
    );
}

export default FilePreviewModal;
