import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ThumbsUp, Plus, Clock, CheckCircle, AlertCircle, Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../App';

const Library = () => {
  const { currentUser } = useContext(AuthContext);
  const [books, setBooks] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [showSuggestForm, setShowSuggestForm] = useState(false);
  const [showBorrowForm, setShowBorrowForm] = useState(false);
  const [newBook, setNewBook] = useState({ title: '', author: '', subject: '' });
  const [borrowRequest, setBorrowRequest] = useState({ bookTitle: '', author: '', semester: 'Semester 1' });

  const semesters = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'];

  useEffect(() => {
    fetchBooks();
    fetchMyRequests();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await fetch('/api/library');
      const data = await res.json();
      setBooks(data);
    } catch (e) {
      toast.error('Failed to load library data');
    }
  };

  const fetchMyRequests = async () => {
    try {
      const res = await fetch(`/api/library/borrow/user/${currentUser.id}`);
      const data = await res.json();
      setMyRequests(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSuggest = async (e) => {
    e.preventDefault();
    if (!newBook.title || !newBook.author) return;
    try {
      const res = await fetch('/api/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBook)
      });
      if (res.ok) {
        toast.success('Book suggested successfully!');
        setNewBook({ title: '', author: '', subject: '' });
        setShowSuggestForm(false);
        fetchBooks();
      }
    } catch {
      toast.error('Failed to suggest book');
    }
  };

  const handleBorrowRequest = async (e) => {
    e.preventDefault();
    if (!borrowRequest.bookTitle || !borrowRequest.author) return;

    try {
      const res = await fetch('/api/library/borrow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...borrowRequest,
          userId: currentUser.id,
          userName: currentUser.name
        })
      });
      if (res.ok) {
        toast.success(`Request for "${borrowRequest.bookTitle}" sent!`);
        setShowBorrowForm(false);
        setBorrowRequest({ bookTitle: '', author: '', semester: 'Semester 1' });
        fetchMyRequests();
      }
    } catch {
      toast.error('Request failed');
    }
  };

  const handleVote = async (id) => {
    try {
      const res = await fetch(`/api/library/${id}/vote`, { method: 'POST' });
      if (res.ok) {
        setBooks(books.map(b => b.id === id ? { ...b, votes: b.votes + 1 } : b));
      }
    } catch {
      toast.error('Failed to vote');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="page-wrapper container"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 style={{ fontSize: '3rem', marginBottom: '8px' }}>Smart <span className="gradient-text">Library</span></h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Borrow essentials or suggest the next classic.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-outline" onClick={() => setShowSuggestForm(!showSuggestForm)}>
            <Plus size={18} /> Suggest
          </button>
          <button className="btn-primary" onClick={() => setShowBorrowForm(!showBorrowForm)}>
            <Bookmark size={18} /> Borrow Book
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showSuggestForm && (
          <motion.form 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="custom-glass-panel" 
            style={{ marginBottom: '30px', padding: '24px', display: 'flex', gap: '20px', alignItems: 'flex-end', flexWrap: 'wrap' }}
            onSubmit={handleSuggest}
          >
            <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
              <label className="form-label">Suggestion Title</label>
              <input type="text" className="form-control" value={newBook.title} onChange={e => setNewBook({...newBook, title: e.target.value})} placeholder="e.g. Design Patterns" />
            </div>
            <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
              <label className="form-label">Author</label>
              <input type="text" className="form-control" value={newBook.author} onChange={e => setNewBook({...newBook, author: e.target.value})} placeholder="e.g. Gamma et al." />
            </div>
            <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
              <label className="form-label">Subject</label>
              <input type="text" className="form-control" value={newBook.subject} onChange={e => setNewBook({...newBook, subject: e.target.value})} placeholder="e.g. Computer Science" />
            </div>
            <button type="submit" className="btn-primary">Submit Suggestion</button>
          </motion.form>
        )}

        {showBorrowForm && (
          <motion.form 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="custom-glass-panel" 
            style={{ marginBottom: '30px', padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', alignItems: 'flex-end' }}
            onSubmit={handleBorrowRequest}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Book Name</label>
              <input type="text" className="form-control" value={borrowRequest.bookTitle} onChange={e => setBorrowRequest({...borrowRequest, bookTitle: e.target.value})} placeholder="Title you need..." required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Author Name</label>
              <input type="text" className="form-control" value={borrowRequest.author} onChange={e => setBorrowRequest({...borrowRequest, author: e.target.value})} placeholder="Author's name..." required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Which Semester?</label>
              <select className="form-control" value={borrowRequest.semester} onChange={e => setBorrowRequest({...borrowRequest, semester: e.target.value})}>
                {semesters.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button type="submit" className="btn-primary" style={{ padding: '12px' }}>Request Borrowing</button>
          </motion.form>
        )}
      </AnimatePresence>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '30px', alignItems: 'start' }}>
        {/* Books List */}
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '20px' }}>Community Suggestions</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {books.map((book) => (
              <motion.div key={book.id} className="custom-glass-panel hover-card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '12px' }}><BookOpen size={20} color="var(--accent-primary)" /></div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{book.title}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{book.author}</p>
                    {book.subject && (
                      <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '0.75rem', padding: '2px 8px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)' }}>
                        {book.subject}
                      </span>
                    )}
                    {book.available_copies !== undefined && (
                      <div style={{ marginTop: '8px', fontSize: '0.85rem', fontWeight: 'bold', color: book.available_copies > 0 ? '#6EE7B7' : '#FB7185' }}>
                        {book.available_copies} copies available
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}>{book.status}</span>
                  <button className="btn-outline" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleVote(book.id)}>
                    <ThumbsUp size={14} /> {book.votes}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* My Requests Tracker */}
        <div className="custom-glass-panel" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}><Clock size={20} /> My Requests</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {myRequests.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', margin: '20px 0' }}>No active requests.</p>
            ) : myRequests.map(req => (
              <div key={req.id} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{req.bookTitle}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>{req.semester} • {req.author}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {req.status === 'Approved' ? (
                    <><CheckCircle size={14} color="#6EE7B7" /> <span style={{ color: '#6EE7B7', fontWeight: 'bold', fontSize: '0.85rem' }}>Accepted (Available)</span></>
                  ) : req.status === 'Rejected' ? (
                    <><AlertCircle size={14} color="#FB7185" /> <span style={{ color: '#FB7185', fontWeight: 'bold', fontSize: '0.85rem' }}>Not Available</span></>
                  ) : (
                    <><Clock size={14} color="#FCD34D" /> <span style={{ color: '#FCD34D', fontSize: '0.85rem' }}>Awaiting Admin Review</span></>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Library;
