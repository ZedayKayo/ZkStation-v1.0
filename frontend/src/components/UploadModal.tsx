import React, { useState, useEffect } from 'react';
import { useYouTube } from '../contexts/YouTubeContext';

interface UploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    videoPath?: string;
    defaultTitle?: string;
    defaultDescription?: string;
}

const UploadModal: React.FC<UploadModalProps> = ({
    isOpen,
    onClose,
    videoPath = '',
    defaultTitle = '',
    defaultDescription = ''
}) => {
    const { isAuthenticated, initiateOAuth, refreshUploads } = useYouTube();

    const [formData, setFormData] = useState({
        title: defaultTitle,
        description: defaultDescription,
        tags: [] as string[],
        category_id: '22',
        privacy_status: 'private',
        made_for_kids: false
    });

    const [tagInput, setTagInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        setFormData(prev => ({
            ...prev,
            title: defaultTitle,
            description: defaultDescription
        }));
    }, [defaultTitle, defaultDescription]);

    const handleAddTag = () => {
        if (tagInput.trim() && formData.tags.length < 30) {
            setFormData(prev => ({
                ...prev,
                tags: [...prev.tags, tagInput.trim()]
            }));
            setTagInput('');
        }
    };

    const handleRemoveTag = (index: number) => {
        setFormData(prev => ({
            ...prev,
            tags: prev.tags.filter((_, i) => i !== index)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isAuthenticated) {
            initiateOAuth();
            return;
        }

        if (!videoPath) {
            setError('No video file selected');
            return;
        }

        setUploading(true);
        setError(null);
        setSuccess(false);

        try {
            const response = await fetch('http://localhost:8000/youtube/upload', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    video_path: videoPath,
                    ...formData
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Upload failed');
            }

            const data = await response.json();
            console.log('Upload queued:', data);

            setSuccess(true);
            refreshUploads();

            setTimeout(() => {
                onClose();
                setSuccess(false);
            }, 2000);

        } catch (err: any) {
            setError(err.message || 'Failed to upload video');
        } finally {
            setUploading(false);
        }
    };

    if (!isOpen) return null;

    const categories = [
        { id: '1', name: 'Film & Animation' },
        { id: '2', name: 'Autos & Vehicles' },
        { id: '10', name: 'Music' },
        { id: '15', name: 'Pets & Animals' },
        { id: '17', name: 'Sports' },
        { id: '20', name: 'Gaming' },
        { id: '22', name: 'People & Blogs' },
        { id: '23', name: 'Comedy' },
        { id: '24', name: 'Entertainment' },
        { id: '25', name: 'News & Politics' },
        { id: '26', name: 'Howto & Style' },
        { id: '27', name: 'Education' },
        { id: '28', name: 'Science & Technology' }
    ];

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
            <div
                className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">Upload to YouTube</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white text-2xl"
                    >
                        ×
                    </button>
                </div>

                {!isAuthenticated ? (
                    <div className="text-center py-8">
                        <p className="text-gray-400 mb-4">Connect your YouTube account to upload videos</p>
                        <button
                            onClick={initiateOAuth}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                        >
                            Connect YouTube Account
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-500/20 border border-red-500 text-red-200 p-4 rounded mb-4">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-500/20 border border-green-500 text-green-200 p-4 rounded mb-4">
                                Video added to upload queue successfully!
                            </div>
                        )}

                        {/* Title */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium mb-2">
                                Title <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                maxLength={100}
                                required
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter video title"
                            />
                            <p className="text-xs text-gray-400 mt-1">{formData.title.length}/100</p>
                        </div>

                        {/* Description */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium mb-2">Description</label>
                            <textarea
                                value={formData.description}
                                onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                maxLength={5000}
                                rows={5}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                placeholder="Enter video description"
                            />
                            <p className="text-xs text-gray-400 mt-1">{formData.description?.length || 0}/5000</p>
                        </div>

                        {/* Tags */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium mb-2">Tags</label>
                            <div className="flex gap-2 mb-2">
                                <input
                                    type="text"
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                                    className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Add tag and press Enter"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddTag}
                                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                                >
                                    Add
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {formData.tags.map((tag, index) => (
                                    <span
                                        key={index}
                                        className="bg-gray-700 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                                    >
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTag(index)}
                                            className="text-red-400 hover:text-red-300"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Category */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium mb-2">Category</label>
                            <select
                                value={formData.category_id}
                                onChange={e => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Privacy Status */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium mb-2">Privacy</label>
                            <select
                                value={formData.privacy_status}
                                onChange={e => setFormData(prev => ({ ...prev, privacy_status: e.target.value }))}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="private">Private</option>
                                <option value="unlisted">Unlisted</option>
                                <option value="public">Public</option>
                            </select>
                        </div>

                        {/* Made for Kids */}
                        <div className="mb-6">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.made_for_kids}
                                    onChange={e => setFormData(prev => ({ ...prev, made_for_kids: e.target.checked }))}
                                    className="w-5 h-5 rounded bg-gray-700 border-gray-600"
                                />
                                <span className="text-sm">Video is made for kids</span>
                            </label>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                type="submit"
                                disabled={uploading || !formData.title}
                                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors"
                            >
                                {uploading ? 'Adding to Queue...' : 'Upload to YouTube'}
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default UploadModal;
