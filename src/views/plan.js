import { topbar, esc, toast, openSheet, refresh, pct, fmtMin } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { activePlan, getPlan, withProgress, savePlan, deletePlan } from '../lib/store.js';
import { skipDay, postponeFrom } from '../lib/planner.js';
import { todayKey, fmtCN, weekdayName } from '../lib/date.js';
import { downloadICS, buildText } from '../lib/ics.js';
import { emptyState, notice } from '../lib/components.js';

function findCurrentWeek(plan, today) {
  let last = null;
  for (const ph of plan.phases) {
    for (const w of ph.weeks) {
      last = { week: w.weekNumber, phase: ph.name };
      if (w.days.some((d) => d.date === today)) return { week: w.weekNumber, phase: ph.name };
    }
  }
  return last;
}

function weekRange(w) {
  const a = w.days[0]?.date;
  const b = w.days[w.days.length - 1]?.date;
  return a && b ? `${fmtCN(a)} - ${fmtCN(b)}` : '';
}

export default {
  render({ query }) {
    const id = query.get('id');
    const plan = id ? getPlan(id) : activePlan();

    if (!plan) {
      return `${topbar('学习计划', { back: true })}
      <main class="wrap page">
        ${emptyState({
          icon: 'calendar',
          title: '还没有计划',
          desc: '选导师、选考试、定周期，三步生成一份可执行计划。',
          action: '<a class="btn" href="#/mentor">开始定制</a>',
        })}
      </main>`;
    }

    const p = withProgress(plan);
    const today = todayKey();
    const start = plan.config.startDate;
    const end = plan.summary?.endDate || start;
    const cur = findCurrentWeek(plan, today);
    const before = today < start;
    const after = today > end;

    return `${topbar('学习计划', {
      back: true,
      right: `<button class="icon-btn" id="more" aria-label="更多操作">${icon('more', 20)}</button>`,
    })}
    <main class="wrap page fade-in">
      <div class="plan-hero">
        <span class="chip-light">${before ? '未开始' : after ? '已结束' : `第 ${cur?.week || 1} 周 · ${esc(cur?.phase || '')}`}</span>
        <h2 class="display" style="margin-top:12px">${esc(plan.name)}</h2>
        <div class="meta">${esc(start)} → ${esc(end)} · 共 ${plan.summary?.totalWeeks || 0} 周</div>
        <div class="progress"><i style="width:${Math.round(p.stats.rate * 100)}%"></i></div>
        <div class="progress-legend"><span>已完成 ${p.stats.done} / ${p.stats.total} 项</span><span>${pct(p.stats.rate)}</span></div>
      </div>

      <div class="actions" style="margin-top:16px">
        <button class="btn soft sm" id="ics">${icon('calendarCheck', 16)} 导出日历</button>
        <button class="btn soft sm" id="copy">${icon('copy', 16)} 复制清单</button>
        <a class="btn ghost sm" href="#/today">${icon('checkCircle', 16)} 去今日打卡</a>
        <button class="btn ghost sm" id="adjust">${icon('edit', 16)} 调整计划</button>
      </div>

      ${
        before || after
          ? `<div style="margin-top:16px">${notice(
              before
                ? `计划将于 ${fmtCN(start)} 开始，可先导出日历，到点提醒。`
                : `计划已于 ${fmtCN(end)} 结束，去统计页看完成情况。`,
              'amber'
            )}</div>`
          : ''
      }

      <section class="section">
        <div class="section-head">
          <h2 class="title">全部阶段</h2>
          <span class="cap faint">${p.stats.activeDays} 天有打卡 · ${fmtMin(p.stats.minutesDone)}</span>
        </div>

        ${plan.phases
          .map(
            (ph, pi) => `<div class="phase ${pi === 0 ? 'open' : ''}">
          <button class="phase-head" data-toggle-phase aria-expanded="${pi === 0}">
            <span class="ico-wrap">${icon('layers', 18)}</span>
            <div class="grow">
              <h4>${esc(ph.name)}</h4>
              <p class="nowrap">${esc(ph.focus || `${ph.weeks.length} 周`)}</p>
            </div>
            <span class="pill gray">${ph.weeks.length} 周</span>
            ${icon('down', 18, 'caret')}
          </button>
          <div class="phase-body">
            ${ph.weeks
              .map((w) => {
                const all = w.days.reduce((a, d) => a + d.tasks.length, 0);
                const done = w.days.reduce((a, d) => a + Object.keys(p.checks[d.date] || {}).length, 0);
                const open = w.days.some((d) => d.date === today);
                return `<div class="week" data-week>
                  <button class="week-row ${open ? 'open' : ''}" data-toggle-week aria-expanded="${open}">
                    <span class="week-badge"><b>${w.weekNumber}</b>周</span>
                    <div class="grow">
                      <h4>第 ${w.weekNumber} 周 · ${esc(weekRange(w))}</h4>
                      <p>${done}/${all} 项完成</p>
                    </div>
                    ${icon('down', 18, 'caret')}
                  </button>
                  <div class="week-days ${open ? 'open' : ''}">
                    ${w.days
                      .map((d) => {
                        const dayDone = Object.keys(p.checks[d.date] || {}).length;
                        const total = d.tasks.length;
                        const isToday = d.date === today;
                        const state = d.skipped ? '已跳过' : total === 0 ? '休息' : `${dayDone}/${total}`;
                        const cls = total && dayDone >= total ? 'green' : d.skipped || total === 0 ? 'gray' : 'gray';
                        return `<a class="day-row ${isToday ? 'today' : ''}" href="#/day/${esc(d.date)}?plan=${esc(plan.id)}">
                          <span class="date">${esc(fmtCN(d.date))}<br>${esc(weekdayName(d.date))}</span>
                          <div class="grow">
                            <h4 class="nowrap">${esc(
                              total
                                ? d.tasks.slice(0, 2).map((t) => t.taskType).join(' · ') + (total > 2 ? ` 等 ${total} 项` : '')
                                : d.skipped
                                ? '已跳过'
                                : '休息'
                            )}</h4>
                            <p class="nowrap">${esc(
                              total
                                ? `共 ${d.tasks.reduce((a, t) => a + (t.minutes || 0), 0)} 分钟 · ${String(d.tasks[0].timeSlot).split('-')[0]} 起`
                                : '无任务安排'
                            )}</p>
                          </div>
                          <span class="pill ${cls}">${state}</span>
                          ${icon('right', 16)}
                        </a>`;
                      })
                      .join('')}
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </div>`
          )
          .join('')}
      </section>

      <div class="cap faint" style="margin-top:16px;text-align:center">点任意一天可查看任务、跳过或顺延。</div>
    </main>`;
  },

  mount(root, { query }) {
    const plan = (query.get('id') && getPlan(query.get('id'))) || activePlan();
    if (!plan) return;
    const today = todayKey();
    const main = root.querySelector('main');
    if (!main) return;

    main.addEventListener('click', (e) => {
      const ph = e.target.closest('[data-toggle-phase]');
      if (ph) {
        ph.parentElement.classList.toggle('open');
        return;
      }
      const wk = e.target.closest('[data-toggle-week]');
      if (wk) {
        wk.classList.toggle('open');
        const days = wk.nextElementSibling;
        if (days) days.classList.toggle('open');
      }
    });

    root.querySelector('#ics').addEventListener('click', () => {
      try {
        downloadICS(plan);
        toast('已导出 .ics，可导入手机日历');
      } catch (e) {
        console.error(e);
        toast('导出失败，请重试');
      }
    });

    root.querySelector('#copy').addEventListener('click', async () => {
      const text = buildText(plan);
      try {
        await navigator.clipboard.writeText(text);
        toast('计划清单已复制');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        toast('计划清单已复制');
      }
    });

    root.querySelector('#adjust').addEventListener('click', () => openAdjust(plan, today, false));
    root.querySelector('#more').addEventListener('click', () => openAdjust(plan, today, true));
  },
};

function openAdjust(plan, today, withDelete) {
  const inRange = today >= plan.config.startDate && today <= (plan.summary?.endDate || '');
  openSheet(
    `<h3>调整计划</h3>
    <div class="sub">${esc(plan.name)}</div>
    <div class="sheet-actions">
      ${
        inRange
          ? `<button class="btn soft" id="postpone">${icon('calendar', 16)} 从今天起顺延一天</button>
      <button class="btn ghost" id="skip">${icon('coffee', 16)} 跳过今天</button>`
          : `<div class="notice">${icon('info', 18)}<div>今天不在计划周期内，无需调整。</div></div>`
      }
      <button class="btn ghost" id="backup">${icon('download', 16)} 去导出备份</button>
      ${
        withDelete
          ? `<button class="btn danger" id="del">${icon('trash', 16)} 删除这份计划</button>`
          : ''
      }
      <button class="btn ghost" id="cancel">取消</button>
    </div>`,
    (mask, close) => {
      mask.querySelector('#cancel').addEventListener('click', close);
      mask.querySelector('#backup').addEventListener('click', () => {
        close();
        location.hash = '#/backup';
      });
      const post = mask.querySelector('#postpone');
      if (post) {
        post.addEventListener('click', () => {
          savePlan(postponeFrom(plan, today));
          close();
          toast('已顺延一天');
          refresh();
        });
      }
      const skip = mask.querySelector('#skip');
      if (skip) {
        skip.addEventListener('click', () => {
          savePlan(skipDay(plan, today));
          close();
          toast('已跳过今天，不计入完成率');
          refresh();
        });
      }
      const del = mask.querySelector('#del');
      if (del) {
        let armed = false;
        del.addEventListener('click', () => {
          if (!armed) {
            armed = true;
            del.innerHTML = `${icon('alert', 16)} 再点一次确认删除`;
            return;
          }
          deletePlan(plan.id);
          close();
          toast('计划已删除');
          location.hash = '#/my-plans';
        });
      }
    }
  );
}
