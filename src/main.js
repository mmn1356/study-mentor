import { TAB_ITEMS, esc } from './lib/ui.js';
import { icon } from './lib/icons.js';

import home from './views/home.js';
import { mentorList, mentorDetail } from './views/mentors.js';
import { examList, examDetail } from './views/exams.js';
import config from './views/config.js';
import plan from './views/plan.js';
import { todayView, dayView } from './views/days.js';
import stats from './views/stats.js';
import myPlans from './views/my-plans.js';
import backup from './views/backup.js';
import about from './views/about.js';
import { loginView, registerView } from './views/auth.js';
import { notFound, fatal } from './views/errors.js';

const ROUTES = [
  { re: /^\/$/, view: home },
  { re: /^\/mentor$/, view: mentorList },
  { re: /^\/mentor\/([^/]+)$/, view: mentorDetail, keys: ['id'] },
  { re: /^\/exam$/, view: examList },
  { re: /^\/exam\/([^/]+)$/, view: examDetail, keys: ['id'] },
  { re: /^\/config$/, view: config },
  { re: /^\/plan$/, view: plan },
  { re: /^\/today$/, view: todayView },
  { re: /^\/day\/([^/]+)$/, view: dayView, keys: ['date'] },
  { re: /^\/stats$/, view: stats },
  { re: /^\/settings$/, view: myPlans },
  { re: /^\/my-plans$/, view: myPlans },
  { re: /^\/backup$/, view: backup },
  { re: /^\/about$/, view: about },
  { re: /^\/login$/, view: loginView },
  { re: /^\/register$/, view: registerView },
];

// 设计规范要求底部标签栏在各主页面保持一致，故不再按页面隐藏；
// 保留该集合以便将来确有需要全屏的页面接入。
const HIDE_TABS = new Set();

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const qIndex = raw.indexOf('?');
  const path = (qIndex >= 0 ? raw.slice(0, qIndex) : raw).replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(qIndex >= 0 ? raw.slice(qIndex + 1) : '');
  return { path, query };
}

function resolve(path) {
  for (const r of ROUTES) {
    const m = r.re.exec(path);
    if (m) {
      const params = {};
      (r.keys || []).forEach((k, i) => {
        params[k] = decodeURIComponent(m[i + 1] || '');
      });
      return { view: r.view, params };
    }
  }
  return { view: notFound, params: {} };
}

function tabFor(path) {
  if (path === '/') return '/';
  if (path === '/today') return '/today';
  if (path === '/plan' || path.startsWith('/day/') || path === '/config') return '/plan';
  if (path === '/stats') return '/stats';
  if (['/settings', '/my-plans', '/backup', '/about', '/login', '/register'].includes(path)) return '/settings';
  return '';
}

function renderTabs(path) {
  const nav = document.getElementById('tabbar');
  if (!nav) return;
  if (HIDE_TABS.has(path)) {
    nav.hidden = true;
    return;
  }
  const current = tabFor(path);
  nav.hidden = false;
  nav.innerHTML = TAB_ITEMS.map(
    (t) => `<a href="#${t.path}" class="${t.path === current ? 'on' : ''}" aria-current="${t.path === current ? 'page' : 'false'}">
      ${icon(t.icon, 24)}<span>${esc(t.label)}</span>
    </a>`
  ).join('');
}

function render({ keepScroll = false } = {}) {
  const { path, query } = parseHash();
  const { view, params } = resolve(path);
  const app = document.getElementById('app');
  const y = window.scrollY;
  const ctx = { ...params, query, path };

  try {
    app.innerHTML = view.render(ctx);
  } catch (err) {
    console.error('[render]', err);
    app.innerHTML = fatal.render({ message: err?.message });
  }

  try {
    view.mount?.(app, ctx);
  } catch (err) {
    console.error('[mount]', err);
    app.innerHTML = fatal.render({ message: err?.message });
  }

  renderTabs(path);
  const pageTitle = (app.querySelector('.topbar h1, .topbar .brand')?.textContent || '学习导师计划').trim();
  document.title = pageTitle === '学习导师计划' ? pageTitle : `${pageTitle} · 学习导师计划`;

  if (keepScroll) window.scrollTo(0, y);
  else window.scrollTo(0, 0);
}

document.addEventListener('sm:refresh', (e) => render({ keepScroll: e.detail?.scroll !== false }));

document.addEventListener('click', (e) => {
  const back = e.target.closest('[data-back]');
  if (!back) return;
  e.preventDefault();
  if (history.length > 1) history.back();
  else location.hash = '#/';
});

window.addEventListener('hashchange', () => render());

if (!location.hash) history.replaceState(null, '', '#/');
render();

// 便于排查：把版本挂到 window
window.__STUDY_MENTOR__ = { version: '2.0.0-local', routes: ROUTES.length };
