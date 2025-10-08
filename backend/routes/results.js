// backend/routes/results.js
const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// [GET] /api/results -> Mengambil semua hasil tes (hanya untuk admin)
router.get('/', auth, async (req, res) => {
  // Cek apakah pengguna adalah admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  try {
    const query = `
      SELECT u.username, r.score, r.correct_count, r.total_count, r.submitted_at
      FROM test_results r
      JOIN users u ON r.user_id = u.id
      ORDER BY r.submitted_at DESC;
    `;
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil hasil tes' });
  }
});

module.exports = router;