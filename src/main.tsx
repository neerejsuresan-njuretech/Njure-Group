import {createRoot, hydrateRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App.tsx';
import './index.css';

const root = document.getElementById('root')!;
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

// The build writes each page out in full, so there is already something to see
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
