require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),
  waitForConnections: true,
  connectionLimit: 10
});

app.get('/movies', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM movies ORDER BY id');
  res.json(rows);
});

app.post('/movies', async (req, res) => {
  const { title, director, genre, release_year, rating } = req.body;
  const [result] = await pool.execute(
    'INSERT INTO movies (title, director, genre, release_year, rating) VALUES (?, ?, ?, ?, ?)',
    [title, director, genre, release_year, rating]
  );
  const [rows] = await pool.query('SELECT * FROM movies WHERE id = ?', [result.insertId]);
  res.status(201).json(rows[0]);
});

app.put('/movies/:id', async (req, res) => {
  const id = req.params.id;
  const { title, director, genre, release_year, rating } = req.body;
  const fields = [];
  const values = [];
  if (title !== undefined) { fields.push('title=?'); values.push(title); }
  if (director !== undefined) { fields.push('director=?'); values.push(director); }
  if (genre !== undefined) { fields.push('genre=?'); values.push(genre); }
  if (release_year !== undefined) { fields.push('release_year=?'); values.push(release_year); }
  if (rating !== undefined) { fields.push('rating=?'); values.push(rating); }
  values.push(id);
  const sql = `UPDATE movies SET ${fields.join(', ')} WHERE id=?`;
  await pool.execute(sql, values);
  const [rows] = await pool.query('SELECT * FROM movies WHERE id=?', [id]);
  res.json(rows[0]);
});

app.delete('/movies/:id', async (req, res) => {
  await pool.execute('DELETE FROM movies WHERE id=?', [req.params.id]);
  res.json({ message: 'movie deleted' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
