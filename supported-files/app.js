// Folder Lens JavaScript demo
const API_ROOT = 'https://api.example.com';

function fetchProfile(id) {
  return fetch(`${API_ROOT}/users/${id}`).then((response) => response.json());
}

function renderProfile(profile) {
  const card = document.querySelector('[data-profile]');
  if (!card) return;
  card.innerHTML = `<h2>${profile.name}</h2><p>${profile.email}</p>`;
  trackEvent('profile_view', { id: profile.id });
}

async function loadUser(id) {
  const profile = await fetchProfile(id);
  renderProfile(profile);
  return profile;
}

function trackEvent(name, payload) {
  if (window.console) {
    console.info('[analytics]', name, payload);
  }
}

const bootstrap = async () => {
  const id = new URLSearchParams(location.search).get('user') || '1';
  const profile = await loadUser(id);
  document.title = `${profile.name} · Folder Lens`;
};

class ProfileStore {
  constructor(initial = []) {
    this.items = new Map(initial.map((item) => [item.id, item]));
  }

  upsert(profile) {
    this.items.set(profile.id, profile);
    return this.items.get(profile.id);
  }

  find(id) {
    return this.items.get(id) || null;
  }
}

const store = new ProfileStore();

function hydrate() {
  store.upsert({ id: 1, name: 'Ada Lovelace', email: 'ada@example.com' });
  store.upsert({ id: 2, name: 'Grace Hopper', email: 'grace@example.com' });
  loadUser('1');
}

window.addEventListener('DOMContentLoaded', bootstrap);
window.addEventListener('load', hydrate);
