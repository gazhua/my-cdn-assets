(function () {
  'use strict';

  /* ── PJAX 适配层：没有 player-core.js 时退回原生写法 ───────── */
  var GP = window.GP || {
    domOn: function (t, ty, fn, o) { if (t) t.addEventListener(ty, fn, o); },
    ready: function (k, fn) {
      if (typeof k === 'function') fn = k;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    },
    pageInterval: function (f, m) { return setInterval(f, m); },
    navigate: function (url) { window.location.href = url; }
  };

  /* 回车提交必须走这里：form.submit() 不触发 submit / onsubmit，
     会绕过验证码和协议勾选校验 */
  function submitForm(id) {
    var f = document.getElementById(id);
    if (!f) return;
    if (typeof f.requestSubmit === 'function') { f.requestSubmit(); return; }
    var code = f.getAttribute('onsubmit');
    if (code) {
      try { if (new Function(code).call(f) === false) return; } catch (e) { console.warn(e); }
    }
    f.submit();
  }

  /* 注册成功后回哪：优先后端 url，其次 ?redirect= 等，最后首页 */
  function getBackUrl(fallback) {
    try {
      var q = new URLSearchParams(location.search);
      var r = q.get('redirect') || q.get('back') || q.get('url');
      if (r) { try { return decodeURIComponent(r); } catch (e) { return r; } }
    } catch (e) {}
    return fallback || '/';
  }

  /* 统一跳转：优先 PJAX（音频不断），否则整页跳 */
  function goUrl(url) {
    if (!url) url = '/';
    if (window.GP && typeof GP.navigate === 'function') {
      try { GP.navigate(url, { replace: true }); return; } catch (e) {}
    }
    window.location.href = url;
  }

  /* 统一 AJAX 提交：返回 Promise<{status,msg,url}> */
  function postForm(form) {
    var fd = new FormData(form);
    /* 后端约定：type=json 时返回 JSON 而不是重定向/HTML */
    fd.append('type', 'json');
    return fetch(form.action, {
      method: 'POST',
      body: fd,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json'
      }
    }).then(function (r) {
      var ct = (r.headers.get('content-type') || '').toLowerCase();
      if (ct.indexOf('application/json') === -1) throw new Error('NON_JSON');
      return r.json();
    });
  }

  function setBusy(btn, busyText) {
    if (!btn) return null;
    var old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + (busyText || '处理中...');
    return function restore() { btn.disabled = false; btn.innerHTML = old; };
  }

  function __init() {
    /* ── 页面指纹 + 按 DOM 判断防重复绑定（不用 window 永久标记，
         否则 PJAX 第二次进入本页会直接 return，导致不初始化） ── */
    var registerForm = document.getElementById('registerForm');
    if (!registerForm) return;
    if (registerForm.dataset.regBound) return;
    registerForm.dataset.regBound = '1';

    /* ================================================================
       1. 获取邮箱验证码（倒计时 + AJAX）
       ================================================================ */
    var codeTimer = null;
    var codeCountdown = 0;

    var getCodeBtn = document.getElementById('getCodeBtn');
    if (getCodeBtn) {
      getCodeBtn.addEventListener('click', function () {
        var email = document.getElementById('emailInput').value.trim();
        if (!email) {
          alert('请输入邮箱地址');
          document.getElementById('emailInput').focus();
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          alert('请输入有效的邮箱地址');
          document.getElementById('emailInput').focus();
          return;
        }

        var btn = this;
        btn.disabled = true;
        codeCountdown = 60;
        btn.textContent = '60s';

        function resetBtn() {
          btn.disabled = false;
          btn.textContent = '获取验证码';
          if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
        }

        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/user/public/register_post', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status === 200) {
            try {
              var response = JSON.parse(xhr.responseText);
              if (response.status === 200) {
                alert('📧 ' + response.msg);
              } else {
                alert('❌ ' + (response.msg || '发送失败，请稍后重试'));
                resetBtn();
              }
            } catch (e) {
              alert('❌ 请求异常，请稍后重试');
              resetBtn();
            }
          } else {
            alert('❌ 网络异常，请检查网络连接');
            resetBtn();
          }
        };
        xhr.onerror = function () {
          alert('❌ 网络异常，请检查网络连接');
          resetBtn();
        };
        xhr.send('email=' + encodeURIComponent(email) + '&type=json');

        if (codeTimer) clearInterval(codeTimer);
        codeTimer = GP.pageInterval(function () {
          codeCountdown--;
          btn.textContent = codeCountdown + 's';
          if (codeCountdown <= 0) {
            clearInterval(codeTimer);
            codeTimer = null;
            btn.disabled = false;
            btn.textContent = '获取验证码';
          }
        }, 1000);
      });
    }

    /* ================================================================
       2. 随机密码
       ================================================================ */
    function generateRandomPassword() {
      var length = 12;
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*';
      var password = '';
      for (var i = 0; i < length; i++) {
        var idx = Math.floor(Math.random() * chars.length);
        password += chars[idx];
      }
      return password;
    }

    var randomPwdBtn = document.getElementById('randomPwdBtn');
    if (randomPwdBtn) {
      randomPwdBtn.addEventListener('click', function () {
        var pwd = generateRandomPassword();
        var input = document.getElementById('passwordInput');
        input.value = pwd;
        input.dispatchEvent(new Event('input'));   /* 触发强度检测 */
      });
    }

    /* ================================================================
       3. 密码显示/隐藏
       ================================================================ */
    var togglePassword = document.getElementById('togglePassword');
    if (togglePassword) {
      togglePassword.addEventListener('click', function () {
        var input = document.getElementById('passwordInput');
        var icon = this.querySelector('i');
        if (input.type === 'password') {
          input.type = 'text';
          icon.className = 'fas fa-eye-slash';
        } else {
          input.type = 'password';
          icon.className = 'fas fa-eye';
        }
      });
    }

    /* ================================================================
       4. 密码强度指示
       ================================================================ */
    var passwordInput = document.getElementById('passwordInput');
    var strengthBars = [
      document.getElementById('bar1'),
      document.getElementById('bar2'),
      document.getElementById('bar3'),
      document.getElementById('bar4')
    ];
    var strengthText = document.getElementById('strengthText');

    function checkPasswordStrength(pwd) {
      var score = 0;
      if (!pwd) return { score: 0, level: 'empty', text: '请输入密码' };
      if (pwd.length >= 8) score++;
      if (pwd.length >= 12) score++;
      if (/[a-z]/.test(pwd)) score++;
      if (/[A-Z]/.test(pwd)) score++;
      if (/[0-9]/.test(pwd)) score++;
      if (/[^a-zA-Z0-9]/.test(pwd)) score++;
      if (score <= 1) return { score: 0, level: 'weak', text: '弱 - 请增加密码复杂度' };
      if (score <= 2) return { score: 1, level: 'weak', text: '弱 - 建议包含大小写字母和数字' };
      if (score <= 3) return { score: 2, level: 'medium', text: '中等 - 建议增加特殊字符' };
      if (score <= 4) return { score: 3, level: 'medium', text: '中等 - 密码强度不错' };
      return { score: 4, level: 'strong', text: '强 - 密码非常安全' };
    }

    if (passwordInput) {
      passwordInput.addEventListener('input', function () {
        var pwd = this.value;
        var result = checkPasswordStrength(pwd);
        strengthBars.forEach(function (bar) { bar.className = 'strength-bar'; });
        var level = result.level;
        var activeCount = result.score;
        for (var i = 0; i < strengthBars.length; i++) {
          if (i < activeCount) strengthBars[i].classList.add('active', level);
        }
        strengthText.textContent = result.text;
        strengthText.style.color = level === 'strong' ? '#27ae60' : level === 'medium' ? '#f39c12' : '#e74c3c';
      });
    }

    /* ================================================================
       5. 校验函数（供 submit 监听和回车提交共用）
       ================================================================ */
    window.validateRegisterForm = function () {
      var email = document.getElementById('emailInput').value.trim();
      var code = document.getElementById('codeInput').value.trim();
      var password = document.getElementById('passwordInput').value;
      var agree = document.getElementById('agreeCheck').checked;

      if (!email) { alert('请输入邮箱地址'); document.getElementById('emailInput').focus(); return false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('请输入有效的邮箱地址'); document.getElementById('emailInput').focus(); return false; }
      if (!code) { alert('请输入验证码'); document.getElementById('codeInput').focus(); return false; }
      if (code.length !== 6) { alert('请输入6位验证码'); document.getElementById('codeInput').focus(); return false; }
      if (!password) { alert('请设置密码'); document.getElementById('passwordInput').focus(); return false; }
      if (password.length < 6) { alert('密码长度不能少于6位'); document.getElementById('passwordInput').focus(); return false; }
      if (!agree) { alert('请先阅读并同意用户协议和隐私政策'); document.getElementById('agreeCheck').focus(); return false; }
      return true;
    };

    /* ================================================================
       6. 注册提交：AJAX + type=json，成功走 PJAX（音频不断）
       ================================================================ */
    registerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.validateRegisterForm() === false) return;

      var restore = setBusy(document.getElementById('registerBtn'), '注册中...');

      postForm(registerForm).then(function (res) {
        if (res && (res.status === 200 || res.code === 0)) {
          /* 成功：优先用后端返回的 url，否则用 redirect/referrer 兜底 */
          var back = res.url || getBackUrl('/user/index/index.html');
          goUrl(back);
        } else {
          alert((res && res.msg) || '注册失败，请重试');
          if (restore) restore();
        }
      }).catch(function (err) {
        console.warn('[register] error:', err);
        alert('网络异常，请稍后重试');
        if (restore) restore();
      });
    });

    /* ================================================================
       7. 回车提交（密码框 / 验证码框）
       ================================================================ */
    var pwdEl = document.getElementById('passwordInput');
    if (pwdEl) {
      pwdEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submitForm('registerForm'); }
      });
    }
    var codeEl = document.getElementById('codeInput');
    if (codeEl) {
      codeEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submitForm('registerForm'); }
      });
    }
  }

  GP.ready('register', __init);

})();