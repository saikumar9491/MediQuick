import React, { createContext, useState, useEffect, useContext } from 'react';
import { googleLogout } from '@react-oauth/google';

import { API_BASE } from '../utils/apiConfig';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('userToken') || null);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalView, setAuthModalView] = useState('login'); // 'login', 'signup', 'forgot-password'

  useEffect(() => {
    const initializeAuth = async () => {
      const savedUser = localStorage.getItem('mediQuickUser');
      const savedToken = localStorage.getItem('userToken');

      if (!savedUser || !savedToken) {
        setLoading(false);
        return;
      }

      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setToken(savedToken);
        
        // 🚀 CRITICAL OPTIMIZATION:
        // Set loading to false immediately so the user can see the products
        // while we refresh the profile in the background.
        setLoading(false);

        const res = await fetch(`${API_BASE}/api/users/profile`, {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        if (res.ok) {
          const freshData = await res.json();
          setUser(freshData);
          localStorage.setItem('mediQuickUser', JSON.stringify(freshData));
        } else if (res.status === 401) {
          // Token expired, clean up and notify
          setUser(null);
          setToken(null);
          localStorage.removeItem('mediQuickUser');
          localStorage.removeItem('userToken');
          localStorage.removeItem('mediQuickCart');
          import('react-hot-toast').then(({ default: toast }) => {
            toast.error("Session Expired. Please Login Again.");
          });
        }
      } catch (err) {
        console.error('Profile Sync Failed (Background):', err);
        // We keep the cached user for now to avoid a jarring UI jump
      }
    };

    initializeAuth();
  }, [API_BASE]);

  const login = async (userToken, userData) => {
    // Clear any leftover cart from previous sessions before setting new user
    localStorage.removeItem('mediQuickCart');
    setToken(userToken);
    localStorage.setItem('userToken', userToken);

    try {
      const res = await fetch(`${API_BASE}/api/users/profile`, {
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      });

      if (res.ok) {
        const fullProfile = await res.json();
        setUser(fullProfile);
        localStorage.setItem('mediQuickUser', JSON.stringify(fullProfile));
      } else {
        setUser(userData);
        localStorage.setItem('mediQuickUser', JSON.stringify(userData));
      }
    } catch (err) {
      console.error('Login Hub Sync Failed:', err);
      setUser(userData);
      localStorage.setItem('mediQuickUser', JSON.stringify(userData));
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mediQuickUser');
    localStorage.removeItem('userToken');
    localStorage.removeItem('mediQuickCart');
    sessionStorage.removeItem('locationPrompted');
    
    // Aggressively clear Google One Tap cooldown cookies
    const pastDate = "Thu, 01 Jan 1970 00:00:00 UTC";
    document.cookie = `g_state=; expires=${pastDate}; path=/;`;
    document.cookie = `g_state=; expires=${pastDate}; path=/; domain=localhost;`;
    document.cookie = `g_state=; expires=${pastDate}; path=/; domain=${window.location.hostname};`;
    
    // Give googleLogout a tiny bit of time to execute before redirecting
    googleLogout();
    setTimeout(() => {
      window.location.href = '/';
    }, 100);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        loading,
        setUser,
        showAuthModal,
        setShowAuthModal,
        authModalView,
        setAuthModalView
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
