import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const env = process.env;

// MySQL wajib tersedia jika variabel koneksinya diset, atau jika berjalan di Railway / mode production.
// Dengan begitu server tidak diam-diam memakai file lokal (yang hilang saat deploy ulang).
const MYSQL_EXPLICIT = Boolean(
  env.MYSQLHOST || env.DB_HOST || env.MYSQLUSER || env.DB_USER || env.MYSQLDATABASE || env.DB_NAME ||
  env.RAILWAY_ENVIRONMENT || env.RAILWAY_ENVIRONMENT_NAME || env.NODE_ENV === 'production'
);

function createMysqlStore() {
  const pool = mysql.createPool({
    host: env.MYSQLHOST || env.DB_HOST || 'localhost',
    user: env.MYSQLUSER || env.DB_USER || 'root',
    password: env.MYSQLPASSWORD || env.DB_PASSWORD || '',
    database: env.MYSQLDATABASE || env.DB_NAME || 'railway',
    port: env.MYSQLPORT || env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  const parse = (raw) => {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  };

  return {
    kind: 'mysql',
    async init() {
      const connection = await pool.getConnection();
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS app_store (
            \`key\` VARCHAR(255) PRIMARY KEY,
            \`value\` LONGTEXT
          ) ENGINE=InnoDB;
        `);
      } finally {
        connection.release();
      }
    },
    async getAll() {
      const [rows] = await pool.query('SELECT `key`, `value` FROM app_store');
      const result = {};
      for (const row of rows) result[row.key] = parse(row.value);
      return result;
    },
    async get(key) {
      const [rows] = await pool.query('SELECT `value` FROM app_store WHERE `key` = ?', [key]);
      return rows.length ? parse(rows[0].value) : undefined;
    },
    async set(key, value) {
      const json = JSON.stringify(value);
      await pool.query(
        'INSERT INTO app_store (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
        [key, json, json]
      );
    },
    async remove(key) {
      await pool.query('DELETE FROM app_store WHERE `key` = ?', [key]);
    }
  };
}

function createFileStore() {
  const dir = path.join(__dirname, 'data');
  const file = path.join(dir, 'store.json');
  let cache = {};
  let writeQueue = Promise.resolve();

  const persist = () => {
    writeQueue = writeQueue.then(async () => {
      const tmp = `${file}.tmp`;
      await fs.promises.writeFile(tmp, JSON.stringify(cache));
      await fs.promises.rename(tmp, file);
    });
    return writeQueue;
  };

  return {
    kind: 'file',
    async init() {
      await fs.promises.mkdir(dir, { recursive: true });
      try {
        cache = JSON.parse(await fs.promises.readFile(file, 'utf8'));
      } catch {
        cache = {};
      }
    },
    async getAll() {
      return structuredClone(cache);
    },
    async get(key) {
      return cache[key] === undefined ? undefined : structuredClone(cache[key]);
    },
    async set(key, value) {
      cache[key] = value;
      await persist();
    },
    async remove(key) {
      delete cache[key];
      await persist();
    }
  };
}

export async function createStore() {
  if (env.STORAGE === 'file') {
    const store = createFileStore();
    await store.init();
    console.log('Storage: file lokal (server/data/store.json)');
    return store;
  }

  const mysqlStore = createMysqlStore();
  try {
    await mysqlStore.init();
    console.log('Storage: MySQL terhubung dan tabel app_store siap.');
    return mysqlStore;
  } catch (err) {
    if (MYSQL_EXPLICIT) {
      console.error('Koneksi MySQL gagal:', err.message);
      throw err;
    }
    console.warn(`MySQL lokal tidak tersedia (${err.code || err.message}). Memakai penyimpanan file lokal.`);
    const store = createFileStore();
    await store.init();
    console.log('Storage: file lokal (server/data/store.json)');
    return store;
  }
}
