// 共享 UI 片段：头像、任务列表、空态、计划卡
import { icon, examIcon } from './icons.js';
import { esc, pct } from './ui.js';
import { isDone } from './store.js';
import { fmtCN, weekdayName } from './date.js';

/** 圆形首字头像（替代原 Emoji 头像，统一图标/图像风格） */
export function avatar(name = '', size = 40) {
  const ch = (name || '学').trim().slice(0, 1);
  const fs = size >= 56 ? 28 : size >= 32 ? 18 : 15;
  return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${fs}px">${esc(ch)}</span>`;
}

export function emptyState({ icon: name = 'info', title, desc, action = '' }) {
  return `<div class="empty">
    <div class="empty-ico">${icon(name, 26)}</div>
    <h3>${esc(title)}</h3>
    <p>${esc(desc)}</p>
    ${action}
  </div>`;
}

export function notice(text, type = '') {
  const ico = type === 'rose' || type === 'amber' ? 'alert' : 'info';
  return `<div class="notice ${type}">${icon(ico, 18)}<div>${text}</div></div>`;
}

export function diffDots(n) {
  const v = Math.max(1, Math.min(5, Number(n) || 1));
  let out = '';
  for (let i = 1; i <= 5; i++) out += `<i style="width:6px;height:6px;border-radius:999px;background:${i <= v ? '#2563eb' : '#e2e8f0'}"></i>`;
  return `<span style="display:inline-flex;gap:4px;align-items:center">${out}</span>`;
}

export function progressBar(rate, label = '') {
  return `<div class="progress"><i style="width:${Math.round(rate * 100)}%"></i></div>${
    label ? `<div class="progress-legend"><span>${esc(label)}</span><span>${pct(rate)}</span></div>` : ''
  }`;
}

/** 单条任务 */
export function taskRow(plan, date, t, { editable = true } = {}) {
  const done = isDone(plan.id, date, t.id);
  return `<div class="task ${done ? 'done' : ''}" ${editable ? `data-task="${esc(t.id)}" data-date="${esc(date)}" role="checkbox" tabindex="0" aria-checked="${done}"` : ''}>
    <span class="box">${icon('check', 13)}</span>
    <div class="grow">
      <div class="t-title">${esc(t.content)}</div>
      <div class="t-meta">${esc(t.timeSlot)} · ${esc(t.duration)} · ${esc(t.taskType)}</div>
      ${t.tip ? `<div class="t-tip">${icon('sparkle', 12)} ${esc(t.tip)}</div>` : ''}
    </div>
  </div>`;
}

export function taskList(plan, day, date, opts = {}) {
  if (!day) return emptyState({ icon: 'calendar', title: '这一天不在计划内', desc: '计划开始日期之前或结束日期之后没有安排任务。' });
  if (!day.tasks.length) {
    return emptyState({
      icon: 'coffee',
      title: day.skipped ? '这一天已跳过' : '休息日',
      desc: day.skipped ? '任务已清空，不会计入完成率。' : '休息也是计划的一部分，留一点时间给恢复。',
    });
  }
  return `<div>${day.tasks.map((t) => taskRow(plan, date, t, opts)).join('')}</div>`;
}

/** 计划卡（我的计划 / 首页） */
export function planCard(plan, { active = false } = {}) {
  const done = plan.stats?.done || 0;
  const total = plan.stats?.total || 0;
  const rate = total ? done / total : 0;
  return `<a class="card" href="#/plan?id=${encodeURIComponent(plan.id)}" style="display:block">
    <div class="between" style="align-items:flex-start">
      <div class="grow">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <span class="title nowrap" style="font-size:15px">${esc(plan.name)}</span>
          ${active ? '<span class="pill">当前</span>' : ''}
        </div>
        <div class="cap muted" style="margin-top:4px">${esc(plan.summary?.startDate || plan.config.startDate)} → ${esc(plan.summary?.endDate || '')} · ${plan.summary?.totalTasks || 0} 个任务</div>
      </div>
      ${icon('right', 18)}
    </div>
    <div style="margin-top:16px">
      ${progressBar(rate, `已完成 ${done} / ${total}`)}
    </div>
  </a>`;
}

/** 考试卡 */
export function examCard(exam, { selected = false } = {}) {
  return `<a class="pick ${selected ? 'on' : ''}" href="#/exam/${esc(exam.id)}">
    <span class="pick-ico">${icon(examIcon(exam.category), 24)}</span>
    <h4>${esc(exam.shortName)}</h4>
    <p class="nowrap">${esc(exam.category)} · ${esc(exam.examTime)}</p>
    <div class="row" style="margin-top:8px;gap:6px">
      ${diffDots(exam.difficulty)}
      <span class="cap faint">难度</span>
    </div>
    ${selected ? `<span class="tick">${icon('check', 12)}</span>` : ''}
  </a>`;
}

/** 单日行（计划页） */
export function dayRow(plan, d, { today = '' } = {}) {
  const checks = plan.checks?.[d.date] || {};
  const done = d.tasks.filter((t) => checks[t.id]).length;
  const total = d.tasks.length;
  const isToday = d.date === today;
  const label = d.skipped ? '已跳过' : total === 0 ? '休息' : `${done}/${total}`;
  const cls = d.skipped || total === 0 ? 'gray' : done >= total ? 'green' : 'gray';
  return `<a class="day-row ${isToday ? 'today' : ''}" href="#/day/${esc(d.date)}">
    <span class="date">${esc(fmtCN(d.date))}<br>${esc(weekdayName(d.date))}</span>
    <div class="grow">
      <h4 class="nowrap">${esc(d.tasks[0]?.taskType || (d.skipped ? '跳过' : '休息'))}${total > 1 ? ` 等 ${total} 项` : ''}</h4>
      <p class="nowrap">${esc(total ? d.tasks.map((t) => t.content.split('：')[0]).slice(0, 2).join(' · ') : '无任务安排')}</p>
    </div>
    <span class="status pill ${total && done >= total ? 'green' : cls}">${esc(label)}</span>
    ${icon('right', 16)}
  </a>`;
}
