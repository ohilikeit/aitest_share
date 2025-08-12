import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';
import App from './App'; // App 컴포넌트는 다음 단계에서 생성됩니다.

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
