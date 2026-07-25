// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { authMiddleware } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const eventsRouter = require('./routes/events');
const platformRouter = require('./routes/platform');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(authMiddleware);

// Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/events', eventsRouter);
app.use('/api/platform', platformRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'Campus Flow API', version: '1.0.0' });
});

// JSON 404 for unmatched routes, then the centralized error handler.
// These must be registered after all routes; the error handler must be last.
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n  ╔══════════════════════════════════════╗`);
  console.log(`  ║  CAMPUS FLOW API — v1.0.0             ║`);
  console.log(`  ║  Running on http://localhost:${PORT}     ║`);
  console.log(`  ╚══════════════════════════════════════╝\n`);
});
