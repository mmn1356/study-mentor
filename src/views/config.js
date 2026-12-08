import { topbar, esc, toast } from '../lib/ui.js';
import { icon, examIcon } from '../lib/icons.js';
import { mentorById, examById } from '../data/index.js';
import { avatar, emptyState, notice } from '../lib/components.js';
import { generatePlan } from '../lib/planner.js';
import { savePlan } from '../lib/store.js';
import { todayKey, fmtCN } from '../lib/date.js';

const WEEKS = [4, 8, 12, 16];
const MINUTES = [60, 90, 120, 180];
const LEVELS = [
  { v: 'weak', label: '基础薄弱' },
  { v: 'normal', label: '一般' },
  { v: 'strong', label: '基础较好' },
];
const REST = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export default {
  render({ query }) {
    const mentor = mentorById(query.get('mentor') || '');
    const exam = examById(query.get('exam') || '');

    if (!mentor || !exam) {
      const missingMentor = !mentor;
      return `${topbar('确认信息', { back: true })}
      <main class="wrap page">
        ${emptyState({
          icon: 'layers',
          title: '还差一步',
          desc: missingMentor ? '需要先选择一位导师，再选考试。' : '需要选择一场考试才能生成计划。',
          action: `<div class="stack-2" style="max-width:280px;margin:0 auto">
            <a class="btn block" href="#/mentor">去选导师</a>
            <a class="btn ghost block" href="#/exam${mentor ? `?mentor=${esc(mentor.id)}` : ''}">去选考试</a>
          </div>`,
        })}
      </main>`;
    }

    const q = `mentor=${esc(mentor.id)}&exam=${esc(exam.id)}`;

    return `${topbar('设置计划', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">最后一步</h2>
      <p class="muted" style="margin:8px 0 24px">周期和每天投入决定任务密度，之后可以再调整。</p>

      <div class="card">
        <div class="between">
          <div class="row grow">
            ${avatar(mentor.name, 40)}
            <div class="grow">
              <div class="body" style="font-weight:600">${esc(mentor.name)}</div>
              <div class="cap muted nowrap">${esc(mentor.title)}</div>
            </div>
          </div>
          <a class="cap" href="#/mentor" style="color:var(--primary)">更换</a>
        </div>
        <div class="divider"></div>
        <div class="between">
          <div class="row grow">
            <span class="step-no">${icon(examIcon(exam.category), 16)}</span>
            <div class="grow">
              <div class="body" style="font-weight:600">${esc(exam.name)}</div>
              <div class="cap muted">${esc(exam.examTime)} · 建议 ${esc(exam.recommendedDuration)}</div>
            </div>
          </div>
          <a class="cap" href="#/exam?mentor=${esc(mentor.id)}" style="color:var(--primary)">更换</a>
        </div>
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">计划周期</h2></div>
        <div class="chip-row" id="weeks">
          ${WEEKS.map((w) => `<button class="chip ${w === 8 ? 'on' : ''}" data-v="${w}">${w} 周</button>`).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">每天投入</h2></div>
        <div class="chip-row" id="minutes">
          ${MINUTES.map((m) => `<button class="chip ${m === 120 ? 'on' : ''}" data-v="${m}">${m >= 60 ? `${m / 60} 小时` : `${m} 分钟`}</button>`).join('')}
        </div>
        <div class="hint">按导师方法论的时段骨架分配，周末会自动加一块整块训练。</div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">开始日期</h2></div>
        <input class="input" type="date" id="start" value="${todayKey()}" />
        <div class="hint">默认从今天开始，也可以选下周一。</div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">当前基础</h2></div>
        <div class="seg" id="level">
          ${LEVELS.map((l) => `<button data-v="${l.v}" class="${l.v === 'normal' ? 'on' : ''}">${l.label}</button>`).join('')}
        </div>
        <div class="hint">基础薄弱会减少单日任务量，基础较好会适当加量。</div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">每周休息日</h2></div>
        <div class="chip-row" id="rest">
          ${REST.map((r, i) => `<button class="chip ${i === 6 ? 'on' : ''}" data-v="${i + 1}">${r}</button>`).join('')}
        </div>
        <div class="hint">休息日只保留一次 30 分钟轻量复盘，避免断档。</div>
      </section>

      <div class="card" style="margin-top:24px">
        <div class="between">
          <div>
            <div class="cap muted">预计规模</div>
            <div class="title" id="estimate">8 周 · 约 112 小时</div>
          </div>
          <span class="pill">${icon('calendar', 13)} ${fmtCN(todayKey())} 起</span>
        </div>
      </div>

      <div id="err" style="margin-top:16px"></div>

      <div style="margin-top:16px">
        <button class="btn block" id="generate">${icon('sparkle', 18)} 生成并保存计划</button>
      </div>
      <div class="cap faint" style="margin-top:12px;text-align:center">计划保存在本机浏览器，不会上传服务器。</div>
    </main>`;
  },

  mount(root, { query }) {
    const mentorId = query.get('mentor');
    const examId = query.get('exam');
    const state = { weeks: 8, dailyMinutes: 120, startDate: todayKey(), level: 'normal', restDay: 7 };

    // 缺少 mentor / exam 参数时 render 只输出引导态，页面里没有这些控件，
    // 此时不能再绑事件，否则 querySelector 为 null 会抛错导致整页报错。
    if (!root.querySelector('#weeks')) return;

    const estimate = root.querySelector('#estimate');
    const updateEstimate = () => {
      estimate.textContent = `${state.weeks} 周 · 约 ${Math.round((state.weeks * 7 * state.dailyMinutes) / 60)} 小时`;
    };

    const bindChips = (id, key, cast = Number) => {
      const box = root.querySelector('#' + id);
      box.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-v]');
        if (!btn) return;
        box.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b === btn));
        state[key] = cast(btn.dataset.v);
        updateEstimate();
      });
    };
    bindChips('weeks', 'weeks');
    bindChips('minutes', 'dailyMinutes');
    bindChips('level', 'level', String);
    bindChips('rest', 'restDay');

    root.querySelector('#start').addEventListener('change', (e) => {
      state.startDate = e.target.value || todayKey();
    });

    const btn = root.querySelector('#generate');
    const err = root.querySelector('#err');
    btn.addEventListener('click', () => {
      err.innerHTML = '';
      btn.disabled = true;
      btn.textContent = '正在生成…';
      try {
        const plan = generatePlan({ mentorId, examId, config: { ...state } });
        savePlan(plan);
        toast('计划已保存到本机');
        location.hash = `#/plan?id=${encodeURIComponent(plan.id)}`;
      } catch (e) {
        console.error(e);
        btn.disabled = false;
        btn.innerHTML = `${icon('sparkle', 18)} 重新生成`;
        err.innerHTML = `<div class="notice rose">${icon('alert', 18)}<div>${esc(e.message || '生成失败，请重试')}</div></div>`;
      }
    });
    updateEstimate();
  },
};
