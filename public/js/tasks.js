const user = requireAuth();

const LIMIT = 8;
let page = 1;
let tasks = [];
const canManage = user && user.role !== 'member';

async function loadTasks() {
  show('loading-state');
  hide('error-state');
  hide('empty-state');
  hide('table-wrap');
  hide('pagination');

  const [sort, order] = document.getElementById('sort').value.split('-');
  const params = new URLSearchParams({ page, limit: LIMIT, sort, order });

  const q = document.getElementById('search').value.trim();
  const status = document.getElementById('status-filter').value;
  const priority = document.getElementById('priority-filter').value;
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);

  try {
    const res = await apiRequest('/tasks?' + params.toString());
    tasks = res.data;

    if (tasks.length === 0 && page > 1) {
      page--;
      return loadTasks();
    }

    hide('loading-state');

    if (tasks.length === 0) {
      show('empty-state');
      return;
    }

    document.getElementById('tasks-body').innerHTML =
      tasks.map((t) => taskRowHtml(t, canManage, true)).join('');
    show('table-wrap');

    const p = res.pagination;
    if (p.totalPages > 1) {
      show('pagination');
      document.getElementById('page-info').textContent = `Page ${p.page} of ${p.totalPages}`;
      document.getElementById('prev-btn').disabled = p.page <= 1;
      document.getElementById('next-btn').disabled = p.page >= p.totalPages;
    }
  } catch (err) {
    hide('loading-state');
    showMessage('error-state', err.message);
  }
}

// Modal ke Project dropdown mein projects bharo
async function fillProjects() {
  try {
    const res = await apiRequest('/projects?limit=50&sort=name&order=asc');
    const select = document.getElementById('t-project');
    select.innerHTML = '<option value="">Select a project</option>';
    res.data.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      select.appendChild(opt);
    });
  } catch (err) {
    showToast('Could not load projects', 'error');
  }
}

function init() {
  setupNavbar();

  if (canManage) {
    show('new-task-btn');
    fillProjects();
    fillAssignees();
    initTaskModal(loadTasks);
    document.getElementById('new-task-btn').addEventListener('click', () => openTaskModal(null));
  }

  attachTaskTableHandlers(document.getElementById('tasks-body'), () => tasks, loadTasks);

  document.getElementById('search').addEventListener('input', debounce(() => { page = 1; loadTasks(); }));
  ['status-filter', 'priority-filter', 'sort'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => { page = 1; loadTasks(); });
  });

  document.getElementById('prev-btn').addEventListener('click', () => { page--; loadTasks(); });
  document.getElementById('next-btn').addEventListener('click', () => { page++; loadTasks(); });

  loadTasks();
}

if (user) init();