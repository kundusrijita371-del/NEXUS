import React, { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, GraduationCap, ShieldCheck, ArrowRight, Zap, User, Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../App';
import RobotMascot from '../components/RobotMascot';

const Landing = () => {
  const { login } = useContext(AuthContext);
  const [portal, setPortal] = useState(''); // 'student' or 'admin'
  const [authMode, setAuthMode] = useState('signin'); // 'signin' or 'signup'
  const [isLoading, setIsLoading] = useState(false);
  const [robotStatus, setRobotStatus] = useState('neutral');
  const [robotMessage, setRobotMessage] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const { name, email, password } = formData;
    
    if (!email || !password || (authMode === 'signup' && !name)) {
      toast.error('Please fill all required fields.');
      return;
    }

    setIsLoading(true);
    setRobotStatus('neutral');

    // Pre-flight validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setRobotStatus('error');
      setRobotMessage('Transmission failed. Email format is irregular!');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setRobotStatus('error');
      setRobotMessage('Security alert. Password must be at least 6 characters!');
      setIsLoading(false);
      return;
    }

    try {
      const endpoint = authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const body = authMode === 'signup' 
        ? { name, email, password, role: portal } 
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        setRobotStatus('error');
        throw new Error('Backend server is offline! Use: npm run dev:full');
      }

      const data = await res.json();
      if (!res.ok) {
        setRobotStatus('error');
        throw new Error(data.error);
      }
      
      // Role enforcement
      if (data.role !== portal) {
        setRobotStatus('error');
        throw new Error(`Unauthorized. This is the ${portal} portal.`);
      }

      setRobotStatus('success');
      setRobotMessage(authMode === 'signup' ? 'Authentication secured! Welcome to Nexus.' : `Neural link established! Welcome back, ${data.name}.`);
      
      setTimeout(() => {
        toast.success(authMode === 'signup' ? 'Account created!' : `Welcome, ${data.name}!`);
        login(data);
      }, 1000);
    } catch (err) {
      setRobotStatus('error');
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column' }}>
      
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{ textAlign: 'center', marginBottom: '40px' }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '50%', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <Rocket size={48} color="var(--accent-primary)" />
        </div>
        <h1 style={{ fontSize: '3.5rem', marginBottom: '8px' }}>Nex<span className="gradient-text">us</span></h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', maxWidth: '400px' }}>
          The Campus Super-App. Zero friction, total transparency.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!portal ? (
          <motion.div 
            key="portal-select"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}
          >
            <div 
              className="custom-glass-panel hover-card" 
              onClick={() => { setPortal('student'); setAuthMode('signin'); }}
              style={{ cursor: 'pointer', textAlign: 'center', width: '280px', padding: '40px 20px' }}
            >
              <GraduationCap size={48} color="var(--accent-primary)" style={{ margin: '0 auto 20px' }} />
              <h3>Student</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '10px' }}>For Students. Dispatch issues, earn credits, and connect.</p>
            </div>

            <div 
              className="custom-glass-panel hover-card" 
              onClick={() => { setPortal('admin'); setAuthMode('signin'); }}
              style={{ cursor: 'pointer', textAlign: 'center', width: '280px', padding: '40px 20px' }}
            >
              <ShieldCheck size={48} color="var(--accent-secondary)" style={{ margin: '0 auto 20px' }} />
              <h3>Admin</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '10px' }}>Authorized Command. Resolve anomalies and curate updates.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="auth-form"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            className="custom-glass-panel"
            style={{ width: '100%', maxWidth: '400px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
              <RobotMascot status={robotStatus} message={robotMessage} mode="hero" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <button 
                type="button" 
                className="btn-outline" 
                onClick={() => { setPortal(''); setRobotStatus('neutral'); setRobotMessage(''); }}
                style={{ padding: '8px', border: 'none' }}
              >
                &larr;
              </button>
              <h2 style={{ fontSize: '1.5rem', margin: 0 }}>
                {portal === 'student' ? 'Student' : 'Admin'}
              </h2>
            </div>

            {/* Global Auth Toggle: Only show for students */}
            {portal === 'student' ? (
              <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '4px', marginBottom: '30px' }}>
                <button 
                  onClick={() => setAuthMode('signin')}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: authMode === 'signin' ? 'var(--accent-primary)' : 'transparent', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Sign In
                </button>
                <button 
                  onClick={() => setAuthMode('signup')}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: authMode === 'signup' ? 'var(--accent-primary)' : 'transparent', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <div style={{ textAlign: 'center', marginBottom: '30px', padding: '12px', borderRadius: '12px', background: 'rgba(251, 113, 133, 0.1)', border: '1px solid rgba(251, 113, 133, 0.2)', color: '#FB7185', fontWeight: 'bold', fontSize: '0.85rem' }}>
                Authorized Personnel Only
              </div>
            )}

            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {authMode === 'signup' && portal === 'student' && (
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={16} /> Full Name
                  </label>
                  <input 
                    type="text" 
                    name="name"
                    className="form-control" 
                    placeholder="Alice Freeman" 
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              )}
              
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={16} /> {portal === 'admin' ? 'Command Email' : 'Email Address'}
                </label>
                <input 
                  type="email" 
                  name="email"
                  className="form-control" 
                  placeholder={portal === 'admin' ? 'subhamdey123@gmail.com' : 'alice@nexus.edu'}
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Lock size={16} /> {authMode === 'signup' ? 'Create Password' : 'Password'}
                </label>
                <input 
                  type="password" 
                  name="password"
                  className="form-control" 
                  placeholder="••••••••" 
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <button type="submit" className="btn-primary" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}>
                {isLoading ? 'Decrypting...' : (authMode === 'signup' ? 'Create Account' : 'Engage Portal')} <ArrowRight size={18} />
              </button>
            </form>

            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '24px' }}>
              <Zap size={14} style={{ verticalAlign: 'middle', marginRight: '4px', color: '#FCD34D' }} />
              Secure Neural Access
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Landing;
