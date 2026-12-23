import React, { useState, useEffect, useContext, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, User, ChevronRight, Pin, PinOff, Inbox, Calendar, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../App';

const departments = ['CSE', 'IT', 'ECE', 'ME', 'EE', 'EEE', 'CE', 'CSE AI/ML', 'CSBS'];
const departmentProfessors = {
  'CSE': 'SMC', 'IT': 'SBD', 'ECE': 'ACH', 'ME': 'CG',
  'EE': 'PGG', 'EEE': 'PGG', 'CE': 'SPN', 'CSE AI/ML': 'SRS', 'CSBS': 'DG'
};
const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const Academics = () => {
  const { currentUser } = useContext(AuthContext);
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [selection, setSelection] = useState({ department: '', year: '' });
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => { fetchChats(); }, [currentUser]);

  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat.id);
      const interval = setInterval(() => fetchMessages(activeChat.id), 3000);
      return () => clearInterval(interval);
    }
  }, [activeChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchChats = async () => {
    if (!currentUser?.id) return;
    try {
      const res = await fetch(`/api/academics/chats?userId=${currentUser.id}&role=${currentUser.role}`);
      const data = await res.json();
      setChats(data);
      setLoading(false);
    } catch {
      toast.error('Failed to sync Academic Nexus');
    }
  };

  const fetchMessages = async (chatId) => {
    try {
      const res = await fetch(`/api/academics/chats/${chatId}/messages`);
      const data = await res.json();
      setMessages(data);
    } catch {
      console.error('Message sync failed');
    }
  };

  const startChat = async () => {
    if (!selection.department || !selection.year) { toast.error('Select Department and Year'); return; }
    if (!currentUser?.id) return;
    try {
      const res = await fetch('/api/academics/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, userName: currentUser.name, department: selection.department, year: selection.year })
      });
      const data = await res.json();
      setActiveChat(data);
      fetchMessages(data.id);
    } catch { toast.error('Failed to open session'); }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeChat || !currentUser?.id) return;
    try {
      const res = await fetch(`/api/academics/chats/${activeChat.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId: currentUser.id, senderName: currentUser.name, senderRole: currentUser.role, content: input })
      });
      if (res.ok) { setInput(''); fetchMessages(activeChat.id); }
    } catch { toast.error('Transmission failed'); }
  };

  const togglePin = async (msgId, currentPin) => {
    if (currentUser.role !== 'admin') return;
    try {
      const res = await fetch(`/api/academics/messages/${msgId}/pin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !currentPin })
      });
      if (res.ok) fetchMessages(activeChat.id);
    } catch { toast.error('Pin operation failed'); }
  };

  const profLabel = (dept) => departmentProfessors[dept] ? ` — ${departmentProfessors[dept]} Sir` : '';

  if (loading) return (
    <div style={{
      position: 'fixed', top: 72, left: 0, right: 0, bottom: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'var(--text-muted)', fontSize: '1rem'
    }}>
      Syncing Academic Nexus…
    </div>
  );

  return (
    /* Outer: full viewport below header */
    <div style={{
      position: 'fixed',
      top: 72, left: 0, right: 0, bottom: 0,
      display: 'flex',
      justifyContent: 'center',
      overflow: 'hidden',
    }}>
      {/* Inner: max-width + padding */}
      <div style={{
        display: 'flex',
        gap: 20,
        padding: '20px 24px',
        width: '100%',
        maxWidth: 1200,
        height: '100%',
        boxSizing: 'border-box',
      }}>

        {/* ── Sidebar ── */}
        <div className="custom-glass-panel" style={{
          width: 300,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minHeight: 0,
        }}>
          {/* Header */}
          <div style={{
            padding: '20px 20px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', gap: 10,
            flexShrink: 0,
          }}>
            <Inbox size={18} color="var(--accent-primary)" />
            <h2 style={{ fontSize: '1.05rem', margin: 0, fontWeight: 700 }}>Sessions</h2>
          </div>

          {/* Session list */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
            {currentUser.role === 'student' && chats.length === 0 && (
              <div style={{
                textAlign: 'center', color: 'var(--text-muted)',
                paddingTop: 40, fontSize: '0.85rem', lineHeight: 1.6,
              }}>
                <BookOpen size={32} color="var(--accent-primary)"
                  style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
                No active sessions.<br />Start one from the right panel.
              </div>
            )}
            {chats.map(chat => (
              <div
                key={chat.id}
                onClick={() => setActiveChat(chat)}
                style={{
                  padding: '13px 16px',
                  borderRadius: 12,
                  cursor: 'pointer',
                  marginBottom: 10,
                  background: activeChat?.id === chat.id ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
                  border: activeChat?.id === chat.id ? '1px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.06)',
                  transition: 'all 0.18s',
                }}
              >
                <p style={{ fontWeight: 700, margin: 0, fontSize: '0.87rem' }}>
                  {chat.department}{profLabel(chat.department)}
                </p>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  {chat.year} · {chat.userName}
                </p>
              </div>
            ))}
          </div>

          {/* New session button (students only) */}
          {currentUser.role === 'student' && (
            <div style={{ padding: 14, borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
              <button
                className="btn-outline"
                onClick={() => setActiveChat(null)}
                style={{ width: '100%', justifyContent: 'center', fontSize: '0.83rem', padding: '9px' }}
              >
                + New Session
              </button>
            </div>
          )}
        </div>

        {/* ── Main panel ── */}
        <div className="custom-glass-panel" style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minHeight: 0,
          minWidth: 0,
        }}>

          {!activeChat ? (
            /* ── Start session form ── */
            <div style={{
              flex: 1, display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              padding: 32,
            }}>
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                style={{ width: '100%', maxWidth: 420 }}
              >
                {/* Icon + heading */}
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(139,92,246,0.1)',
                    border: '1px solid rgba(139,92,246,0.25)',
                    borderRadius: '50%', width: 64, height: 64, marginBottom: 18,
                  }}>
                    <MessageSquare size={28} color="var(--accent-primary)" />
                  </div>
                  <h1 style={{ fontSize: '1.8rem', marginBottom: 8 }}>
                    Academic <span className="gradient-text">Hub</span>
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                    Select your department and year to open a direct channel with your professor.
                  </p>
                </div>

                <div className="form-group" style={{ marginBottom: 20 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={14} /> Department
                  </label>
                  <select
                    className="form-control"
                    value={selection.department}
                    onChange={(e) => setSelection({ ...selection, department: e.target.value })}
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d} value={d}>
                        {d}{departmentProfessors[d] ? ` — ${departmentProfessors[d]} Sir` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 28 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BookOpen size={14} /> Academic Year
                  </label>
                  <select
                    className="form-control"
                    value={selection.year}
                    onChange={(e) => setSelection({ ...selection, year: e.target.value })}
                  >
                    <option value="">Select Year</option>
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>

                <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={startChat}>
                  Open Session <ChevronRight size={18} />
                </button>
              </motion.div>
            </div>
          ) : (
            /* ── Chat view ── */
            <>
              {/* Chat header */}
              <div style={{
                padding: '15px 24px',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(255,255,255,0.02)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                flexShrink: 0,
              }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                    {activeChat.department}{profLabel(activeChat.department)} &nbsp;·&nbsp; {activeChat.year}
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Student: {activeChat.userName}
                  </p>
                </div>
                <button
                  className="btn-outline"
                  onClick={() => setActiveChat(null)}
                  style={{ padding: '6px 14px', fontSize: '0.78rem' }}
                >
                  ← Back
                </button>
              </div>

              {/* Pinned announcements */}
              {messages.some(m => m.isPinned) && (
                <div style={{ padding: '10px 24px 0', flexShrink: 0 }}>
                  {messages.filter(m => m.isPinned).map(msg => (
                    <motion.div
                      key={`pin-${msg.id}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      style={{
                        background: 'rgba(252,211,77,0.08)',
                        border: '1px solid rgba(252,211,77,0.22)',
                        borderRadius: 10, padding: '10px 14px', marginBottom: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FCD34D', fontSize: '0.7rem', fontWeight: 700, marginBottom: 4 }}>
                        <Pin size={11} fill="#FCD34D" /> PINNED
                      </div>
                      <p style={{ margin: 0, fontSize: '0.87rem' }}>{msg.content}</p>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Messages */}
              <div style={{
                flex: 1, overflowY: 'auto',
                padding: '20px 24px',
                display: 'flex', flexDirection: 'column', gap: 14,
                minHeight: 0,
              }}>
                <AnimatePresence>
                  {messages.map((msg) => {
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, x: isAdmin ? 14 : -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.18 }}
                        style={{
                          alignSelf: isAdmin ? 'flex-end' : 'flex-start',
                          maxWidth: '68%',
                          display: 'flex', flexDirection: 'column',
                          alignItems: isAdmin ? 'flex-end' : 'flex-start',
                        }}
                      >
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                          <User size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                          {msg.senderName}
                          <span style={{ marginLeft: 4, opacity: 0.6 }}>({isAdmin ? 'Admin' : 'Student'})</span>
                        </div>
                        <div style={{
                          background: isAdmin
                            ? 'linear-gradient(135deg, var(--accent-secondary), #0891b2)'
                            : 'rgba(255,255,255,0.06)',
                          padding: '11px 16px',
                          borderRadius: isAdmin ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
                          position: 'relative',
                          border: isAdmin ? 'none' : '1px solid rgba(255,255,255,0.08)',
                          fontSize: '0.9rem', lineHeight: 1.5, wordBreak: 'break-word',
                        }}>
                          {msg.content}
                          {currentUser.role === 'admin' && (
                            <button
                              onClick={() => togglePin(msg.id, msg.isPinned)}
                              title={msg.isPinned ? 'Unpin' : 'Pin'}
                              style={{
                                position: 'absolute',
                                [isAdmin ? 'left' : 'right']: -28,
                                top: '50%', transform: 'translateY(-50%)',
                                background: 'transparent', border: 'none',
                                cursor: 'pointer', padding: 0,
                                color: msg.isPinned ? '#FCD34D' : 'rgba(255,255,255,0.25)',
                              }}
                            >
                              {msg.isPinned ? <PinOff size={15} /> : <Pin size={15} />}
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={sendMessage}
                style={{
                  padding: '14px 24px',
                  borderTop: '1px solid rgba(255,255,255,0.06)',
                  background: 'rgba(255,255,255,0.01)',
                  display: 'flex', gap: 12, flexShrink: 0, alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  className="form-control"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message…"
                  style={{ flex: 1, margin: 0 }}
                />
                <button type="submit" className="btn-primary" style={{ padding: '13px 18px', flexShrink: 0 }}>
                  <Send size={18} />
                </button>
              </form>
            </>
          )}
        </div>
        {/* end main panel */}

      </div>
      {/* end inner wrapper */}
    </div>
    /* end outer fixed wrapper */
  );
};

export default Academics;
