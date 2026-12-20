const user = requireAuth(['admin']); // admin nahi hai to dashboard pe bhej do

async function loadUsers() {
  show('loading-state');
  hide('error-state');
  hide('empty-state');
  hide('table-wrap');

  const role = document.getElementById('role-filter').value;
  const query = role ? '?role=' + role : '';

  try {
    const res = await apiRequest('/users' + query);
    hide('loading-state');

    if (res.data.length === 0) {
      show('empty-state');
      return;
    }

    document.getElementById('users-body').innerHTML = res.data.map(userRowHtml).join('');
    show('table-wrap');
  } catch (err) {
    hide('loading-state');
    showMessage('error-state', err.message);
  }
}

function userRowHtml(u) {
  const isMe = u.id === user.id;

  // Apna role / apna account admin nahi badal ya delete kar sakta
  const roleCell = isMe
    ? `<span class="badge badge-${u.role}">${u.role}</span> (you)`
    : `<select class="role-select" data-id="${u.id}">
         ${['admin', 'manager', 'member']
           .map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`)
           .join('')}
       </select>`;

  const actionCell = isMe
    ? '-'
    : `<button class="btn btn-danger btn-sm" data-action="delete" data-id="${u.id}">Delete</button>`;

  return `<tr>
    <td>${escapeHtml(u.name)}</td>
    <td>${escapeHtml(u.email)}</td>
    <td>${roleCell}</td>
    <td>${formatDate(u.created_at)}</td>
    <td>${actionCell}</td>
  </tr>`;
}

function init() {
  setupNavbar();
  document.getElementById('role-filter').addEventListener('change', loadUsers);

  const tbody = document.getElementById('users-body');

  // Role dropdown badla
  tbody.addEventListener('change', async (e) => {
    if (!e.target.classList.contains('role-select')) return;
    try {
      await apiRequest('/users/' + e.target.dataset.id + '/role', 'PUT', { role: e.target.value });
      showToast('Role updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
    loadUsers();
  });

  // Delete button
  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="delete"]');
    if (!btn) return;
    if (!confirm('Delete this user?')) return;
    try {
      await apiRequest('/users/' + btn.dataset.id, 'DELETE');
      showToast('User deleted');
      loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  loadUsers();
}

if (user) init();