const user = requireAuth();

// URL: project-details.html?id=3  ->  3
const projectId = Number(new URLSearchParams(window.location.search).get('id'));
let canManage = false;
let tasks = [];

async function loadProject() {
  if (!projectId) {
    hide('loading-state');
    showMessage('error-state', 'Invalid project link');
    return;
  }

  try {
    const res = await apiRequest('/projects/' + projectId);
    const p = res.project;
    canManage = res.canManage;

    document.getElementById('project-name').textContent = p.name;
    document.getElementById('project-desc').textContent = p.description || 'No description';
    document.getElementById('project-owner').textContent = p.created_by_name;
    document.getElementById('project-date').textContent = formatDate(p.created_at);
    const statusBadge = document.getElementById('project-status');
    statusBadge.textContent = p.status;
    statusBadge.classList.add('badge-' + p.status);

    hide('loading-state');
    show('project-content');

    if (canManage) {
      show('new-task-btn');
      fillAssignees();
    }
    loadTasks();
  } catch (err) {
    hide('loading-state');
    showMessage('error-state', err.message); // 403 / 404 ka message yahin dikhega
  }
}

async function loadTasks() {
  show('tasks-loading');
  hide('tasks-empty');
  hide('tasks-table-wrap');

  try {
    const res = await apiRequest(`/tasks?project_id=${projectId}&limit=50&sort=created_at&order=asc`);
    tasks = res.data;
    hide('tasks-loading');

    // Progress bar
    const done = tasks.filter((t) => t.status === 'completed').length;
    const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    document.getElementById('progress-fill').style.width = percent + '%';
    document.getElementById('progress-text').textContent = `${done} of ${tasks.length} tasks completed`;

    if (tasks.length === 0) {
      show('tasks-empty');
      return;
    }
    document.getElementById('tasks-body').innerHTML =
      tasks.map((t) => taskRowHtml(t, canManage, false)).join('');
    show('tasks-table-wrap');
  } catch (err) {
    hide('tasks-loading');
    showToast(err.message, 'error');
  }
}

function init() {
  setupNavbar();
  initTaskModal(loadTasks);
  document.getElementById('new-task-btn').addEventListener('click', () => openTaskModal(null, projectId));
  attachTaskTableHandlers(document.getElementById('tasks-body'), () => tasks, loadTasks);
  loadProject();
}

if (user) init();