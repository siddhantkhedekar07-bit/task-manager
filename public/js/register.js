if (getToken()) window.location.href = 'dashboard.html';

const form = document.getElementById('register-form');
const messageBox = document.getElementById('message');
const registerBtn = document.getElementById('register-btn');
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setError(groupId, errorId, text) {
  document.getElementById(errorId).textContent = text;
  document.getElementById(groupId).classList.toggle('has-error', text !== '');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  messageBox.classList.add('hidden');

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm').value;

  let valid = true;

  if (name.length < 2) {
    setError('name-group', 'name-error', 'Name must be at least 2 characters');
    valid = false;
  } else setError('name-group', 'name-error', '');

  if (!emailRegex.test(email)) {
    setError('email-group', 'email-error', 'Please enter a valid email');
    valid = false;
  } else setError('email-group', 'email-error', '');

  if (password.length < 6) {
    setError('password-group', 'password-error', 'Password must be at least 6 characters');
    valid = false;
  } else setError('password-group', 'password-error', '');

  if (confirm !== password) {
    setError('confirm-group', 'confirm-error', 'Passwords do not match');
    valid = false;
  } else setError('confirm-group', 'confirm-error', '');

  if (!valid) return;

  registerBtn.disabled = true;
  registerBtn.textContent = 'Creating account...';
  try {
    const data = await apiRequest('/auth/register', 'POST', { name, email, password });
    saveSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    messageBox.textContent = err.message;
    messageBox.classList.remove('hidden');
  } finally {
    registerBtn.disabled = false;
    registerBtn.textContent = 'Register';
  }
});