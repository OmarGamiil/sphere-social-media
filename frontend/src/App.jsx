import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Sidebar from './components/layout/Sidebar';
import MobileNav from './components/layout/MobileNav';

// Page Imports
import Auth from './pages/Auth';
import Home from './pages/Home';
import Search from './pages/Search';
import Notifications from './pages/Notifications';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';

// Protected layout shell wrapper
const ProtectedLayout = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-darkBg flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400 dark:text-darkBg-textMuted font-bold">Synchronizing session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-darkBg transition-colors duration-200">
      {/* Desktop Navigation Sidebar */}
      <Sidebar />
      
      {/* Scrollable Center viewport content */}
      <div className="flex-1 h-screen overflow-y-auto">
        {children}
      </div>
      
      {/* Mobile Bottom Navigation Bar */}
      <MobileNav />
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Auth page */}
        <Route path="/auth" element={<Auth />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/"
          element={
            <ProtectedLayout>
              <Home />
            </ProtectedLayout>
          }
        />
        <Route
          path="/search"
          element={
            <ProtectedLayout>
              <Search />
            </ProtectedLayout>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedLayout>
              <Notifications />
            </ProtectedLayout>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedLayout>
              <Messages />
            </ProtectedLayout>
          }
        />
        <Route
          path="/profile/:username"
          element={
            <ProtectedLayout>
              <Profile />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedLayout>
              <AdminPanel />
            </ProtectedLayout>
          }
        />

        {/* Redirect unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
