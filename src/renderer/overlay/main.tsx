import React from 'react';
import ReactDOM from 'react-dom/client';
import { HUD } from './HUD';
import '../index.css';

ReactDOM.createRoot(document.getElementById('overlay-root') as HTMLElement).render(
  <React.StrictMode>
    <HUD />
  </React.StrictMode>
);
