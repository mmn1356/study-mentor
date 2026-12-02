import { topbar, esc } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { MENTORS, mentorById, examById } from '../data/index.js';
import { avatar, emptyState } from '../lib/components.js';

const CATS = ['全部', ...new Set(MENTORS.map((m) => m.category))];

export const mentorList = {
  render() {
    return `${topbar('选择导师', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">先选人，再选题</h2>
      <p class="muted" style="margin:8px 0 24px">不同导师的节奏、强度和取舍完全不同。点开可看方法论与擅长考试。</p>
      <div class="chip-row" id="cats">
        ${CATS.map((c, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="cap faint" style="margin:12px 0">共 <b id="count">${MENTORS.length}</b> 位</div>
      <div id="list" class="stack-2">
        ${MENTORS.map(
          (m) => `<a class="mentor-card" data-cat="${esc(m.category)}" href="#/mentor/${esc(m.id)}">
          ${avatar(m.name, 44)}
          <div class="grow">
            <div class="between" style="gap:8px">
              <h4 class="nowrap">${esc(m.name)}</h4>
              <span class="pill gray nowrap">${esc(m.category)}</span>
            </div>
            <div class="sub nowrap" style="margin-top:2px">${esc(m.title)}</div>
            <div class="tags" style="margin-top:8px">${(m.style?.keywords || []).slice(0, 3).map((k) => `<span class="tag">${esc(k)}</span>`).join('')}</div>
          </div>
          ${icon('right', 18)}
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

export const mentorDetail = {
  render({ id }) {
    const m = mentorById(id);
    if (!m) {
      return `${topbar('导师详情', { back: true })}
      <main class="wrap page">${emptyState({ icon: 'alert', title: '没有找到这位导师', desc: '链接可能已失效，回到列表重新选择。', action: '<a class="btn" href="#/mentor">返回导师列表</a>' })}</main>`;
    }
    const exams = (m.forExam || []).map(examById).filter(Boolean);
    return `${topbar('导师详情', { back: true })}
    <main class="wrap page fade-in">
      <div class="card">
        <div class="row" style="align-items:flex-start">
          ${avatar(m.name, 64)}
          <div class="grow">
            <h2 class="title">${esc(m.name)}</h2>
            <div class="cap muted" style="margin-top:4px">${esc(m.title)}</div>
            <div class="row" style="gap:8px;margin-top:8px">
              <span class="pill">${esc(m.category)}</span>
              <span class="pill gray">${esc(m.subcategory)}</span>
            </div>
          </div>
        </div>
        <p class="body muted" style="margin-top:16px">${esc(m.style?.greeting || m.bio || '')}</p>
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">方法论</h2></div>
        <div class="card">
          <p class="body">${esc(m.style?.methodology || m.teachingPhilosophy || '')}</p>
          <div class="tags" style="margin-top:12px">${(m.style?.keywords || []).map((k) => `<span class="tag">${esc(k)}</span>`).join('')}</div>
          ${m.planFeatures?.paceStyle ? `<div class="divider"></div><div class="cap muted">节奏：${esc(m.planFeatures.paceStyle)}</div>` : ''}
        </div>
      </section>

      ${
        m.planFeatures?.specialMethods?.length
          ? `<section class="section">
        <div class="section-head"><h2 class="title">代表性方法</h2></div>
        <div class="card stack-3">
          ${m.planFeatures.specialMethods
            .slice(0, 5)
            .map(
              (s, i) => `<div class="row" style="align-items:flex-start;gap:12px">
              <span class="step-no">${String(i + 1).padStart(2, '0')}</span>
              <div class="cap" style="line-height:1.7">${esc(s)}</div>
            </div>`
            )
            .join('')}
        </div>
      </section>`
          : ''
      }

      <section class="section">
        <div class="section-head"><h2 class="title">适合谁</h2></div>
        <div class="tags">${(m.suitableFor || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('') || '<span class="cap faint">暂未标注</span>'}</div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">擅长的考试</h2><span class="cap faint">${exams.length} 项</span></div>
        <div class="grid-2">
          ${exams
            .map(
              (e) => `<a class="pick" href="#/exam/${esc(e.id)}?mentor=${esc(m.id)}">
            <h4 style="margin-top:0">${esc(e.shortName)}</h4>
            <p class="nowrap">${esc(e.category)}</p>
            <div class="cap faint" style="margin-top:8px">${esc(e.examTime)}</div>
          </a>`
            )
            .join('')}
        </div>
      </section>

      <div style="margin-top:24px">
        <a class="btn block" href="#/exam?mentor=${esc(m.id)}">${icon('target', 18)} 跟 ${esc(m.name)} 制定计划</a>
      </div>
    </main>`;
  },
};
