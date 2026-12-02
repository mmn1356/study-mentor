import { topbar, esc, toast, openSheet, refresh } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { listPlans, withProgress, getActiveId, getUser, logout } from '../lib/store.js';
import { emptyState, avatar, planCard } from '../lib/components.js';

export default {
  render() {
    const plans = listPlans().map(withProgress);
    const activeId = getActiveId();
    const user = getUser();
    const active = plans.find((p) => p.id === activeId) || plans[0] || null;

    return `${topbar('我的')}
    <main class="wrap page fade-in">
      <div class="card">
        <div class="row">
          ${avatar(user?.name || '游客', 56)}
          <div class="grow">
            <div class="title">${esc(user?.name || '本地访客')}</div>
            <div class="cap muted nowrap">${esc(user?.email || '未登录 · 数据保存在本机')}</div>
          </div>
          ${
            user
              ? `<button class="btn ghost sm" id="logout">退出</button>`
              : `<a class="btn soft sm" href="#/login">登录</a>`
          }
        </div>
        <div class="divider"></div>
        <div class="row" style="gap:16px">
          <div class="grow"><div class="title">${plans.length}</div><div class="cap muted">份计划</div></div>
          <div class="grow"><div class="title">${active?.stats?.streak || 0}</div><div class="cap muted">连续天数</div></div>
          <div class="grow"><div class="title">${plans.reduce((a, p) => a + (p.stats?.done || 0), 0)}</div><div class="cap muted">累计打卡</div></div>
        </div>
      </div>

      <section class="section">
        <div class="section-head">
          <h2 class="title">我的计划</h2>
          <a href="#/mentor">新建</a>
        </div>
        ${
          plans.length
            ? `<div class="stack-3">${plans.map((p) => planCard(p, { active: p.id === activeId })).join('')}</div>`
            : emptyState({
                icon: 'calendar',
                title: '还没有计划',
                desc: '选一位导师、一场考试，三步就能生成第一份计划。',
                action: '<a class="btn" href="#/mentor">开始定制</a>',
              })
        }
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">设置</h2></div>
        <a class="list-item" href="#/backup">
          <span class="ico">${icon('download', 20)}</span>
          <div class="grow"><h4>数据备份</h4><p>导出 JSON 文件，换设备或清缓存前先备份</p></div>
          ${icon('right', 18)}
        </a>
        <a class="list-item" href="#/about">
          <span class="ico">${icon('info', 20)}</span>
          <div class="grow"><h4>关于与数据说明</h4><p>版本、数据来源与隐私边界</p></div>
          ${icon('right', 18)}
        </a>
      </section>

      <div class="cap faint" style="margin-top:24px;text-align:center">学习导师计划 · v2.1</div>
    </main>`;
  },

  mount(root) {
    root.querySelector('#logout')?.addEventListener('click', () => {
      openSheet(
        `<h3>退出登录？</h3>
        <div class="sub">退出只清除账号信息，计划和打卡记录会保留在本机。</div>
        <div class="sheet-actions">
          <button class="btn danger" id="ok">退出登录</button>
          <button class="btn ghost" id="cancel">取消</button>
        </div>`,
        (mask, close) => {
          mask.querySelector('#cancel').addEventListener('click', close);
          mask.querySelector('#ok').addEventListener('click', () => {
            logout();
            close();
            toast('已退出，计划仍在本地');
            refresh();
          });
        }
      );
    });


  },
};
