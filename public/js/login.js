// Agar pehle se login hai to dashboard pe bhej do
if (getToken()) window.location.href = 'dashboard.html';

const form = document.getElementById('login-form');
const messageBox = document.getElementById('message');
const loginBtn = document.getElementById('login-btn');
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Error dikhao (text="" ho to error hata do)
function setError(groupId, errorId, text) {
  document.getElementById(errorId).textContent = text;
  document.getElementById(groupId).classList.toggle('has-error', text !== '');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault(); // page reload roko
  messageBox.classList.add('hidden');

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  // ---- Client-side validation ----
  let valid = true;
  if (!emailRegex.test(email)) {
    setError('email-group', 'email-error', 'Please enter a valid email');
    valid = false;
  } else {
    setError('email-group', 'email-error', '');
  }
  if (password === '') {
    setError('password-group', 'password-error', 'Password is required');
    valid = false;
  } else {
    setError('password-group', 'password-error', '');
  }
  if (!valid) return;

  // ---- Backend ko request ----
  loginBtn.disabled = true;
  loginBtn.textContent = 'Logging in...';
  try {
    const data = await apiRequest('/auth/login', 'POST', { email, password });
    saveSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    messageBox.textContent = err.message;
    messageBox.classList.remove('hidden');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Login';
  }
});