import { topbar, esc } from '../lib/ui.js';
import { icon } from '../lib/icons.js';

export const notFound = {
  render({ path }) {
    return `${topbar('页面不存在', { back: true })}
    <main class="wrap page">
      <div class="err-page">
        <div class="code">404</div>
        <h2 class="title" style="margin-top:8px">没有这个页面</h2>
        <p class="cap muted" style="margin:8px 0 24px">${esc(path || '')} 不存在，或者已经改名。</p>
        <div class="stack-2" style="max-width:280px;margin:0 auto">
          <a class="btn block" href="#/">回到首页</a>
          <a class="btn ghost block" href="#/today">去今日打卡</a>
        </div>
      </div>
    </main>`;
  },
};

export const fatal = {
  render({ message }) {
    return `${topbar('出错了')}
    <main class="wrap page">
      <div class="err-page">
        <div class="empty-ico" style="margin:0 auto 16px;background:var(--rose-soft);color:var(--rose)">${icon('alert', 26)}</div>
        <div class="code">出错了</div>
        <h2 class="title" style="margin-top:8px">页面没能加载</h2>
        <p class="cap muted" style="margin:8px 0 24px">${esc(message || '未知错误，可能是本地数据损坏。')}</p>
        <div class="stack-2" style="max-width:280px;margin:0 auto">
          <button class="btn block" onclick="location.reload()">重新加载</button>
          <a class="btn ghost block" href="#/backup">去数据备份</a>
        </div>
      </div>
    </main>`;
  },
};
