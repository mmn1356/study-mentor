import { topbar, esc, toast, openSheet, refresh, ring, pct, fmtMin } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { activePlan, getPlan, dayStat, withProgress, savePlan, toggleTask, isDone } from '../lib/store.js';
import { dayOf, skipDay, postponeFrom } from '../lib/planner.js';
import { todayKey, fmtFull, fmtCN } from '../lib/date.js';
import { emptyState, taskList, notice } from '../lib/components.js';

function filterTasksHTML(plan, day, date) {
  return taskList(plan, day, date, { editable: true });
}

function mountTasks(root, planId) {
  root.addEventListener('click', (e) => {
    const row = e.target.closest('[data-task]');
    if (!row) return;
    const ok = toggleTask(planId, row.dataset.date, row.dataset.task);
    row.classList.toggle('done', ok);
    row.setAttribute('aria-checked', String(ok));
    refresh();
  });
  root.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-task]')) {
      e.preventDefault();
      e.target.click();
    }
  });
}

function planGuard() {
  const plan = activePlan();
  if (!plan) {
    return {
      plan: null,
      html: `${topbar('今日任务', { back: true })}
      <main class="wrap page">${emptyState({
        icon: 'checkCircle',
        title: '今天还没有任务',
        desc: '先生成一份计划，今天就会有可勾选的任务清单。',
        action: '<a class="btn" href="#/mentor">开始定制计划</a>',
      })}</main>`,
    };
  }
  return { plan, html: '' };
}

/** 今日 */
export const todayView = {
  render() {
    const g = planGuard();
    if (!g.plan) return g.html;
    const plan = g.plan;
    const today = todayKey();
    const day = dayOf(plan, today);
    const stat = dayStat(plan, today);
    const prog = withProgress(plan);

    if (!day) {
      const start = plan.config.startDate;
      const end = plan.summary?.endDate || start;
      return `${topbar('今日任务', { back: true })}
      <main class="wrap page">
        ${emptyState({
          icon: 'calendar',
          title: today < start ? '计划还没开始' : '计划已经结束',
          desc: today < start ? `计划将于 ${fmtCN(start)} 开始，可以先看看第一周安排。` : `计划结束于 ${fmtCN(end)}，去统计页回看完成情况。`,
          action: `<div class="stack-2"><a class="btn" href="#/plan">查看完整计划</a><a class="btn ghost" href="#/stats">看统计</a></div>`,
        })}
      </main>`;
    }

    const left = stat.total - stat.done;
    const leftMin = day.tasks.filter((t) => !isDone(plan.id, today, t.id)).reduce((a, t) => a + (t.minutes || 0), 0);

    return `${topbar('今日任务', {
      back: true,
      right: `<a class="icon-btn" href="#/plan" aria-label="完整计划">${icon('calendar', 20)}</a>`,
    })}
    <main class="wrap page fade-in" data-plan-id="${esc(plan.id)}">
      <div class="today-head">
        <div class="cap muted">${esc(fmtFull(today))}</div>
        ${ring(stat.total ? stat.done / stat.total : 0, 132, '今日完成')}
        <div class="row" style="justify-content:center;gap:8px">
          <span class="streak">${icon('flame', 13)} 连续 ${prog.stats.streak} 天</span>
          <span class="pill gray">${icon('calendarCheck', 13)} 第 ${stat.weekNumber || 1} 周</span>
        </div>
        <div class="body" style="margin-top:12px">
          ${stat.total === 0 ? '今天是休息日，做一次轻量回顾就够' : left === 0 ? '今天的任务全部完成，保持住' : `还剩 ${left} 项，约 ${fmtMin(leftMin)}`}
        </div>
        <div class="cap muted" style="margin-top:4px">${esc(day.phase || '')} · 每天 ${plan.config.dailyMinutes} 分钟投入</div>
      </div>

      <section class="section">
        <div class="section-head">
          <h2 class="title">今日任务</h2>
          <span class="cap faint">${stat.done}/${stat.total}</span>
        </div>
        <div class="card">${filterTasksHTML(plan, day, today)}</div>
      </section>

      ${
        day.rest && !day.skipped
          ? `<div style="margin-top:16px">${notice('休息日只安排了一次 30 分钟复盘，不做也不会中断连续记录。')}</div>`
          : ''
      }

      <div class="actions" style="margin-top:24px">
        <a class="btn ghost sm" href="#/day/${esc(today)}?plan=${esc(plan.id)}">${icon('settings', 16)} 调整今天</a>
        <a class="btn soft sm" href="#/plan">${icon('calendar', 16)} 查看整份计划</a>
      </div>

      <div class="cap faint" style="margin-top:24px;text-align:center">打卡记录只保存在本机，建议定期导出备份。</div>
    </main>`;
  },
  mount(root) {
    const main = root.querySelector('[data-plan-id]');
    if (!main) return;
    mountTasks(main, main.dataset.planId);
  },
};

/** 单日详情 */
export const dayView = {
  render({ date, query }) {
    const plan = (query.get('plan') && getPlan(query.get('plan'))) || activePlan();
    if (!plan) {
      return `${topbar('任务详情', { back: true })}
      <main class="wrap page">${emptyState({ icon: 'calendar', title: '没有找到计划', desc: '计划可能已被删除。', action: '<a class="btn" href="#/mentor">新建计划</a>' })}</main>`;
    }
    const day = dayOf(plan, date);
    const today = todayKey();
    const stat = dayStat(plan, date);
    const canAdjust = date >= today;

    return `${topbar('任务详情', { back: true })}
    <main class="wrap page fade-in" data-plan-id="${esc(plan.id)}">
      <div class="card">
        <div class="between" style="align-items:flex-start">
          <div class="grow">
            <div class="cap muted">${esc(fmtFull(date))}</div>
            <h2 class="display" style="margin-top:4px">${stat.total ? `${stat.done}/${stat.total}` : '0/0'}</h2>
            <div class="cap muted">${esc(day?.phase || '不在计划周期内')}${day?.weekNumber ? ` · 第 ${day.weekNumber} 周` : ''}</div>
          </div>
          <span class="pill ${stat.total && stat.done >= stat.total ? 'green' : stat.total ? 'gray' : 'gray'}">${
            day?.skipped ? '已跳过' : stat.total === 0 ? '休息' : `${pct(stat.rate)}`
          }</span>
        </div>
        <div class="progress" style="margin-top:16px"><i style="width:${Math.round(stat.rate * 100)}%"></i></div>
        <div class="cap muted" style="margin-top:8px">${
          stat.total ? `预计投入 ${fmtMin(stat.tasks.reduce((a, t) => a + (t.minutes || 0), 0))}` : '这一天没有安排任务'
        }</div>
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">任务清单</h2><span class="cap faint">点一下即可打卡</span></div>
        ${
          day
            ? `<div class="card">${filterTasksHTML(plan, day, date)}</div>`
            : notice('这一天不在计划周期内，回到计划页选择其他日期。', 'amber')
        }
      </section>

      ${
        canAdjust && day
          ? `<div class="actions" style="margin-top:24px">
        <button class="btn ghost sm" id="skip">${icon('coffee', 16)} 跳过这一天</button>
        <button class="btn ghost sm" id="postpone">${icon('calendar', 16)} 从这天起顺延</button>
      </div>
      <div class="cap faint" style="margin-top:12px;text-align:center">跳过会把当天任务清空，不计入完成率；顺延会把当天及之后整体后移一天。</div>`
          : ''
      }
    </main>`;
  },
  mount(root, { date, query }) {
    const main = root.querySelector('[data-plan-id]');
    if (!main) return;
    mountTasks(main, main.dataset.planId);

    const plan = (query.get('plan') && getPlan(query.get('plan'))) || activePlan();
    if (!plan) return;

    const skip = root.querySelector('#skip');
    if (skip) {
      skip.addEventListener('click', () => {
        openSheet(
          `<h3>跳过 ${esc(fmtCN(date))}？</h3>
          <div class="sub">当天任务会被清空，完成率按剩余任务重算，这个操作不能撤销。</div>
          <div class="sheet-actions">
            <button class="btn danger" id="ok">确认跳过</button>
            <button class="btn ghost" id="cancel">取消</button>
          </div>`,
          (mask, close) => {
            mask.querySelector('#cancel').addEventListener('click', close);
            mask.querySelector('#ok').addEventListener('click', () => {
              savePlan(skipDay(plan, date));
              close();
              toast('已跳过这一天');
              refresh();
            });
          }
        );
      });
    }

    const post = root.querySelector('#postpone');
    if (post) {
      post.addEventListener('click', () => {
        savePlan(postponeFrom(plan, date));
        toast('后续任务已顺延一天');
        refresh();
      });
    }
  },
};
