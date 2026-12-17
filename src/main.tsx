import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

const isHttpProtocol =
  window.location.protocol === 'http:' || window.location.protocol === 'https:';

if (import.meta.env.PROD && isHttpProtocol && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Registro opcional offline en producción
    });
  });
}
