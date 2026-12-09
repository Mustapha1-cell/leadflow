import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { UserProvider } from './context/UserContext';
import { DisplayCurrencyProvider } from './context/DisplayCurrencyContext';
import './styles/tokens.css';
import './styles/app.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js');
  });
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <UserProvider>
        <DisplayCurrencyProvider>
          <App />
        </DisplayCurrencyProvider>
      </UserProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
