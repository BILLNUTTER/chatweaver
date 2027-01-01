import { h, mount } from '../dom.js';
import { A } from './index.js';
import { fullDate } from '../ui/format.js';
import { actionLabel } from './overview.js';

export function mountAudit(el) {
  const S = { page: 1, action: '', target: '' };
  const list = h('div', { class: 'card' });
  const action = h('input', { class: 'input', placeholder: 'Filter by action (e.g. account_banned)' });
  const target = h('input', { class: 'input', placeholder: 'Target user ID' });
  let t;
  const filt = () => { clearTimeout(t); t = setTimeout(() => { S.action = action.value.trim(); S.target = target.value.trim(); S.page = 1; load(); }, 300); };
  action.oninput = target.oninput = filt;
  mount(el, h('div', { class: 'toolbar' }, action, target), list);

  async function load() {
    const qs = new URLSearchParams({ page: S.page, limit: 20, ...(S.action && { action: S.action }), ...(S.target && { target_user_id: S.target }) });
    const r = await A(`/audit-logs?${qs}`);
    const p = r.pagination;
    const row = (l) => h('tr', {}, h('td', { class: 'small' }, fullDate(l.created_at)), h('td', {}, h('b', {}, actionLabel(l.action))), h('td', {}, l.admin_username),
      h('td', { class: 'xs muted hide-sm' }, l.target_user_id || '-'),
      h('td', { class: 'xs muted hide-sm' }, Object.entries(l.details || {}).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v}`).join(' · ')));
    const table = h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ['When', 'Action', 'Admin', 'Target', 'Details'].map((c, i) => h('th', { class: i > 2 ? 'hide-sm' : '' }, c)))), h('tbody', {}, r.items.map(row)));
    const pager = h('div', { class: 'row', style: 'padding:14px 18px;border-top:1px solid var(--line)' },
      h('span', { class: 'muted small grow' }, `Page ${p.page} of ${Math.max(1, p.total_pages)} · ${p.total} records`),
      h('button', { class: 'btn sm ghost', disabled: p.page <= 1, onclick: () => { S.page--; load(); } }, 'Previous'),
      h('button', { class: 'btn sm ghost', disabled: p.page >= p.total_pages, onclick: () => { S.page++; load(); } }, 'Next'));
    mount(list, r.items.length ? [table, pager] : h('div', { class: 'center' }, 'No audit records found.'));
  }
  load();
}
