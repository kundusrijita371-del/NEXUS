import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Header from './components/Header';
import Landing from './pages/Landing';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LiveFeed from './pages/LiveFeed';
import Library from './pages/Library';
import Leaderboard from './pages/Leaderboard';
import CampusBuzz from './pages/CampusBuzz';
import Canteen from './pages/Canteen';
import Academics from './pages/Academics';
import Consensus from './pages/Consensus';
import RobotMascot from './components/RobotMascot';
import DynamicBackground from './components/DynamicBackground';
import Footer from './components/Footer';
import './App.css';

export const AuthContext = React.createContext();

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [mascotMessage, setMascotMessage] = useState('');

  useEffect(() => {
    if (currentUser) {
      const tips = [
        "Welcome to the Nexus! I'm here to help.",
        "Check the Canteen for today's specials!",
        "Don't forget to return your library books on time.",
        "Use the Consensus section to vote on campus issues!",
        "Earn Neural Credits by reporting campus anomalies."
      ];
      const interval = setInterval(() => {
        setMascotMessage(tips[Math.floor(Math.random() * tips.length)]);
      }, 30000); // New tip every 30 seconds
      return () => clearInterval(interval);
    }
  }, [currentUser]);
  useEffect(() => {
    // Check session or local storage (mock for now)
    const stored = localStorage.getItem('nexus_user');
    if (stored) {
      setCurrentUser(JSON.parse(stored));
    }
  }, []);

  const login = (user) => {
    localStorage.setItem('nexus_user', JSON.stringify(user));
    setCurrentUser(user);
  };

  const logout = () => {
    localStorage.removeItem('nexus_user');
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, login, logout, setCurrentUser }}>
      <DynamicBackground />
      <Toaster position="top-right" toastOptions={{
        style: {
          background: 'rgba(20, 20, 30, 0.8)',
          color: '#fff',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }
      }} />
      <Router>
        {currentUser && <Header />}
        
        <Routes>
          <Route path="/" element={!currentUser ? <Landing /> : <Navigate to={currentUser.role === 'admin' ? '/admin' : '/student'} />} />
          
          <Route path="/student" element={currentUser?.role === 'student' ? <StudentDashboard /> : <Navigate to="/" />} />
          <Route path="/admin" element={currentUser?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />} />
          <Route path="/feed" element={currentUser ? <LiveFeed /> : <Navigate to="/" />} />
          <Route path="/library" element={currentUser ? <Library /> : <Navigate to="/" />} />
          <Route path="/leaderboard" element={currentUser ? <Leaderboard /> : <Navigate to="/" />} />
          <Route path="/buzz" element={currentUser ? <CampusBuzz /> : <Navigate to="/" />} />
          <Route path="/canteen" element={currentUser ? <Canteen /> : <Navigate to="/" />} />
          <Route path="/academics" element={currentUser ? <Academics /> : <Navigate to="/" />} />
          <Route path="/consensus" element={currentUser ? <Consensus /> : <Navigate to="/" />} />
        </Routes>

        {currentUser && currentUser.role === 'student' && <></>}
        {currentUser && <RobotMascot mode="floating" message={mascotMessage} />}
        <Footer />
      </Router>
    </AuthContext.Provider>
  );
}

export default App;
