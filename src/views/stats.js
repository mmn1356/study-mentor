import { topbar, esc, pct } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { activePlan, withProgress, heatmap, typeBreakdown, weekStats } from '../lib/store.js';
import { allDays } from '../lib/planner.js';
import { emptyState, notice } from '../lib/components.js';
import { todayKey, fmtCN, fromKey } from '../lib/date.js';

export default {
  render() {
    const plan = activePlan();
    if (!plan) {
      return `${topbar('学习统计')}
      <main class="wrap page">${emptyState({
        icon: 'chart',
        title: '还没有可统计的数据',
        desc: '生成计划并完成第一次打卡后，这里会有完成率、连续天数和热力图。',
        action: '<a class="btn" href="#/mentor">开始定制计划</a>',
      })}</main>`;
    }

    const prog = withProgress(plan);
    const s = prog.stats;
    const today = todayKey();
    const days = heatmap(plan, 12);
    const weeks = weekStats(plan);
    const types = typeBreakdown(plan);

    const phaseStats = plan.phases.map((ph) => {
      const list = ph.weeks.flatMap((w) => w.days);
      const total = list.reduce((a, d) => a + d.tasks.length, 0);
      const done = list.reduce((a, d) => a + Object.keys(prog.checks[d.date] || {}).length, 0);
      return { name: ph.name, total, done, rate: total ? done / total : 0 };
    });

    return `${topbar('学习统计')}
    <main class="wrap page fade-in">
      <h2 class="display">你的执行情况</h2>
      <p class="muted" style="margin:8px 0 24px">${esc(plan.name)} · 截至 ${esc(fmtCN(today))}</p>

      <div class="metric-grid">
        <div class="metric"><b>${pct(s.rate)}</b><span>总体完成率</span></div>
        <div class="metric"><b>${s.streak}</b><span>连续打卡天数</span></div>
        <div class="metric"><b>${Math.round(s.minutesDone / 60)}</b><span>累计学习小时</span></div>
        <div class="metric"><b>${s.activeDays}</b><span>有记录的天数</span></div>
      </div>

      ${
        s.total === 0
          ? `<div style="margin-top:16px">${notice('这份计划还没有任务数据，回到计划页确认是否被清空。', 'amber')}</div>`
          : ''
      }

      <section class="section">
        <div class="section-head">
          <h2 class="title">近 12 周打卡</h2>
          <span class="cap faint">每列一周</span>
        </div>
        <div class="card">
          <div class="heat">
            ${days
              .map(
                (d) =>
                  `<i data-l="${d.level}" title="${esc(d.date)}　${d.total ? `${d.done}/${d.total}` : '无任务'}"></i>`
              )
              .join('')}
          </div>
          <div class="heat-legend">少 <i style="background:#eef2f7"></i><i style="background:#dbeafe"></i><i style="background:#93c5fd"></i><i style="background:#3b82f6"></i><i style="background:#1d4ed8"></i> 多</div>
          <div class="cap muted" style="margin-top:12px">只有完成当日全部任务才会显示最深一级；休息日不参与统计。</div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="title">本周节奏</h2>
          <span class="cap faint">${weeks.done}/${weeks.total} 项</span>
        </div>
        <div class="card">
          <div class="week-bars">
            ${weeks.days
              .map((d) => {
                const rate = d.total ? d.rate : 0;
                const label = ['日', '一', '二', '三', '四', '五', '六'][fromKey(d.date).getDay()];
                return `<div title="${esc(d.date)} ${d.done}/${d.total}">
                  <i class="${rate > 0 ? 'on' : ''}" style="height:${Math.max(4, Math.round(rate * 88))}%"></i>
                  <span>${label}</span>
                </div>`;
              })
              .join('')}
          </div>
          <div class="cap muted" style="margin-top:8px">高度为当天任务完成率，灰色表示当天没有完成记录。</div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">任务类型分布</h2><span class="cap faint">完成 / 总数</span></div>
        <div class="card bars">
          ${
            types.length
              ? types
                  .map(
                    (t) => `<div>
              <span class="name">${esc(t.type)}</span>
              <span class="track"><i style="width:${Math.round((t.done / Math.max(1, t.total)) * 100)}%"></i></span>
              <span class="val">${t.done}/${t.total}</span>
            </div>`
                  )
                  .join('')
              : '<div class="cap faint">暂无任务类型数据</div>'
          }
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">阶段进度</h2><span class="cap faint">${plan.phases.length} 个阶段</span></div>
        <div class="card stack-4">
          ${phaseStats
            .map(
              (p) => `<div>
            <div class="between" style="align-items:baseline">
              <span class="body" style="font-weight:550">${esc(p.name)}</span>
              <span class="cap muted">${p.done}/${p.total}</span>
            </div>
            <div class="progress" style="margin-top:8px"><i style="width:${Math.round(p.rate * 100)}%"></i></div>
          </div>`
            )
            .join('')}
        </div>
      </section>

      <div class="cap faint" style="margin-top:24px;text-align:center">
        共 ${allDays(plan).length} 天 · ${s.total} 个任务 · 平均每天 ${Math.round(s.total / Math.max(1, allDays(plan).length))} 项
      </div>
    </main>`;
  },
};
