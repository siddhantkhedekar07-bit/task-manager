const express = require('express');
const db = require('../database/db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId } = require('../utils/helpers');

const router = express.Router();
router.use(authenticate);

const ROLES = ['admin', 'manager', 'member'];

// GET /api/users?role=member (admin, manager) , task assign karne ke liye dropdown
router.get('/', authorize('admin', 'manager'), (req, res) => {
  const { role } = req.query;
  let sql = 'SELECT id, name, email, role, created_at FROM users';
  const params = [];
  if (role) {
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role filter' });
    sql += ' WHERE role = ?';
    params.push(role);
  }
  sql += ' ORDER BY name';
  res.json({ data: db.prepare(sql).all(...params) });
});

// PUT /api/users/:id/role (sirf admin)
router.put('/:id/role', authorize('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid user id' });
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot change your own role' });

  const { role } = req.body || {};
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  res.json({ message: 'Role updated' });
});

// DELETE /api/users/:id (sirf admin)
router.delete('/:id', authorize('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid user id' });
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot delete yourself' });

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    // Jis user ne projects banaye hain wo foreign key ki wajah se delete nahi hoga
    res.status(409).json({ error: 'User owns projects and cannot be deleted' });
  }
});

module.exports = router;