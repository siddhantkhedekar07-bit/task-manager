// Page khulte hi login check. Token nahi hai to login page pe bhej do.
function requireAuth(allowedRoles) {
  const user = getUser();
  if (!getToken() || !user) {
    window.location.href = 'login.html';
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    window.location.href = 'dashboard.html';
    return null;
  }
  return user;
}

// Navbar mein naam, role, logout button, aur role ke hisaab se links
function setupNavbar() {
  const user = getUser();
  document.getElementById('nav-username').textContent = user.name;
  const roleBadge = document.getElementById('nav-role');
  roleBadge.textContent = user.role;
  roleBadge.classList.add('badge-' + user.role);
  if (user.role === 'admin') document.getElementById('nav-users').classList.remove('hidden');
  document.getElementById('logout-btn').addEventListener('click', logout);
}

// Success / error popup (3 second mein gayab)
function showToast(message, type = 'success') {
  const box = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Safety: user ka likha text HTML mein daalte waqt escape karo (XSS se bachne ke liye)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : text;
  return div.innerHTML;
}

function formatDate(str) {
  if (!str) return '-';
  return new Date(str).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function statusLabel(s) {
  return { open: 'Open', in_progress: 'In Progress', completed: 'Completed' }[s] || s;
}


// ================= Shared helpers =================

function show(id) { document.getElementById(id).classList.remove('hidden'); }
function hide(id) { document.getElementById(id).classList.add('hidden'); }

function showMessage(id, text) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.classList.remove('hidden');
}

// Field ke neeche red error dikhao / hatao (text khaali ho to error hat jata hai)
function setFieldError(groupId, errorId, text) {
  const err = document.getElementById(errorId);
  const group = document.getElementById(groupId);
  if (err) err.textContent = text;
  if (group) group.classList.toggle('has-error', !!text);
}

// Search box mein har key pe API call na ho, user ruke tab ho
function debounce(fn, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ================= Task shared code =================

function statusSelectHtml(task) {
  const options = ['open', 'in_progress', 'completed']
    .map((s) => `<option value="${s}" ${task.status === s ? 'selected' : ''}>${statusLabel(s)}</option>`)
    .join('');
  return `<select class="status-select" data-id="${task.id}">${options}</select>`;
}

// Table ki ek row (showProject = tasks page pe Project column dikhana hai ya nahi)
function taskRowHtml(t, canManage, showProject) {
  const projectCell = showProject
    ? `<td><a href="project-details.html?id=${t.project_id}">${escapeHtml(t.project_name)}</a></td>`
    : '';
  const actions = canManage
    ? `<div class="actions">
         <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${t.id}">Edit</button>
         <button class="btn btn-danger btn-sm" data-action="delete" data-id="${t.id}">Delete</button>
       </div>`
    : '-';
  return `<tr>
    <td><strong>${escapeHtml(t.title)}</strong></td>
    ${projectCell}
    <td>${statusSelectHtml(t)}</td>
    <td><span class="badge badge-${t.priority}">${t.priority}</span></td>
    <td>${t.assignee_name ? escapeHtml(t.assignee_name) : '<em>Unassigned</em>'}</td>
    <td>${formatDate(t.due_date)}</td>
    <td>${actions}</td>
  </tr>`;
}

// Table ke andar status change, Edit, Delete clicks handle karta hai
function attachTaskTableHandlers(tbody, getTasks, reload) {
  tbody.addEventListener('change', async (e) => {
    if (!e.target.classList.contains('status-select')) return;
    try {
      await apiRequest('/tasks/' + e.target.dataset.id, 'PUT', { status: e.target.value });
      showToast('Status updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
    reload();
  });

  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);

    if (btn.dataset.action === 'edit') {
      const task = getTasks().find((t) => t.id === id);
      openTaskModal(task);
    }
    if (btn.dataset.action === 'delete') {
      if (!confirm('Delete this task?')) return;
      try {
        await apiRequest('/tasks/' + id, 'DELETE');
        showToast('Task deleted');
        reload();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });
}

// Assign-to dropdown mein users bharo (sirf admin/manager ke liye)
async function fillAssignees() {
  try {
    const res = await apiRequest('/users');
    const select = document.getElementById('t-assignee');
    res.data.forEach((u) => {
      const opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = u.name + ' (' + u.role + ')';
      select.appendChild(opt);
    });
  } catch (err) {
    showToast('Could not load users', 'error');
  }
}

// ---------- Task modal (create + edit dono yahi use karte hain) ----------
let taskEditingId = null;      // null = naya task, number = edit
let taskFixedProjectId = null; // project-details page pe project pehle se fix hota hai
let taskAfterSave = null;      // save ke baad kaunsa function chalana hai

function initTaskModal(afterSave) {
  taskAfterSave = afterSave;
  document.getElementById('task-cancel-btn').addEventListener('click', closeTaskModal);
  document.getElementById('task-form').addEventListener('submit', submitTaskForm);
}

function openTaskModal(task, projectId) {
  taskEditingId = task ? task.id : null;
  taskFixedProjectId = projectId || null;

  document.getElementById('task-modal-title').textContent = task ? 'Edit Task' : 'New Task';
  document.getElementById('task-form').reset();
  hide('task-form-message');
  setFieldError('t-title-group', 't-title-error', '');
  setFieldError('t-due-group', 't-due-error', '');
  setFieldError('t-project-group', 't-project-error', '');

  const projectSelect = document.getElementById('t-project'); // sirf tasks.html mein hai
  if (projectSelect) {
    projectSelect.value = task ? task.project_id : '';
    projectSelect.disabled = !!task; // edit mein project nahi badal sakte
  }

  if (task) {
    document.getElementById('t-title').value = task.title;
    document.getElementById('t-desc').value = task.description || '';
    document.getElementById('t-assignee').value = task.assignee_id || '';
    document.getElementById('t-status').value = task.status;
    document.getElementById('t-priority').value = task.priority;
    document.getElementById('t-due').value = task.due_date || '';
  }
  show('task-modal');
}

function closeTaskModal() { hide('task-modal'); }

async function submitTaskForm(event) {
  event.preventDefault();
  hide('task-form-message');

  const title = document.getElementById('t-title').value.trim();
  const projectSelect = document.getElementById('t-project');
  const projectId = projectSelect ? Number(projectSelect.value) : taskFixedProjectId;

  // Client-side validation
  let valid = true;
  if (title.length < 2 || title.length > 150) {
    setFieldError('t-title-group', 't-title-error', 'Title must be 2-150 characters');
    valid = false;
  } else {
    setFieldError('t-title-group', 't-title-error', '');
  }
  if (!taskEditingId && !projectId) {
    setFieldError('t-project-group', 't-project-error', 'Please select a project');
    valid = false;
  } else {
    setFieldError('t-project-group', 't-project-error', '');
  }
  if (!valid) return;

  const body = {
    title: title,
    description: document.getElementById('t-desc').value.trim(),
    assignee_id: document.getElementById('t-assignee').value || null,
    status: document.getElementById('t-status').value,
    priority: document.getElementById('t-priority').value,
    due_date: document.getElementById('t-due').value || null,
  };
  if (!taskEditingId) body.project_id = projectId;

  const btn = document.getElementById('task-save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';
  try {
    if (taskEditingId) {
      await apiRequest('/tasks/' + taskEditingId, 'PUT', body);
      showToast('Task updated');
    } else {
      await apiRequest('/tasks', 'POST', body);
      showToast('Task created');
    }
    closeTaskModal();
    taskAfterSave();
  } catch (err) {
    showMessage('task-form-message', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
}