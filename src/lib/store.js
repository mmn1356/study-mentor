// 本地状态层
// 说明：原版把计划 POST 到 http://localhost:3001，线上必然失败且静默降级。
// 这里统一改为本地持久化（localStorage），并在 UI 上明确标注「本地保存」。

import { todayKey, addDays, diffDays, fromKey } from './date.js';
import { allDays } from './planner.js';

const K = {
  PLANS: 'sm.plans.v2',
  ACTIVE: 'sm.activePlan.v2',
  USER: 'sm.user.v2',
  CHECK: 'sm.checkins.v2',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (e) {
    console.error('本地存储写入失败', e);
    return false;
  }
}

/* ---------------- 用户（本地身份，无后端） ---------------- */

export function getUser() {
  return read(K.USER, null);
}

export function login({ email, name }) {
  const user = {
    name: name || (email ? email.split('@')[0] : '同学'),
    email: email || '',
    joinedAt: new Date().toISOString(),
    local: true,
  };
  write(K.USER, user);
  return user;
}

export function logout() {
  localStorage.removeItem(K.USER);
}

/* ---------------- 计划 ---------------- */

export function listPlans() {
  return read(K.PLANS, []);
}

export function getPlan(id) {
  return listPlans().find((p) => p.id === id) || null;
}

export function savePlan(plan) {
  const plans = listPlans();
  const i = plans.findIndex((p) => p.id === plan.id);
  if (i >= 0) plans[i] = plan;
  else plans.unshift(plan);
  if (!write(K.PLANS, plans)) {
    throw new Error('本地保存失败：浏览器存储空间可能已满，或处于隐私模式');
  }
  setActive(plan.id);
  return plan;
}

export function deletePlan(id) {
  write(K.PLANS, listPlans().filter((p) => p.id !== id));
  const checks = read(K.CHECK, {});
  delete checks[id];
  write(K.CHECK, checks);
  if (getActiveId() === id) localStorage.removeItem(K.ACTIVE);
}

export function setActive(id) {
  write(K.ACTIVE, id);
}

export function getActiveId() {
  return read(K.ACTIVE, null);
}

export function activePlan() {
  const id = getActiveId();
  const plans = listPlans();
  return plans.find((p) => p.id === id) || plans[0] || null;
}

/* ---------------- 打卡 ---------------- */

export function checkinsOf(planId) {
  const all = read(K.CHECK, {});
  return all[planId] || {};
}

export function isDone(planId, date, taskId) {
  const day = checkinsOf(planId)[date];
  return !!(day && day[taskId]);
}

export function toggleTask(planId, date, taskId) {
  const all = read(K.CHECK, {});
  const planChecks = all[planId] || {};
  const day = planChecks[date] || {};
  if (day[taskId]) delete day[taskId];
  else day[taskId] = new Date().toISOString();
  planChecks[date] = day;
  all[planId] = planChecks;
  write(K.CHECK, all);
  return !!day[taskId];
}

export function doneOn(planId, date) {
  const day = checkinsOf(planId)[date] || {};
  return Object.keys(day).length;
}

/* ---------------- 统计 ---------------- */

export function dayStat(plan, date) {
  const day = allDays(plan).find((d) => d.date === date);
  if (!day) return { total: 0, done: 0, rate: 0, tasks: [], minutes: 0 };
  const checks = checkinsOf(plan.id)[date] || {};
  const done = day.tasks.filter((t) => checks[t.id]).length;
  return {
    total: day.tasks.length,
    done,
    rate: day.tasks.length ? done / day.tasks.length : 0,
    tasks: day.tasks,
    minutes: day.tasks.reduce((a, t) => a + (t.minutes || 0), 0),
    rest: !!day.rest,
    weekNumber: day.weekNumber,
    phase: day.phase,
  };
}

export function overallStats(plan) {
  const days = allDays(plan);
  const checks = checkinsOf(plan.id);
  const today = todayKey();

  let total = 0;
  let done = 0;
  let minutesDone = 0;
  let pastDue = 0;
  let pastDone = 0;
  const activeDates = [];

  for (const d of days) {
    const dayChecks = checks[d.date] || {};
    const dayDoneIds = Object.keys(dayChecks);
    total += d.tasks.length;
    done += d.tasks.filter((t) => dayChecks[t.id]).length;
    minutesDone += d.tasks.filter((t) => dayChecks[t.id]).reduce((a, t) => a + (t.minutes || 0), 0);
    if (dayDoneIds.length) activeDates.push(d.date);
    if (d.date <= today) {
      pastDue += d.tasks.length;
      pastDone += d.tasks.filter((t) => dayChecks[t.id]).length;
    }
  }

  // 连续打卡：从今天（或昨天，今天还没开始时）往前数有完成记录的天数
  const set = new Set(activeDates);
  let streak = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  const t = dayStat(plan, today);

  return {
    total,
    done,
    rate: total ? done / total : 0,
    dueRate: pastDue ? pastDone / pastDue : 0,
    minutesDone,
    activeDays: activeDates.length,
    streak,
    today: t,
  };
}

/** 给计划附加打卡明细与统计，供视图直接消费 */
export function withProgress(plan) {
  return { ...plan, checks: checkinsOf(plan.id), stats: overallStats(plan) };
}

/** 近 N 周热力图数据（按周一对齐，按日期升序） */
export function heatmap(plan, weeks = 12) {
  const out = [];
  const today = todayKey();
  const dow = (fromKey(today).getDay() + 6) % 7; // 0 = 周一
  const start = addDays(today, -dow - (weeks - 1) * 7);
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(start, i);
    const s = dayStat(plan, date);
    let level = 0;
    if (date > today) {
      out.push({ date, level: 0, done: 0, total: s.total, future: true });
      continue;
    }
    if (s.total) {
      if (s.rate >= 1) level = 4;
      else if (s.rate >= 0.6) level = 3;
      else if (s.rate > 0) level = 2;
      else level = 1;
    } else if (doneOn(plan.id, date)) {
      level = 2;
    }
    out.push({ date, level, done: s.done, total: s.total });
  }
  return out;
}

/** 按任务类型统计完成率 */
export function typeBreakdown(plan) {
  const days = allDays(plan);
  const checks = checkinsOf(plan.id);
  const map = new Map();
  for (const d of days) {
    const dayChecks = checks[d.date] || {};
    for (const t of d.tasks) {
      const key = t.taskType || '学习';
      const cur = map.get(key) || { type: key, total: 0, done: 0 };
      cur.total += 1;
      if (dayChecks[t.id]) cur.done += 1;
      map.set(key, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 6);
}

/** 本周（周一起）完成情况 */
export function weekStats(plan) {
  const today = todayKey();
  const dow = (fromKey(today).getDay() + 6) % 7; // 0=周一
  const monday = addDays(today, -dow);
  let total = 0;
  let done = 0;
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const s = dayStat(plan, date);
    days.push({ date, ...s });
    total += s.total;
    done += s.done;
  }
  return { monday, total, done, rate: total ? done / total : 0, days };
}

/* ---------------- 备份 ---------------- */

export function exportAll() {
  return JSON.stringify(
    {
      app: 'study-mentor',
      version: 2,
      exportedAt: new Date().toISOString(),
      user: getUser(),
      plans: listPlans(),
      checkins: read(K.CHECK, {}),
      activePlanId: getActiveId(),
    },
    null,
    2
  );
}

export function importAll(text) {
  const data = JSON.parse(text);
  if (!data || data.app !== 'study-mentor' || !Array.isArray(data.plans)) {
    throw new Error('文件格式不正确，请选择本应用导出的备份文件');
  }
  write(K.PLANS, data.plans);
  write(K.CHECK, data.checkins || {});
  if (data.user) write(K.USER, data.user);
  if (data.activePlanId) setActive(data.activePlanId);
  return data.plans.length;
}

/** 清空本应用的全部本地数据（不触碰其他站点数据） */
export function clearAll() {
  Object.values(K).forEach((key) => localStorage.removeItem(key));
}
