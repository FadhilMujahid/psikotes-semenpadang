// backend/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const settingsRoutes = require('./routes/settings');
const resultsRoutes = require('./routes/results');
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Membuat folder 'uploads' dapat diakses secara publik
app.use('/uploads', express.static('uploads'));

// Routes
const questionRoutes = require('./routes/questions');
app.use('/api/questions', questionRoutes);

const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);
app.use('/api/results', resultsRoutes); 
app.use('/api/settings', settingsRoutes);
// Root route untuk testing
app.get('/', (req, res) => {
  res.send('API Psikotes PT. Semen Padang Berjalan!');
});

// Jalankan server
app.listen(PORT, () => {
  console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
});