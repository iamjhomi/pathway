const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

async function getPool() {
  if (global.__mysqlPool) return global.__mysqlPool;
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
  global.__mysqlPool = pool;
  return pool;
}

app.post('/api/save-batch', async (req, res) => {
  try {
    const { batch, students } = req.body || {};
    if (!batch) return res.status(400).json({ error: 'Missing batch name' });
    if (!Array.isArray(students)) return res.status(400).json({ error: 'Students must be an array' });

    const pool = await getPool();
    // create tables if not exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS batches (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) UNIQUE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reg VARCHAR(100),
        name VARCHAR(255),
        pathway VARCHAR(32),
        verified TINYINT(1) DEFAULT 0,
        batch_id INT,
        UNIQUE KEY u_reg_batch (reg, batch_id),
        FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // upsert batch
    const [brows] = await pool.query('SELECT id FROM batches WHERE name = ?', [batch]);
    let batchId;
    if (brows.length) batchId = brows[0].id;
    else {
      const [r] = await pool.query('INSERT INTO batches (name) VALUES (?)', [batch]);
      batchId = r.insertId;
    }

    // upsert students using INSERT ... ON DUPLICATE KEY UPDATE
    const insertSql = `INSERT INTO students (reg, name, pathway, verified, batch_id) VALUES ? ON DUPLICATE KEY UPDATE name=VALUES(name), pathway=VALUES(pathway), verified=VALUES(verified)`;
    const values = students.map(s => [s.reg, s.name || '', s.pathway || null, s.verified ? 1 : 0, batchId]);
    if (values.length) await pool.query(insertSql, [values]);

    res.json({ ok: true, batchId, inserted: values.length });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('save-batch error', err);
    res.status(500).json({ error: 'Save failed', details: String(err) });
  }
});

app.get('/api/ping', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on port ${PORT}`);
});
