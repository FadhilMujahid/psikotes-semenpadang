import React, { useState, useEffect } from 'react';
import apiClient from '../api/apiClient.js';
import { Link } from 'react-router-dom';
import './ManageQuestions.css';

function ManageQuestions() {
  const [questions, setQuestions] = useState([]);
  const [questionType, setQuestionType] = useState('LOGIKA');
  const [questionText, setQuestionText] = useState('');
  const [choices, setChoices] = useState({ a: '', b: '', c: '', d: '', e: '' });
  const [correctAnswer, setCorrectAnswer] = useState('a');
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  // State baru untuk durasi tes
  const [duration, setDuration] = useState(30);

  // Mengambil semua data (soal dan durasi) saat komponen dimuat
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [questionsRes, durationRes] = await Promise.all([
          apiClient.get('/questions'),
          apiClient.get('/settings/duration')
        ]);
        setQuestions(questionsRes.data);
        setDuration(durationRes.data.durationInMinutes);
      } catch (error) {
        console.error('Gagal mengambil data:', error);
      }
    };
    fetchData();
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await apiClient.get('/questions');
      setQuestions(response.data);
    } catch (error) {
      console.error('Gagal mengambil daftar soal:', error);
    }
  };

  const handleSaveQuestion = async () => {
    if (!questionText || !choices.a || !choices.b) {
      alert('Pertanyaan dan minimal pilihan A & B tidak boleh kosong!');
      return;
    }

    const formData = new FormData();
    formData.append('type', questionType);
    formData.append('question', questionText);
    formData.append('options', JSON.stringify(choices));
    formData.append('answer', correctAnswer);
    if (imageFile) {
      formData.append('image', imageFile);
    }
    
    try {
      if (editingId) {
        await apiClient.put(`/questions/${editingId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        alert('Soal berhasil diperbarui!');
      } else {
        await apiClient.post('/questions', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        alert('Soal berhasil disimpan!');
      }
      resetForm();
      fetchQuestions();
    } catch (error) {
      console.error('Error saat menyimpan data:', error);
      alert('Gagal menyimpan soal.');
    }
  };

  const handleEdit = async (question) => {
    try {
      const response = await apiClient.get(`/questions/${question.id}`);
      const questionDetails = response.data;
      setEditingId(questionDetails.id);
      setQuestionType(questionDetails.question_type);
      setQuestionText(questionDetails.question_text);
      
      const choicesObject = { a: '', b: '', c: '', d: '', e: '' };
      let correctChoiceKey = '';
      questionDetails.choices.forEach((choice, index) => {
        const key = String.fromCharCode(97 + index);
        if (key in choicesObject) {
          choicesObject[key] = choice.text;
          if (choice.is_correct) {
            correctChoiceKey = key;
          }
        }
      });
      
      setChoices(choicesObject);
      setCorrectAnswer(correctChoiceKey);
      setImageFile(null);
      window.scrollTo(0, 0);
    } catch (error) {
      console.error('Gagal mengambil detail soal untuk diedit:', error);
      alert('Gagal memuat detail soal.');
    }
  };
  
  const handleDelete = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus soal ini?')) {
      try {
        await apiClient.delete(`/questions/${id}`);
        alert('Soal berhasil dihapus!');
        fetchQuestions();
      } catch (error) {
        console.error('Gagal menghapus soal:', error);
        alert('Gagal menghapus soal.');
      }
    }
  };

  const handleSaveDuration = async () => {
    try {
      await apiClient.put('/settings/duration', { durationInMinutes: duration });
      alert('Durasi berhasil diperbarui!');
    } catch (error) {
      alert('Gagal memperbarui durasi.');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setQuestionType('LOGIKA');
    setQuestionText('');
    setChoices({ a: '', b: '', c: '', d: '', e: '' });
    setCorrectAnswer('a');
    setImageFile(null);
    if (document.getElementById('image-input')) {
      document.getElementById('image-input').value = '';
    }
  };

  return (
    <div className="manage-questions-layout">
      <Link to="/admin" className="back-link">← Kembali ke Dashboard</Link>
      
      <div className="top-cards-container">
        <div className="form-card">
          <h1 className="form-title">{editingId ? 'Edit Soal' : 'Tambah Soal Baru'}</h1>
          
          <div className="form-group">
            <label>Jenis Soal</label>
            <select value={questionType} onChange={(e) => setQuestionType(e.target.value)}>
              <option value="LOGIKA">Penalaran Logika</option>
              <option value="NUMERIK">Kemampuan Numerik</option>
              <option value="VERBAL">Kemampuan Verbal</option>
              <option value="SPASIAL">Penalaran Spasial</option>
            </select>
          </div>

          <div className="form-group">
            <label>Teks Pertanyaan</label>
            <textarea 
              rows="4" 
              value={questionText} 
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Contoh: Semua mamalia menyusui..."
            ></textarea>
          </div>

          <div className="form-group">
            <label>Gambar Soal (Opsional)</label>
            <input id="image-input" type="file" onChange={(e) => setImageFile(e.target.files[0])} />
          </div>

          <div className="form-group">
            <label>Pilihan Jawaban</label>
            <input type="text" placeholder="Pilihan A" value={choices.a} onChange={(e) => setChoices({...choices, a: e.target.value})} />
            <input type="text" placeholder="Pilihan B" value={choices.b} onChange={(e) => setChoices({...choices, b: e.target.value})} />
            <input type="text" placeholder="Pilihan C" value={choices.c} onChange={(e) => setChoices({...choices, c: e.target.value})} />
            <input type="text" placeholder="Pilihan D" value={choices.d} onChange={(e) => setChoices({...choices, d: e.target.value})} />
            <input type="text" placeholder="Pilihan E" value={choices.e} onChange={(e) => setChoices({...choices, e: e.target.value})} />
          </div>

          <div className="form-group">
            <label>Kunci Jawaban</label>
            <select value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)}>
              <option value="a">A</option>
              <option value="b">B</option>
              <option value="c">C</option>
              <option value="d">D</option>
              <option value="e">E</option>
            </select>
          </div>
          
          <button className="save-button" onClick={handleSaveQuestion}>
            {editingId ? 'Perbarui Soal' : 'Simpan Soal'}
          </button>
          {editingId && (
            <button className="cancel-button" onClick={resetForm}>
              Batal Edit
            </button>
          )}
        </div>

        <div className="settings-card">
          <h2>Pengaturan Tes</h2>
          <div className="form-group">
            <label>Durasi Tes (dalam menit)</label>
            <input 
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
          <button className="save-button" onClick={handleSaveDuration}>
            Simpan Durasi
          </button>
        </div>
      </div>

      <div className="question-list-card">
        <h2>Daftar Soal</h2>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Pertanyaan</th>
              <th>Tipe</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {questions.map((q) => (
              <tr key={q.id}>
                <td>{q.id}</td>
                <td>{q.question_text.substring(0, 50)}...</td>
                <td>{q.question_type}</td>
                <td>
                  <button className="edit-btn" onClick={() => handleEdit(q)}>Edit</button>
                  <button className="delete-btn" onClick={() => handleDelete(q.id)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManageQuestions;