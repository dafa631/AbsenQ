import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const pool = mysql.createPool({
  host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
  user: process.env.MYSQLUSER || process.env.DB_USER || 'root',
  password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || '',
  database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'railway',
  port: process.env.MYSQLPORT || process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function initDb() {
  try {
    const connection = await pool.getConnection();
    await connection.query(`
      CREATE TABLE IF NOT EXISTS app_store (
        \`key\` VARCHAR(255) PRIMARY KEY,
        \`value\` LONGTEXT
      ) ENGINE=InnoDB;
    `);
    connection.release();
    console.log('Connected to MySQL and table verified.');
  } catch (err) {
    console.error('MySQL connection error:', err);
  }
}

async function seedDefaultData() {
  try {
    const [rows] = await pool.query('SELECT `key`, `value` FROM app_store');
    const existing = {};
    for (const row of rows) {
      try {
        existing[row.key] = JSON.parse(row.value);
      } catch (e) {
        existing[row.key] = row.value;
      }
    }

    const defaults = {
      presensi_school_config: {
        namaSekolah: 'SMAN 1 Teladan',
        alamatSekolah: 'Jl. Pendidikan No. 45, Kota Teladan',
        telepon: '(021) 7890123',
        website: 'sman1teladan.sch.id',
        logoUrl: '',
        tahunAjaran: '2026/2027',
        semester: 'Ganjil',
        jamMasuk: '07:00',
        toleransiKeterlambatan: '07:15',
        jamPulang: '15:00',
        hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
        kepalaSekolah: '',
        nipKepalaSekolah: ''
      },
      presensi_classes_detail: [],
      presensi_teachers: [],
      presensi_students: [],
      presensi_attendance: [],
      presensi_holidays: [],
      presensi_waconfig: {
        autoSendMasuk: false,
        autoSendPulang: false,
        templateMasuk: 'Yth. Orang Tua/Wali {nama} ({nama}), Ananda telah hadir di sekolah pada pukul {jam}. Terima kasih.',
        templatePulang: 'Yth. Orang Tua/Wali {nama} ({nama}), Ananda telah meninggalkan sekolah pada pukul {jam}. Terima kasih.'
      },
      presensi_walogs: [],
      presensi_pengajuan_izin: []
    };

    // Ensure superadmin always exists and has correct role/password
    let petugasList = existing.presensi_petugas_list || [];
    
    const superadminIndex = petugasList.findIndex(p => p.username === 'superadmin' || p.role === 'superadmin');
    const defaultSuperAdmin = {
      id: 'USR-001',
      username: 'superadmin',
      email: 'admin@sman1teladan.sch.id',
      password: await bcrypt.hash('admin123', 10),
      role: 'superadmin',
      nama: 'Super Administrator',
      guruId: null,
      statusAktif: true
    };

    if (superadminIndex === -1) {
      petugasList.unshift(defaultSuperAdmin);
    } else {
      // Force update superadmin credentials to ensure it works
      petugasList[superadminIndex] = {
        ...petugasList[superadminIndex],
        username: 'superadmin',
        role: 'superadmin',
        password: await bcrypt.hash('admin123', 10),
        statusAktif: true
      };
    }

    // Migrate other passwords if needed
    petugasList = await Promise.all(
      petugasList.map(async (p) => {
        if (p.password && !p.password.startsWith('$2b$')) {
          return { ...p, password: await bcrypt.hash(p.password, 10) };
        }
        return p;
      })
    );

    // Save petugas list
    await pool.query(
      'INSERT INTO app_store (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
      ['presensi_petugas_list', JSON.stringify(petugasList), JSON.stringify(petugasList)]
    );
    console.log(`Seeded/migrated presensi_petugas_list`);

    // Seed other default data (only if missing)
    for (const [key, value] of Object.entries(defaults)) {
      if (!existing[key]) {
        await pool.query(
          'INSERT INTO app_store (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
          [key, JSON.stringify(value), JSON.stringify(value)]
        );
        console.log(`Seeded default data for key: ${key}`);
      }
    }
  } catch (err) {
    console.error('Seed default data error:', err);
  }
}

initDb().then(seedDefaultData);

app.get('/api/data', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT `key`, `value` FROM app_store');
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

app.post('/api/data/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const value = JSON.stringify(req.body.value);
    await pool.query(
      'INSERT INTO app_store (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
      [key, value, value]
    );
    res.json({ success: true, key });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.use(express.static(path.join(__dirname, '../dist')));
app.get(/(.*)/, (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
