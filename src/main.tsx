import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installSecurityFetchInterceptor } from './lib/apiInterceptor';
import { LanguageProvider } from './components/LanguageSelector';

installSecurityFetchInterceptor();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
