import { apiOrigin } from './config.js';

const form = document.querySelector('form');
const message = document.querySelector('#message');
const register = form.id === 'register';
const button = form.querySelector('button');
if (!register && location.search === '?registered') {
  message.textContent = 'Account created. Log in to open your library.';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  button.disabled = true;
  message.textContent = '';
  try {
    const response = await fetch(apiOrigin + (register ? '/api/register' : '/api/auth'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Please try again.');
    if (register) {
      location.replace('login.html?registered');
    } else {
      localStorage.setItem('auth', data.token);
      location.replace('index.html');
    }
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
