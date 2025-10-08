// backend/routes/settings.js
const express = require('express');
const router = express.Router();
const pool = require('../db');

// [GET] /api/settings/duration -> Mengambil durasi tes saat ini
router.get('/duration', async (req, res) => {
  try {
    const result = await pool.query("SELECT value FROM settings WHERE key = 'test_duration_seconds'");
    const durationInSeconds = result.rows[0].value;
    res.json({ durationInMinutes: parseInt(durationInSeconds) / 60 });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil durasi' });
  }
});

// [PUT] /api/settings/duration -> Memperbarui durasi tes
router.put('/duration', async (req, res) => {
  const { durationInMinutes } = req.body;
  const durationInSeconds = parseInt(durationInMinutes) * 60;
  try {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'test_duration_seconds'", [durationInSeconds]);
    res.json({ message: 'Durasi tes berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui durasi' });
  }
});

module.exports = router;