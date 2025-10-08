import React from 'react';
import { useNavigate } from 'react-router-dom';
import './InstructionsPage.css';

function InstructionsPage() {
  const navigate = useNavigate();

  const handleStartTest = () => {
    navigate('/test');
  };

  return (
    <div className="instructions-container">
      <div className="instructions-card">
        <h1 className="instructions-title">Petunjuk Pengerjaan Psikotes</h1>
        <p className="instructions-subtitle">PT Semen Padang</p>

        <ul className="instructions-list">
          <li>Bacalah setiap pertanyaan dengan teliti dan saksama.</li>
          <li>Waktu pengerjaan tes akan dihitung mundur saat Anda menekan tombol "Mulai Tes".</li>
          <li>Pilihlah jawaban yang paling sesuai dengan diri Anda atau yang Anda anggap benar.</li>
          <li>Anda dapat kembali ke soal sebelumnya atau melompat ke nomor soal tertentu menggunakan panel navigasi.</li>
          <li>Pastikan koneksi internet Anda stabil selama pengerjaan tes.</li>
          <li>Dilarang bekerja sama atau mencari jawaban dari sumber lain.</li>
        </ul>

        <button className="start-button" onClick={handleStartTest}>
          Mulai Tes
        </button>
      </div>
    </div>
  );
}

export default InstructionsPage;