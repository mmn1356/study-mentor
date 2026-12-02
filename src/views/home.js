import { topbar, ring, pct, esc } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { MENTORS } from '../data/index.js';
import { activePlan, dayStat, withProgress } from '../lib/store.js';
import { todayKey, fmtCN } from '../lib/date.js';
import { avatar } from '../lib/components.js';

export default {
  render() {
    const plan = activePlan();
    const today = todayKey();

    let todayCard = '';
    if (plan) {
      const p = withProgress(plan);
      const s = dayStat(plan, today);
      const inRange = today >= plan.config.startDate && today <= (plan.summary?.endDate || plan.config.startDate);
      const left = s.total - s.done;
      const line = !inRange
        ? today < plan.config.startDate
          ? `计划将于 ${fmtCN(plan.config.startDate)} 开始`
          : '计划已结束，可回看统计'
        : s.total === 0
        ? '今天是休息日'
        : left === 0
        ? '今天的任务已完成'
        : `今天还有 ${left} 项任务`;

      todayCard = `<div class="card" style="margin-top:24px">
        <div class="between">
          <div class="grow">
            <div class="cap muted nowrap">${esc(plan.name)}</div>
            <div class="title" style="margin-top:4px">${line}</div>
            <div class="cap muted" style="margin:4px 0 12px">${
              inRange && s.total ? `已完成 ${s.done}/${s.total} · 连续 ${p.stats.streak} 天` : `总进度 ${pct(p.stats.rate)}`
            }</div>
          </div>
          ${ring(s.total ? s.done / s.total : p.stats.rate, 72, '今日')}
        </div>
        <a class="btn block" href="#/today">${icon('play', 16)} 去打卡</a>
      </div>`;
    } else {
      todayCard = `<div class="card" style="margin-top:24px">
        <div class="row" style="align-items:flex-start">
          <span class="step-no">${icon('sparkle', 16)}</span>
          <div class="grow">
            <div class="title">还没有进行中的计划</div>
            <div class="cap muted" style="margin-top:4px">3 步生成第一份计划，今天就能开始执行。</div>
          </div>
        </div>
        <a class="btn block" style="margin-top:16px" href="#/mentor">立即定制</a>
      </div>`;
    }

    const mentors = MENTORS.slice(0, 4);

    return `${topbar('学习导师计划', {
      brand: true,
      right: `<a class="icon-btn" href="#/my-plans" aria-label="我的">${icon('user', 20)}</a>`,
    })}
    <main class="wrap page fade-in">
      <section class="hero" style="padding-top:24px">
        <span class="pill">${icon('checkCircle', 13)} 本地保存 · 无需注册</span>
        <h2 class="display" style="margin-top:16px">选对导师，<br><em>照着做</em>就行</h2>
        <p>14 位导师的方法论，叠加 14 种考试的阶段规律，自动拆成每天可执行、可打卡的任务。</p>
        <div class="hero-actions">
          <a class="btn block" href="#/mentor">${icon('target', 18)} 开始定制计划</a>
          <a class="btn ghost block" href="#/my-plans">我的计划</a>
        </div>
        <div class="stat-grid">
          <div><b>14</b><span>位导师</span></div>
          <div><b>14</b><span>种考试</span></div>
          <div><b>3</b><span>步出计划</span></div>
          <div><b>本地</b><span>数据存储</span></div>
        </div>
      </section>

      ${todayCard}

      <section class="section">
        <div class="section-head"><h2 class="title">三分钟得到一份计划</h2></div>
        <div class="steps">
          <div class="step">
            <span class="step-no">01</span>
            <div><h4>选一位对味的导师</h4><p>严格型还是陪伴型，方法论差别很大，先选人再选题。</p></div>
          </div>
          <div class="step">
            <span class="step-no">02</span>
            <div><h4>定考试、周期和每天投入</h4><p>按考试阶段比例分配周数，不会把冲刺期排成基础期。</p></div>
          </div>
          <div class="step">
            <span class="step-no">03</span>
            <div><h4>每天打卡，或一键导出日历</h4><p>任务可勾选、可顺延，也能导进手机日历按点提醒。</p></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="title">导师与方法论</h2>
          <a href="#/mentor">全部 14 位</a>
        </div>
        <div class="grid-2">
          ${mentors
            .map(
              (m) => `<a class="mentor-card" href="#/mentor/${esc(m.id)}">
            ${avatar(m.name, 40)}
            <div class="grow">
              <h4 class="nowrap">${esc(m.name)}</h4>
              <div class="sub nowrap">${esc(m.category)} · ${esc(m.subcategory)}</div>
            </div>
          </a>`
            )
            .join('')}
        </div>
      </section>

      <div class="cap faint" style="margin-top:24px;text-align:center">
        计划与打卡数据仅保存在本机浏览器，清理缓存前请先导出备份。
      </div>
    </main>`;
  },
};
