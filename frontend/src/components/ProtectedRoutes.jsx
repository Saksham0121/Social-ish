// src/components/ProtectedRoute.jsx
import React, { useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/authContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  // Stable object: <Navigate> re-runs whenever `state` changes identity, and a page fading out
  // keeps re-rendering, so a fresh object each render redirected in a loop.
  const state = useMemo(() => ({ from }), [from]);

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated) {
    // Remember where they were headed (e.g. an event invite link) so login can send them back.
    return <Navigate to="/login" replace state={state} />;
  }

  return children;
};

export default ProtectedRoute;
