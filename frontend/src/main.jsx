import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import './index.css';

// Impor semua halaman DAN komponen proteksi
import LoginPage from './pages/LoginPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import InstructionsPage from './pages/InstructionsPage.jsx'; // <-- Impor halaman baru
import TestPage from './pages/TestPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx'; // <-- Impor komponen penjaga
import ManageQuestions from './pages/ManageQuestions.jsx';

// Konfigurasi router dengan rute terproteksi
const router = createBrowserRouter([
  {
    path: "/",
    element: <LoginPage />, // Halaman login bisa diakses semua orang
  },
  {
    // Ini adalah "wrapper" untuk semua halaman yang butuh login
    element: <ProtectedRoute />,
    children: [
      {
        path: "/admin",
        element: <AdminDashboard />,
      },

      { path: "/admin/questions", element: <ManageQuestions /> },
      
      {
        path: "/instructions", // <-- Tambahkan rute ini
        element: <InstructionsPage />,
      },
      {
        path: "/test",
        element: <TestPage />,
      },
      // Jika ada halaman lain yang butuh login, tambahkan di sini
    ],
  },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);