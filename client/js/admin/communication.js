import { h, mount, icon } from '../dom.js';
import { A } from './index.js';
import { avatar } from '../ui/avatar.js';
import { fullDate } from '../ui/format.js';
import { toast, toastError } from '../ui/toast.js';

/** Audience selector: everyone, or one user found by search. */
function audiencePicker() {
  const state = { audience: 'all', user: null };
  const sel = h('select', { class: 'select' }, h('option', { value: 'all' }, 'Everyone'), h('option', { value: 'user' }, 'One user'));
  const search = h('input', { class: 'input', placeholder: 'Search user by name, username or email' });
  const results = h('div', { class: 'card list-card', style: 'margin-top:8px' });
  const chosen = h('div', {});
  const box = h('div', { class: 'hidden' }, search, results);
  let t;
  sel.onchange = () => { state.audience = sel.value; box.classList.toggle('hidden', sel.value === 'all'); };
  search.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
    if (search.value.trim().length < 2) return results.replaceChildren();
    const users = await A(`/users?q=${encodeURIComponent(search.value.trim())}`);
    mount(results, users.slice(0, 6).map((u) => h('button', { class: 'item', onclick: () => { state.user = u; mount(chosen, h('div', { class: 'row alert' }, avatar(u, { size: 30 }), h('b', {}, u.name), h('span', { class: 'muted small' }, `@${u.username}`))); results.replaceChildren(); search.value = ''; } }, avatar(u, { size: 34 }), h('div', {}, h('b', {}, u.name), h('div', { class: 'xs muted' }, `@${u.username}`)))));
  }, 250); };
  return { el: h('div', { class: 'field' }, h('label', {}, 'Audience'), sel, box, chosen), body: () => ({ audience: state.audience, recipient_id: state.user?.id }),
    valid: () => state.audience === 'all' || Boolean(state.user) };
}

function composer({ endpoint, success, extra }) {
  const pick = audiencePicker();
  const title = h('input', { class: 'input', maxlength: 120, placeholder: 'A short, clear headline' });
  const content = h('textarea', { class: 'textarea', maxlength: 2000, rows: 6, placeholder: 'Write your message…' });
  const btn = h('button', { class: 'btn' }, icon('send', 18), 'Send');
  btn.onclick = async () => {
    if (!pick.valid()) return toast('Choose a recipient first.', 'error');
    btn.disabled = true;
    try {
      const r = await A(endpoint, { method: 'POST', body: { ...pick.body(), title: title.value, content: content.value, ...extra?.body() } });
      toast(`${success} to ${r.sent} ${r.sent === 1 ? 'user' : 'users'}`); title.value = ''; content.value = '';
    } catch (e) { toastError(e); } finally { btn.disabled = false; }
  };
  return h('div', { class: 'card', style: 'padding:20px' }, pick.el, extra?.el, h('div', { class: 'field' }, h('label', {}, 'Title'), title), h('div', { class: 'field' }, h('label', {}, 'Message'), content), btn);
}

export function mountNotices(el) {
  const type = h('select', { class: 'select' }, h('option', { value: 'update' }, 'Update'), h('option', { value: 'warning' }, 'Warning'));
  const replies = h('input', { type: 'checkbox' });
  const extra = { el: h('div', {}, h('div', { class: 'field' }, h('label', {}, 'Type'), type), h('label', { class: 'row', style: 'margin-bottom:14px' }, replies, 'Allow the user to reply privately')),
    body: () => ({ type: type.value, allow_replies: replies.checked }) };
  const list = h('div', { class: 'card list-card' });
  mount(el, h('div', { class: 'two-col' },
    composer({ endpoint: '/notifications', success: 'Notification delivered', extra }),
    h('div', {}, h('h3', { style: 'margin-bottom:10px' }, 'User replies'), list)));
  A('/notification-replies').then((r) => mount(list, r.length ? r.map((x) => h('div', { class: 'person', style: 'display:block' }, h('div', { class: 'row' }, h('b', { class: 'grow' }, `${x.recipient_name} @${x.recipient_username}`), h('span', { class: 'xs muted' }, fullDate(x.created_at))),
    h('div', { class: 'xs', style: 'color:var(--brand);margin:2px 0' }, `Re: ${x.notification_title}`), h('p', { style: 'white-space:pre-wrap' }, x.content))) : h('div', { class: 'center' }, 'No replies yet.')));
}

export function mountMessages(el) {
  mount(el, h('div', { style: 'max-width:640px' }, h('p', { class: 'muted', style: 'margin-bottom:14px' }, 'Official one-way messages appear in the user\'s chat list under "ChatWeaver" and expire after 72 hours.'),
    composer({ endpoint: '/chats', success: 'Message delivered' })));
}
