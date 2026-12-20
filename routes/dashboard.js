const express = require('express');
const db = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/dashboard
router.get('/', (req, res) => {
  const user = req.user;

  let projectWhere = '1=1';
  let taskWhere = '1=1';
  let params = [];

  if (user.role === 'manager') {
    projectWhere = 'created_by = ?';
    taskWhere = 'project_id IN (SELECT id FROM projects WHERE created_by = ?)';
    params = [user.id];
  } else if (user.role === 'member') {
    projectWhere = 'id IN (SELECT project_id FROM tasks WHERE assignee_id = ?)';
    taskWhere = 'assignee_id = ?';
    params = [user.id];
  }

  const totalProjects = db.prepare(`SELECT COUNT(*) AS c FROM projects WHERE ${projectWhere}`).get(...params).c;

  const countTasks = (extra, extraParams = []) =>
    db.prepare(`SELECT COUNT(*) AS c FROM tasks WHERE ${taskWhere} ${extra}`).get(...params, ...extraParams).c;

  const today = new Date().toISOString().slice(0, 10);

  const stats = {
    totalProjects,
    totalTasks: countTasks(''),
    openTasks: countTasks("AND status = 'open'"),
    inProgressTasks: countTasks("AND status = 'in_progress'"),
    completedTasks: countTasks("AND status = 'completed'"),
    overdueTasks: countTasks("AND status != 'completed' AND due_date IS NOT NULL AND due_date < ?", [today]),
  };

  if (user.role === 'admin') {
    stats.totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  }

  res.json({ role: user.role, stats });
});

module.exports = router;