import { h, mount, icon } from '../dom.js';
import { api } from '../api.js';
import { store, bus, toggleTheme } from '../store.js';
import { poll } from '../ui/poll.js';
import { createChatList } from './chats.js';
import { mountChat } from './chatWindow.js';
import { mountSystemChat } from './systemChat.js';

const NAV = [['chats', '/', 'chat', 'Chats'], ['people', '/people', 'users', 'People'], ['updates', '/updates', 'updates', 'Updates'], ['notices', '/notices', 'bell', 'Notices'], ['settings', '/settings', 'settings', 'Settings']];
const PAGES = {
  people: () => import('./people.js').then((m) => m.mountPeople),
  updates: () => import('./updates.js').then((m) => m.mountUpdates),
  notices: () => import('./notices.js').then((m) => m.mountNotices),
  settings: () => import('./settings.js').then((m) => m.mountSettings),
};

let shell = null;

export function renderApp(root, section, params) {
  if (!shell || !root.contains(shell.el)) shell = build(root);
  shell.show(section, params);
}

function build(root) {
  const listPane = h('aside', { class: 'list-pane' });
  const mainPane = h('main', { class: 'main-pane' });
  const badges = {};
  const links = [];

  const navLink = (cls, [key, href, ic, label]) => {
    const a = h('a', { href, 'data-link': true, class: cls, title: label, 'aria-label': label }, icon(ic), cls === 'nav-btn' ? null : label);
    badges[key] = badges[key] || [];
    links.push([key, a]);
    return a;
  };
  const themeBtn = h('button', { class: 'nav-btn', title: 'Toggle theme', 'aria-label': 'Toggle theme', onclick: () => { toggleTheme(); setThemeIcon(); } });
  const setThemeIcon = () => mount(themeBtn, icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'));
  setThemeIcon();
  const signOut = h('button', { class: 'nav-btn', title: 'Sign out', 'aria-label': 'Sign out', onclick: () => { store.token = null; location.assign('/'); } }, icon('logout'));

  const el = h('div', { class: 'app' },
    h('nav', { class: 'rail', 'aria-label': 'Main' }, h('img', { class: 'logo', src: '/icons/icon-192.png', alt: 'ChatWeaver' }),
      NAV.slice(0, 4).map((n) => navLink('nav-btn', n)), h('div', { class: 'sp' }), themeBtn, navLink('nav-btn', NAV[4]), signOut),
    listPane, mainPane,
    h('nav', { class: 'tabbar', 'aria-label': 'Main' }, NAV.map((n) => navLink('tab', n))));

  const chatList = createChatList();
  let cleanup = null;
  let key = '';
  let listMounted = false;

  function applyCounts(c) {
    const map = { chats: c.chats, notices: c.notices, people: c.requests };
    for (const [k, a] of links) {
      a.querySelector('.badge')?.remove();
      if (map[k] > 0) a.append(h('span', { class: 'badge' }, map[k] > 9 ? '9+' : map[k]));
    }
  }
  const refreshCounts = () => api('/counts').then(applyCounts).catch(() => {});
  poll(refreshCounts, 20000);
  bus.on('counts', refreshCounts);

  async function show(section, params = {}) {
    for (const [k, a] of links) a.classList.toggle('on', k === section);
    const next = `${section}:${location.pathname}`;
    if (next === key) return;
    key = next;
    cleanup?.(); cleanup = null;
    const isSystem = location.pathname.startsWith('/system/');
    el.classList.toggle('wide', section !== 'chats');
    el.dataset.view = section !== 'chats' ? 'page' : params.id ? 'chat' : 'list';

    if (section === 'chats') {
      if (!listMounted) { listPane.replaceChildren(chatList.el); listMounted = true; }
      chatList.start();
      chatList.setActive(params.id, isSystem);
      if (params.id) cleanup = (isSystem ? mountSystemChat : mountChat)(mainPane, params.id);
      else mount(mainPane, h('div', { class: 'empty-main' }, h('div', { class: 'mark' }, icon('chat')), h('h2', {}, 'Welcome to ChatWeaver'),
        h('p', {}, 'Select a conversation to start messaging, or find people to add to your contacts.'),
        h('p', { style: 'margin-top:16px' }, h('a', { class: 'btn', href: '/people', 'data-link': true }, 'Find people'))));
    } else {
      chatList.stop();
      mount(mainPane, h('div', { class: 'center' }, h('span', { class: 'spinner' })));
      const mountPage = await PAGES[section]();
      if (key !== next) return;
      mainPane.replaceChildren();
      cleanup = mountPage(mainPane);
    }
  }

  root.replaceChildren(el);
  refreshCounts();
  return { el, show };
}
