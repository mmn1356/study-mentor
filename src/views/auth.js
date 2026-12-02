import { topbar, esc, toast } from '../lib/ui.js';
import { icon } from '../lib/icons.js';
import { getUser, login, logout } from '../lib/store.js';
import { notice, avatar } from '../lib/components.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function already(user) {
  return `${topbar('账号', { back: true })}
  <main class="wrap page">
    <div class="card">
      <div class="row">
        ${avatar(user.name, 56)}
        <div class="grow">
          <div class="title">${esc(user.name)}</div>
          <div class="cap muted">${esc(user.email || '本地账号')}</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="stack-2">
        <a class="btn block" href="#/my-plans">进入我的计划</a>
        <button class="btn ghost block" id="out">退出登录</button>
      </div>
    </div>
  </main>`;
}

export const loginView = {
  render() {
    const user = getUser();
    if (user) return already(user);

    return `${topbar('登录', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">欢迎回来</h2>
      <p class="muted" style="margin:8px 0 24px">登录只是给计划加个名字，数据仍然只保存在本机。</p>

      <form id="form" novalidate>
        <div class="field">
          <label for="email">邮箱</label>
          <input class="input" id="email" type="email" autocomplete="email" placeholder="you@example.com" />
        </div>
        <div class="field">
          <label for="pwd">密码</label>
          <input class="input" id="pwd" type="password" autocomplete="current-password" placeholder="至少 6 位" />
        </div>
        <div id="err"></div>
        <button class="btn block" type="submit">${icon('logout', 16)} 登录</button>
      </form>

      <div style="margin-top:16px">
        ${notice('本地演示账号：不会连接服务器，密码不保存也不校验，只检查格式。')}
      </div>

      <div class="cap muted" style="margin-top:24px;text-align:center">
        还没有账号？<a href="#/register" style="color:var(--primary);font-weight:600">创建一个</a>
      </div>
    </main>`;
  },
  mount(root) {
    const form = root.querySelector('#form');
    if (!form) {
      root.querySelector('#out')?.addEventListener('click', () => {
        logout();
        toast('已退出登录');
        location.hash = '#/login';
      });
      return;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = root.querySelector('#email').value.trim();
      const pwd = root.querySelector('#pwd').value;
      const err = root.querySelector('#err');
      if (!EMAIL.test(email)) {
        err.innerHTML = `<div class="notice rose" style="margin-bottom:16px">${icon('alert', 18)}<div>请输入有效的邮箱地址。</div></div>`;
        return;
      }
      if (pwd.length < 6) {
        err.innerHTML = `<div class="notice rose" style="margin-bottom:16px">${icon('alert', 18)}<div>密码至少 6 位。</div></div>`;
        return;
      }
      login({ email });
      toast('已登录');
      location.hash = '#/my-plans';
    });
  },
};

export const registerView = {
  render() {
    const user = getUser();
    if (user) return already(user);

    return `${topbar('创建账号', { back: true })}
    <main class="wrap page fade-in">
      <h2 class="display">先起个名字</h2>
      <p class="muted" style="margin:8px 0 24px">账号只用于区分不同计划，不会上传任何信息。</p>

      <form id="form" novalidate>
        <div class="field">
          <label for="name">昵称</label>
          <input class="input" id="name" autocomplete="nickname" placeholder="例如：小林" />
        </div>
        <div class="field">
          <label for="email">邮箱</label>
          <input class="input" id="email" type="email" autocomplete="email" placeholder="you@example.com" />
        </div>
        <div class="field">
          <label for="pwd">密码</label>
          <input class="input" id="pwd" type="password" autocomplete="new-password" placeholder="至少 6 位" />
        </div>
        <div class="field">
          <label for="pwd2">确认密码</label>
          <input class="input" id="pwd2" type="password" autocomplete="new-password" placeholder="再输入一次" />
        </div>
        <div id="err"></div>
        <button class="btn block" type="submit">创建并登录</button>
      </form>

      <div class="cap muted" style="margin-top:24px;text-align:center">
        已有账号？<a href="#/login" style="color:var(--primary);font-weight:600">去登录</a>
      </div>
    </main>`;
  },
  mount(root) {
    const form = root.querySelector('#form');
    if (!form) {
      root.querySelector('#out')?.addEventListener('click', () => {
        logout();
        toast('已退出登录');
        location.hash = '#/register';
      });
      return;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = root.querySelector('#name').value.trim();
      const email = root.querySelector('#email').value.trim();
      const pwd = root.querySelector('#pwd').value;
      const pwd2 = root.querySelector('#pwd2').value;
      const err = root.querySelector('#err');
      const fail = (m) => {
        err.innerHTML = `<div class="notice rose" style="margin-bottom:16px">${icon('alert', 18)}<div>${esc(m)}</div></div>`;
      };
      if (name.length < 2) return fail('昵称至少 2 个字。');
      if (!EMAIL.test(email)) return fail('请输入有效的邮箱地址。');
      if (pwd.length < 6) return fail('密码至少 6 位。');
      if (pwd !== pwd2) return fail('两次输入的密码不一致。');
      login({ email, name });
      toast('账号已创建');
      location.hash = '#/my-plans';
    });
  },
};
