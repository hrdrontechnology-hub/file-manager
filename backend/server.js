const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');

// Ensure upload dir exists
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Setup DB table
db.query(`
  CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    size BIGINT NOT NULL,
    mimetype VARCHAR(100),
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
  )
`);

// Multer config
const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true, project: 'file-manager' }));

// List all files
app.get('/api/files', async (req, res) => {
  const { q } = req.query;
  let query = 'SELECT * FROM files';
  const params = [];
  if (q) {
    query += ' WHERE original_name ILIKE $1';
    params.push(`%${q}%`);
  }
  query += ' ORDER BY uploaded_at DESC';
  const { rows } = await db.query(query, params);
  res.json(rows);
});

// Upload file(s)
app.post('/api/files', upload.array('files'), async (req, res) => {
  const inserted = [];
  for (const f of req.files) {
    const { rows } = await db.query(
      'INSERT INTO files (name, original_name, size, mimetype) VALUES ($1,$2,$3,$4) RETURNING *',
      [f.filename, f.originalname, f.size, f.mimetype]
    );
    inserted.push(rows[0]);
  }
  res.status(201).json(inserted);
});

// Download file
app.get('/api/files/:id/download', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM files WHERE id=$1', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  const file = rows[0];
  res.download(path.join(UPLOAD_DIR, file.name), file.original_name);
});

// Delete file
app.delete('/api/files/:id', async (req, res) => {
  const { rows } = await db.query('DELETE FROM files WHERE id=$1 RETURNING *', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  const filePath = path.join(UPLOAD_DIR, rows[0].name);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  res.status(204).end();
});

const port = process.env.PORT || 5003;
app.listen(port, () => console.log(`File Manager API running on ${port}`));
