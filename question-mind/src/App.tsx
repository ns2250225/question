import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { initDb } from './lib/db';
import Layout from './components/Layout';
import Home from './pages/Home';
import Questions from './pages/Questions';
import NewQuestion from './pages/NewQuestion';
import QuestionDetail from './pages/QuestionDetail';
import Materials from './pages/Materials';
import Cognition from './pages/Cognition';
import Settings from './pages/Settings';
import { isTauri } from '@tauri-apps/api/core';

function App() {
  const [isDbReady, setIsDbReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only initialize DB if running in Tauri
    if (isTauri()) {
      initDb().then(() => setIsDbReady(true)).catch(e => {
        console.error(e);
        setError(e.toString());
      });
    } else {
      console.warn('App running in browser mode. Database features will be unavailable.');
      setIsDbReady(true); // Allow UI to render in browser for testing, though DB calls will fail
    }
  }, []);

  if (error) {
    return <div className="h-screen w-screen flex items-center justify-center text-red-500">Error: {error}</div>;
  }

  if (!isDbReady) {
    return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="questions" element={<Questions />} />
          <Route path="questions/new" element={<NewQuestion />} />
          <Route path="questions/:id" element={<QuestionDetail />} />
          <Route path="materials" element={<Materials />} />
          <Route path="cognition" element={<Cognition />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
