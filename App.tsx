import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LoginPage } from './components/auth/LoginPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage'; // Import
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import Layout from './components/Layout';
import KanbanPage from './components/KanbanPage';
import Insights from './components/Insights';
import TrashPage from './components/TrashPage';
import SettingsPage from './components/SettingsPage';
import GeminiPage from './components/GeminiPage';
import { AdminPage } from './components/AdminPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} /> {/* New Route */}
          
          <Route element={<ProtectedRoute />}>
             <Route path="/" element={<Layout />}>
              <Route index element={<KanbanPage />} />
              <Route path="insights" element={<Insights />} />
              <Route path="trash" element={<TrashPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="gemini" element={<GeminiPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Route>
          
          {/* Catch all redirect to home (which is protected) */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
