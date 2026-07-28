const express = require('express');
const { getDb } = require('../models/database');
const { requireRole } = require('../middleware/auth');
const { canAccessUser } = require('../lib/userAccess');
const router = express.Router();

// Guard user-scoped resources: only the account owner or an admin may read
// another user's profile / activity. Writes a 401 when unauthenticated and a
// 403 when authenticated but not authorized, returning false so callers can
// early-return.
function ensureCanAccessUser(req, res, targetUserId) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  if (!canAccessUser(req.user, targetUserId)) {
    res.status(403).json({ error: 'You can only access your own account' });
    return false;
  }
  return true;
}

// GET /api/users — list all users (admin only)
// Exposes every account's email, so it must never be reachable anonymously.
router.get('/', requireRole('admin'), (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, email, name, role, department, year, interests, engagement_score, created_at FROM users ORDER BY name').all();
  users.forEach(u => { u.interests = JSON.parse(u.interests || '[]'); });
  res.json(users);
});

// GET /api/users/:id — get single user (self or admin)
router.get('/:id', (req, res) => {
  if (!ensureCanAccessUser(req, res, req.params.id)) return;
  const db = getDb();
  const user = db.prepare('SELECT id, email, name, role, department, year, interests, engagement_score, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.interests = JSON.parse(user.interests || '[]');
  res.json(user);
});

// GET /api/users/:id/registrations — user's registrations (self or admin)
router.get('/:id/registrations', (req, res) => {
  if (!ensureCanAccessUser(req, res, req.params.id)) return;
  const db = getDb();
  const rows = db.prepare(`
    SELECT r.*, e.title as event_title, e.slug as event_slug, e.event_type, e.start_date, e.status as event_status
    FROM registrations r
    JOIN events e ON r.event_id = e.id
    WHERE r.user_id = ?
    ORDER BY r.registered_at DESC
  `).all(req.params.id);
  res.json(rows);
});

// GET /api/users/:id/participation — participation history (self or admin)
router.get('/:id/participation', (req, res) => {
  if (!ensureCanAccessUser(req, res, req.params.id)) return;
  const db = getDb();
  const rows = db.prepare(`
    SELECT p.*, e.title as event_title
    FROM participation_log p
    JOIN events e ON p.event_id = e.id
    WHERE p.user_id = ?
    ORDER BY p.academic_year DESC
  `).all(req.params.id);
  res.json(rows);
});

module.exports = router;
