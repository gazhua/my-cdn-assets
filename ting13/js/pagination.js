(function () {
  'use strict';

  /* [改] 统一跳转出口 */
  function gpGo(url) {
    if (!url) return;
    if (window.GP && GP.navigate) GP.navigate(url);
    else window.location.href = url;
  }
  window.gpGo = gpGo;

  function safeRemove(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  /* [改] 分页地址推断，按优先级：
     1) #pageurl 隐藏域（含 __PAGE__ 时最准）
     2) 当前 URL 末段是纯数字的 .html  → /search/词/allvisit/3.html
     3) 当前 URL 带 ?page= / &page=     → 直接替换该参数
     4) 都不像 → 追加 ?page=N
     返回带 __PAGE__ 占位的模板串 */
  function pageUrlTemplate() {
    var el = document.getElementById('pageurl');
    var base = el ? (el.value || '') : '';
    if (base.indexOf('__PAGE__') > -1) return base;

    var here = (window.location.pathname + window.location.search);

    /* 路径式：末尾 /123.html */
    var m = here.match(/^(.*\/)(\d+)(\.html?)(\?.*)?$/i);
    if (m) return m[1] + '__PAGE__' + m[3] + (m[4] || '');

    /* 查询串式：?page=3 或 &page=3 */
    if (/(^|[?&])page=/.test(here)) {
      return here.replace(/([?&])page=[^&#]*/i, '$1page=__PAGE__');
    }

    /* base 存在但没有占位，说明服务端给的地址已含页码语义，原样替换数字 */
    if (base) {
      var mb = base.match(/^(.*\/)(\d+)(\.html?)/i);
      if (mb) return mb[1] + '__PAGE__' + mb[3];
      return base + (base.indexOf('?') > -1 ? '&' : '?') + 'page=__PAGE__';
    }

    /* 全都没有：用不带 query 的路径重新拼 */
    var parts = window.location.href.split('#')[0].split('?');
    var keep = [];
    if (parts[1]) {
      var p = new URLSearchParams(parts[1]);
      p.delete('page');
      var s = p.toString();
      if (s) keep.push(s);
    }
    keep.push('page=__PAGE__');
    return parts[0] + '?' + keep.join('&');
  }

  function goToPage(page) {
    var tpl = pageUrlTemplate();
    if (!tpl) return;
    gpGo(tpl.replace(/__PAGE__/g, page));
  }
  window.goToPage = goToPage;

  /* ============================================================
   * 移动端「x/N」→ 点击输页码
   * ============================================================ */
  function bind() {
    var trigger = document.querySelector('.current-page-mobile');
    if (!trigger) return;

    trigger.style.cursor = 'pointer';
    trigger.title = '点击输入页码跳转';

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();

      var parts = this.textContent.trim().split('/');
      var currentPage = parseInt(parts[0], 10);
      var totalPages = parseInt(parts[1], 10);
      if (isNaN(currentPage) || isNaN(totalPages) || totalPages <= 0) return;

      /* 同一时刻只留一个弹窗 */
      var stale = document.querySelectorAll('.gp-page-overlay');
      for (var s = 0; s < stale.length; s++) safeRemove(stale[s]);

      var overlay = document.createElement('div');
      overlay.className = 'gp-page-overlay';
      overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9998;display:flex;align-items:center;justify-content:center;';

      var box = document.createElement('div');
      box.style.cssText = 'background:white;border-radius:16px;padding:2rem;max-width:320px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,0.3);';
      box.innerHTML =
        '<h3 style="margin-bottom:0.8rem;font-size:1.1rem;text-align:center;color:#1e2a3a;">跳转到第几页？</h3>' +
        '<p style="text-align:center;color:#999;font-size:0.85rem;margin-bottom:1rem;">共 ' + totalPages + ' 页</p>' +
        '<div style="display:flex;gap:0.8rem;align-items:center;justify-content:center;">' +
          '<input type="number" id="gpPageInput" min="1" max="' + totalPages + '" value="' + currentPage + '" ' +
            'style="width:80px;padding:0.6rem 0.8rem;border:2px solid #eae7e1;border-radius:12px;font-size:1.1rem;text-align:center;outline:none;">' +
          '<span style="color:#999;font-size:0.95rem;">/ ' + totalPages + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:0.8rem;margin-top:1.2rem;justify-content:center;">' +
          '<button id="gpPageConfirm" style="background:#f3b34c;color:#1e2a3a;border:none;padding:0.6rem 2rem;border-radius:40px;font-weight:600;font-size:0.95rem;cursor:pointer;">确认跳转</button>' +
          '<button id="gpPageCancel" style="background:#eae7e1;color:#666;border:none;padding:0.6rem 1.5rem;border-radius:40px;font-weight:500;font-size:0.95rem;cursor:pointer;">取消</button>' +
        '</div>';

      overlay.appendChild(box);
      document.body.appendChild(overlay);

      var input = document.getElementById('gpPageInput');
      if (input) {
        setTimeout(function () { input.focus(); input.select(); }, 100);
        input.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape') { safeRemove(overlay); return; }
          if (ev.key === 'Enter') submit();
        });
      }

      function submit() {
        var val = parseInt(input.value, 10);
        if (isNaN(val) || val < 1 || val > totalPages) {
          alert('请输入 1 到 ' + totalPages + ' 之间的页码');
          return;
        }
        safeRemove(overlay);          /* [改] 先关窗，避免换页瞬间还挂着遮罩 */
        goToPage(val);
      }

      var confirmBtn = document.getElementById('gpPageConfirm');
      if (confirmBtn) confirmBtn.addEventListener('click', submit);

      var cancelBtn = document.getElementById('gpPageCancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { safeRemove(overlay); });

      overlay.addEventListener('click', function (ev) {
        if (ev.target === overlay) safeRemove(overlay);
      });
    });
  }

  /* [改] 站内开始跳转时收掉弹窗。
     pageOn 注册的监听会在换页时被内核清掉，所以不会越积越多 */
  if (window.GP && GP.pageOn) {
    GP.pageOn('navstart', function () {
      var list = document.querySelectorAll('.gp-page-overlay');
      for (var i = 0; i < list.length; i++) safeRemove(list[i]);
    });
  }

  /* 脚本放在 </body> 前，DOM 已就绪；PJAX 后会被重新执行，这里再判一次 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();