const db = require('../database/db');

// URL se aaya id sahi positive number hai ya nahi
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// ?page=2&limit=10 ko safe numbers mein badlo
function getPaging(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit, offset: (page - 1) * limit };
}

function isValidDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function getProject(id) {
  return db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
}

// Admin sab manage karta hai, manager sirf apna project
function canManageProject(user, project) {
  return user.role === 'admin' || (user.role === 'manager' && project.created_by === user.id);
}

function canViewProject(user, project) {
  if (canManageProject(user, project)) return true;
  if (user.role === 'member') {
    return !!db
      .prepare('SELECT 1 FROM tasks WHERE project_id = ? AND assignee_id = ?')
      .get(project.id, user.id);
  }
  return false;
}

module.exports = { parseId, getPaging, isValidDate, getProject, canManageProject, canViewProject };