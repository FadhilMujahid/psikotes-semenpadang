// frontend/src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = () => {
  const token = localStorage.getItem('token');

  // Jika tidak ada token, tendang kembali ke halaman login
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Jika ada token, izinkan akses ke halaman (misal: AdminDashboard)
  return <Outlet />;
};

export default ProtectedRoute;