import { topbar, esc } from '../lib/ui.js';
import { icon, examIcon } from '../lib/icons.js';
import { EXAMS, examById, mentorById } from '../data/index.js';
import { emptyState, diffDots } from '../lib/components.js';
import { pct } from '../lib/ui.js';

const CATS = ['全部', ...new Set(EXAMS.map((e) => e.category))];

export const examList = {
  render({ query }) {
    const mentor = mentorById(query.get('mentor') || '');
    return `${topbar('选择考试', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">要考哪一场？</h2>
      <p class="muted" style="margin:8px 0 24px">${
        mentor ? `已选导师：${esc(mentor.name)}，接下来选考试。` : '阶段比例、科目和难度都来自考试本身，不同考试不会套同一张模板。'
      }</p>
      <div class="chip-row" id="cats">
        ${CATS.map((c, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="cap faint" style="margin:12px 0">共 <b id="count">${EXAMS.length}</b> 种</div>
      <div class="grid-2" id="list">
        ${EXAMS.map(
          (e) => `<a class="pick" data-cat="${esc(e.category)}" href="#/exam/${esc(e.id)}${mentor ? `?mentor=${esc(mentor.id)}` : ''}">
          <span class="pick-ico">${icon(examIcon(e.category), 24)}</span>
          <h4>${esc(e.shortName)}</h4>
          <p class="nowrap">${esc(e.name)}</p>
          <div class="row" style="margin-top:8px;gap:6px">
            ${diffDots(e.difficulty)}
            <span class="cap faint">${esc(e.examTime)}</span>
          </div>
        </a>`
        ).join('')}
      </div>
    </main>`;
  },
  mount(root) {
    const list = root.querySelector('#list');
    const count = root.querySelector('#count');
    root.querySelector('#cats').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      root.querySelectorAll('#cats .chip').forEach((b) => b.classList.toggle('on', b === btn));
      const cat = btn.dataset.cat;
      let n = 0;
      list.querySelectorAll('[data-cat]').forEach((card) => {
        const show = cat === '全部' || card.dataset.cat === cat;
        card.hidden = !show;
        if (show) n += 1;
      });
      count.textContent = String(n);
    });
  },
};

export const examDetail = {
  render({ id, query }) {
    const e = examById(id);
    const mentor = mentorById(query.get('mentor') || '');
    if (!e) {
      return `${topbar('考试详情', { back: true })}
      <main class="wrap page">${emptyState({ icon: 'alert', title: '没有找到这场考试', desc: '链接可能已失效，回到列表重新选择。', action: '<a class="btn" href="#/exam">返回考试列表</a>' })}</main>`;
    }
    const stages = Object.entries(e.stages || {});
    const back = mentor ? `?mentor=${esc(mentor.id)}` : '';

    return `${topbar('考试详情', { back: true })}
    <main class="wrap page fade-in">
      <div class="card">
        <div class="row" style="align-items:flex-start">
          <span class="pick-ico">${icon(examIcon(e.category), 28)}</span>
          <div class="grow">
            <h2 class="title">${esc(e.name)}</h2>
            <div class="cap muted" style="margin-top:4px">${esc(e.category)} · ${esc(e.examTime)}</div>
            <div class="row" style="gap:8px;margin-top:8px">
              <span class="pill gray">难度</span>${diffDots(e.difficulty)}
            </div>
          </div>
        </div>
        ${e.notes ? `<p class="cap muted" style="margin-top:16px;line-height:1.7">${esc(e.notes)}</p>` : ''}
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">考试科目</h2><span class="cap faint">${(e.subjects || []).length} 科</span></div>
        <div class="tags">${(e.subjects || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">阶段划分</h2><span class="cap faint">建议 ${esc(e.recommendedDuration)}</span></div>
        <div class="card">
          ${stages
            .map(
              ([name, v], i) => `<div style="${i ? 'margin-top:16px' : ''}">
              <div class="between" style="align-items:baseline">
                <div class="body" style="font-weight:600">${esc(name)}</div>
                <div class="cap muted">${pct(v.ratio || 0)}</div>
              </div>
              <div class="progress" style="margin-top:8px"><i style="width:${Math.round((v.ratio || 0) * 100)}%"></i></div>
              <div class="cap muted" style="margin-top:4px">${esc(v.focus || '')}</div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <div class="notice" style="margin-top:24px">
        ${icon('info', 18)}
        <div>${mentor ? `已选导师 <b>${esc(mentor.name)}</b>，下一步确认周期与每天投入。` : '还没有选导师，可以先定计划，也可以回上一步选一位导师。'}</div>
      </div>

      <div class="stack-2" style="margin-top:16px">
        <a class="btn block" href="#/config?exam=${esc(e.id)}${mentor ? `&mentor=${esc(mentor.id)}` : ''}">${icon('sparkle', 18)} 生成学习计划</a>
        ${mentor ? '' : `<a class="btn ghost block" href="#/mentor">先去选导师</a>`}
      </div>
      <div class="cap faint" style="margin-top:12px;text-align:center">
        <a href="#/exam">← 换一场考试</a>
      </div>
    </main>`;
  },
};
