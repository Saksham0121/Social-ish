import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  clearSession,
  fetchCurrentUser,
  getStoredUser,
  login,
  loginWithGoogle,
  signup,
  updateCurrentUser
} from '../../services/authService';
import { getAuthToken } from '../../lib/api';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrapAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const user = await fetchCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error('Error restoring auth session:', error);
        clearSession();
        setCurrentUser(null);
      }

      setLoading(false);
    };

    bootstrapAuth();
  }, []);

  const handleSignup = async (payload) => {
    const user = await signup(payload);
    setCurrentUser(user);
    return user;
  };

  const handleLogin = async (payload) => {
    const user = await login(payload);
    setCurrentUser(user);
    return user;
  };

  const handleGoogleLogin = async (credential) => {
    const user = await loginWithGoogle(credential);
    setCurrentUser(user);
    return user;
  };

  const handleUpdateUser = async (payload) => {
    const user = await updateCurrentUser(payload);
    setCurrentUser(user);
    return user;
  };

  const logout = () => {
    clearSession();
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    isAuthenticated: !!currentUser,
    loading,
    signup: handleSignup,
    login: handleLogin,
    loginWithGoogle: handleGoogleLogin,
    updateUser: handleUpdateUser,
    logout,
    refreshUser: async () => {
      const user = await fetchCurrentUser();
      setCurrentUser(user);
      return user;
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
