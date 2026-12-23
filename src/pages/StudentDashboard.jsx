import React, { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, ImagePlus, Send, X, AlertTriangle, MapPin, Zap, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const StudentDashboard = () => {
  const { currentUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ description: '', location: '', photo: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // Guided Chat UI State
  const [step, setStep] = useState(1); 
  // 1: Photo/Location, 2: Description (Voice/Text), 3: Review

  const startVoiceRecording = () => {
    if (!SpeechRecognition) {
      toast.error("Your browser doesn't support Voice-to-Text.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setFormData(prev => ({ ...prev, description: prev.description + (prev.description ? ' ' : '') + transcript }));
      toast.success("Voice transcribed!");
    };

    recognition.start();
  };

  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) processFile(file);
  };
  
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) processFile(file);
  };

  const processFile = (file) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData({ ...formData, photo: event.target.result });
      toast.success('Image loaded. Ready for AI OCR scan.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!formData.location || !formData.description) {
      toast.error("Please fill required fields.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToast = toast.loading('Initiating AI Dispatch...');

    try {
      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          reported_by: currentUser.id,
          category: '', // Handled by server AI mock
          priority: 'High'
        })
      });
      
      if (!response.ok) throw new Error('Transmission failed.');

      toast.success('Dispatched to Central Command!', { id: loadingToast });
      navigate('/feed');
    } catch {
      toast.error('Failed to report. Please try again.', { id: loadingToast });
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="page-wrapper container"
      style={{ maxWidth: '800px' }}
    >
      <div style={{ marginBottom: '40px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '8px' }}>Dispatch <span className="gradient-text">Console</span></h1>
        <p style={{ color: 'var(--text-muted)' }}>Report campus anomalies using AI OCR, Voice, or Text.</p>
      </div>

      <div className="custom-glass-panel" style={{ padding: '40px' }}>
        
        {/* Step Indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', marginBottom: '40px' }}>
          <div style={{...styles.stepIndicator, color: step >= 1 ? '#fff' : 'var(--text-muted)', borderBottom: step >= 1 ? '2px solid var(--accent-primary)' : '2px solid transparent'}}>1. Visuals & Location</div>
          <div style={{...styles.stepIndicator, color: step >= 2 ? '#fff' : 'var(--text-muted)', borderBottom: step >= 2 ? '2px solid var(--accent-primary)' : '2px solid transparent'}}>2. Details & Voice</div>
          <div style={{...styles.stepIndicator, color: step === 3 ? '#fff' : 'var(--text-muted)', borderBottom: step === 3 ? '2px solid var(--accent-primary)' : '2px solid transparent'}}>3. Confirm</div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{opacity:0, x:-20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:20}}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={18} color="var(--accent-primary)" /> Exact Location
                </label>
                <input 
                  type="text" 
                  className="form-control" 
                  list="campus-locations"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder="e.g. Block C, 3rd Floor Washroom" 
                />
                <datalist id="campus-locations">
                  <option value="Main Library - Ground Floor" />
                  <option value="North Cafeteria" />
                  <option value="Administrative Block - Floor 1" />
                  <option value="Science Lab - Block B" />
                  <option value="Indoor Sports Complex" />
                  <option value="Boys Hostel - Wing A" />
                  <option value="Girls Hostel - Wing B" />
                  <option value="Central Plaza / Courtyard" />
                </datalist>
              </div>

              <div className="form-group" style={{ marginTop: '30px' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                   AI OCR Upload (Optional - helps auto-categorize)
                </label>
                {!formData.photo ? (
                  <div 
                    className="drop-zone"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <ImagePlus size={48} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
                    <p style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '8px' }}>Drag & drop evidence here</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '16px' }}>or click to browse</p>
                    <label style={{ cursor: 'pointer', ...styles.browseBtn }}>
                      Browse Files
                      <input type="file" style={{ display: 'none' }} accept="image/*" onChange={handleFileSelect} />
                    </label>
                  </div>
                ) : (
                  <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <img src={formData.photo} alt="Preview" style={{ width: '100%', maxHeight: '300px', objectFit: 'cover' }} />
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, photo: ''})}
                      style={styles.removePhotoBtn}
                    >
                      <X size={16} color="#fff" />
                    </button>
                    <div style={styles.ocrBadge}>
                      <Zap size={14} /> AI OCR Ready
                    </div>
                  </div>
                )}
              </div>

              <button className="btn-primary" style={{ width: '100%', marginTop: '20px', justifyContent: 'center' }} onClick={() => setStep(2)}>
                Next Step
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{opacity:0, x:-20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:20}}>
               <div className="form-group">
                <label className="form-label">
                  What happened? Explain to Dispatch.
                </label>
                <div style={{ position: 'relative' }}>
                  <textarea 
                    className="form-control" 
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Provide details..." 
                    rows="6"
                    style={{ resize: 'none' }}
                  ></textarea>
                  <button 
                    onClick={startVoiceRecording}
                    title="Voice to Text"
                    style={{...styles.voiceBtn, color: isListening ? '#EF4444' : 'var(--text-muted)'}}
                  >
                    <Mic size={20} /> 
                    {isListening && <span className="animate-pulse" style={{marginLeft: '8px', fontSize: '0.8rem'}}>Recording...</span>}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '20px' }}>
                <button className="btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setStep(1)}>
                  Back
                </button>
                <button className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setStep(3)}>
                  Review
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="step3" initial={{opacity:0, x:-20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:20}}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={20} color="var(--accent-secondary)" /> Pre-Dispatch Summary
                </h3>
                <p><strong>Location:</strong> {formData.location}</p>
                <p><strong>Details:</strong> {formData.description}</p>
                <p><strong>Evidence:</strong> {formData.photo ? 'Attached (AI Scanning Pending)' : 'None'}</p>
                
                <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(252, 211, 77, 0.1)', color: '#FCD34D', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <Zap size={16} /> Central Command will review this. Resolution yields Neural Credits.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '30px' }}>
                <button className="btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setStep(2)}>
                  Edit
                </button>
                <button 
                  className="btn-primary" 
                  style={{ flex: 2, justifyContent: 'center', background: 'linear-gradient(45deg, var(--accent-primary), var(--accent-secondary))' }} 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  <Send size={18} /> {isSubmitting ? 'Transmitting...' : 'Dispatch Anomaly'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
};

const styles = {
  stepIndicator: {
    padding: '10px',
    fontWeight: '600',
    fontSize: '0.95rem',
    transition: 'all 0.3s'
  },
  browseBtn: {
    background: 'rgba(255,255,255,0.1)',
    padding: '8px 16px',
    borderRadius: '20px',
    color: '#fff',
    fontSize: '0.9rem',
    fontWeight: '500',
    transition: 'background 0.2s'
  },
  removePhotoBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'rgba(0,0,0,0.6)',
    border: 'none',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    backdropFilter: 'blur(4px)'
  },
  ocrBadge: {
    position: 'absolute',
    bottom: '12px',
    left: '12px',
    background: 'rgba(99, 102, 241, 0.9)',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '0.8rem',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  voiceBtn: {
    position: 'absolute',
    bottom: '12px',
    right: '12px',
    background: 'rgba(0,0,0,0.4)',
    border: '1px solid rgba(255,255,255,0.1)',
    padding: '8px 12px',
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s',
  }
};

export default StudentDashboard;
