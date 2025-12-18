import { useState } from 'react';
import { Film, Plus, Edit, Trash2, Copy } from 'lucide-react';
import TemplateEditor from '../components/TemplateEditor';

export default function Templates() {
  const [templates] = useState([
    {
      id: 'caption-visuals-v1',
      name: 'Caption + Visuals',
      description: 'Text captions with synchronized stickers/GIFs',
      thumbnail: '/template-preview-1.png',
      isDefault: true,
    },
  ]);

  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);

  return (
    <>
      <div className="templates-page">
        <div className="page-header">
          <div>
            <h1>Remotion Templates</h1>
            <p className="page-subtitle">Configure timeline JSON styling for your videos</p>
          </div>
          <button className="btn-primary">
            <Plus size={18} />
            New Template
          </button>
        </div>

        <div className="templates-grid">
          {templates.map((template) => (
            <div key={template.id} className="template-card">
              <div className="template-preview">
                <Film size={48} />
              </div>
              <div className="template-info">
                <div className="template-header">
                  <h3>{template.name}</h3>
                  {template.isDefault && <span className="badge">Default</span>}
                </div>
                <p className="template-description">{template.description}</p>
                <div className="template-meta">
                  <span className="template-id">{template.id}</span>
                </div>
              </div>
              <div className="template-actions">
                <button
                  className="btn-icon"
                  title="Edit Template"
                  onClick={() => setEditingTemplate(template.id)}
                >
                  <Edit size={16} />
                </button>
                <button className="btn-icon" title="Duplicate Template">
                  <Copy size={16} />
                </button>
                <button className="btn-icon" title="Delete Template">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}

          {/* Placeholder for new template */}
          <div className="template-card template-card-placeholder">
            <Plus size={32} />
            <p>Create New Template</p>
          </div>
        </div>
      </div>

      {/* Template Editor Modal */}
      {editingTemplate && (
        <TemplateEditor
          templateId={editingTemplate}
          onClose={() => setEditingTemplate(null)}
        />
      )}

      <div className="info-section">
        <h2>What are Remotion Templates?</h2>
        <p>
          Templates define how your timeline JSON is rendered in Remotion. Each template includes:
        </p>
        <ul>
          <li><strong>Text Styling</strong> - Font, size, color, position, animations</li>
          <li><strong>Visual Configuration</strong> - Scale, opacity, blur, positioning</li>
          <li><strong>Animation Settings</strong> - Enter/exit effects, duration, easing</li>
          <li><strong>Video Settings</strong> - Background color, aspect ratio</li>
        </ul>
        <p>
          Edit templates to customize the look and feel of your videos without changing the template code.
        </p>
      </div>

      <style>{`
        .templates-page {
          max-width: 1400px;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 2rem;
        }

        .page-subtitle {
          color: var(--text-secondary);
          margin-top: 0.5rem;
        }

        .templates-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.5rem;
          margin-bottom: 3rem;
        }

        .template-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 1.5rem;
          transition: all 0.2s;
        }

        .template-card:hover {
          border-color: var(--accent-primary);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .template-card-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 250px;
          border-style: dashed;
          cursor: pointer;
          color: var(--text-secondary);
        }

        .template-card-placeholder:hover {
          color: var(--accent-primary);
          background: var(--bg-tertiary);
        }

        .template-preview {
          width: 100%;
          height: 150px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
          color: var(--text-secondary);
        }

        .template-info {
          margin-bottom: 1rem;
        }

        .template-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }

        .template-header h3 {
          margin: 0;
          font-size: 1.1rem;
        }

        .badge {
          background: var(--accent-primary);
          color: white;
          padding: 0.25rem 0.5rem;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 600;
        }

        .template-description {
          color: var(--text-secondary);
          font-size: 0.9rem;
          margin: 0.5rem 0;
        }

        .template-meta {
          font-size: 0.75rem;
          color: var(--text-tertiary);
          font-family: monospace;
        }

        .template-actions {
          display: flex;
          gap: 0.5rem;
          padding-top: 1rem;
          border-top: 1px solid var(--border-color);
        }

        .btn-icon {
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          padding: 0.5rem;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .btn-icon:hover {
          background: var(--accent-primary);
          color: white;
        }

        .info-section {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 2rem;
          margin-top: 3rem;
        }

        .info-section h2 {
          margin-top: 0;
          margin-bottom: 1rem;
        }

        .info-section ul {
          margin: 1rem 0;
          padding-left: 1.5rem;
        }

        .info-section li {
          margin: 0.5rem 0;
          color: var(--text-secondary);
        }

        .info-section strong {
          color: var(--text-primary);
        }
      `}</style>
    </>
  );
}
