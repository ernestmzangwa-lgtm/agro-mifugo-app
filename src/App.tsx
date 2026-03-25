import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './hooks/useAuth';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import Wallet from './pages/Wallet';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import ExpertServices from './pages/ExpertServices';
import Admin from './pages/Admin';
import Chat from './pages/Chat';
import ProfessionalServices from './pages/ProfessionalServices';
import Education from './pages/Education';
import AboutUs from './pages/AboutUs';
import Jobs from './pages/Jobs';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Layout>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/chat/:roomId" element={<Chat />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/experts" element={<ExpertServices />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/services" element={<ProfessionalServices />} />
            <Route path="/education" element={<Education />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/jobs" element={<Jobs />} />
          </Routes>
        </ErrorBoundary>
      </Layout>
        <Toaster position="top-center" richColors />
      </Router>
    </AuthProvider>
  );
}
