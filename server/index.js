import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { initDb } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

let db;
let dbPromise;

async function getDb() {
  if (!db) {
    dbPromise = dbPromise || initDb();
    db = await dbPromise;
  }
  return db;
}

app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await getDb();
    next();
  } catch (err) {
    res.status(500).json({ error: `Database initialization failed: ${err.message}` });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', dbReady: Boolean(db) });
});

// --- Authentication ---
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const id = `usr-${Date.now()}`;
  const finalRole = role || 'student';

  try {
    const existing = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    await db.run(
      'INSERT INTO users (id, name, email, password, role, credits) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, email, password, finalRole, 0]
    );
    const newUser = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  try {
    const user = await db.get('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: 'Invalid email or password.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/users/:id', async (req, res) => {
  const { name, branch, avatar } = req.body;
  try {
    await db.run(
      'UPDATE users SET name = COALESCE(?, name), branch = COALESCE(?, branch), avatar = COALESCE(?, avatar) WHERE id = ?',
      [name || null, branch !== undefined ? branch : null, avatar !== undefined ? avatar : null, req.params.id]
    );
    const updatedUser = await db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    res.json(updatedUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    // Only show users with credits > 0, ordered by credits
    const users = await db.all("SELECT * FROM users WHERE role = 'student' AND credits > 0 ORDER BY credits DESC");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Issues / Dispatch ---
app.get('/api/issues', async (req, res) => {
  try {
    const issues = await db.all('SELECT * FROM issues ORDER BY consensus DESC, date DESC');
    res.json(issues);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/issues', async (req, res) => {
  const { category, location, description, photo, priority, reported_by } = req.body;
  const id = `iss-${Date.now()}`;
  const status = 'New';
  const date = new Date().toISOString();

  try {
    await db.run(
      'INSERT INTO issues (id, category, location, description, photo, priority, status, consensus, date, reported_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, category || 'Infrastructure', location, description, photo, priority || 'Medium', status, 0, date, reported_by]
    );
    const newIssue = await db.get('SELECT * FROM issues WHERE id = ?', [id]);
    res.status(201).json(newIssue);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/issues/:id/consensus', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await db.get('SELECT * FROM issues WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Issue not found.' });

    await db.run('UPDATE issues SET consensus = consensus + 1 WHERE id = ?', [id]);
    const issue = await db.get('SELECT * FROM issues WHERE id = ?', [id]);
    if (issue && issue.consensus >= 5 && issue.priority !== 'Critical') {
      await db.run("UPDATE issues SET priority = 'Critical' WHERE id = ?", [id]);
    }
    res.json({ success: true, newPriority: issue && issue.consensus >= 5 ? 'Critical' : issue?.priority });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/issues/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const issue = await db.get('SELECT * FROM issues WHERE id = ?', [id]);
    if (!issue) return res.status(404).json({ error: 'Issue not found.' });

    await db.run('UPDATE issues SET status = ? WHERE id = ?', [status, id]);
    if (status === 'Resolved' && issue.status !== 'Resolved' && issue.reported_by) {
      await db.run('UPDATE users SET credits = credits + 50 WHERE id = ?', [issue.reported_by]);
    }
    res.json({ id, status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/issues/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM issues WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Canteen ---
app.get('/api/canteen', async (req, res) => {
  try {
    const items = await db.all('SELECT * FROM canteen_items');
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/canteen/order', async (req, res) => {
  const { userId, items, total, discount, finalPrice } = req.body;
  const id = `ord-${Date.now()}`;
  const date = new Date().toISOString();
  
  try {
    // Deduct credits if discount was applied (10:1 ratio)
    if (discount > 0) {
      const creditsToDeduct = discount * 10;
      await db.run('UPDATE users SET credits = credits - ? WHERE id = ?', [creditsToDeduct, userId]);
    }
    
    await db.run(
      'INSERT INTO canteen_orders (id, userId, items, total, discount, finalPrice, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, JSON.stringify(items), total, discount, finalPrice, date]
    );
    
    const updatedUser = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    res.status(201).json({ orderId: id, user: updatedUser });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Library Books & Borrowing ---
app.get('/api/library', async (req, res) => {
  try {
    const books = await db.all('SELECT * FROM library_books ORDER BY votes DESC');
    res.json(books);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/library', async (req, res) => {
  const { title, author, subject, available_copies } = req.body;
  const id = `bk-${Date.now()}`;
  try {
    await db.run('INSERT INTO library_books (id, title, author, subject, available_copies) VALUES (?, ?, ?, ?, ?)', [id, title, author, subject || 'General', available_copies || 0]);
    const newBook = await db.get('SELECT * FROM library_books WHERE id = ?', [id]);
    res.status(201).json(newBook);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/library/:id/status', async (req, res) => {
  try {
    await db.run('UPDATE library_books SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/library/:id/vote', async (req, res) => {
  try {
    await db.run('UPDATE library_books SET votes = votes + 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Borrowing System
app.post('/api/library/borrow', async (req, res) => {
  const { userId, userName, bookTitle, author, semester } = req.body;
  const id = `brw-${Date.now()}`;
  const date = new Date().toISOString();
  try {
    await db.run(
      'INSERT INTO borrow_requests (id, userId, userName, bookTitle, author, semester, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, userName, bookTitle, author, semester, date]
    );
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/library/borrow', async (req, res) => {
  try {
    const requests = await db.all('SELECT * FROM borrow_requests ORDER BY date DESC');
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/library/borrow/user/:userId', async (req, res) => {
  try {
    const requests = await db.all('SELECT * FROM borrow_requests WHERE userId = ? ORDER BY date DESC', [req.params.userId]);
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/library/borrow/:id/status', async (req, res) => {
  try {
    await db.run('UPDATE borrow_requests SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Campus Buzz / Reels ---
app.get('/api/reels', async (req, res) => {
  try {
    const reels = await db.all('SELECT r.*, u.name as authorName FROM reels r JOIN users u ON r.authorId = u.id ORDER BY r.id DESC');
    res.json(reels);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/reels', async (req, res) => {
  const { videoUrl, caption, category, authorId } = req.body;
  const id = `rl-${Date.now()}`;
  try {
    await db.run('INSERT INTO reels (id, videoUrl, caption, category, authorId) VALUES (?, ?, ?, ?, ?)', [id, videoUrl, caption, category || 'Cleanliness Drive', authorId]);
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/reels/:id/like', async (req, res) => {
  try {
    await db.run('UPDATE reels SET likes = likes + 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/reels/:id/comments', async (req, res) => {
  try {
    const comments = await db.all('SELECT * FROM reel_comments WHERE reelId = ? ORDER BY date ASC', [req.params.id]);
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/reels/:id/comments', async (req, res) => {
  const { userId, userName, content } = req.body;
  const id = `cmt-${Date.now()}`;
  const date = new Date().toISOString();
  try {
    await db.run(
      'INSERT INTO reel_comments (id, reelId, userId, userName, content, date) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.params.id, userId, userName, content, date]
    );
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Academics ---
app.get('/api/academics/chats', async (req, res) => {
  const { userId, role } = req.query;
  try {
    let chats;
    if (role === 'admin') {
      chats = await db.all('SELECT * FROM academic_chats ORDER BY date DESC');
    } else {
      chats = await db.all('SELECT * FROM academic_chats WHERE userId = ? ORDER BY date DESC', [userId]);
    }
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/academics/chats', async (req, res) => {
  const { userId, userName, department, year } = req.body;
  const id = `chat-${Date.now()}`;
  const date = new Date().toISOString();
  try {
    // Check for existing open chat for this user/dept/year
    const existing = await db.get(
      "SELECT * FROM academic_chats WHERE userId = ? AND department = ? AND year = ? AND status = 'Open'",
      [userId, department, year]
    );
    if (existing) return res.json(existing);

    await db.run(
      'INSERT INTO academic_chats (id, userId, userName, department, year, date) VALUES (?, ?, ?, ?, ?, ?)',
      [id, userId, userName, department, year, date]
    );
    const newChat = await db.get('SELECT * FROM academic_chats WHERE id = ?', [id]);
    res.status(201).json(newChat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/academics/chats/:id/messages', async (req, res) => {
  try {
    const messages = await db.all('SELECT * FROM academic_messages WHERE chatId = ? ORDER BY date ASC', [req.params.id]);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/academics/chats/:id/messages', async (req, res) => {
  const { senderId, senderName, senderRole, content } = req.body;
  const id = `msg-${Date.now()}`;
  const date = new Date().toISOString();
  try {
    await db.run(
      'INSERT INTO academic_messages (id, chatId, senderId, senderName, senderRole, content, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, req.params.id, senderId, senderName, senderRole, content, date]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/academics/messages/:id/pin', async (req, res) => {
  const { isPinned } = req.body;
  try {
    await db.run('UPDATE academic_messages SET isPinned = ? WHERE id = ?', [isPinned ? 1 : 0, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Polls ---
app.get('/api/polls', async (req, res) => {
  try {
    const polls = await db.all('SELECT * FROM polls ORDER BY date DESC');
    const enrichedPolls = await Promise.all(polls.map(async (poll) => {
      const votes = await db.all('SELECT optionIndex, COUNT(*) as count FROM poll_votes WHERE pollId = ? GROUP BY optionIndex', [poll.id]);
      const userVotes = await db.all('SELECT userId, optionIndex FROM poll_votes WHERE pollId = ?', [poll.id]);
      return { ...poll, options: JSON.parse(poll.options), voteCounts: votes, userVotes };
    }));
    res.json(enrichedPolls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/polls', async (req, res) => {
  const { question, options, authorId, authorName } = req.body;
  const id = `poll-${Date.now()}`;
  const date = new Date().toISOString();
  try {
    await db.run(
      'INSERT INTO polls (id, question, options, authorId, authorName, date) VALUES (?, ?, ?, ?, ?, ?)',
      [id, question, JSON.stringify(options), authorId, authorName, date]
    );
    const newPoll = await db.get('SELECT * FROM polls WHERE id = ?', [id]);
    res.status(201).json(newPoll);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/polls/:id/vote', async (req, res) => {
  const { userId, optionIndex } = req.body;
  const id = `v-${Date.now()}`;
  try {
    await db.run(
      'INSERT INTO poll_votes (id, pollId, userId, optionIndex) VALUES (?, ?, ?, ?)',
      [id, req.params.id, userId, optionIndex]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Already voted on this poll.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// --- Production Support ---
const staticPath = path.join(__dirname, '../dist');
const indexHtmlPath = path.join(staticPath, 'index.html');
app.use(express.static(staticPath));
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'API not found' });
  if (!fs.existsSync(indexHtmlPath)) {
    return res.status(503).send('Frontend build not found. Run "npm run build" first.');
  }
  res.sendFile(indexHtmlPath);
});

async function startServer() {
  try {
    await getDb();
    const server = app.listen(PORT, () => {
      console.log(`Nexus Super-App Backend running on port ${PORT}`);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`ERROR: Port ${PORT} is ALREADY in use by another process.`);
        console.error(`Please kill the existing node process and try again.`);
      } else {
        console.error('SERVER ERROR:', err);
      }
      process.exit(1);
    });

    const shutdown = async () => {
      server.close(async () => {
        if (db) await db.close();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('CRITICAL: Failed to initialize database', err);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
