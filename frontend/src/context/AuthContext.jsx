import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

const decodeJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize Auth & Theme
  useEffect(() => {
    const savedToken = localStorage.getItem('jwt_token');
    if (savedToken) {
      const decoded = decodeJwt(savedToken);
      if (decoded && decoded.exp * 1000 > Date.now()) {
        setToken(savedToken);
        setUser({
          id: decoded.userId,
          email: decoded.sub,
          role: decoded.role || 'OFFICER'
        });
      } else {
        localStorage.removeItem('jwt_token');
      }
    }

    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.className = savedTheme === 'dark' ? 'dark-theme' : 'light-theme';

    setIsInitializing(false);
  }, []);

  // Monitor Session Expiration
  useEffect(() => {
    if (!token) return;
    const decoded = decodeJwt(token);
    if (!decoded) return;

    const timeRemaining = decoded.exp * 1000 - Date.now();
    if (timeRemaining <= 0) {
      logout();
      return;
    }

    const timer = setTimeout(() => {
      alert('Your session has expired. Please log in again.');
      logout();
    }, timeRemaining);

    return () => clearTimeout(timer);
  }, [token]);

  const login = (jwtToken) => {
    localStorage.setItem('jwt_token', jwtToken);
    const decoded = decodeJwt(jwtToken);
    setToken(jwtToken);
    setUser({
      id: decoded.userId,
      email: decoded.sub,
      role: decoded.role || 'OFFICER'
    });
  };

  const logout = () => {
    localStorage.removeItem('jwt_token');
    setToken(null);
    setUser(null);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.className = newTheme === 'dark' ? 'dark-theme' : 'light-theme';
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        theme,
        isInitializing,
        isLoggedIn: !!token,
        login,
        logout,
        toggleTheme
      }}
    >
      {!isInitializing && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
