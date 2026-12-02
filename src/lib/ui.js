// 轻量 UI 工具

import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, ms = 1900) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => (el.hidden = true), 220);
  }, ms);
}

export function openSheet(html, onMount) {
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.innerHTML = `<div class="sheet">${html}</div>`;
  const close = () => mask.remove();
  mask.addEventListener('click', (e) => {
    if (e.target === mask) close();
  });
  document.body.appendChild(mask);
  if (onMount) onMount(mask, close);
  return close;
}

export const fmtMin = (m) => (m >= 60 ? `${Math.round((m / 60) * 10) / 10} 小时` : `${m} 分钟`);
export const pct = (n) => `${Math.round(n * 100)}%`;

/** 请求重渲染当前页面（保留滚动位置） */
export const refresh = (keepScroll = true) =>
  document.dispatchEvent(new CustomEvent('sm:refresh', { detail: { scroll: keepScroll } }));

/** 进度环（主色 #2563EB） */
export function ring(p, size = 132, label = '完成率') {
  const r = 56;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(1, Math.max(0, p)));
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r="${r}" fill="none" stroke="#eef2f7" stroke-width="10"/>
      ${p <= 0 ? '' : `<circle cx="66" cy="66" r="${r}" fill="none" stroke="#2563eb" stroke-width="10"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"
        style="transition:stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)"/>`}
    </svg>
    <div class="txt"><b style="font-size:${size < 100 ? 18 : 28}px">${pct(p)}</b><span>${esc(label)}</span></div>
  </div>`;
}

export function topbar(title, { back = false, right = '', brand = false } = {}) {
  return `<header class="topbar"><div class="topbar-inner">
    ${back ? `<button class="icon-btn" data-back aria-label="返回">${icon('back', 20)}</button>` : ''}
    ${brand ? `<div class="brand"><em>${icon('cap', 18)}</em>${esc(title)}</div>` : `<h1 class="grow nowrap">${esc(title)}</h1>`}
    ${right}
  </div></header>`;
}

export const TAB_ITEMS = [
  { path: '/', icon: 'home', label: '首页' },
  { path: '/today', icon: 'checkCircle', label: '今日' },
  { path: '/plan', icon: 'calendar', label: '计划' },
  { path: '/stats', icon: 'chart', label: '统计' },
  { path: '/settings', icon: 'user', label: '我的' },
];
