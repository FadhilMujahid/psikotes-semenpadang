// Ganti seluruh isi file frontend/src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LoginPage.css';

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      alert('Username dan password tidak boleh kosong!');
      return;
    }
    setIsLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', {
        username: username,
        password: password,
      });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('username', response.data.username);

      if (response.data.role === 'admin') {
        navigate('/admin');
      } else {
        // Ubah tujuan ke halaman instruksi
        navigate('/instructions'); // <-- PERUBAHAN DI SINI
      }
    } catch (error) {
      alert('Login Gagal! Periksa kembali username atau password Anda.');
      console.error('Login error:', error.response ? error.response.data : error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ... sisa JSX tetap sama ...
  return (
    <div className="login-container">
      <div className="login-card">
        <img src="/logo-semen-padang.png" alt="Logo Semen Padang" className="login-logo" />
        <h1 className="login-title">Portal Ujian Psikotes</h1>
        <p className="login-subtitle">PT Semen Padang</p>
        <div className="input-group">
          <label htmlFor="username">Username</label>
          <input type="text" id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Masukkan username Anda" disabled={isLoading} />
        </div>
        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password Anda" disabled={isLoading} />
        </div>
        <button className="login-button" onClick={handleLogin} disabled={isLoading}>
          {isLoading ? 'Memproses...' : 'Masuk'}
        </button>
      </div>
    </div>
  );
}

export default LoginPage;