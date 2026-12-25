(function () {
  'use strict';

  /* ── PJAX 适配层 ───────── */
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

  function getBackUrl(fallback) {
    try {
      var q = new URLSearchParams(location.search);
      var r = q.get('redirect') || q.get('back') || q.get('url');
      if (r) { try { return decodeURIComponent(r); } catch (e) { return r; } }
    } catch (e) {}
    if (document.referrer && document.referrer.indexOf(location.origin) === 0) return document.referrer;
    return fallback || '/';
  }

  function goUrl(url) {
    if (!url) url = '/';
    if (window.GP && typeof GP.navigate === 'function') {
      try { GP.navigate(url, { replace: true }); return; } catch (e) {}
    }
    window.location.href = url;
  }

  function postForm(form) {
    var fd = new FormData(form);
    fd.append('type', 'json');
    return fetch(form.action, {
      method: 'POST',
      body: fd,
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }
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
    /* ── 关键修复 1：页面指纹 + 按 DOM 判断防重复绑定（不再用 window 标记） ── */
    var accountForm = document.getElementById('accountForm');
    if (!accountForm) return;
    if (accountForm.dataset.loginBound) return;
    accountForm.dataset.loginBound = '1';

    /* ===== 1. 登录方式切换 ===== */
    var tabBtns = document.querySelectorAll('.login-tabs button');
    var panelAccount = document.getElementById('panel-account');
    var panelEmail = document.getElementById('panel-email');

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabBtns.forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        var target = this.dataset.panel;
        if (target === 'panel-account') {
          panelAccount.classList.add('active');
          panelEmail.classList.remove('active');
        } else {
          panelEmail.classList.add('active');
          panelAccount.classList.remove('active');
        }
      });
    });

    /* ===== 2. 选图验证码 ===== */
    var iconLibrary = {
      animals: ['🐱', '🐶', '🐰', '🐻', '🐼', '🐨', '🦊', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🦄', '🐴', '🐺', '🐗', '🐭', '🐹'],
      nature: ['🌙', '☀️', '⭐', '🌈', '🌸', '🌺', '🌻', '🌹', '🌷', '🌴', '🌳', '🍃', '🍂', '🍁', '🌊', '⛰️', '🌋', '🏔️'],
      food: ['🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍑', '🍒', '🍍', '🥝', '🍕', '🍔', '🍟', '🌮', '🌯', '🍦', '🍩', '🍪'],
      objects: ['📱', '💻', '🖥️', '⌨️', '🖱️', '📷', '🎥', '🎵', '🎶', '🎸', '🎹', '🎮', '🎯', '🎲', '🎭', '🎨', '🎪', '🎢', '🎡', '🎠'],
      transport: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '✈️', '🚁', '🚂', '🚆', '🚇', '🚉']
    };
    var allIcons = [];
    Object.keys(iconLibrary).forEach(function (key) { allIcons = allIcons.concat(iconLibrary[key]); });
    allIcons = allIcons.filter(function (item, index) { return allIcons.indexOf(item) === index; });

    function randomPick(arr, n) {
      var shuffled = arr.slice();
      for (var i = shuffled.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = temp;
      }
      return shuffled.slice(0, n);
    }

    var captchaVerified = false;
    var grid = document.getElementById('captchaGrid');
    var prompt = document.getElementById('captchaPrompt');
    var status = document.getElementById('captchaStatus');
    var refreshBtn = document.getElementById('captchaRefreshBtn');
    var targetIcon = '', correctIndices = [], selectedIndices = [], gridSize = 8;

    function generateCaptcha() {
      if (!grid) return;
      targetIcon = allIcons[Math.floor(Math.random() * allIcons.length)];
      prompt.innerHTML = '请选出所有包含 <strong>' + targetIcon + '</strong> 的图片';

      var pool = [];
      var targetCount = 3 + Math.floor(Math.random() * 2);
      for (var i = 0; i < targetCount; i++) pool.push(targetIcon);

      var distractors = allIcons.filter(function (icon) { return icon !== targetIcon; });
      var pickedDistractors = randomPick(distractors, gridSize - targetCount);
      for (var j = 0; j < pickedDistractors.length; j++) pool.push(pickedDistractors[j]);

      for (var k = pool.length - 1; k > 0; k--) {
        var m = Math.floor(Math.random() * (k + 1));
        var tmp = pool[k]; pool[k] = pool[m]; pool[m] = tmp;
      }

      correctIndices = [];
      for (var idx = 0; idx < pool.length; idx++) if (pool[idx] === targetIcon) correctIndices.push(idx);

      selectedIndices = [];
      captchaVerified = false;
      status.textContent = '请选择正确的图片完成验证';
      status.className = 'captcha-status';

      renderGrid(pool);
    }

    function renderGrid(icons) {
      grid.innerHTML = '';
      icons.forEach(function (icon, index) {
        var item = document.createElement('div');
        item.className = 'captcha-item';
        item.dataset.index = index;

        var iconSpan = document.createElement('span');
        iconSpan.className = 'emoji';
        iconSpan.textContent = icon;

        var checkMark = document.createElement('span');
        checkMark.className = 'check-mark';
        checkMark.innerHTML = '<i class="fas fa-check"></i>';

        item.appendChild(iconSpan);
        item.appendChild(checkMark);
        item.addEventListener('click', function () {
          if (captchaVerified) return;
          toggleSelect(this);
        });
        grid.appendChild(item);
      });
    }

    function toggleSelect(item) {
      var index = parseInt(item.dataset.index, 10);
      var isSelected = selectedIndices.indexOf(index) !== -1;
      if (isSelected) {
        selectedIndices = selectedIndices.filter(function (i) { return i !== index; });
        item.classList.remove('selected');
      } else {
        selectedIndices.push(index);
        item.classList.add('selected');
      }
      checkVerification();
    }

    function checkVerification() {
      var correctSelected = 0, wrongSelected = 0;
      for (var i = 0; i < selectedIndices.length; i++) {
        if (correctIndices.indexOf(selectedIndices[i]) !== -1) correctSelected++;
        else wrongSelected++;
      }
      if (correctSelected === correctIndices.length && wrongSelected === 0 && correctIndices.length > 0) {
        captchaVerified = true;
        status.textContent = '✅ 验证通过！';
        status.className = 'captcha-status success';
      } else if (selectedIndices.length > 0) {
        status.textContent = '请选出所有 ' + targetIcon;
        status.className = 'captcha-status';
      } else {
        status.textContent = '请选择正确的图片完成验证';
        status.className = 'captcha-status';
      }
    }

    generateCaptcha();

    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        generateCaptcha();
        captchaVerified = false;
        status.textContent = '请选择正确的图片完成验证';
        status.className = 'captcha-status';
      });
    }

    /* ===== 3. 校验函数 ===== */
    window.validateAccountForm = function () {
      var username = document.getElementById('username').value.trim();
      var password = document.getElementById('password').value.trim();
      if (!username) { alert('请输入账号'); return false; }
      if (!password) { alert('请输入密码'); return false; }
      if (!captchaVerified) { alert('请先完成选图验证'); return false; }
      return true;
    };

    window.validateEmailForm = function () {
      var email = document.getElementById('emailInput').value.trim();
      var code = document.getElementById('emailCode').value.trim();
      if (!email) { alert('请输入邮箱地址'); return false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('请输入有效的邮箱地址'); return false; }
      if (!code) { alert('请输入验证码'); return false; }
      if (code.length !== 6) { alert('请输入6位验证码'); return false; }
      return true;
    };

    /* ===== 4. 账号登录 AJAX ===== */
    accountForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.validateAccountForm() === false) return;
      var restore = setBusy(document.getElementById('accountLoginBtn'), '登录中...');
      postForm(accountForm).then(function (res) {
        if (res && (res.status === 200 || res.code === 0)) {
          goUrl(res.url || getBackUrl('/user/index/index.html'));
        } else {
          alert((res && res.msg) || '登录失败');
          if (restore) restore();
          generateCaptcha();
        }
      }).catch(function (err) {
        console.warn('[login] account error:', err);
        alert('网络异常，请稍后重试');
        if (restore) restore();
      });
    });

    /* ===== 5. 邮箱登录 AJAX ===== */
    var emailForm = document.getElementById('emailForm');
    if (emailForm) {
      emailForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (window.validateEmailForm() === false) return;
        var restore = setBusy(document.getElementById('emailLoginBtn'), '登录中...');
        postForm(emailForm).then(function (res) {
          if (res && (res.status === 200 || res.code === 0)) {
            goUrl(res.url || getBackUrl('/user/index/index.html'));
          } else {
            alert((res && res.msg) || '登录失败');
            if (restore) restore();
          }
        }).catch(function (err) {
          console.warn('[login] email error:', err);
          alert('网络异常，请稍后重试');
          if (restore) restore();
        });
      });
    }

    /* ===== 6. 获取邮箱验证码 ===== */
    var codeTimer = null, codeCountdown = 0;
    var getCodeBtn = document.getElementById('getCodeBtn');
    if (getCodeBtn) {
      getCodeBtn.addEventListener('click', function () {
        var email = document.getElementById('emailInput').value.trim();
        if (!email) { alert('请输入邮箱地址'); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('请输入有效的邮箱地址'); return; }
        var btn = this;
        btn.disabled = true; codeCountdown = 60; btn.textContent = '60s';

        function resetBtn() {
          btn.disabled = false; btn.textContent = '获取验证码';
          if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
        }

        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/user/public/login_post', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status === 200) {
            try {
              var response = JSON.parse(xhr.responseText);
              if (response.status === 200) alert('📧 ' + response.msg);
              else { alert('❌ ' + (response.msg || '发送失败，请稍后重试')); resetBtn(); }
            } catch (e) { alert('❌ 请求异常，请稍后重试'); resetBtn(); }
          } else { alert('❌ 网络异常，请检查网络连接'); resetBtn(); }
        };
        xhr.onerror = function () { alert('❌ 网络异常，请检查网络连接'); resetBtn(); };
        xhr.send('email=' + encodeURIComponent(email) + '&type=json');

        if (codeTimer) clearInterval(codeTimer);
        codeTimer = GP.pageInterval(function () {
          codeCountdown--;
          btn.textContent = codeCountdown + 's';
          if (codeCountdown <= 0) {
            clearInterval(codeTimer); codeTimer = null;
            btn.disabled = false; btn.textContent = '获取验证码';
          }
        }, 1000);
      });
    }

    /* ===== 7. 回车提交 ===== */
    var pwdEl = document.getElementById('password');
    if (pwdEl) pwdEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitForm('accountForm'); } });
    var codeEl = document.getElementById('emailCode');
    if (codeEl) codeEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitForm('emailForm'); } });

    /* ===== 关键修复 2：渲染兜底 —— PJAX 换页后样式/布局滞后，确保网格可见 ===== */
    requestAnimationFrame(function () {
      if (grid && !grid.children.length) generateCaptcha();
    });
    setTimeout(function () {
      if (grid && !grid.children.length) generateCaptcha();
    }, 120);
  }

  GP.ready('login', __init);

})();