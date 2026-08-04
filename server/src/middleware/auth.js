const { getDb } = require('../models/database');
const { isSessionExpired } = require('../lib/session');

// Token-based auth middleware — looks up Bearer token in sessions table
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.slice(7);
  const db = getDb();
  const session = db.prepare(`
    SELECT u.*, s.expires_at AS session_expires_at FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);

  if (!session) {
    req.user = null;
    return next();
  }

  // Reject expired tokens and purge them so the table doesn't accumulate
  // dead sessions. An expired token is treated as if it were never presented.
  if (isSessionExpired(session.session_expires_at)) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    req.user = null;
    return next();
  }

  delete session.session_expires_at;
  session.interests = JSON.parse(session.interests || '[]');
  delete session.password_hash;
  req.user = session;
  next();
}

// Role-check middleware factory
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires role: ${roles.join(' or ')}` });
    }
    next();
  };
}

module.exports = { authMiddleware, requireRole };
