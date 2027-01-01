import { h, mount, icon } from '../dom.js';
import { api } from '../api.js';
import { store, toggleTheme } from '../store.js';
import { avatar, AVATAR_IDS } from '../ui/avatar.js';
import { modal, confirmDialog } from '../ui/modal.js';
import { toast, toastError } from '../ui/toast.js';

const section = (title, desc, ...kids) => h('section', { class: 'card sect' }, h('h3', {}, title), desc ? h('p', { class: 'muted small' }, desc) : null, ...kids);
const field = (label, input, hint) => h('div', { class: 'field' }, h('label', {}, label), input, hint ? h('span', { class: 'hint' }, hint) : null);

export function mountSettings(container) {
  const u = store.user;
  const f = {
    name: h('input', { class: 'input', value: u.name, maxlength: 60 }),
    username: h('input', { class: 'input', value: u.username, maxlength: 32 }),
    status: h('textarea', { class: 'textarea', maxlength: 140, rows: 2, style: 'min-height:64px' }, u.status || ''),
    picture: h('input', { class: 'input', placeholder: 'https://example.com/photo.jpg', value: u.profile_picture?.startsWith('avatar:') ? '' : u.profile_picture || '' }),
  };
  f.status.value = u.status || '';
  let chosen = u.profile_picture?.startsWith('avatar:') ? u.profile_picture : null;
  const preview = h('div', {});
  const grid = h('div', { class: 'avatar-grid' });
  const drawAvatars = () => {
    mount(preview, avatar({ ...u, name: f.name.value || u.name, profile_picture: chosen || f.picture.value.trim() || null }, { size: 64 }));
    mount(grid, AVATAR_IDS.map((id) => h('button', { type: 'button', class: chosen === id ? 'on' : '', 'aria-label': id.slice(7), onclick: () => { chosen = id; f.picture.value = ''; drawAvatars(); } }, avatar({ name: id.slice(7), profile_picture: id }, { size: 44 }))));
  };
  f.picture.oninput = () => { chosen = null; drawAvatars(); };
  drawAvatars();

  const save = h('button', { class: 'btn' }, 'Save changes');
  save.onclick = async () => {
    save.disabled = true;
    try {
      store.user = await api('/profile', { method: 'PATCH', body: { name: f.name.value, username: f.username.value, status: f.status.value, profile_picture: chosen || f.picture.value.trim() } });
      toast('Profile updated');
    } catch (e) { toastError(e); } finally { save.disabled = false; }
  };

  const share = (path, title) => async () => {
    const url = new URL(path, location.origin).toString();
    try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch { /* cancelled */ }
  };

  mount(container, h('div', { class: 'page' }, h('div', { class: 'page-inner' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Settings')),
    section('Profile', 'How people see you on ChatWeaver.',
      h('div', { class: 'row', style: 'margin-bottom:14px' }, preview, h('div', {}, h('b', {}, u.name), h('div', { class: 'muted small' }, `@${u.username}`))),
      field('Name', f.name), field('Username', f.username), field('Status', f.status, 'Up to 140 characters.'),
      field('Avatar', grid), field('Or use an image link', f.picture, 'Public http(s) image URL.'), save),
    section('Account', 'Private details visible only to you.', h('dl', { class: 'kv', style: 'border:0;padding:0' }, h('dt', {}, 'Email'), h('dd', {}, u.email), h('dt', {}, 'Phone'), h('dd', {}, u.phone))),
    section('Appearance', null, h('button', { class: 'btn ghost', onclick: toggleTheme }, icon('moon', 18), 'Toggle light / dark theme')),
    section('Share ChatWeaver', 'Invite friends or share your public profile.', h('div', { class: 'row', style: 'flex-wrap:wrap' },
      h('button', { class: 'btn ghost', onclick: share(`/?invite=${u.username}`, 'Join me on ChatWeaver') }, icon('share', 18), 'Invite a friend'),
      h('button', { class: 'btn ghost', onclick: share(`/u/${u.username}`, `${u.name} on ChatWeaver`) }, icon('user', 18), 'Share my profile'))),
    section('Session', 'Sign out of ChatWeaver on this device.', h('button', { class: 'btn ghost', onclick: () => { store.token = null; location.assign('/'); } }, icon('logout', 18), 'Sign out')),
    section('Delete account', 'Permanently remove your profile, messages and updates. This cannot be undone.', h('button', { class: 'btn danger', onclick: deleteAccount }, icon('trash', 18), 'Delete my account')))));
}

async function deleteAccount() {
  if (!(await confirmDialog({ title: 'Delete your account?', message: 'We will email you a verification code to confirm. Everything you have shared will be erased.', confirmText: 'Send code', danger: true }))) return;
  try {
    const r = await api('/auth/account-deletion/request', { method: 'POST' });
    const code = h('input', { class: 'input code-input', inputmode: 'numeric', maxlength: 6, placeholder: '000000' });
    const go = h('button', { class: 'btn danger' }, 'Delete permanently');
    const close = modal({ title: 'Enter verification code', body: h('div', {}, h('p', { class: 'muted small', style: 'margin-bottom:12px' }, r.dev_code ? `Email is not configured. Development code: ${r.dev_code}` : 'Enter the 6-digit code sent to your email.'), code),
      actions: [h('button', { class: 'btn ghost', onclick: () => close() }, 'Cancel'), go] });
    go.onclick = async () => {
      go.disabled = true;
      try { await api('/auth/account-deletion/confirm', { method: 'POST', body: { code: code.value } }); store.token = null; location.assign('/'); } catch (e) { go.disabled = false; toastError(e); }
    };
  } catch (e) { toastError(e); }
}
