const bcrypt = require('bcryptjs');
const db = require('./db');

const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
if (count > 0) {
  console.log('Database already has data. Seed skipped.');
  process.exit(0);
}

const insertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
);
const insertProject = db.prepare(
  'INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)'
);
const insertTask = db.prepare(
  `INSERT INTO tasks (title, description, status, priority, due_date, project_id, assignee_id)
   VALUES (?, ?, ?, ?, ?, ?, ?)`
);

const seed = db.transaction(() => {
  const hash = (p) => bcrypt.hashSync(p, 10);

  const admin   = insertUser.run('Admin User',   'admin@demo.com',   hash('Admin@123'),   'admin').lastInsertRowid;
  const manager = insertUser.run('Riya Manager', 'manager@demo.com', hash('Manager@123'), 'manager').lastInsertRowid;
  const aman    = insertUser.run('Aman Member',  'aman@demo.com',    hash('Member@123'),  'member').lastInsertRowid;
  const neha    = insertUser.run('Neha Member',  'neha@demo.com',    hash('Member@123'),  'member').lastInsertRowid;

  const p1 = insertProject.run('Website Redesign', 'Company website ka naya design', manager).lastInsertRowid;
  const p2 = insertProject.run('Mobile App Launch', 'Android app ka first release', manager).lastInsertRowid;

  insertTask.run('Design homepage', 'Figma mockup banana', 'completed', 'high', '2026-12-10', p1, aman);
  insertTask.run('Build navbar', 'Responsive navbar', 'in_progress', 'medium', '2026-12-22', p1, aman);
  insertTask.run('Write content', 'About aur Contact pages', 'open', 'low', '2026-12-28', p1, neha);
  insertTask.run('Setup Play Store', 'Developer account banana', 'open', 'high', '2026-12-25', p2, neha);
  insertTask.run('Fix login bug', 'Login crash on Android 12', 'in_progress', 'high', '2026-12-21', p2, aman);
  insertTask.run('Prepare screenshots', 'Store listing ke liye', 'open', 'medium', '2026-12-30', p2, null);
});

seed();
console.log('Seed done. Demo logins:');
console.log('  admin@demo.com   / Admin@123');
console.log('  manager@demo.com / Manager@123');
console.log('  aman@demo.com    / Member@123');