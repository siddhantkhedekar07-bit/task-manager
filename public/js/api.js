const API = '/api';

function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}
function getToken() { return localStorage.getItem('token'); }
function getUser()  { return JSON.parse(localStorage.getItem('user') || 'null'); }

function logout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

// Backend ko request bhejne ka ek hi function. Baaki saare pages isi ko use karenge.
async function apiRequest(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(API + path, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  // Token expire ho gaya ya galat hai to wapas login pe bhejo
  if (res.status === 401 && token) logout();

  // Server ne error bheja (400, 403, 404...) to usse JS error bana do
  if (!res.ok) throw new Error(data.error || 'Something went wrong');

  return data;
}