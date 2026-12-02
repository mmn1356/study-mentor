import { topbar, esc } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { MENTORS, EXAMS } from '../data/index.js';

export default {
  render() {
    return `${topbar('关于', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">学习导师计划</h2>
      <p class="muted" style="margin:8px 0 24px">v2.1 · 选导师、定考试、生成可打卡的备考计划。</p>

      <div class="card">
        <div class="row" style="gap:12px">
          <span class="step-no">${icon('cap', 16)}</span>
          <div class="grow">
            <div class="body" style="font-weight:600">${MENTORS.length} 位导师 · ${EXAMS.length} 种考试</div>
            <div class="cap muted">方法论来自公开资料整理，用于学习规划参考</div>
          </div>
        </div>
        <div class="divider"></div>
        <p class="cap muted" style="line-height:1.8">
          计划由「考试阶段比例 × 导师每日任务骨架」组合生成，不套用同一张模板：换导师会改变任务结构与侧重，换考试会改变阶段划分；
          基础、强化、冲刺三个阶段的任务结构也各不相同。
        </p>
        <div class="divider"></div>
        <p class="cap muted" style="line-height:1.8">
          手机浏览器打开后，可用「添加到主屏幕」当应用使用；首次打开需要联网，之后数据都在本机。
        </p>
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">数据与隐私</h2></div>
        <div class="card stack-3">
          <div class="row" style="align-items:flex-start;gap:12px">
            <span class="ico" style="width:36px;height:36px;border-radius:8px;background:var(--primary-soft);color:var(--primary);display:grid;place-items:center">${icon('download', 18)}</span>
            <div><div class="body" style="font-weight:600">只存在本机</div><div class="cap muted">计划、打卡、账号都写入浏览器 localStorage，不上传服务器。</div></div>
          </div>
          <div class="row" style="align-items:flex-start;gap:12px">
            <span class="ico" style="width:36px;height:36px;border-radius:8px;background:var(--primary-soft);color:var(--primary);display:grid;place-items:center">${icon('alert', 18)}</span>
            <div><div class="body" style="font-weight:600">清缓存会丢数据</div><div class="cap muted">换设备或清理浏览器数据前，先在「数据备份」导出 JSON。</div></div>
          </div>
          <div class="row" style="align-items:flex-start;gap:12px">
            <span class="ico" style="width:36px;height:36px;border-radius:8px;background:var(--primary-soft);color:var(--primary);display:grid;place-items:center">${icon('user', 18)}</span>
            <div><div class="body" style="font-weight:600">本地账号</div><div class="cap muted">密码只做格式校验，不保存、不传输，也不具备真实鉴权能力。</div></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">设计规范</h2></div>
        <div class="card">
          <div class="between"><span class="cap muted">主色</span><span class="body">#2563EB</span></div>
          <div class="divider"></div>
          <div class="between"><span class="cap muted">字号层级</span><span class="body">28 / 18 / 15 / 12</span></div>
          <div class="divider"></div>
          <div class="between"><span class="cap muted">圆角</span><span class="body">8 / 16 / 999</span></div>
          <div class="divider"></div>
          <div class="between"><span class="cap muted">阴影</span><span class="body">2 档</span></div>
          <div class="divider"></div>
          <div class="between"><span class="cap muted">间距</span><span class="body">4px 基准</span></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="title">技术实现</h2></div>
        <div class="card">
          <p class="cap muted" style="line-height:1.8">
            原生 ES Module 零依赖前端，hash 路由，无构建步骤；日历导出遵循 RFC 5545，可导入 iOS / Android / Outlook 日历。
          </p>
        </div>
      </section>

      <div class="cap faint" style="margin-top:24px;text-align:center">Made for 备考的人 · 数据归你所有</div>
    </main>`;
  },
};
