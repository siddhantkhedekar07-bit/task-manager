const express = require('express');
const db = require('../database/db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, getPaging, isValidDate, getProject, canManageProject } = require('../utils/helpers');

const router = express.Router();
router.use(authenticate);

const STATUSES = ['open', 'in_progress', 'completed'];
const PRIORITIES = ['low', 'medium', 'high'];
const SORT_COLUMNS = {
  created_at: 't.created_at',
  due_date: 't.due_date',
  title: 't.title',
  status: 't.status',
  priority: "CASE t.priority WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END",
};

function scopeClause(user) {
  if (user.role === 'admin') return { sql: '1=1', params: [] };
  if (user.role === 'manager') {
    return { sql: 't.project_id IN (SELECT id FROM projects WHERE created_by = ?)', params: [user.id] };
  }
  return { sql: 't.assignee_id = ?', params: [user.id] };
}

const TASK_SELECT = `
  SELECT t.*, p.name AS project_name, p.created_by AS project_owner, u.name AS assignee_name
  FROM tasks t
  JOIN projects p ON p.id = t.project_id
  LEFT JOIN users u ON u.id = t.assignee_id`;

function loadTask(id) {
  return db.prepare(`${TASK_SELECT} WHERE t.id = ?`).get(id);
}

function canManageTask(user, task) {
  return user.role === 'admin' || (user.role === 'manager' && task.project_owner === user.id);
}
function canViewTask(user, task) {
  return canManageTask(user, task) || (user.role === 'member' && task.assignee_id === user.id);
}

// Final task values check karo. Error string ya null return karta hai.
function validateTask(t) {
  if (!t.title || t.title.trim().length < 2 || t.title.trim().length > 150) {
    return 'Title must be 2-150 characters';
  }
  if (t.description && t.description.length > 1000) return 'Description too long (max 1000)';
  if (!STATUSES.includes(t.status)) return 'Invalid status';
  if (!PRIORITIES.includes(t.priority)) return 'Invalid priority';
  if (t.due_date && !isValidDate(t.due_date)) return 'due_date must be a valid date (YYYY-MM-DD)';
  if (t.assignee_id !== null && t.assignee_id !== undefined) {
    const assignee = db.prepare('SELECT id FROM users WHERE id = ?').get(t.assignee_id);
    if (!assignee) return 'Assignee does not exist';
  }
  return null;
}

// GET /api/tasks?project_id=1&status=open&priority=high&assignee_id=2&q=nav&sort=due_date&order=asc&page=1
router.get('/', (req, res) => {
  const { q, status, priority, sort, order } = req.query;
  const { page, limit, offset } = getPaging(req.query);

  const scope = scopeClause(req.user);
  const where = [scope.sql];
  const params = [...scope.params];

  if (req.query.project_id) {
    const pid = parseId(req.query.project_id);
    if (!pid) return res.status(400).json({ error: 'Invalid project_id' });
    where.push('t.project_id = ?');
    params.push(pid);
  }
  if (req.query.assignee_id) {
    const aid = parseId(req.query.assignee_id);
    if (!aid) return res.status(400).json({ error: 'Invalid assignee_id' });
    where.push('t.assignee_id = ?');
    params.push(aid);
  }
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status filter' });
    where.push('t.status = ?');
    params.push(status);
  }
  if (priority) {
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority filter' });
    where.push('t.priority = ?');
    params.push(priority);
  }
  if (q) {
    where.push('(t.title LIKE ? OR t.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  const sortCol = SORT_COLUMNS[sort] || SORT_COLUMNS.created_at;
  const sortDir = order === 'asc' ? 'ASC' : 'DESC';
  const whereSql = where.join(' AND ');

  const total = db.prepare(`SELECT COUNT(*) AS c FROM tasks t WHERE ${whereSql}`).get(...params).c;
  const rows = db
    .prepare(`${TASK_SELECT} WHERE ${whereSql} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  res.json({
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/tasks/:id
router.get('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid task id' });

  const task = loadTask(id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canViewTask(req.user, task)) return res.status(403).json({ error: 'You cannot access this task' });

  res.json({ task, canManage: canManageTask(req.user, task) });
});

// POST /api/tasks (admin, manager)
router.post('/', authorize('admin', 'manager'), (req, res) => {
  const body = req.body || {};

  const projectId = parseId(body.project_id);
  if (!projectId) return res.status(400).json({ error: 'Valid project_id is required' });

  const project = getProject(projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (!canManageProject(req.user, project)) {
    return res.status(403).json({ error: 'You can only add tasks to your own projects' });
  }

  const task = {
    title: body.title,
    description: body.description || '',
    status: body.status || 'open',
    priority: body.priority || 'medium',
    due_date: body.due_date || null,
    assignee_id: body.assignee_id ? parseId(body.assignee_id) : null,
  };
  if (body.assignee_id && !task.assignee_id) return res.status(400).json({ error: 'Invalid assignee_id' });

  const error = validateTask(task);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare(
      `INSERT INTO tasks (title, description, status, priority, due_date, project_id, assignee_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(task.title.trim(), task.description, task.status, task.priority, task.due_date, projectId, task.assignee_id);

  res.status(201).json({ task: loadTask(result.lastInsertRowid) });
});

// PUT /api/tasks/:id
router.put('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid task id' });

  const existing = loadTask(id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });
  if (!canViewTask(req.user, existing)) return res.status(403).json({ error: 'You cannot access this task' });

  const body = req.body || {};

  // Member: sirf status badal sakta hai
  if (!canManageTask(req.user, existing)) {
    if (!STATUSES.includes(body.status)) return res.status(400).json({ error: 'Valid status is required' });
    db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run(body.status, id);
    return res.json({ task: loadTask(id) });
  }

  // Admin / owner manager: baaki fields bhi badal sakta hai (jo nahi bheje wo purane rahenge)
  let assignee = existing.assignee_id;
  if ('assignee_id' in body) {
    assignee = body.assignee_id ? parseId(body.assignee_id) : null;
    if (body.assignee_id && !assignee) return res.status(400).json({ error: 'Invalid assignee_id' });
  }

  const merged = {
    title: body.title !== undefined ? body.title : existing.title,
    description: body.description !== undefined ? body.description : existing.description,
    status: body.status !== undefined ? body.status : existing.status,
    priority: body.priority !== undefined ? body.priority : existing.priority,
    due_date: body.due_date !== undefined ? body.due_date || null : existing.due_date,
    assignee_id: assignee,
  };

  const error = validateTask(merged);
  if (error) return res.status(400).json({ error });

  db.prepare(
    `UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, assignee_id = ?
     WHERE id = ?`
  ).run(merged.title.trim(), merged.description, merged.status, merged.priority, merged.due_date, merged.assignee_id, id);

  res.json({ task: loadTask(id) });
});

// DELETE /api/tasks/:id
router.delete('/:id', authorize('admin', 'manager'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid task id' });

  const task = loadTask(id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canManageTask(req.user, task)) {
    return res.status(403).json({ error: 'You can only delete tasks of your own projects' });
  }

  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  res.json({ message: 'Task deleted' });
});

module.exports = router;