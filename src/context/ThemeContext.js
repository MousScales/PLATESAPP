import React, { createContext, useContext, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to dark mode

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const theme = {
    isDarkMode,
    toggleTheme,
    colors: {
      background: isDarkMode ? '#0a0a0a' : '#f8f9fa',
      surface: isDarkMode ? '#1a1a1a' : '#fff',
      text: isDarkMode ? '#fff' : '#333',
      textSecondary: isDarkMode ? '#999' : '#666',
      border: isDarkMode ? '#333' : '#e9ecef',
      primary: '#667eea',
      accent: '#ff4757',
    },
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

