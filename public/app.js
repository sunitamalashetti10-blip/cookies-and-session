const authPanel = document.querySelector('#authPanel');
const accountPanel = document.querySelector('#accountPanel');
const loginForm = document.querySelector('#loginForm');
const registerForm = document.querySelector('#registerForm');
const switchMode = document.querySelector('#switchMode');
const switchPrompt = document.querySelector('#switchPrompt');
const notice = document.querySelector('#notice');

let registering = false;

async function api(path, options) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error || 'The request could not be completed.');
  }
  return body;
}

function showNotice(message, isError) {
  notice.textContent = message;
  notice.classList.toggle('error', Boolean(isError));
}

function showAccount(user) {
  authPanel.hidden = true;
  accountPanel.hidden = false;
  document.querySelector('#accountName').textContent = user.name;
  document.querySelector('#accountEmail').textContent = user.email;
  showNotice('', false);
}

function showForm() {
  authPanel.hidden = false;
  accountPanel.hidden = true;
}

switchMode.addEventListener('click', () => {
  registering = !registering;
  loginForm.hidden = registering;
  registerForm.hidden = !registering;
  document.querySelector('#panelTitle').textContent = registering ? 'Create your account' : 'Welcome back';
  switchPrompt.textContent = registering ? 'Already registered?' : 'New here?';
  switchMode.textContent = registering ? 'Log in instead' : 'Create an account';
  showNotice('', false);
});

for (const [form, endpoint] of [[loginForm, '/api/login'], [registerForm, '/api/register']]) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    try {
      const { user } = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(values)
      });
      showAccount(user);
    } catch (error) {
      showNotice(error.message, true);
    }
  });
}

document.querySelector('#logoutButton').addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST' });
    showForm();
    showNotice('You have logged out.', false);
  } catch (error) {
    showNotice(error.message, true);
  }
});

async function restoreSession() {
  try {
    const { user } = await api('/api/me');
    if (user) {
      showAccount(user);
    }
  } catch (error) {
    showNotice(error.message, true);
  }
}

restoreSession();
