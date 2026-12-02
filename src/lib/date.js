// 日期工具：全部使用本地时区，键统一为 YYYY-MM-DD

export const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey() {
  return toKey(new Date());
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function diffDays(a, b) {
  return Math.round((fromKey(b) - fromKey(a)) / 86400000);
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function weekdayName(key) {
  return WEEK[fromKey(key).getDay()];
}

export function fmtCN(key) {
  const d = fromKey(key);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function fmtFull(key) {
  const d = fromKey(key);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdayName(key)}`;
}

export function isWeekend(key) {
  const w = fromKey(key).getDay();
  return w === 0 || w === 6;
}

export function nextMonday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const w = d.getDay();
  const delta = w === 1 ? 0 : (8 - w) % 7;
  d.setDate(d.getDate() + delta);
  if (delta === 0 && new Date().getHours() > 12) d.setDate(d.getDate() + 7);
  return toKey(d);
}
