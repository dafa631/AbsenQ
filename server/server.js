import express from 'express';
import cors from 'cors';
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.resolve(__dirname, '..', 'database.sqlite');
// DB_PATH points at the Railway volume (e.g. /data/database.sqlite)
const dbPath = path.resolve(process.env.DB_PATH || path.resolve(process.cwd(), 'database.sqlite'));
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
if (!fs.existsSync(dbPath) && fs.existsSync(seedPath) && seedPath !== dbPath) {
  fs.copyFileSync(seedPath, dbPath); // first boot: seed from repo database
}
const db = new DatabaseSync(dbPath);

// Initialize key-value store table
db.exec(`
  CREATE TABLE IF NOT EXISTS app_store (
    key TEXT PRIMARY KEY,
    value TEXT
  )
`);

// Get all stored data
app.get('/api/data', (req, res) => {
  try {
    const stmt = db.prepare('SELECT key, value FROM app_store');
    const rows = stmt.all();
    const result = {};
    for (const row of rows) {
      try {
        result[row.key] = JSON.parse(row.value);
      } catch (e) {
        result[row.key] = row.value;
      }
    }
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Save or update specific key
app.post('/api/data/:key', (req, res) => {
  try {
    const { key } = req.params;
    const value = JSON.stringify(req.body.value);
    const stmt = db.prepare('INSERT INTO app_store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?');
    stmt.run(key, value, value);
    res.json({ success: true, key });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve built frontend (production)
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend SQLite running on http://localhost:${PORT}`);
});
