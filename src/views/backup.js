import { topbar, esc, toast, openSheet, refresh } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { exportAll, importAll, listPlans, clearAll, checkinsOf } from '../lib/store.js';
import { notice } from '../lib/components.js';

function download(name, text) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default {
  render() {
    const plans = listPlans();
    const checkDays = plans.reduce((a, p) => a + Object.keys(checkinsOf(p.id)).length, 0);

    return `${topbar('数据备份', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">别把计划弄丢</h2>
      <p class="muted" style="margin:8px 0 24px">计划、打卡、账号都只存在这台设备的浏览器里。换手机、清缓存前，先导出一份 JSON。</p>

      <div class="card">
        <div class="between">
          <div>
            <div class="cap muted">当前数据</div>
            <div class="title">${plans.length} 份计划 · ${checkDays} 天打卡记录</div>
          </div>
          <span class="pill">${icon('layers', 13)} 本地</span>
        </div>
        <div class="divider"></div>
        <button class="btn block" id="export">${icon('download', 16)} 导出备份文件</button>
        <div class="hint">导出为 study-mentor-backup.json，包含全部计划与打卡明细。</div>
      </div>

      <div class="card">
        <div class="title" style="margin-bottom:8px">从备份恢复</div>
        <p class="cap muted" style="margin-bottom:16px">导入会覆盖当前同名的计划与打卡数据，建议先导出一次。</p>
        <input type="file" id="file" accept="application/json,.json" hidden />
        <button class="btn ghost block" id="pick">${icon('upload', 16)} 选择备份文件</button>
        <div id="msg" style="margin-top:16px"></div>
      </div>

      <section class="section">
        <div class="section-head"><h2 class="title">危险操作</h2></div>
        <div class="card">
          <div class="between" style="align-items:flex-start">
            <div class="grow">
              <div class="body" style="font-weight:600">清空本机全部数据</div>
              <div class="cap muted" style="margin-top:4px">删除所有计划、打卡与账号信息，无法恢复。</div>
            </div>
            <button class="btn danger sm" id="clear">清空</button>
          </div>
        </div>
      </section>

      <div class="cap faint" style="margin-top:24px;text-align:center">备份文件是纯文本 JSON，可自行检查内容。</div>
    </main>`;
  },

  mount(root) {
    const msg = root.querySelector('#msg');

    root.querySelector('#export').addEventListener('click', () => {
      const text = exportAll();
      const stamp = new Date().toISOString().slice(0, 10);
      download(`study-mentor-backup-${stamp}.json`, text);
      toast('备份文件已导出');
    });

    const file = root.querySelector('#file');
    root.querySelector('#pick').addEventListener('click', () => file.click());

    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (!f) return;
      try {
        const text = await f.text();
        const n = importAll(text);
        msg.innerHTML = `<div class="notice">${icon('checkCircle', 18)}<div>已恢复 ${n} 份计划，数据已生效。</div></div>`;
        toast('恢复成功');
        refresh();
      } catch (e) {
        console.error(e);
        msg.innerHTML = `<div class="notice rose">${icon('alert', 18)}<div>${esc(e.message || '导入失败，请检查文件')}</div></div>`;
      } finally {
        file.value = '';
      }
    });

    root.querySelector('#clear').addEventListener('click', () => {
      openSheet(
        `<h3>确认清空全部数据？</h3>
        <div class="sub">${listPlans().length} 份计划、所有打卡记录和账号信息都会被删除，且无法撤销。建议先导出备份。</div>
        <div class="sheet-actions">
          <button class="btn danger" id="ok">我确认，全部删除</button>
          <button class="btn ghost" id="cancel">取消</button>
        </div>`,
        (mask, close) => {
          mask.querySelector('#cancel').addEventListener('click', close);
          const ok = mask.querySelector('#ok');
          let armed = false;
          ok.addEventListener('click', () => {
            if (!armed) {
              armed = true;
              ok.innerHTML = `${icon('alert', 16)} 再点一次确认`;
              return;
            }
            clearAll();
            close();
            toast('已清空本机数据');
            location.hash = '#/';
            refresh();
          });
        }
      );
    });
  },
};
