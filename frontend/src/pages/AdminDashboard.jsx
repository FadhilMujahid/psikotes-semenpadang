import React, { useState, useEffect } from 'react';
import apiClient from '../api/apiClient.js';
import { useNavigate, Link } from 'react-router-dom';
import './AdminDashboard.css';

function AdminDashboard() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const storedUsername = localStorage.getItem('username');
        setUsername(storedUsername || 'Admin');
        const resultsResponse = await apiClient.get('/results');
        setResults(resultsResponse.data);
      } catch (error) {
        console.error('Gagal mengambil data:', error);
      }
    };
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/');
  };

  return (
    <div className="admin-layout">
      <header className="admin-header">
        <div className="header-logo-container">
          <img src="/logo-semen-padang.png" alt="Logo" className="header-logo" />
          <span className="header-title">Admin Dashboard Psikotes</span>
        </div>
        <div className="header-user-info">
          <span>Halo, {username}</span>
          <button onClick={handleLogout} className="logout-button">Logout</button>
        </div>
      </header>
      
      <main className="admin-content">
        {/* Tombol navigasi ke halaman kelola soal */}
        <div className="dashboard-actions">
          <Link to="/admin/questions" className="action-button">
            Kelola Soal Tes
          </Link>
        </div>

        <div className="admin-card">
          <h2>Hasil Tes Peserta</h2>
          <div className="results-table-container">
            <table>
              <thead>
                <tr>
                  <th>Nama Peserta</th>
                  <th>Skor</th>
                  <th>Jawaban Benar</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result, index) => (
                  <tr key={index}>
                    <td>{result.username}</td>
                    <td><span className="score-badge">{result.score}</span></td>
                    <td>{result.correct_count} / {result.total_count}</td>
                    <td>{new Date(result.submitted_at).toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;