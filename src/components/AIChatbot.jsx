import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot } from 'lucide-react';

const AIChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hello! I am your AI Academic Assistant. Need help routing a query or finding resources?", sender: "ai" }
  ]);
  const [input, setInput] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { text: input, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    // Simulate AI Response
    setTimeout(() => {
      let reply = "I've routed your query to the appropriate HOD.";
      if (userMsg.text.toLowerCase().includes('library')) reply = "You can vote for new library books in the Smart Library module!";
      else if (userMsg.text.toLowerCase().includes('credits')) reply = "You earn Neural Credits by reporting actionable campus issues.";
      
      setMessages(prev => [...prev, { text: reply, sender: 'ai' }]);
    }, 1000);
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            style={styles.chatbotWindow}
          >
            <div style={styles.chatHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bot size={20} color="var(--accent-secondary)" />
                <span style={{ fontWeight: '600' }}>Academic Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} style={styles.closeBtn}>
                <X size={18} />
              </button>
            </div>

            <div style={styles.chatBody}>
              {messages.map((msg, i) => (
                <div key={i} style={{ 
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.sender === 'user' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  maxWidth: '80%',
                  fontSize: '0.9rem',
                  marginBottom: '10px'
                }}>
                  {msg.text}
                </div>
              ))}
            </div>

            <form onSubmit={handleSend} style={styles.chatFooter}>
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything..." 
                style={styles.chatInput}
              />
              <button type="submit" style={styles.sendBtn}>
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button 
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        style={styles.fab}
      >
        <MessageSquare size={24} color="#fff" />
      </motion.button>
    </>
  );
};

const styles = {
  fab: {
    position: 'fixed',
    bottom: '30px',
    right: '30px',
    width: '60px',
    height: '60px',
    borderRadius: '30px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none',
    boxShadow: '0 8px 32px rgba(99, 102, 241, 0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    zIndex: 1000
  },
  chatbotWindow: {
    position: 'fixed',
    bottom: '100px',
    right: '30px',
    width: '350px',
    height: '500px',
    background: 'rgba(3, 3, 5, 0.85)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    zIndex: 1000,
    boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
  },
  chatHeader: {
    padding: '16px',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.02)'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer'
  },
  chatBody: {
    flex: 1,
    padding: '16px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column'
  },
  chatFooter: {
    padding: '16px',
    borderTop: '1px solid rgba(255,255,255,0.05)',
    display: 'flex',
    gap: '10px'
  },
  chatInput: {
    flex: 1,
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '20px',
    padding: '10px 16px',
    color: '#fff',
    outline: 'none',
    fontSize: '0.9rem'
  },
  sendBtn: {
    background: 'var(--accent-primary)',
    border: 'none',
    width: '40px',
    height: '40px',
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#fff'
  }
};

export default AIChatbot;
