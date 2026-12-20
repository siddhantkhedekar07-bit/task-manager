const user = requireAuth();

const LIMIT = 6;
let page = 1;
let projects = [];     // abhi screen pe jo projects hain (edit ke liye chahiye)
let editingId = null;  // null = naya project, number = edit

async function loadProjects() {
  show('loading-state');
  hide('error-state');
  hide('empty-state');
  hide('pagination');
  document.getElementById('project-grid').innerHTML = '';

  // Dropdown ki value "name-asc" hai, usse 2 hisson mein todo
  const [sort, order] = document.getElementById('sort').value.split('-');
  const params = new URLSearchParams({ page, limit: LIMIT, sort, order });

  const q = document.getElementById('search').value.trim();
  const status = document.getElementById('status-filter').value;
  if (q) params.set('q', q);
  if (status) params.set('status', status);

  try {
    const res = await apiRequest('/projects?' + params.toString());
    projects = res.data;

    // Aakhri page ka last item delete hua to ek page peeche jao
    if (projects.length === 0 && page > 1) {
      page--;
      return loadProjects();
    }

    hide('loading-state');

    if (projects.length === 0) {
      show('empty-state');
      return;
    }

    document.getElementById('project-grid').innerHTML = projects.map(projectCardHtml).join('');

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

function projectCardHtml(p) {
  const percent = p.task_count ? Math.round((p.completed_count / p.task_count) * 100) : 0;
  const canManage = user.role !== 'member'; // manager ko sirf apne projects milte hain, admin ko sab

  const actions = canManage
    ? `<div class="actions" style="margin-top:12px">
         <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${p.id}">Edit</button>
         <button class="btn btn-danger btn-sm" data-action="delete" data-id="${p.id}">Delete</button>
       </div>`
    : '';

  return `<div class="card" style="margin-bottom:0">
    <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start">
      <h3><a href="project-details.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
      <span class="badge badge-${p.status}">${p.status}</span>
    </div>
    <p style="color:var(--muted); margin:8px 0">${escapeHtml(p.description) || 'No description'}</p>
    <div class="progress-bar"><div class="progress-fill" style="width:${percent}%"></div></div>
    <p style="font-size:0.8rem; color:var(--muted)">
      ${p.completed_count}/${p.task_count} tasks done &middot; by ${escapeHtml(p.created_by_name)}
    </p>
    ${actions}
  </div>`;
}

// ---------- Create / Edit modal ----------
function openProjectModal(project) {
  editingId = project ? project.id : null;
  document.getElementById('project-modal-title').textContent = project ? 'Edit Project' : 'New Project';
  document.getElementById('project-form').reset();
  hide('project-form-message');
  setFieldError('p-name-group', 'p-name-error', '');
  setFieldError('p-desc-group', 'p-desc-error', '');

  if (project) {
    document.getElementById('p-name').value = project.name;
    document.getElementById('p-desc').value = project.description || '';
    document.getElementById('p-status').value = project.status;
  }
  show('project-modal');
}

function closeProjectModal() { hide('project-modal'); }

async function saveProject(event) {
  event.preventDefault();
  hide('project-form-message');

  const name = document.getElementById('p-name').value.trim();
  const description = document.getElementById('p-desc').value.trim();
  const status = document.getElementById('p-status').value;

  let valid = true;
  if (name.length < 2 || name.length > 100) {
    setFieldError('p-name-group', 'p-name-error', 'Name must be 2-100 characters');
    valid = false;
  } else setFieldError('p-name-group', 'p-name-error', '');

  if (description.length > 500) {
    setFieldError('p-desc-group', 'p-desc-error', 'Description must be under 500 characters');
    valid = false;
  } else setFieldError('p-desc-group', 'p-desc-error', '');

  if (!valid) return;

  const btn = document.getElementById('project-save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';
  try {
    if (editingId) {
      await apiRequest('/projects/' + editingId, 'PUT', { name, description, status });
      showToast('Project updated');
    } else {
      await apiRequest('/projects', 'POST', { name, description, status });
      showToast('Project created');
    }
    closeProjectModal();
    loadProjects();
  } catch (err) {
    showMessage('project-form-message', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
}

function init() {
  setupNavbar();
  if (user.role !== 'member') show('new-project-btn'); // member ko button nahi

  document.getElementById('new-project-btn').addEventListener('click', () => openProjectModal(null));
  document.getElementById('project-cancel-btn').addEventListener('click', closeProjectModal);
  document.getElementById('project-form').addEventListener('submit', saveProject);

  // Search / filter / sort badle to page 1 se dobara load
  document.getElementById('search').addEventListener('input', debounce(() => { page = 1; loadProjects(); }));
  document.getElementById('status-filter').addEventListener('change', () => { page = 1; loadProjects(); });
  document.getElementById('sort').addEventListener('change', () => { page = 1; loadProjects(); });

  document.getElementById('prev-btn').addEventListener('click', () => { page--; loadProjects(); });
  document.getElementById('next-btn').addEventListener('click', () => { page++; loadProjects(); });

  // Cards ke Edit / Delete buttons
  document.getElementById('project-grid').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);

    if (btn.dataset.action === 'edit') {
      openProjectModal(projects.find((p) => p.id === id));
    }
    if (btn.dataset.action === 'delete') {
      if (!confirm('Delete this project and all its tasks?')) return;
      try {
        await apiRequest('/projects/' + id, 'DELETE');
        showToast('Project deleted');
        loadProjects();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  loadProjects();
}

if (user) init();