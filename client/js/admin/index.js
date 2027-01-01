import { h, mount, icon } from '../dom.js';
import { api } from '../api.js';
import { store, toggleTheme } from '../store.js';
import { toastError } from '../ui/toast.js';

export const A = (path, opts = {}) => api(`/admin${path}`, { ...opts, admin: true });

const SECTIONS = [
  ['overview', 'Overview', 'dash'], ['users', 'Users', 'users'], ['reports', 'Reports', 'flag'],
  ['notices', 'Notifications', 'bell'], ['messages', 'System messages', 'broadcast'], ['audit', 'Audit log', 'list'],
];
const LOADERS = {
  overview: () => import('./overview.js').then((m) => m.mountOverview),
  users: () => import('./users.js').then((m) => m.mountUsers),
  reports: () => import('./reports.js').then((m) => m.mountReports),
  notices: () => import('./communication.js').then((m) => m.mountNotices),
  messages: () => import('./communication.js').then((m) => m.mountMessages),
  audit: () => import('./audit.js').then((m) => m.mountAudit),
};

export async function renderAdmin(root, section) {
  document.title = 'ChatWeaver Administration';
  if (!store.admin) return renderLogin(root);
  if (!LOADERS[section]) section = 'overview';
  const content = h('div', { class: 'wrap' }, h('div', { class: 'center' }, h('span', { class: 'spinner' })));
  const side = h('aside', { class: 'adm-side' },
    h('div', { class: 'brand row' }, h('img', { src: '/icons/icon-192.png', width: 34, height: 34, style: 'border-radius:9px', alt: '' }), h('div', {}, 'ChatWeaver', h('small', {}, 'Administration'))),
    SECTIONS.map(([k, label, ic]) => h('a', { href: `/admin/${k}`, 'data-link': true, class: k === section ? 'on' : '', onclick: () => { side.classList.remove('open'); scrim.classList.add('hidden'); } }, icon(ic, 20), label)),
    h('div', { class: 'sp' }),
    h('a', { href: '#', onclick: (e) => { e.preventDefault(); toggleTheme(); } }, icon('moon', 20), 'Toggle theme'),
    h('a', { href: '#', onclick: (e) => { e.preventDefault(); store.admin = null; location.assign('/admin'); } }, icon('logout', 20), `Sign out (${store.admin.username})`));
  const scrim = h('div', { class: 'adm-scrim hidden', onclick: () => { side.classList.remove('open'); scrim.classList.add('hidden'); } });
  const toggleSide = () => { side.classList.toggle('open'); scrim.classList.toggle('hidden', !side.classList.contains('open')); };
  mount(root, h('div', { class: 'adm' }, side, scrim, h('div', { class: 'adm-main' },
    h('header', { class: 'adm-top' }, h('div', { class: 'row' }, h('button', { class: 'icon-btn adm-menu', 'aria-label': 'Menu', onclick: toggleSide }, icon('menu')),
      h('h1', {}, SECTIONS.find((s) => s[0] === section)[1])), h('span', { class: 'pill active' }, 'Administrator')),
    h('div', { class: 'adm-content' }, content))));
  try { (await LOADERS[section]())(content); } catch (e) { mount(content, h('div', { class: 'center' }, e.message)); }
}

function renderLogin(root) {
  const user = h('input', { class: 'input', autocomplete: 'username', required: true });
  const pass = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', required: true });
  const btn = h('button', { class: 'btn block', type: 'submit' }, 'Sign in');
  mount(root, h('div', { class: 'admin-login' }, h('div', { class: 'card' },
    h('div', { class: 'row', style: 'margin-bottom:18px' }, icon('shield', 28), h('div', {}, h('h2', {}, 'Administration'), h('p', { class: 'muted small' }, 'Authorised staff only'))),
    h('form', { onsubmit: async (e) => {
      e.preventDefault(); btn.disabled = true;
      try { store.admin = await api('/admin/login', { method: 'POST', body: { username: user.value, password: pass.value } }); location.assign('/admin'); } catch (err) { toastError(err); btn.disabled = false; }
    } }, h('div', { class: 'field' }, h('label', {}, 'Username'), user), h('div', { class: 'field' }, h('label', {}, 'Password'), pass), btn))));
}
