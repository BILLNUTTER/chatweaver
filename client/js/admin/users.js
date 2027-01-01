import { h, mount } from '../dom.js';
import { A } from './index.js';
import { avatar } from '../ui/avatar.js';
import { fullDate } from '../ui/format.js';
import { confirmDialog } from '../ui/modal.js';
import { toast, toastError } from '../ui/toast.js';

export function mountUsers(el) {
  const S = { q: '', status: '' };
  const list = h('div', { class: 'card', style: 'overflow-x:auto' });
  const q = h('input', { class: 'input', placeholder: 'Search by name, username, email or phone' });
  const status = h('select', { class: 'select' }, [['', 'All accounts'], ['active', 'Active'], ['suspended', 'Suspended'], ['banned', 'Banned']].map(([v, l]) => h('option', { value: v }, l)));
  let t;
  const filt = () => { clearTimeout(t); t = setTimeout(() => { S.q = q.value.trim(); S.status = status.value; load(); }, 300); };
  q.oninput = status.onchange = filt;
  mount(el, h('div', { class: 'toolbar' }, q, status), list);

  async function load() {
    const users = await A(`/users?q=${encodeURIComponent(S.q)}&account_status=${S.status}`);
    mount(list, users.length ? h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ['User', 'Email', 'Joined', 'Status', ''].map((c, i) => h('th', { class: i === 1 || i === 2 ? 'hide-sm' : '' }, c)))),
      h('tbody', {}, users.map((u) => h('tr', {}, h('td', {}, h('div', { class: 'row' }, avatar(u, { size: 36 }), h('div', {}, h('b', {}, u.name), h('div', { class: 'muted xs' }, `@${u.username}`)))),
        h('td', { class: 'small hide-sm' }, u.email), h('td', { class: 'small hide-sm' }, fullDate(u.created_at)), h('td', {}, h('span', { class: `pill ${u.account_status}` }, u.account_status)),
        h('td', {}, h('button', { class: 'btn sm ghost', onclick: () => open(u.id) }, 'Manage')))))) : h('div', { class: 'center' }, 'No users match your search.'));
  }

  async function open(id) {
    const u = await A(`/users/${id}`);
    const reason = h('input', { class: 'input', placeholder: 'Reason (optional, shown to the user)', maxlength: 500 });
    const until = h('input', { class: 'input', type: 'datetime-local' });
    const close = () => drawer.remove();
    const set = (status) => async () => {
      if (!(await confirmDialog({ title: `${status === 'active' ? 'Restore' : status === 'banned' ? 'Ban' : 'Suspend'} this account?`, message: `${u.name} (@${u.username}) will be ${status === 'active' ? 'restored' : status}.`, confirmText: 'Confirm', danger: status !== 'active' }))) return;
      try {
        await A(`/users/${id}/status`, { method: 'PATCH', body: { status, reason: reason.value, suspended_until: status === 'suspended' && until.value ? new Date(until.value).toISOString() : null } });
        toast('Account updated'); close(); load();
      } catch (e) { toastError(e); }
    };
    const drawer = h('div', { class: 'drawer', onmousedown: (e) => e.target === drawer && close() }, h('div', { class: 'drawer-panel' },
      h('div', { class: 'row', style: 'margin-bottom:16px' }, avatar(u, { size: 56 }), h('div', { class: 'grow' }, h('h2', {}, u.name), h('div', { class: 'muted' }, `@${u.username}`)), h('span', { class: `pill ${u.account_status}` }, u.account_status),
        h('button', { class: 'btn sm ghost', onclick: close }, 'Close')),
      h('dl', { class: 'kv' }, [['Email', u.email], ['Phone', u.phone], ['Status line', u.status || '-'], ['Joined', fullDate(u.created_at)], ['Last seen', fullDate(u.last_seen)], ['User ID', u.id],
        ...(u.suspended_until ? [['Suspended until', fullDate(u.suspended_until)]] : []), ...(u.suspension_reason ? [['Reason', u.suspension_reason]] : [])].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('h3', { style: 'margin:8px 0 10px' }, 'Account moderation'),
      h('div', { class: 'field' }, h('label', {}, 'Reason'), reason), h('div', { class: 'field' }, h('label', {}, 'Suspend until (optional)'), until),
      h('div', { class: 'row', style: 'flex-wrap:wrap' }, u.account_status !== 'active' ? h('button', { class: 'btn', onclick: set('active') }, 'Restore account') : null,
        u.account_status !== 'suspended' ? h('button', { class: 'btn ghost', onclick: set('suspended') }, 'Suspend') : null,
        u.account_status !== 'banned' ? h('button', { class: 'btn danger', onclick: set('banned') }, 'Ban') : null)));
    document.body.append(drawer);
  }
  load();
}
