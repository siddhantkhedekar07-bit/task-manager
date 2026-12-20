const user = requireAuth();

async function loadDashboard() {
  try {
    const res = await apiRequest('/dashboard');
    const s = res.stats;

    document.getElementById('stat-projects').textContent = s.totalProjects;
    document.getElementById('stat-open').textContent = s.openTasks;
    document.getElementById('stat-progress').textContent = s.inProgressTasks;
    document.getElementById('stat-done').textContent = s.completedTasks;
    document.getElementById('stat-total').textContent = s.totalTasks;
    document.getElementById('stat-overdue').textContent = s.overdueTasks;

    // Total Users card sirf admin ko dikhta hai
    if (res.role === 'admin') {
      document.getElementById('stat-users').textContent = s.totalUsers;
      show('users-card');
    }

    hide('loading-state');
    show('dashboard-content');
  } catch (err) {
    hide('loading-state');
    showMessage('error-state', err.message);
  }
}

if (user) {
  setupNavbar();
  document.getElementById('welcome-text').textContent = 'Hello, ' + user.name;
  loadDashboard();
}