const express = require('express');
const router = express.Router();
const pool = require('../db');
const multer = require('multer');
const path = require('path');
const auth = require('../middleware/auth');

// Konfigurasi Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

// [POST] /api/questions -> Menambah soal baru
router.post('/', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' });
  
  const { type, question, answer } = req.body;
  const options = JSON.parse(req.body.options);
  const imageUrl = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : null;

  if (!type || !question || !options || !answer) {
    return res.status(400).json({ error: 'Semua field harus diisi!' });
  }
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const questionQuery = 'INSERT INTO questions(question_text, question_type, image_url) VALUES($1, $2, $3) RETURNING id';
    const questionResult = await client.query(questionQuery, [question, type, imageUrl]);
    const newQuestionId = questionResult.rows[0].id;

    const choicePromises = Object.entries(options).map(([key, value]) => {
      if (value === '') return null;
      const isCorrect = key === answer;
      const choiceQuery = 'INSERT INTO choices(question_id, choice_text, is_correct) VALUES($1, $2, $3)';
      return client.query(choiceQuery, [newQuestionId, value, isCorrect]);
    }).filter(p => p !== null);

    await Promise.all(choicePromises);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Soal berhasil disimpan!', questionId: newQuestionId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error saat menyimpan soal:', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server saat menyimpan soal' });
  } finally {
    client.release();
  }
});

// [POST] /api/questions/submit -> Menghitung skor dan memberi detail
router.post('/submit', auth, async (req, res) => {
  const { answers, totalQuestions, allQuestionIds } = req.body;
  const userId = req.user.userId;

  if (!answers || !Array.isArray(answers) || !allQuestionIds) {
    return res.status(400).json({ error: 'Format data tidak valid.' });
  }

  try {
    let jumlahBenar = 0;
    const answeredQuestionIds = answers.map(a => a.questionId);
    
    let answerMap = new Map();
    if (answeredQuestionIds.length > 0) {
      const correctAnswersQuery = 'SELECT question_id, id FROM choices WHERE is_correct = TRUE AND question_id = ANY($1::int[])';
      const { rows: correctAnswers } = await pool.query(correctAnswersQuery, [answeredQuestionIds]);
      answerMap = new Map(correctAnswers.map(row => [row.question_id, row.id]));
    }

    answers.forEach(userAnswer => {
      if (userAnswer.choiceId === answerMap.get(userAnswer.questionId)) {
        jumlahBenar++;
      }
    });

    const totalSoal = totalQuestions || 0;
    const skor = totalSoal > 0 ? (jumlahBenar / totalSoal) * 100 : 0;
    
    const detailedResults = allQuestionIds.map(questionId => {
      const userAnswer = answers.find(a => a.questionId === questionId);
      let status;
      if (!userAnswer) {
        status = 'unanswered';
      } else {
        status = userAnswer.choiceId === answerMap.get(questionId) ? 'correct' : 'incorrect';
      }
      return { questionId, status };
    });

    await pool.query(
      'INSERT INTO test_results (user_id, score, correct_count, total_count) VALUES ($1, $2, $3, $4)',
      [userId, skor, jumlahBenar, totalSoal]
    );

    res.json({
      skor: skor.toFixed(2),
      jumlahBenar,
      totalSoal,
      detailedResults,
    });
  } catch (err) {
    console.error('Error saat menghitung skor:', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
  }
});

// [GET] /api/questions -> Mengambil semua soal
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' });
  try {
    const query = 'SELECT id, question_text, question_type, image_url FROM questions ORDER BY id DESC';
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) {
    console.error('Error mengambil daftar soal:', err);
    res.status(500).json({ error: 'Kesalahan server' });
  }
});

// [GET] /api/questions/test -> Mengambil soal untuk tes
router.get('/test', auth, async (req, res) => {
  try {
    const durationResult = await pool.query("SELECT value FROM settings WHERE key = 'test_duration_seconds'");
    const testDuration = parseInt(durationResult.rows[0].value);
    const query = `
      SELECT q.id, q.question_text, q.question_type, q.image_url,
        JSON_AGG(
          JSON_BUILD_OBJECT('id', c.id, 'text', c.choice_text) ORDER BY c.id
        ) AS choices
      FROM questions q JOIN choices c ON q.id = c.question_id GROUP BY q.id ORDER BY q.id;
    `;
    const { rows } = await pool.query(query);
    const shuffledQuestions = rows.sort(() => Math.random() - 0.5);
    res.json({
      questions: shuffledQuestions,
      duration: testDuration
    });
  } catch (err) {
    console.error('Error saat mengambil soal tes:', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server saat mengambil soal' });
  }
});

// [GET] /api/questions/:id -> Mengambil detail satu soal
router.get('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' });
  const { id } = req.params;
  try {
    const query = `
      SELECT q.id, q.question_text, q.question_type, q.image_url,
        JSON_AGG(
          JSON_BUILD_OBJECT('id', c.id, 'text', c.choice_text, 'is_correct', c.is_correct) 
          ORDER BY c.id
        ) AS choices
      FROM questions q JOIN choices c ON q.id = c.question_id WHERE q.id = $1 GROUP BY q.id;
    `;
    const { rows } = await pool.query(query, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Soal tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(`Error mengambil detail soal ${id}:`, err);
    res.status(500).json({ error: 'Kesalahan server' });
  }
});

// [PUT] /api/questions/:id -> Mengedit soal
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' });
  const { id } = req.params;
  const { type, question, answer, existingImageUrl } = req.body;
  const options = JSON.parse(req.body.options);
  
  let imageUrl = (existingImageUrl === 'null' || !existingImageUrl) ? null : existingImageUrl;
  if (req.file) {
    imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE questions SET question_text = $1, question_type = $2, image_url = $3 WHERE id = $4', [question, type, imageUrl, id]);
    await client.query('DELETE FROM choices WHERE question_id = $1', [id]);
    const choicePromises = Object.entries(options).map(([key, value]) => {
      if (value === '') return null;
      const isCorrect = (key === answer);
      const choiceQuery = 'INSERT INTO choices(question_id, choice_text, is_correct) VALUES($1, $2, $3)';
      return client.query(choiceQuery, [id, value, isCorrect]);
    }).filter(p => p !== null);
    await Promise.all(choicePromises);
    await client.query('COMMIT');
    res.json({ message: 'Soal berhasil diperbarui' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error memperbarui soal:', err);
    res.status(500).json({ error: 'Kesalahan server saat memperbarui soal' });
  } finally {
    client.release();
  }
});

// [DELETE] /api/questions/:id -> Menghapus soal
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' });
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM questions WHERE id = $1', [id]);
    res.json({ message: 'Soal berhasil dihapus' });
  } catch (err) {
    console.error('Error menghapus soal:', err);
    res.status(500).json({ error: 'Kesalahan server' });
  }
});

module.exports = router;