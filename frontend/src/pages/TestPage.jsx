import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../api/apiClient.js';
import { useNavigate } from 'react-router-dom';
import './TestPage.css';

function TestPage() {
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [username, setUsername] = useState('');
  const timerRef = useRef(null);

  // Efek untuk memuat state tes (dari session atau baru)
  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    if (storedUsername) {
      setUsername(storedUsername);
    }

    const loadTestState = () => {
      const savedStateJSON = sessionStorage.getItem('testState');
      if (savedStateJSON) {
        const savedState = JSON.parse(savedStateJSON);
        setQuestions(savedState.questions);
        setUserAnswers(savedState.userAnswers);
        setCurrentQuestionIndex(savedState.currentQuestionIndex);
        setIsLoading(false);
      } else {
        fetchNewTest();
      }
    };

    const fetchNewTest = async () => {
      try {
        const response = await apiClient.get('/questions/test');
        if (response.data.questions && response.data.questions.length > 0) {
          const fetchedQuestions = response.data.questions;
          const fetchedDuration = response.data.duration;
          
          const endTime = Date.now() + fetchedDuration * 1000;
          const initialState = {
            questions: fetchedQuestions,
            userAnswers: {},
            currentQuestionIndex: 0,
            endTime: endTime,
          };
          sessionStorage.setItem('testState', JSON.stringify(initialState));

          setQuestions(fetchedQuestions);
          setUserAnswers({});
          setCurrentQuestionIndex(0);
        }
        setIsLoading(false);
      } catch (err) {
        setError('Gagal memuat soal. Silakan coba lagi nanti.');
        setIsLoading(false);
      }
    };

    loadTestState();
  }, []);

  // Efek untuk menyimpan progres jawaban & indeks soal
  useEffect(() => {
    if (isLoading || questions.length === 0) return;
    const savedState = JSON.parse(sessionStorage.getItem('testState'));
    if (savedState) {
      const newState = {
        ...savedState,
        userAnswers: userAnswers,
        currentQuestionIndex: currentQuestionIndex,
      };
      sessionStorage.setItem('testState', JSON.stringify(newState));
    }
  }, [userAnswers, currentQuestionIndex, isLoading, questions]);

  // Efek untuk menjalankan & memantau timer
  useEffect(() => {
    if (isLoading || testResult) {
      clearInterval(timerRef.current);
      return;
    };

    const savedState = JSON.parse(sessionStorage.getItem('testState'));
    if (!savedState) return;

    // Jalankan timer segera, jangan tunggu 1 detik pertama
    const updateTimer = () => {
      const remaining = Math.max(0, Math.round((savedState.endTime - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        clearInterval(timerRef.current);
        if (!isSubmitting && !testResult) {
            handleSubmitTest(true);
        }
      }
    };
    
    updateTimer(); // Panggil sekali di awal
    timerRef.current = setInterval(updateTimer, 1000);

    return () => clearInterval(timerRef.current);
  }, [isLoading, testResult, isSubmitting]);

  const handleSelectChoice = (questionId, choiceId) => {
    setUserAnswers(prevAnswers => ({
      ...prevAnswers,
      [questionId]: choiceId,
    }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prevIndex => prevIndex + 1);
    }
  };
  
  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prevIndex => prevIndex - 1);
    }
  };

  const handleSubmitTest = async (isTimeUp = false) => {
    clearInterval(timerRef.current);
    sessionStorage.removeItem('testState'); // Hapus sesi saat submit
    setIsSubmitting(true);
    
    if (isTimeUp) {
      alert("Waktu habis! Jawaban Anda akan dikirim secara otomatis.");
    }

    const formattedAnswers = Object.keys(userAnswers).map(questionId => ({
      questionId: parseInt(questionId),
      choiceId: userAnswers[questionId],
    }));
    
    const allQuestionIds = questions.map(q => q.id);

    try {
      const response = await apiClient.post('/questions/submit', { 
        answers: formattedAnswers,
        totalQuestions: questions.length,
        allQuestionIds: allQuestionIds,
      });
      setTestResult(response.data);
    } catch (err) {
      setError('Gagal mengirim jawaban. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    if (seconds === null || seconds < 0) return '00:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return <div className="test-layout"><h2>Memuat Soal...</h2></div>;
  }
  
  if (error) {
    return <div className="test-layout"><h2>{error}</h2></div>;
  }

  if (testResult) {
    return (
      <div className="test-layout">
        <div className="test-header">
            <h2 className="test-title">Hasil Ujian Psikotes</h2>
        </div>
        <div className="result-page-container">
            <div className="result-card main-result">
                <h2 className="result-title">🎉 Tes Selesai! 🎉</h2>
                <p className="result-score">Skor Akhir Anda: <span>{testResult.skor}</span></p>
                <p className="result-detail">
                    Anda menjawab benar {testResult.jumlahBenar} dari {testResult.totalSoal} soal.
                </p>
                <button className="back-button" onClick={() => navigate('/')}>Kembali ke Halaman Login</button>
            </div>

            <div className="result-details-card">
                <h3>Detail Jawaban</h3>
                <div className="result-grid">
                    {testResult.detailedResults.map((result, index) => (
                        <div 
                            key={result.questionId}
                            className={`result-item ${result.status}`}
                            title={`Soal nomor ${index + 1}`}
                        >
                            {index + 1}
                        </div>
                    ))}
                </div>
                <div className="legend-container">
                    <div className="legend-item"><span className="legend-box correct"></span> Benar</div>
                    <div className="legend-item"><span className="legend-box incorrect"></span> Salah</div>
                    <div className="legend-item"><span className="legend-box unanswered"></span> Tidak Menjawab</div>
                </div>
            </div>
        </div>
      </div>
    );
  }
  
  if (questions.length === 0) {
      return <div className="test-layout"><h2>Tidak ada soal yang tersedia.</h2></div>;
  }

  const currentQuestion = questions[currentQuestionIndex];
  
  return (
    <div className="test-layout">
      <div className="test-header">
        <div className="user-profile">
          Halo, {username}
        </div>
        
        <div className="test-title-container">
          <img src="/logo-semen-padang.png" alt="Logo Semen Padang" className="header-logo" />
          <h2 className="test-title">Psikotes Pegawai Semen Padang</h2>
        </div>
        
        <div className={`timer ${timeLeft < 60 ? 'critical' : timeLeft < 300 ? 'warning' : ''}`}>
          <span>⏰</span>
          <span>Sisa Waktu: {formatTime(timeLeft)}</span>
        </div>
      </div>

      <div className="test-container">
        <div className="question-card">
          <div className="question-header-card">
            <span>Soal {currentQuestionIndex + 1} dari {questions.length}</span>
            <span className="question-type">{currentQuestion.question_type}</span>
          </div>
          <p className="question-text">{currentQuestion.question_text}</p>
          
          {currentQuestion.image_url && (
            <div className="question-image-container">
              <img src={currentQuestion.image_url} alt="Ilustrasi Soal" />
            </div>
          )}

          <div className="choices-container">
            {currentQuestion.choices.map(choice => (
              <button 
                key={choice.id} 
                className={`choice-button ${userAnswers[currentQuestion.id] === choice.id ? 'selected' : ''}`}
                onClick={() => handleSelectChoice(currentQuestion.id, choice.id)}
              >
                {choice.text}
              </button>
            ))}
          </div>
          <div className="navigation-buttons">
            <button 
              onClick={handlePreviousQuestion} 
              disabled={currentQuestionIndex === 0}>
              Soal Sebelumnya
            </button>
            {currentQuestionIndex < questions.length - 1 ? (
              <button onClick={handleNextQuestion}>Soal Berikutnya</button>
            ) : (
              <button onClick={() => handleSubmitTest(false)} disabled={isSubmitting} className="finish-button">
                {isSubmitting ? 'Mengirim...' : 'Selesai Tes'}
              </button>
            )}
          </div>
        </div>

        <div className="question-navigator">
          <h3>Navigasi Soal</h3>
          <div className="navigator-grid">
            {questions.map((q, index) => (
              <button 
                key={q.id}
                className={`
                  navigator-item 
                  ${userAnswers[q.id] ? 'answered' : ''}
                  ${index === currentQuestionIndex ? 'current' : ''}
                `}
                onClick={() => setCurrentQuestionIndex(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestPage;