import React from 'react';
import { createRoot } from 'react-dom/client';

const ICONS = {
  image: '🖼️', video: '🎬', audio: '🎵', pdf: '📄',
  zip: '🗜️', text: '📝', default: '📁'
};

function getIcon(mimetype = '') {
  if (mimetype.startsWith('image/')) return ICONS.image;
  if (mimetype.startsWith('video/')) return ICONS.video;
  if (mimetype.startsWith('audio/')) return ICONS.audio;
  if (mimetype === 'application/pdf') return ICONS.pdf;
  if (mimetype.includes('zip') || mimetype.includes('compressed')) return ICONS.zip;
  if (mimetype.startsWith('text/')) return ICONS.text;
  return ICONS.default;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

function App() {
  const [files, setFiles] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [uploading, setUploading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef();

  const load = async (q = '') => {
    const res = await fetch('/api/files' + (q ? `?q=${encodeURIComponent(q)}` : ''));
    setFiles(await res.json());
  };

  React.useEffect(() => { load(); }, []);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    load(e.target.value);
  };

  const uploadFiles = async (fileList) => {
    setUploading(true);
    const fd = new FormData();
    for (const f of fileList) fd.append('files', f);
    await fetch('/api/files', { method: 'POST', body: fd });
    setUploading(false);
    load(search);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    uploadFiles(e.dataTransfer.files);
  };

  const deleteFile = async (id) => {
    if (!confirm('Delete this file?')) return;
    await fetch(`/api/files/${id}`, { method: 'DELETE' });
    load(search);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f1f5f9', fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '0.25rem' }}>📁 File Manager</h1>
        <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>Upload, download and manage your files</p>

        {/* Upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current.click()}
          style={{
            border: `2px dashed ${dragging ? '#6366f1' : '#334155'}`,
            borderRadius: 12, padding: '2rem', textAlign: 'center',
            cursor: 'pointer', marginBottom: '1.5rem',
            background: dragging ? '#1e1b4b' : '#1e293b',
            transition: 'all 0.2s'
          }}>
          <div style={{ fontSize: '2rem' }}>☁️</div>
          <p style={{ color: '#94a3b8', marginTop: '0.5rem' }}>
            {uploading ? 'Uploading...' : 'Drop files here or click to upload'}
          </p>
          <input ref={inputRef} type="file" multiple style={{ display: 'none' }}
            onChange={(e) => uploadFiles(e.target.files)} />
        </div>

        {/* Search */}
        <input
          type="text" placeholder="Search files..." value={search} onChange={handleSearch}
          style={{
            width: '100%', padding: '0.75rem 1rem', borderRadius: 8, border: '1px solid #334155',
            background: '#1e293b', color: '#f1f5f9', fontSize: '1rem', marginBottom: '1.5rem',
            outline: 'none', boxSizing: 'border-box'
          }} />

        {/* File list */}
        {files.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#475569', padding: '3rem' }}>
            No files yet. Upload something!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {files.map(f => (
              <div key={f.id} style={{
                background: '#1e293b', border: '1px solid #334155', borderRadius: 10,
                padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem'
              }}>
                <span style={{ fontSize: '1.8rem' }}>{getIcon(f.mimetype)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {f.original_name}
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                    {formatSize(f.size)} · {formatDate(f.uploaded_at)}
                  </div>
                </div>
                <a href={`/api/files/${f.id}/download`}
                  style={{ padding: '0.4rem 0.9rem', background: '#6366f1', color: 'white', borderRadius: 6, textDecoration: 'none', fontSize: '0.85rem' }}>
                  ⬇ Download
                </a>
                <button onClick={() => deleteFile(f.id)}
                  style={{ padding: '0.4rem 0.9rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: '0.85rem' }}>
                  🗑 Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
