import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layouts/Layout';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Assets from './pages/Assets';
import Templates from './pages/Templates';
import Settings from './pages/Settings';
import YouTubeSettings from './pages/YouTubeSettings';
import { SettingsProvider } from './contexts/SettingsContext';
import { EditorProvider } from './contexts/EditorContext';
import { YouTubeProvider } from './contexts/YouTubeContext';

function App() {
  return (
    <SettingsProvider>
      <YouTubeProvider>
        <EditorProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="editor/:id" element={<Editor />} />
                <Route path="assets" element={<Assets />} />
                <Route path="templates" element={<Templates />} />
                <Route path="settings" element={<Settings />} />
                <Route path="youtube" element={<YouTubeSettings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </EditorProvider>
      </YouTubeProvider>
    </SettingsProvider>
  );
}

export default App;
