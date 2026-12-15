import { apiOrigin } from './config.js';

const form = document.querySelector('#song-form');
const list = document.querySelector('#songs');
const status = document.querySelector('#status');
const save = document.querySelector('#save');
const cancel = document.querySelector('#cancel');
let editingId = null;
let busy = false;

function logout() {
  localStorage.removeItem('auth');
  location.replace('login.html');
}

document.querySelector('#logout').addEventListener('click', logout);
window.addEventListener('storage', event => {
  if (event.key === 'auth') location.reload();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

async function authorized(path, options = {}) {
  const response = await fetch(apiOrigin + '/api' + path, {
    ...options,
    headers: { ...options.headers, 'X-Auth': localStorage.getItem('auth') || '' }
  });
  if (response.status === 401) {
    logout();
    throw new Error('Please log in again.');
  }
  return response;
}

async function request(path = '', options) {
  const response = await authorized('/songs' + path, options);
  if (response.status === 204) return;

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The song request failed.');
  return data;
}

function resetForm() {
  form.reset();
  editingId = null;
  cancel.hidden = true;
  save.textContent = 'Add song';
}

function action(label, className, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = 'btn btn-sm ' + className;
  button.addEventListener('click', handler);
  return button;
}

async function refreshSongs() {
  const songs = await request();
  list.replaceChildren(...songs.map(song => {
    const item = document.createElement('li');
    item.className = 'list-group-item';
    const title = document.createElement('strong');
    title.textContent = song.title;
    const details = document.createElement('p');
    details.textContent = [song.artist, song.releaseDate?.slice(0, 10), song.genre?.join(', '),
      song.popularity && ('Popularity ' + song.popularity + '/10')].filter(Boolean).join(' · ');
    const edit = action('Edit', 'btn-outline-primary me-2', () => run(async () => {
      const current = await request('/' + song._id);
      editingId = current._id;
      form.elements.title.value = current.title;
      form.elements.artist.value = current.artist ?? '';
      form.elements.popularity.value = current.popularity ?? '';
      form.elements.releaseDate.value = current.releaseDate?.slice(0, 10) ?? '';
      form.elements.genre.value = current.genre?.join(', ') ?? '';
      save.textContent = 'Save changes';
      cancel.hidden = false;
      form.elements.title.focus();
    }));
    const remove = action('Delete', 'btn-outline-danger', () => {
      if (!window.confirm('Delete ' + song.title + '?')) return;
      run(async () => {
        await request('/' + song._id, { method: 'DELETE' });
        if (editingId === song._id) resetForm();
        await refreshSongs();
      });
    });
    item.append(title, details, edit, remove);
    return item;
  }));
  status.textContent = songs.length ? '' : 'No songs yet.';
}

async function run(task) {
  if (busy) return;
  busy = true;
  save.disabled = true;
  cancel.disabled = true;
  status.textContent = '';
  try {
    await task();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    busy = false;
    save.disabled = false;
    cancel.disabled = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const song = {
    title: data.title.trim(),
    artist: data.artist.trim(),
    popularity: data.popularity ? Number(data.popularity) : null,
    genre: data.genre.split(',').map(genre => genre.trim()).filter(Boolean),
  };
  if (data.releaseDate || editingId) song.releaseDate = data.releaseDate || null;
  run(async () => {
    await request(editingId ? '/' + editingId : '', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(song),
    });
    resetForm();
    await refreshSongs();
  });
});

cancel.addEventListener('click', resetForm);
async function openLibrary() {
  if (!localStorage.getItem('auth')) return logout();
  const loading = document.querySelector('#loading');
  try {
    const response = await authorized('/status');
    if (!response.ok) throw new Error('Could not verify your account.');
    const user = await response.json();
    document.querySelector('#identity').textContent = 'Logged in as ' + user.username;
    loading.hidden = true;
    document.querySelector('main').hidden = false;
    await run(refreshSongs);
  } catch (error) {
    loading.textContent = error.message + ' Check the API and refresh this page.';
  }
}

openLibrary();
