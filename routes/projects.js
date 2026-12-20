const express = require('express');
const db = require('../database/db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, getPaging, getProject, canManageProject, canViewProject } = require('../utils/helpers');

const router = express.Router();
router.use(authenticate); // is file ke saare routes ke liye login zaroori

const STATUSES = ['active', 'completed', 'archived'];
const SORT_COLUMNS = { name: 'p.name', status: 'p.status', created_at: 'p.created_at' };

// Role ke hisaab se kaunse projects dikhne chahiye
function scopeClause(user) {
  if (user.role === 'admin') return { sql: '1=1', params: [] };
  if (user.role === 'manager') return { sql: 'p.created_by = ?', params: [user.id] };
  return { sql: 'p.id IN (SELECT project_id FROM tasks WHERE assignee_id = ?)', params: [user.id] };
}

function validateProject(body) {
  const name = (body.name || '').trim();
  const description = (body.description || '').trim();
  if (name.length < 2 || name.length > 100) return 'Name must be 2-100 characters';
  if (description.length > 500) return 'Description must be under 500 characters';
  if (body.status && !STATUSES.includes(body.status)) return 'Invalid status';
  return null;
}

// GET /api/projects?q=web&status=active&sort=name&order=asc&page=1&limit=10
router.get('/', (req, res) => {
  const { q, status, sort, order } = req.query;
  const { page, limit, offset } = getPaging(req.query);

  const scope = scopeClause(req.user);
  const where = [scope.sql];
  const params = [...scope.params];

  if (q) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status filter' });
    where.push('p.status = ?');
    params.push(status);
  }

  const sortCol = SORT_COLUMNS[sort] || 'p.created_at';
  const sortDir = order === 'asc' ? 'ASC' : 'DESC';
  const whereSql = where.join(' AND ');

  const total = db.prepare(`SELECT COUNT(*) AS c FROM projects p WHERE ${whereSql}`).get(...params).c;

  const rows = db
    .prepare(
      `SELECT p.*, u.name AS created_by_name,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed_count
       FROM projects p
       JOIN users u ON u.id = p.created_by
       WHERE ${whereSql}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  res.json({
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/projects/:id
router.get('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid project id' });

  const project = getProject(id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (!canViewProject(req.user, project)) {
    return res.status(403).json({ error: 'You cannot access this project' });
  }

  const owner = db.prepare('SELECT name FROM users WHERE id = ?').get(project.created_by);
  res.json({
    project: { ...project, created_by_name: owner ? owner.name : null },
    canManage: canManageProject(req.user, project),
  });
});

// POST /api/projects (admin, manager)
router.post('/', authorize('admin', 'manager'), (req, res) => {
  const body = req.body || {};
  const error = validateProject(body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare('INSERT INTO projects (name, description, status, created_by) VALUES (?, ?, ?, ?)')
    .run(body.name.trim(), (body.description || '').trim(), body.status || 'active', req.user.id);

  res.status(201).json({ project: getProject(result.lastInsertRowid) });
});

// PUT /api/projects/:id
router.put('/:id', authorize('admin', 'manager'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid project id' });

  const project = getProject(id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (!canManageProject(req.user, project)) {
    return res.status(403).json({ error: 'You can only edit your own projects' });
  }

  const body = req.body || {};
  const error = validateProject(body);
  if (error) return res.status(400).json({ error });

  db.prepare('UPDATE projects SET name = ?, description = ?, status = ? WHERE id = ?').run(
    body.name.trim(),
    (body.description || '').trim(),
    body.status || project.status,
    id
  );
  res.json({ project: getProject(id) });
});

// DELETE /api/projects/:id
router.delete('/:id', authorize('admin', 'manager'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid project id' });

  const project = getProject(id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (!canManageProject(req.user, project)) {
    return res.status(403).json({ error: 'You can only delete your own projects' });
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(id); // tasks CASCADE se khud delete
  res.json({ message: 'Project deleted' });
});

module.exports = router;