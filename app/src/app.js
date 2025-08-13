// app.js
import express from 'express';
import mysql from 'mysql2/promise';
import bodyParser from 'body-parser';
import { getRdsSecret } from './getSecret.js';
import os from 'os';
import { DateTime } from 'luxon';

const app = express();
const port = 3000;
app.use(bodyParser.urlencoded({ extended: true }));

let pool;

// Initialize DB: Create DB, table, insert sample user
async function init() {
  try {
    const secret = await getRdsSecret();

    // Step 1: Connect without DB to create it
    const bootstrapConnection = await mysql.createConnection({
      host: secret.host,
      user: secret.username,
      password: secret.password,
      multipleStatements: true,
    });

    const initSQL = `
      CREATE DATABASE IF NOT EXISTS \`${secret.dbname}\`;
      USE \`${secret.dbname}\`;
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100),
        email VARCHAR(100)
      );
    `;

    await bootstrapConnection.query(initSQL);
    await bootstrapConnection.end();
    console.log(`✅ Database '${secret.dbname}' initialized`);

    // Step 2: Connect using pool
    pool = mysql.createPool({
      host: secret.host,
      user: secret.username,
      password: secret.password,
      database: secret.dbname,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    console.log('✅ MySQL connection pool created');
  } catch (err) {
    console.error('❌ Failed to initialize DB:', err);
    process.exit(1);
  }
}

app.use(async (req, res, next) => {
  if (!pool) await init();
  next();
});

app.get('/', async (req, res) => {
  try {
    const [users] = await pool.execute('SELECT * FROM users');
    const [timeResult] = await pool.execute('SELECT NOW() as now');
    const nowUTC = DateTime.fromJSDate(timeResult[0].now, { zone: 'utc' });
    const denverTime = nowUTC.setZone('America/Denver').toFormat('yyyy-LL-dd HH:mm:ss ZZZZ');
    const hostname = os.hostname();

    let html = `
      <h1>📊 User Dashboard</h1>
      <p><strong>Time (Denver):</strong> ${denverTime}</p>
      <p><strong>Hostname:</strong> ${hostname}</p>
      <p><strong>Total Users:</strong> ${users.length}</p>
      <hr>
      <a href="/add"><button>Add New User</button></a>
      <a href="/databases"><button>View Databases</button></a>
      <ul>
    `;
    users.forEach(user => {
      html += `
        <li>
          ${user.name} (${user.email})
          <a href="/edit/${user.id}"><button>Edit</button></a>
          <form action="/delete/${user.id}" method="POST" style="display:inline;">
            <button type="submit">Delete</button>
          </form>
        </li>
      `;
    });
    html += `</ul>`;

    res.send(html);
  } catch (err) {
    console.error('Error in / route:', err);
    res.status(500).send('Error loading dashboard');
  }
});

app.get('/add', (req, res) => {
  res.send(`
    <h1>Add User</h1>
    <form action="/add" method="POST">
      <label>Name:</label><br>
      <input type="text" name="name" required><br>
      <label>Email:</label><br>
      <input type="email" name="email" required><br><br>
      <button type="submit">Add</button>
    </form>
    <br><a href="/">Back</a>
  `);
});

app.post('/add', async (req, res) => {
  const { name, email } = req.body;
  try {
    await pool.execute('INSERT INTO users (name, email) VALUES (?, ?)', [name, email]);
    res.redirect('/');
  } catch {
    res.status(500).send('Error inserting user');
  }
});

app.get('/edit/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [results] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    if (results.length === 0) return res.status(404).send('User not found');
    const user = results[0];
    res.send(`
      <h1>Edit User</h1>
      <form action="/edit/${user.id}" method="POST">
        <label>Name:</label><br>
        <input type="text" name="name" value="${user.name}" required><br>
        <label>Email:</label><br>
        <input type="email" name="email" value="${user.email}" required><br><br>
        <button type="submit">💾 Save</button>
      </form>
      <br><a href="/">⬅️ Back</a>
    `);
  } catch {
    res.status(500).send('Error fetching user');
  }
});

app.post('/edit/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email } = req.body;
  try {
    await pool.execute('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, id]);
    res.redirect('/');
  } catch {
    res.status(500).send('Error updating user');
  }
});

app.post('/delete/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    res.redirect('/');
  } catch {
    res.status(500).send('Error deleting user');
  }
});

app.get('/databases', async (req, res) => {
  try {
    const [databases] = await pool.execute('SHOW DATABASES');
    let html = `<h2>📂 MySQL Databases</h2><ul>`;
    databases.forEach(row => {
      html += `<li>${row.Database}</li>`;
    });
    html += `</ul><br><a href="/"><button>Back to Dashboard</button></a>`;
    res.send(html);
  } catch {
    res.status(500).send('Error fetching databases');
  }
});

app.listen(port, async () => {
  console.log(`🚀 App listening at http://localhost:${port}`);
  await init();
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received: shutting down');
  app.close(() => {
    if (pool) pool.end();
    process.exit(0);
  });
});
