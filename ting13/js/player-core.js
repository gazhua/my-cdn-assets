(function () {
  'use strict';
  if (window.GP) { return; }

  var SS_KEY      = 'gp_state';
  var SET_KEY     = 'player_settings';
  var API         = '/api/key/readplay/simple';
  var HIDE_KEY    = 'gp_mini_closed';
  var STATUS_API  = '/api/key/readplay/status';
  
  var audio = new Audio();
  audio.preload = 'auto';
  audio.setAttribute('playsinline', '');
  audio.crossOrigin = 'anonymous';

  var preloadAudio = new Audio();
  preloadAudio.preload = 'auto';

  var bareAudio = new Audio();
  bareAudio.preload = 'auto';
  bareAudio.setAttribute('playsinline', '');

  var cur = audio;
  var curUrl = '';
  var curCanFx = true;
  var curAutoPlay = false;
  var curStartTime = 0;
  var corsFallbackArmed = false;
  var noCorsHosts = {};

  function isCrossOrigin(url) {
    try {
      var u = new URL(url, window.location.href);
      if (u.protocol === 'blob:' || u.protocol === 'data:') return false;
      return u.origin !== window.location.origin;
    } catch (e) { return false; }
  }

  function pickEl(url) {
    if (!url) return audio;
    try {
      var u = new URL(url, window.location.href);
      if (u.protocol === 'blob:' || u.protocol === 'data:') return audio;
      if (u.origin === window.location.origin) return audio;
      if (noCorsHosts[u.host]) return bareAudio;
    } catch (e) {}
    return audio;
  }
  function pauseOther(el) {
    try { (el === audio ? bareAudio : audio).pause(); } catch (e) {}
  }
  
  var st = {
    novelId: '', chapterId: '', sign: '',
    bookName: '', chapterName: '', cover: '',
    playUrl: '', preUrl: '', nextUrl: '',
    nextSign: '', nextChapterId: '', nextPreloaded: false,
    loaded: false, loading: false, playing: false, onPlayPage: false,
    duration: 0, currentTime: 0,
    rate: 1, volume: 1, node: 1,
    skipStart: 0, skipEnd: 0, timer: 0
  };
  var preloadData = null;
  var loadToken = 0;
  var blockedRetryCount = 0;  
  var blockedRetryTimer = null;   
  var advancing = false;
  var repeatResetting = false;
  var timerHandle = null, timerLeft = 0;
  var navToken = 0;
  var miniClosed = false;

  var coreL = {};
  var pageL = [];
  var domL  = [];
  function on(name, fn) {
    (coreL[name] = coreL[name] || []).push(fn);
    return function () { off(name, fn); };
  }
  function off(name, fn) {
    var a = coreL[name]; if (!a) return;
    var i = a.indexOf(fn); if (i > -1) a.splice(i, 1);
  }

  function pageOn(name, fn) { pageL.push({ name: name, fn: fn }); }
  function domOn(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    domL.push({ t: target, ty: type, fn: fn, o: opts });
  }

  var pageTimers = [];
  function pageInterval(fn, ms) {
    var id = window.setInterval(fn, ms);
    pageTimers.push(['i', id]);
    return id;
  }
  function pageTimeout(fn, ms) {
    var id = window.setTimeout(fn, ms);
    pageTimers.push(['t', id]);
    return id;
  }
  function clearPageTimers() {
    for (var i = 0; i < pageTimers.length; i++) {
      if (pageTimers[i][0] === 'i') window.clearInterval(pageTimers[i][1]);
      else window.clearTimeout(pageTimers[i][1]);
    }
    pageTimers.length = 0;
  }

  var residentReady = [];
  var anonSeq = 0;
  var replayReadyFlag = false;
  function ready(key, fn, skipFirstRun) {
    if (typeof key === 'function') { fn = key; key = 'anon' + (++anonSeq); }
    if (typeof fn !== 'function') return;
    for (var i = 0; i < residentReady.length; i++) {
      if (residentReady[i].key === key) {
        residentReady[i].fn = fn;
        residentReady[i].tick = navToken;
        if (!skipFirstRun) { try { fn(); } catch (e) { console.warn(e); } }
        return;
      }
    }
    residentReady.push({ key: key, fn: fn, tick: navToken });
    if (!skipFirstRun) { try { fn(); } catch (e) { console.warn(e); } }
  }

  function runResidentReady() {
    for (var i = 0; i < residentReady.length; i++) {
      if (residentReady[i].tick === navToken) continue;
      residentReady[i].tick = navToken;
      try {
        residentReady[i].fn();
        diag('init ' + residentReady[i].key + ' OK');
      } catch (e) {
        console.error('[GP] 页面初始化「' + residentReady[i].key + '」执行出错，' +
                  '该函数中此后的绑定不会生效：', e);
        diag('init ' + residentReady[i].key + ' ERR ' + (e && e.message ? e.message : e) +
             ' @ ' + ((e && e.stack ? String(e.stack).split('\n')[1] : '') || ''));
      }
    }
  }

  function replayReadyEvents() {
    try { document.dispatchEvent(new Event('DOMContentLoaded')); } catch (e) {}
    try { window.dispatchEvent(new Event('load')); } catch (e) {}
  }
  var DIAG_KEY = '***';
  function diag(msg) {
    try {
      var arr = [];
      try { arr = JSON.parse(sessionStorage.getItem(DIAG_KEY) || '[]'); } catch (e0) {}
      if (!arr.push) arr = [];
      arr.push({ u: location.pathname, m: String(msg).slice(0, 260) });
      while (arr.length > 15) arr.shift();
      sessionStorage.setItem(DIAG_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function clearPageListeners() {
    pageL.length = 0;
    for (var i = 0; i < domL.length; i++) {
      try { domL[i].t.removeEventListener(domL[i].ty, domL[i].fn, domL[i].o); } catch (e) {}
    }
    domL.length = 0;
    clearPageTimers();
  }
  function emit(name, data) {
    var a = (coreL[name] || []).slice();
    for (var i = 0; i < a.length; i++) { try { a[i](data); } catch (e) { console.warn(e); } }
    for (var j = 0; j < pageL.length; j++) {
      if (pageL[j].name === name) { try { pageL[j].fn(data); } catch (e) { console.warn(e); } }
    }
  }

  function $(id) { return document.getElementById(id); }
  function fmt(s) {
    if (isNaN(s) || s === Infinity || s < 0) s = 0;
    s = Math.floor(s);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var x = s % 60;
    if (h > 0) {
      return h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x;
    }
    return (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }
  function norm(u) {
    try { var x = new URL(u, location.href); return x.pathname + x.search; } catch (e) { return u; }
  }
  function stripTags(h) { return String(h).replace(/<[^>]+>/g, ''); }
  function toast(msg) {
    var old = document.querySelector('.gp-toast');
    if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.className = 'gp-toast';
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2400);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2750);
  }

  function setCookie(name, value, days) {
    try {
      var expires = '';
      if (days) {
        var d = new Date();
        d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
        expires = '; expires=' + d.toUTCString();
      }
      document.cookie = name + '=' + encodeURIComponent(value) +
        expires + '; path=/; SameSite=Lax';
    } catch (e) {}
  }

  function getCookie(name) {
    try {
      var arr = document.cookie ? document.cookie.split('; ') : [];
      for (var i = 0; i < arr.length; i++) {
        var parts = arr[i].split('=');
        if (parts[0] === name) {
          return decodeURIComponent(parts.slice(1).join('=') || '');
        }
      }
    } catch (e) {}
    return '';
  }
  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      if (s.speed) st.rate = s.speed;
      if (s.volume !== undefined) st.volume = s.volume;
      var cookieNode = parseInt(getCookie('audioNode'), 10);
      if (cookieNode >= 1) {
        st.node = cookieNode;
      } else if (s.audioNode !== undefined) {
        st.node = s.audioNode;
      }
      if (s.skipStart) st.skipStart = s.skipStart;
      if (s.skipEnd) st.skipEnd = s.skipEnd;
      if (s.timer) st.timer = s.timer;
    } catch (e) {}
    audio.volume = st.volume;
    audio.playbackRate = st.rate;
  }
  function saveSettings() {
    try {
      localStorage.setItem(SET_KEY, JSON.stringify({
        speed: st.rate, timer: st.timer,
        skipStart: st.skipStart, skipEnd: st.skipEnd,
        volume: st.volume, audioNode: st.node
      }));
    } catch (e) {}
  }
  function persist() {
    try {
      sessionStorage.setItem(SS_KEY, JSON.stringify({
        novelId: st.novelId, chapterId: st.chapterId, sign: st.sign,
        bookName: st.bookName, chapterName: st.chapterName, cover: st.cover,
        playUrl: st.playUrl, preUrl: st.preUrl, nextUrl: st.nextUrl,
        nextSign: st.nextSign, nextChapterId: st.nextChapterId,
        rate: st.rate, volume: st.volume, node: st.node,
        duration: st.duration, currentTime: cur.currentTime,
        audioUrl: cur.src || ''
      }));
    } catch (e) {}
  }
  var persistTimer = null;
  function persistThrottled() {
    if (persistTimer) return;
    persistTimer = setTimeout(function () { persistTimer = null; persist(); }, 2000);
  }

  var miniEl = null, miniImg = null, miniDot = null, miniDotIcon = null;

  function elVisible(el) {
    if (!el || !el.parentNode) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (el.offsetParent !== null) return true;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function pickAnchor() {
    var m = document.getElementById('mobileSearchToggle');
    if (elVisible(m)) return m;
    var d = document.getElementById('desktopUserArea');
    if (elVisible(d)) return d;
    return null;
  }

  var GLUE_GAP = 8;
  var placeAnchor = null;
  var placeRaf = null;
  function clearGlue() {
    if (!miniEl) return;
    stopSettle();
    miniEl.classList.remove('gp-glue', 'gp-abs', 'gp-fallback');
    miniEl.style.left = '';
    miniEl.style.top = '';
    miniEl.style.position = '';
    placeAnchor = null;
  }
  function miniSize() {
    if (miniEl && miniEl.offsetWidth) return miniEl.offsetWidth;
    var v = parseFloat(window.getComputedStyle(miniEl).getPropertyValue('--gp-size'));
    return isNaN(v) ? 38 : v;
  }
  function placeBeside() {
    if (!miniEl) return;
    if (!placeAnchor || !placeAnchor.isConnected) { clearGlue(); return; }
    if (!miniEl.classList.contains('gp-abs')) return;
    var r = placeAnchor.getBoundingClientRect();
    if (!r.width || !r.height) { clearGlue(); return; }
    var isFixed = window.getComputedStyle(placeAnchor).position === 'fixed';
    miniEl.style.position = isFixed ? 'fixed' : 'absolute';
    var baseL = 0, baseT = 0;
    if (!isFixed) {
      var host = miniEl.offsetParent;
      if (!host) return;
      var pr = host.getBoundingClientRect();
      baseL = pr.left; baseT = pr.top;
    }
    var size = miniSize();
    var left = r.left - baseL - size - GLUE_GAP;
    var top = r.top - baseT + (r.height - size) / 2;
    if (!isFinite(left) || !isFinite(top) || !size) { clearGlue(); return; }
    miniEl.style.left = left + 'px';
    miniEl.style.top = top + 'px';
  }

  function schedulePlace() {
    if (placeRaf) return;
    placeRaf = requestAnimationFrame(function () {
      placeRaf = null;
      placeBeside();
    });
  }

  var placeTimers = [];
  var placeRO = null;
  function stopSettle() {
    for (var i = 0; i < placeTimers.length; i++) clearTimeout(placeTimers[i]);
    placeTimers.length = 0;
    if (placeRO) {
      try { placeRO.disconnect(); } catch (e) {}
      placeRO = null;
    }
  }
  function watchHeaderImages() {
    var header = document.querySelector('.header') || document.body;
    if (!header) return;
    var imgs = header.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete) continue;
      imgs[i].addEventListener('load', schedulePlace);
      imgs[i].addEventListener('error', schedulePlace);
    }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      try { document.fonts.ready.then(function () { placeBeside(); }); } catch (e) {}
    }
  }
  function settlePlace() {
    stopSettle();
    var frames = 3;
    (function loop() {
      if (frames-- > 0) { requestAnimationFrame(loop); }
      else { placeBeside(); }
    })();
    var delays = [60, 200, 500, 1000, 1800];
    for (var i = 0; i < delays.length; i++) {
      placeTimers.push(setTimeout(function () { placeBeside(); }, delays[i]));
    }
    if (window.ResizeObserver) {
      try {
        placeRO = new ResizeObserver(function () { placeBeside(); });
        var header = document.querySelector('.header');
        if (header) placeRO.observe(header);
        if (placeAnchor) placeRO.observe(placeAnchor);
      } catch (e) { placeRO = null; }
    }
    watchHeaderImages();
  }
  function mountMini() {
    buildMini();
    if (!miniEl) return;
    var anchor = pickAnchor();
    if (!anchor || !anchor.parentNode) {
      if (miniEl.parentNode !== document.body) document.body.appendChild(miniEl);
      miniEl.classList.remove('in-header');
      miniEl.classList.add('gp-fallback');
      clearGlue();
      updateMini();
      return;
    }
    anchor.parentNode.insertBefore(miniEl, anchor);
    miniEl.classList.add('in-header');
    updateMini();
    clearGlue();
    var acs = window.getComputedStyle(anchor);
    if (acs.position === 'absolute' || acs.position === 'fixed') {
      miniEl.classList.add('gp-abs');
      placeAnchor = anchor;
      placeBeside();
      settlePlace();
    } else {
      var pcs = window.getComputedStyle(anchor.parentNode);
      if (pcs.display === 'flex' || pcs.display === 'inline-flex') {
        miniEl.classList.add('gp-glue');
      }
    }
  }

  window.addEventListener('scroll', function () { schedulePlace(); }, true);
  window.addEventListener('resize', function () { schedulePlace(); }, true);

  function buildMini() {
    if (miniEl) return;
    miniEl = document.createElement('div');
    miniEl.id = 'gp-mini';
    miniEl.setAttribute('role', 'button');
    miniEl.setAttribute('aria-label', '回到播放页');
    miniEl.innerHTML =
      '<div class="gp-mini-ring"></div>' +
      '<img class="gp-mini-img" alt="">' +
      '<button class="gp-mini-dot" type="button" aria-label="播放/暂停">' +
        '<i class="fas fa-play"></i>' +
      '</button>' +
      '<button class="gp-mini-close" type="button" aria-label="关闭">' +
        '<i class="fas fa-times"></i>' +
      '</button>';

    miniImg = miniEl.querySelector('.gp-mini-img');
    miniDot = miniEl.querySelector('.gp-mini-dot');
    miniDotIcon = miniDot ? miniDot.querySelector('i') : null;

    miniEl.addEventListener('click', function (e) {
      if (e.target.closest('.gp-mini-close')) return;
      if (e.target.closest('.gp-mini-dot')) return;
      if (!st.playUrl) { toast('还没有正在播放的章节'); return; }
      if (st.onPlayPage) {
        var big = document.getElementById('playerContainer')
               || document.getElementById('playerContent');
        if (big && big.scrollIntoView) {
          try { big.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (er) {
            big.scrollIntoView();
          }
        }
        return;
      }
      navigate(st.playUrl);
    });

    if (miniDot) {
      miniDot.addEventListener('click', function (e) {
        e.stopPropagation();
        e.preventDefault();
        if (!st.loaded) { toast('还没有正在播放的章节'); return; }
        toggle();
      });
    }

    miniEl.querySelector('.gp-mini-close').addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      miniClosed = true;
      try { sessionStorage.setItem(HIDE_KEY, '1'); } catch (er) {}
      pause();
      hideMini();
    });
  }
  function updateMini() {
    if (!miniEl) return;
    if (st.cover) {
      if (miniImg.getAttribute('src') !== st.cover) miniImg.src = st.cover;
    }
    var p = st.duration > 0 ? Math.min(100, cur.currentTime / st.duration * 100) : 0;
    miniEl.style.setProperty('--gp-p', p.toFixed(2) + '%');
    miniEl.classList.toggle('is-playing', !!st.playing);
    if (miniDotIcon) {
      var want = st.playing ? 'fa-pause' : 'fa-play';
      if (miniDotIcon.className.indexOf(want) === -1) miniDotIcon.className = 'fas ' + want;
    }
    if (miniDot) miniDot.setAttribute('aria-label', st.playing ? '暂停' : '播放');
    miniEl.setAttribute('title', (st.bookName || '') + (st.chapterName ? ' · ' + st.chapterName : ''));
  }

  function watchStuckOverlay(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var navOv = document.getElementById('mobileNavOverlay');
    if (navOv && navOv.classList.contains('open') &&
        !t.closest('#mobileNavOverlay') && !t.closest('#mobileNavToggle')) {
      navOv.classList.remove('open');
      var navBtn = document.getElementById('mobileNavToggle');
      if (navBtn) navBtn.innerHTML = '<i class="fas fa-bars"></i>';
    }
    var seaOv = document.getElementById('mobileSearchOverlay');
    if (seaOv && seaOv.classList.contains('open') &&
        !t.closest('#mobileSearchOverlay') && !t.closest('#mobileSearchToggle')) {
      seaOv.classList.remove('open');
      var seaBtn = document.getElementById('mobileSearchInput');
      if (seaBtn && seaBtn.blur) seaBtn.blur();
    }
  }

  function wantMini() {
    return !!st.loaded && (!st.onPlayPage || (window.GP && window.GP.showOnPlayPage === true));
  }
  function showMini() {
    if (!miniEl || miniClosed) return;
    miniEl.classList.add('show');
    schedulePlace();
  }
  function hideMini() {
    if (!miniEl) return;
    miniEl.classList.remove('show');
  }
  function setupChapterNameScroll() {
      var el = document.getElementById('chapterName');
      if (!el) return;
    
      if (!el.querySelector('span')) {
        var span = document.createElement('span');
        span.textContent = el.textContent || '';
        el.textContent = '';
        el.appendChild(span);
      }
    
      var span = el.querySelector('span');
      el.classList.remove('is-scroll');
      span.style.transform = '';
    
      var overflow = span.scrollWidth > el.clientWidth + 2;
      if (overflow) el.classList.add('is-scroll');
    }
  function setText(id, v) { var el = $(id); if (el && v !== undefined && v !== null) el.textContent = v; }
  function syncPlayPage() {
    if (!st.loaded) return;
    if (st.bookName) setText('bookName', st.bookName);
    if (st.chapterName) setText('chapterName', st.chapterName);
    setupChapterNameScroll();
    var c = $('coverImg');
    if (c && st.cover && c.getAttribute('src') !== st.cover) c.src = st.cover;
    var pb = $('playBtn');
    if (pb) {
      var want = st.playing ? 'fa-pause' : 'fa-play';
      var ic = pb.querySelector('i');
      if (ic) { if (ic.className.indexOf(want) === -1) ic.className = 'fas ' + want; }
      else { pb.innerHTML = '<i class="fas ' + want + '"></i>'; }
    }
    setText('currentTime', fmt(cur.currentTime));
    setText('durationTime', fmt(st.duration || cur.duration || 0));
    var p = st.duration > 0 ? Math.min(100, cur.currentTime / st.duration * 100) : 0;
    var f = $('progressFill'); if (f) f.style.width = p + '%';
    var t = $('progressThumb'); if (t) t.style.left = p + '%';
    var sp = $('speedLabel'); if (sp) sp.textContent = st.rate.toFixed(2) + '×';
  }
  function updateNav() {
    var p = $('prev'), n = $('next');
    if (p) {
      if (st.preUrl && st.preUrl !== '#') { p.href = st.preUrl; p.style.opacity = '1'; p.style.pointerEvents = 'auto'; p.title = '上一集'; }
      else { p.href = '#'; p.style.opacity = '0.4'; p.style.pointerEvents = 'none'; p.title = '已是第一集'; }
    }
    if (n) {
      if (st.nextUrl && st.nextUrl !== '#') { n.href = st.nextUrl; n.style.opacity = '1'; n.style.pointerEvents = 'auto'; n.title = '下一集'; }
      else { n.href = '#'; n.style.opacity = '0.4'; n.style.pointerEvents = 'none'; n.title = '已是最后一集'; }
    }
  }
  function showLoading() {
    var l = $('controlLoading'); if (l) l.style.display = 'block';
    var c = $('controlError'); if (c) c.style.display = 'none';
    var p = $('playerControls'); if (p) p.style.display = 'none';
    var w = $('progressWrapper'); if (w) w.style.display = 'none';
  }
  function showControls() {
    var l = $('controlLoading'); if (l) l.style.display = 'none';
    var c = $('controlError'); if (c) c.style.display = 'none';
    var p = $('playerControls'); if (p) p.style.display = 'flex';
    var w = $('progressWrapper'); if (w) w.style.display = 'block';
  }
  function showError(html) {
    var c = $('controlError');
    if (c) {
      c.innerHTML = html; c.style.display = 'block';
      var p = $('playerControls'); if (p) p.style.display = 'none';
      var w = $('progressWrapper'); if (w) w.style.display = 'none';
      var l = $('controlLoading'); if (l) l.style.display = 'none';
    } else {
      toast(stripTags(html));
    }
  }

  function bindAudioEvents(audioEl) {
    audioEl.addEventListener('loadedmetadata', function () {
      st.duration = audioEl.duration || 0;
      if (st.skipStart > 0 && audioEl.currentTime < st.skipStart) {
          var target = Math.min(st.skipStart, st.duration);
          if (target < st.duration - 1) {
            audioEl.currentTime = target;
          }
      }
      syncPlayPage(); updateMini();
    });
    audioEl.addEventListener('canplay', function () {
      if (st.loading) { st.loading = false; }
      blockedRetryCount = 0;
      clearTimeout(blockedRetryTimer);
      showControls();
      syncPlayPage();
    });
    audioEl.addEventListener('play', function () {
      st.playing = true;
      syncPlayPage(); updateMini();
      emit('play');
    });
    audioEl.addEventListener('pause', function () {
      st.playing = false;
      syncPlayPage(); updateMini();
      emit('pause');
      persist();
    });
    audioEl.addEventListener('timeupdate', function () {
      st.currentTime = audioEl.currentTime;
      st.duration = audioEl.duration || st.duration;
      syncPlayPage();
      updateMini();
      persistThrottled();

      if (st.skipEnd > 0 && st.duration > 0 && audioEl.currentTime >= st.duration - st.skipEnd) {
        handleEnd();
        return;
      }

      if (st.nextSign && st.nextChapterId && !st.nextPreloaded && st.duration > 0) {
        if (window.GP && window.GP.playMode === 'repeat') return;
        if (audioEl.currentTime / st.duration >= 0.8) {
          st.nextPreloaded = true;
          preloadNext();
        }
      }
    });
    audioEl.addEventListener('ended', handleEnd);
    audioEl.addEventListener('error', function () {
      if (!audioEl.src) return;
      st.playing = false;
    
      var code = audioEl.error ? audioEl.error.code : 0;
    
      // 解码错误重试也没用，直接报错
      if (code === 3) {
        showError('<i class="fas fa-exclamation-circle"></i><p>音频解码失败，请换节点尝试！</p>');
        emit('error', '音频解码失败');
        return;
      }
    
      if (tryResumeFallback('加载失败')) return;
    
      // code 2 (NETWORK) / code 4 (SRC_NOT_SUPPORTED) 都重试
      if ((code === 2 || code === 4) && blockedRetryCount < 3) {
        blockedRetryCount++;
        clearTimeout(blockedRetryTimer);
        blockedRetryTimer = setTimeout(function () {
          var savedTime = cur.currentTime || 0;
          var wasPlaying = !cur.paused;
          loadChapter(st.chapterId, st.sign);
          if (savedTime > 0) {
            setTimeout(function () {
              try { cur.currentTime = savedTime; } catch (e) {}
              if (wasPlaying) startPlay();
            }, 1500);
          }
        }, 1200);
        return;
      }
    
      blockedRetryCount = 0;
      showError('<i class="fas fa-exclamation-circle"></i><p>音频加载失败，请换节点尝试！</p>');
      emit('error', '音频加载失败');
    });
  }
  
  audio.addEventListener('error', function (e) {
    if (!corsFallbackArmed) return;
    if (cur !== audio) return;
    var url = curUrl;
    if (!url) return;
    corsFallbackArmed = false;
    try {
      var h = new URL(url, window.location.href).host;
      noCorsHosts[h] = 1;
    } catch (_e) {}
    e.stopImmediatePropagation();
    setAudioSrcSafely(url, curAutoPlay, curStartTime, true);
  });

  bindAudioEvents(audio);
  bindAudioEvents(bareAudio);

  function setAudioSrcSafely(url, autoPlay, startTime, forceBare) {
    if (!url) return;
    try { audio.pause(); } catch(e) {}
    try { bareAudio.pause(); } catch(e) {}

    curUrl = url;
    curAutoPlay = autoPlay;
    curStartTime = startTime || 0;

    var fxOn = (window.SFX && typeof window.SFX.isEnabled === 'function') ? window.SFX.isEnabled() : false;

    var el;
    if (forceBare) {
      el = bareAudio;
    } else if (!fxOn) {
      el = bareAudio;
    } else {
      el = audio;
    }

    cur = el;
    curCanFx = (el === audio);
    pauseOther(el);

    if (el === audio) {
      audio.crossOrigin = 'anonymous';
    } else {
      try { bareAudio.removeAttribute('crossorigin'); } catch(e){}
    }

    corsFallbackArmed = (el === audio && isCrossOrigin(url));

    el.src = url;
    el.load();
    el.playbackRate = st.rate;
    el.volume = st.volume;

    if (startTime) {
      el.addEventListener('loadedmetadata', function once() {
        el.removeEventListener('loadedmetadata', once);
        try { el.currentTime = startTime; } catch (e) {}
      });
    }

    if (autoPlay) {
      setTimeout(function() { startPlay(); }, 100);
    }

    if (el === audio && window.SFX && window.SFX._ctx && window.SFX._ctx.state === 'suspended') {
      window.SFX._ctx.resume();
    }

    emit('fxstate', { canFx: curCanFx });
  }

  function resetPreload() {
    try { preloadAudio.pause(); preloadAudio.removeAttribute('src'); preloadAudio.load(); } catch (e) {}
    preloadData = null;
    st.nextPreloaded = false;
  }

    function requestChapter(chapterId, sign, cb) {
        var MAX_RETRY = 5;
        var retryCount = 0;
    
        function doRequest() {
            var data = {
                novelid: st.novelId,
                chapterid: chapterId,
                salt: sign,
                audioNode: st.node
            };
            var payload = 'encodedData=' + encodeURIComponent(
                btoa(unescape(encodeURIComponent(JSON.stringify(data))))
            );
    
            var xhr = new XMLHttpRequest();
            xhr.open('POST', API, true);
            xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    
            xhr.onreadystatechange = function () {
                if (xhr.readyState !== 4) return;
    
                if (xhr.status !== 200) {
                    return cb({ error: '请求失败: ' + xhr.status });
                }
    
                var ct = (xhr.getResponseHeader('Content-Type') || '').toLowerCase();
    
                if (ct.indexOf('application/json') === -1) {
                    if (retryCount < MAX_RETRY) {
                        retryCount++;
                        setTimeout(doRequest, 500 * retryCount);
                        return;
                    }
                    return cb({ error: '请求被限制，请稍后重试' });
                }
                var res;
                try {
                    res = JSON.parse(xhr.responseText);
                } catch (e) {
                    if (retryCount < MAX_RETRY) {
                        retryCount++;
                        setTimeout(doRequest, 500 * retryCount);
                        return;
                    }
                    return cb({ error: '数据解析失败' });
                }
    
                if (res.status === 200 && res.audioUrl) {
                    return cb(null, res);
                }
    
                if (res.status === 406 || res.status === 0) {
                    return cb(null, res);
                }
    
                if (res.status === 202 && res.task_id) {
                    return pollTask(res.task_id, cb);
                }
    
                return cb({ error: res.msg || '获取音频失败' });
            };
    
            xhr.onerror = function () {
                cb({ error: '网络异常' });
            };
    
            xhr.send(payload);
        }
    
        doRequest();
    }
    
    function pollTask(taskId, cb) {
        var tries = 0;
        var maxTries = 90; // 最长约 90 * 1.5s = 135s
        var timer = null;
        var transientErrors = 0;
        var MAX_TRANSIENT = 5; // 连续瞬时错误最多重试 5 次
    
        function done(result) {
            if (timer) clearTimeout(timer);
            cb(null, result);
        }
    
        function fail(msg) {
            if (timer) clearTimeout(timer);
            cb({ error: msg || '获取音频超时' });
        }
    
        // 瞬时错误（403/网络/非JSON/解析失败）：不立即失败，重试
        function retryTransient(msg) {
            transientErrors++;
            if (transientErrors > MAX_TRANSIENT) {
                return fail(msg);
            }
            // 退避：1s, 1.5s, 2s, 2.5s, 3s
            var delay = 1000 + (transientErrors - 1) * 500;
            timer = setTimeout(tick, delay);
        }
    
        function tick() {
            tries++;
            if (tries > maxTries) {
                return fail('获取音频超时，请重试');
            }
    
            var x = new XMLHttpRequest();
            x.open('GET', STATUS_API + '?task_id=' + encodeURIComponent(taskId), true);
    
            x.onreadystatechange = function () {
                if (x.readyState !== 4) return;
    
                // HTTP 非 200：可能是 Cloudflare 403，重试
                if (x.status !== 200) {
                    return retryTransient('状态查询失败: ' + x.status);
                }
    
                var ct = (x.getResponseHeader('Content-Type') || '').toLowerCase();
                if (ct.indexOf('application/json') === -1) {
                    // Cloudflare 挑战页/错误页通常是 text/html
                    return retryTransient('状态查询被限制');
                }
    
                var info;
                try {
                    info = JSON.parse(x.responseText);
                } catch (e) {
                    return retryTransient('状态解析失败');
                }
    
                // 成功拿到 JSON，重置瞬时错误计数
                transientErrors = 0;
    
                if (info.task_status === 'done') {
                    if (info.result) {
                        return done(info.result);
                    }
                    return fail('任务已完成但无结果');
                }
    
                if (info.task_status === 'failed') {
                    return fail(info.error || '音频获取失败');
                }
    
                // pending / running
                timer = setTimeout(tick, 1500);
            };
    
            x.onerror = function () {
                retryTransient('状态查询网络异常');
            };
    
            x.send();
        }
    
        timer = setTimeout(tick, 1000); // 首次 1 秒后查
    }
  function loadChapter(chapterId, sign) {
    var token = ++loadToken;
    var cid = chapterId || st.chapterId;
    var sg = sign || st.sign;
    st.loading = true;
    st.loaded = false;
    st.sign = sg;
    resetPreload();
    try { audio.pause(); } catch (e) {}
    try { bareAudio.pause(); } catch (e) {}
    st.playing = false;
    showLoading();
    emit('loading');
    requestChapter(cid, sg, function (err, res) {
      if (token !== loadToken) return;
      st.loading = false;
      if (err) { st.error = err.error; showError('<i class="fas fa-exclamation-circle"></i><p>' + err.error + '</p>'); emit('error', err.error); return; }
      if (res.status == 406) {
        st.error = res.msg || '加载失败';
        showError('<i class="fas fa-exclamation-circle"></i><p>' + (res.msg || '加载失败') + '</p>' +
          (res.loginurl ? '<p style="margin-top:10px;"><a href="' + res.loginurl + '">' + (res.loginname || '点击详情') + '</a></p>' : ''));
        emit('error', st.error);
        return;
      }
      if (res.status !== 200) {
        st.error = res.msg || '加载失败';
        showError('<i class="fas fa-exclamation-circle"></i><p>' + st.error + '</p>');
        emit('error', st.error);
        return;
      }
      applyChapter(res, cid, sg);
    });
  }
  function applyChapter(res, cid, sg) {
    st.chapterId  = res.infoid || cid;
    st.sign       = sg;
    if (res.bookName) st.bookName = res.bookName;
    st.chapterName = res.name || res.chapterName || st.chapterName;
    if (res.cover) st.cover = res.cover;
    st.preUrl      = (res.preinfo  && res.preinfo.url)  ? res.preinfo.url  : '';
    st.nextUrl     = (res.nextinfo && res.nextinfo.url) ? res.nextinfo.url : '';
    st.nextSign    = (res.nextinfo && res.nextinfo.sign) ? res.nextinfo.sign : '';
    st.nextChapterId = (res.nextinfo && res.nextinfo.id) ? res.nextinfo.id : '';
    st.nextPreloaded = false;
    st.loaded = true;
    setAudioSrcSafely(res.audioUrl, true, 0); 
    
    emit('chapterchange', snapshot());
    persist();
    updateNav();
    updateMini();
    setMediaSession();
  }
  function startPlay() {
    var begin = function () {
      var p;
      try { p = cur.play(); } catch (e) {}
      if (p && p.catch) {
        p.catch(function (err) {
          console.warn("Play prevented, retrying after interaction...", err);
          st.playing = false;
          syncPlayPage(); updateMini();
        });
      }
    };
    try {
      if (cur === audio && window.SFX && SFX.resume) {
        SFX.resume().then(begin);
        return;
      }
    } catch (e) {}
    begin();
  }
  function snapshot() {
    return {
      novelId: st.novelId, chapterId: st.chapterId, bookName: st.bookName,
      chapterName: st.chapterName, cover: st.cover,
      preUrl: st.preUrl, nextUrl: st.nextUrl,
      loading: st.loading, playing: st.playing, loaded: st.loaded
    };
  }

  function preloadNext() {
    if (!st.nextSign || !st.nextChapterId) return;
    requestChapter(st.nextChapterId, st.nextSign, function (err, res) {
      if (err || !res || res.status !== 200 || !res.audioUrl) return;
      preloadData = {
        audioUrl: res.audioUrl,
        preUrl: (res.preinfo && res.preinfo.url) ? res.preinfo.url : '',
        nextUrl: (res.nextinfo && res.nextinfo.url) ? res.nextinfo.url : '',
        infoid: res.infoid || '',
        bookName: res.bookName || st.bookName,
        chapterName: res.name || res.chapterName || '',
        cover: res.cover || st.cover,
        nextSign: (res.nextinfo && res.nextinfo.sign) ? res.nextinfo.sign : '',
        nextChapterId: (res.nextinfo && res.nextinfo.id) ? res.nextinfo.id : '',
        node: st.node,
        sign: st.nextSign
      };
      try {
        preloadAudio.src = res.audioUrl;
        preloadAudio.load();
      } catch (e) {}
    });
  }
  function handleEnd() {
    if (window.GP && window.GP.playMode === 'repeat') {
        if (repeatResetting) return;
        repeatResetting = true;
        setTimeout(function () { repeatResetting = false; }, 1000);
      try {
        cur.currentTime = 0;
        startPlay();
      } catch (e) {}
      return;
    }
    if (advancing) return;
    advancing = true;
    setTimeout(function () { advancing = false; }, 2000);

    if (preloadData && preloadData.node === st.node) {
      var p = preloadData;
      preloadData = null;
      if (st.nextUrl && st.nextUrl !== '#') st.playUrl = st.nextUrl;
      st.chapterId  = p.infoid || st.chapterId;
      st.sign       = p.sign || st.sign;
      st.bookName   = p.bookName || st.bookName;
      st.chapterName = p.chapterName || st.chapterName;
      st.cover      = p.cover || st.cover;
      st.preUrl     = p.preUrl || '';
      st.nextUrl    = p.nextUrl || '';
      st.nextSign   = p.nextSign || '';
      st.nextChapterId = p.nextChapterId || '';
      st.nextPreloaded = false;
      
      setAudioSrcSafely(p.audioUrl, true, 0);
      
      emit('chapterchange', snapshot());
      persist(); updateNav(); updateMini(); setMediaSession();
      return;
    }

    if (st.nextSign && st.nextChapterId) {
      if (st.nextUrl && st.nextUrl !== '#') st.playUrl = st.nextUrl;
      var nid = st.nextChapterId, nsg = st.nextSign;
      st.chapterId = nid; st.sign = nsg;
      loadChapter(nid, nsg);
      return;
    }

    if (st.nextUrl && st.nextUrl !== '#') { navigate(st.nextUrl); return; }
    st.playing = false;
    syncPlayPage(); updateMini();
    toast('已播放完最后一集');
    emit('ended');
  }

  function play() {
    if (!st.loaded) return;
    if (tryResumeFallback('用户点击播放', true)) return;
    startPlay();
  }
  function pause() {
    try { cur.pause(); } catch (e) {}
  }
  function toggle() {
    if (!st.loaded) return;
    if (cur.paused) play(); else pause();
  }
  function seekTo(sec) {
    if (!st.loaded) return;
    sec = Math.max(0, Math.min(sec, st.duration || cur.duration || 0));
    cur.currentTime = sec;
  }
  function seekBy(d) { seekTo((cur.currentTime || 0) + d); }
  function setRate(r) {
    st.rate = r;
    cur.playbackRate = r;
    saveSettings();
    var sp = $('speedLabel'); if (sp) sp.textContent = r.toFixed(2) + '×';
    var menu = $('speedMenu');
    if (menu) {
      Array.prototype.forEach.call(menu.querySelectorAll('.speed-item'), function (b) {
        b.classList.toggle('active', Math.abs(parseFloat(b.dataset.speed) - r) < 0.01);
      });
    }
  }
  function setVolume(v) {
    v = Math.max(0, Math.min(1, v));
    st.volume = v;
    cur.volume = v;
    saveSettings();
    emit('volume', v);
  }
  function setNode(n) {
    if (n === st.node) return;
    st.node = n;
    saveSettings();                
    setCookie('audioNode', n, 365); 
    resetPreload();
    loadChapter(st.chapterId, st.sign);
  }
  function setSkip(start, end) {
    st.skipStart = Math.max(0, start | 0);
    st.skipEnd = Math.max(0, end | 0);
    saveSettings();
  }
  function setTimer(minutes) {
    st.timer = minutes;
    saveSettings();
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (!minutes) { emit('timer', null); return; }
    timerLeft = minutes * 60;
    timerHandle = setInterval(function () {
      timerLeft--;
      if (timerLeft <= 0) {
        clearInterval(timerHandle); timerHandle = null;
        pause(); st.timer = 0; saveSettings();
        toast('定时停止已生效');
        emit('timerend');
      } else {
        emit('tick', timerLeft);
      }
    }, 1000);
  }
  function next() {
    try { if (window.SFX && window.SFX._ctx && window.SFX._ctx.state === 'suspended') window.SFX._ctx.resume(); } catch (e) {}
    if (st.nextUrl && st.nextUrl !== '#') { 
      navigate(st.nextUrl); 
      return; 
    }
    if (st.nextSign && st.nextChapterId) {
      st.playUrl = st.nextUrl || st.playUrl;
      loadChapter(st.nextChapterId, st.nextSign);
    } else {
      toast('已经是最后一集');
    }
  }
  function prev() {
    try { if (window.SFX && window.SFX._ctx && window.SFX._ctx.state === 'suspended') window.SFX._ctx.resume(); } catch (e) {}
    if (st.preUrl && st.preUrl !== '#') navigate(st.preUrl);
    else toast('已经是第一集');
  }

  function enterPlayPage(o) {
    st.onPlayPage = true;
    miniClosed = false;
    try { sessionStorage.removeItem(HIDE_KEY); } catch (e) {}
    if (wantMini()) showMini(); else hideMini();
    var pagePath = norm(location.href);
    var sameChapter =
      st.loaded &&
      String(st.novelId) === String(o.novelId) &&
      (String(st.chapterId) === String(o.chapterId) || norm(st.playUrl) === pagePath);
    if (sameChapter) {
      if (!st.chapterName && o.chapterName) st.chapterName = o.chapterName;
      if (!st.bookName && o.bookName) st.bookName = o.bookName;
      if (!st.cover && o.cover) st.cover = o.cover;
      st.playUrl = location.href;
      syncPlayPage(); updateNav(); updateMini(); setMediaSession();
      emit('adopt', snapshot());
      return 'adopt';
    }
    st.novelId = o.novelId || '';
    st.chapterId = o.chapterId || '';
    st.sign = o.sign || '';
    st.bookName = o.bookName || '';
    st.chapterName = o.chapterName || '';
    st.cover = o.cover || '';
    st.playUrl = location.href;
    st.preUrl = ''; st.nextUrl = '';
    st.nextSign = ''; st.nextChapterId = '';
    loadChapter(st.chapterId, st.sign);
    return 'load';
  }

  var canPjax = !!(window.history && history.pushState && window.DOMParser && window.fetch);
  var pendingMount = false;
  function swapBody(doc) {
    pendingMount = !!miniEl;
    if (miniEl && miniEl.parentNode) {
      miniEl.parentNode.removeChild(miniEl);
    }
    document.body.innerHTML = doc.body.innerHTML;
    if (doc.body.className) document.body.className = doc.body.className;
  }

  var injectedHead = [];
  var headScripts = [];
  var headScriptsLoaded = {};

  function runAfterDeps(doc, next) {
    var missing = [];
    for (var i = 0; i < headScripts.length; i++) {
      var it = headScripts[i];
      if (!headScriptsLoaded[it.abs]) missing.push(it);
    }
    headScripts = [];
    if (!missing.length) { next(); return; }
    var idx = 0;
    (function step() {
      if (idx >= missing.length) { next(); return; }
      var item = missing[idx++];
      headScriptsLoaded[item.abs] = 1;
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        console.warn('[GP] head 依赖加载超时，继续执行页面脚本: ' + item.abs);
        step();
      }, 4000);
      function settle(ok) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok) console.warn('[GP] 已补齐 head 依赖: ' + item.abs);
        else console.error('[GP] head 依赖加载失败，页面脚本仍继续执行: ' + item.abs);
        step();
      }
      try {
        var sc = document.createElement('script');
        sc.src = item.src;
        sc.onload = function () { settle(true); };
        sc.onerror = function () { settle(false); };
        document.body.appendChild(sc);
      } catch (e) { settle(false); }
    })();
  }
  function styleKey(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    return h + ':' + s.length;
  }

  var executedOnce = {};
  function onceKey(src, text) {
    if (src) {
      try { return 'S:' + new URL(src, location.href).href; } catch (e) { return 'S:' + src; }
    }
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    return 'I:' + h + ':' + s.length;
  }

  function markInitialOnceScripts() {
    var list = document.querySelectorAll('body script[data-once]');
    for (var i = 0; i < list.length; i++) {
      executedOnce[onceKey(list[i].getAttribute('src') || '', list[i].textContent)] = 1;
    }
  }
  function markInitialPageStyles() {
    if (!document.head) return;
    var styles = document.head.querySelectorAll('style');
    for (var i = 0; i < styles.length; i++) {
      styles[i].setAttribute('data-pjx', '1');
      injectedHead.push(styles[i]);
    }
  }
  function copyMeta(doc, name) {
    try {
      var src = doc.head.querySelector('meta[name="' + name + '"]');
      if (!src) return;
      var cur = document.head.querySelector('meta[name="' + name + '"]');
      if (!cur) {
        cur = document.createElement('meta');
        cur.setAttribute('name', name);
        cur.setAttribute('data-pjx', '1');
        document.head.appendChild(cur);
        injectedHead.push(cur);
      }
      cur.setAttribute('content', src.getAttribute('content') || '');
    } catch (e) {}
  }
  function mergeHead(doc) {
    for (var i = 0; i < injectedHead.length; i++) {
      var n = injectedHead[i];
      if (n && n.parentNode) n.parentNode.removeChild(n);
    }
    injectedHead.length = 0;
    if (doc.title) document.title = doc.title;
    if (!doc.head || !document.head) return;
    copyMeta(doc, 'description');
    copyMeta(doc, 'keywords');
    var haveLink = {};
    var links = document.head.querySelectorAll('link');
    for (var a = 0; a < links.length; a++) {
      if (!/stylesheet/i.test(links[a].getAttribute('rel') || '')) continue;
      var eh = links[a].getAttribute('href');
      if (!eh) continue;
      try { haveLink[new URL(eh, location.href).href] = 1; } catch (e) { haveLink[eh] = 1; }
    }
    var haveStyle = {};
    var st0 = document.querySelectorAll('head style');
    for (var m = 0; m < st0.length; m++) haveStyle[styleKey(st0[m].textContent)] = 1;
    var nodes = doc.head.children;
    for (var hb = 0; hb < nodes.length; hb++) {
      var hn = nodes[hb];
      if (hn.tagName !== 'SCRIPT') continue;
      var hsrc = hn.getAttribute('src');
      if (!hsrc) {
        if ((hn.textContent || '').replace(/\s/g, '')) {
          console.warn('[GP] 目标页 head 内有内联脚本，PJAX 不会执行它；请把这类脚本移到 body 末尾');
        }
        continue;
      }
      if (/player-core\.js/.test(hsrc)) continue;
      var habs;
      try { habs = new URL(hsrc, location.href).href; } catch (e) { habs = hsrc; }
      headScripts.push({ src: hsrc, abs: habs });
    }

    for (var b = 0; b < nodes.length; b++) {
      var node = nodes[b];
      var tag = node.tagName;
      if (tag === 'LINK' && /stylesheet/i.test(node.getAttribute('rel') || '')) {
        var href = node.getAttribute('href');
        if (!href) continue;
        var abs;
        try { abs = new URL(href, location.href).href; } catch (e) { abs = href; }
        if (haveLink[abs]) continue;
        var lc = node.cloneNode(true);
        lc.setAttribute('data-pjx', '1');
        document.head.appendChild(lc);
        injectedHead.push(lc);
        haveLink[abs] = 1;
      } else if (tag === 'STYLE') {
        var key = styleKey(node.textContent);
        if (haveStyle[key]) continue;
        var sc = document.createElement('style');
        sc.setAttribute('data-pjx', '1');
        var mm = node.getAttribute('media');
        if (mm) sc.media = mm;
        sc.textContent = node.textContent;
        document.head.appendChild(sc);
        injectedHead.push(sc);
        haveStyle[key] = 1;
      }
    }
  }
  function execScripts(doc) {
    var list = doc.body ? doc.body.querySelectorAll('script') : [];
    for (var i = 0; i < list.length; i++) {
      var s0 = list[i];
      var src = s0.getAttribute('src') || '';
      if (src && /player-core\.js/.test(src)) continue;
      if (s0.type && s0.type !== 'text/javascript' && s0.type !== 'module') continue;
      if (s0.hasAttribute('data-once')) {
        var okey = onceKey(src, s0.textContent);
        if (executedOnce[okey]) continue;
        executedOnce[okey] = 1;
      }
      if (!src && /(^|[^.\w])document\.write\s*\(/.test(s0.textContent || '')) {
        console.warn('[GP] 已跳过含 document.write 的内联脚本，避免整页被清空');
        continue;
      }
      var s = document.createElement('script');
      for (var k = 0; k < s0.attributes.length; k++) {
        s.setAttribute(s0.attributes[k].name, s0.attributes[k].value);
      }
      s.async = false;
      if (!src) s.textContent = s0.textContent;
      document.body.appendChild(s);
    }
  }
  function reinit(doc) {
    mergeHead(doc);
    clearPageListeners();
    st.onPlayPage = !!doc.getElementById('playerContent');
    runAfterDeps(doc, function () {
      execScripts(doc);
      runResidentReady();
      if (replayReadyFlag) replayReadyEvents();
      updateNav();
      updateMini();
      if (wantMini()) showMini(); else hideMini();
      if (pendingMount) {
        pendingMount = false;
        mountMini();
      }
      emit('page', { playPage: st.onPlayPage });
    });
  }
  function navigate(url, opts) {
    opts = opts || {};
    if (!canPjax) { location.href = url; return; }

    showPageLoading('正在跳转页面，请稍候…');

    var token = ++navToken;
    emit('navstart');
    fetch(url, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) {
          var eBad = new Error('HTTP ' + r.status);
          eBad.gpTarget = url;
          eBad.gpFinal  = (r.url || '');
          throw eBad;
        }
        return r.text().then(function (html) {
          return { html: html, finalUrl: r.url || url, ct: (r.headers && r.headers.get ? (r.headers.get('content-type') || '') : '') };
        });
      })
      .then(function (res) {
        if (!res || token !== navToken) return;
        if (res.ct && !/text\/html/i.test(res.ct)) {
          var eType = new Error('not-html:' + res.ct);
          eType.gpTarget = url;
          throw eType;
        }
        var doc = new DOMParser().parseFromString(res.html, 'text/html');
        if (!doc.body || doc.body.children.length === 0 || doc.body.innerHTML.length < 200) {
          hidePageLoading();
          location.href = url;
          return;
        }
        var target = (res.finalUrl && norm(res.finalUrl) !== norm(url)) ? res.finalUrl : url;
        emit('pageleave');
        swapBody(doc);
        try {
          if (opts.replace) history.replaceState({ gp: 1 }, '', target);
          else history.pushState({ gp: 1 }, '', target);
        } catch (e) { }
        if (!opts.keepScroll) window.scrollTo(0, 0);
        reinit(doc);
        emit('navend');
        hidePageLoading();
      })
      .catch(function (err) {
        console.error('[GP] PJAX 换页失败，退回整页跳转：', err);
        try {
          var arr = [];
          try { arr = JSON.parse(sessionStorage.getItem('gp_diag') || '[]'); } catch (e0) {}
          if (!arr.push) arr = [];
          arr.push({
            from: location.pathname,
            to: ((err && err.gpTarget) || '?'),
            msg: ((err && err.message) || String(err)),
            at: 'navfail'
          });
          while (arr.length > 15) arr.shift();
          sessionStorage.setItem('gp_diag', JSON.stringify(arr));
        } catch (e) {}
        hidePageLoading();
        location.href = url;
      });
  }
  function showPageLoading(text) {
    var mask = document.getElementById('gpPageLoadingMask');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'gpPageLoadingMask';
      mask.innerHTML =
        '<div style="background:#fff;border-radius:12px;padding:24px 32px;' +
        'text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.2);min-width:220px;">' +
        '<div style="width:36px;height:36px;margin:0 auto 14px;' +
        'border:3px solid #f3b34c;border-top-color:transparent;border-radius:50%;' +
        'animation:gpPageSpin .8s linear infinite;"></div>' +
        '<div id="gpPageLoadingText" style="font-size:15px;color:#333;font-weight:500;"></div>' +
        '</div>';
      mask.style.cssText =
        'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);' +
        'display:flex;align-items:center;justify-content:center;';
      if (!document.getElementById('gpPageSpinStyle')) {
        var st = document.createElement('style');
        st.id = 'gpPageSpinStyle';
        st.textContent = '@keyframes gpPageSpin{to{transform:rotate(360deg)}}';
        document.head.appendChild(st);
      }
      document.body.appendChild(mask);
    }
    var txt = document.getElementById('gpPageLoadingText');
    if (txt) txt.textContent = text || '正在跳转页面，请稍候…';
    mask.style.display = 'flex';
  }

  function hidePageLoading() {
    var mask = document.getElementById('gpPageLoadingMask');
    if (mask) mask.style.display = 'none';
  }
  function onClickCapture(e) {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (miniEl && miniEl.contains(e.target)) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var url = null;
    var a = t.closest('a[href]');
    if (a) {
      if (a.hasAttribute('data-no-pjax') || a.closest('[data-no-pjax]')) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (href && href !== '#' && !/^javascript:/i.test(href)) url = a.href;
    }
    if (!url) {
      var oc = t.closest('[onclick]');
      if (!oc) return;
      if (oc.hasAttribute('data-no-pjax') || oc.closest('[data-no-pjax]')) return;
      var m = (oc.getAttribute('onclick') || '').match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
      if (!m) return;
      url = m[1];
    }
    if (!url) return;
    if (window.GP && window.GP.pjaxEnabled === false) return;
    var u;
    try { u = new URL(url, location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return;
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
    if (/\.(zip|rar|7z|pdf|mp3|m4a|mp4|apk|jpg|jpeg|png|gif|webp|svg|css|js)$/i.test(u.pathname)) return;
    if (u.hash && norm(u.href) === norm(location.href)) return;
    e.preventDefault();
    e.stopPropagation();
    navigate(u.href);
  }

  function onSubmitCapture(e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    if (searchInputIn(form)) return;
    if (form.hasAttribute('data-no-pjax') || (form.closest && form.closest('[data-no-pjax]'))) return;
    if (form.target && form.target !== '_self') return;
    if ((form.getAttribute('method') || 'get').toLowerCase() !== 'get') return;
    var u;
    try { u = new URL(form.getAttribute('action') || location.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return;
    if (/\.(zip|rar|7z|pdf|mp3|m4a|mp4|apk)$/i.test(u.pathname)) return;
    var params;
    try { params = new URLSearchParams(new FormData(form)); } catch (err) { return; }
    params.forEach(function (v, k) { if (k) u.searchParams.set(k, v); });
    e.preventDefault();
    navigate(u.href);
  }

  function setMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      if (window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: st.chapterName || st.bookName || '',
          artist: st.bookName || '',
          album: document.title,
          artwork: st.cover ? [{ src: st.cover, sizes: '512x512', type: 'image/jpeg' }] : []
        });
      }
      navigator.mediaSession.setActionHandler('play', play);
      navigator.mediaSession.setActionHandler('pause', pause);
      navigator.mediaSession.setActionHandler('previoustrack', prev);
      navigator.mediaSession.setActionHandler('nexttrack', next);
    } catch (e) {}
  }

  var resumeAt = 0;
  var resumePending = false;
  var restoreTimer = null;
  var restoring = false;
  var resumeTries = 0;
  var RESUME_MAX = 2;
  function clearRestoreTimer() {
    if (restoreTimer) { clearTimeout(restoreTimer); restoreTimer = null; }
  }
  function tryRestoreUrl(url) {
    resumePending = true;
    resumeTries = 0;
    clearRestoreTimer();
    restoreTimer = setTimeout(function () {
      restoreTimer = null;
      tryResumeFallback('地址加载超时');
    }, 6000);
    
    setAudioSrcSafely(url, false, resumeAt);
  }

  function tryResumeFallback(reason, autoplay) {
    if (!resumePending || restoring) return false;
    if (!st.chapterId || !st.sign) return false;
    if (resumeTries >= RESUME_MAX) {
      resumePending = false;
      clearRestoreTimer();
      return false;
    }
    resumeTries++;
    restoring = true;
    clearRestoreTimer();
    requestChapter(st.chapterId, st.sign, function (err, res) {
      restoring = false;
      if (err || !res || res.status !== 200 || !res.audioUrl) {
        resumePending = false;
        showError('<i class="fas fa-exclamation-circle"></i><p>音频地址已失效，请回到播放页重新加载</p>');
        toast('收听进度已保留，回到播放页即可继续');
        emit('error', '音频地址失效');
        return;
      }
      var at = resumeAt;
      setAudioSrcSafely(res.audioUrl, autoplay, at);
      
      setTimeout(function(){
        resumePending = false;
        resumeTries = 0;
        st.loaded = true;
        showControls(); syncPlayPage(); updateMini(); persist();
      }, 500);
    });
    return true;
  }
  
  function restore() {
    var raw;
    try { raw = sessionStorage.getItem(SS_KEY); } catch (e) { return; }
    if (!raw) return;
    var s;
    try { s = JSON.parse(raw); } catch (e) { return; }
    if (!s || !s.playUrl) return;
    st.novelId = s.novelId || '';
    st.chapterId = s.chapterId || '';
    st.sign = s.sign || '';
    st.bookName = s.bookName || '';
    st.chapterName = s.chapterName || '';
    st.cover = s.cover || '';
    st.playUrl = s.playUrl || '';
    st.preUrl = s.preUrl || '';
    st.nextUrl = s.nextUrl || '';
    st.nextSign = s.nextSign || '';
    st.nextChapterId = s.nextChapterId || '';

    if (s.node !== undefined) {
      st.node = s.node;
      setCookie('audioNode', st.node, 365);
    }
    if (s.rate !== undefined) st.rate = s.rate;
    if (s.volume !== undefined) st.volume = s.volume;
    audio.volume = st.volume;
    audio.playbackRate = st.rate;

    if (s.audioUrl) {
      resumeAt = s.currentTime || 0;
      st.loaded = true;
      audio.addEventListener('loadedmetadata', function once() {
        audio.removeEventListener('loadedmetadata', once);
        resumePending = false;
        clearRestoreTimer();
        syncPlayPage(); updateMini();
      });
      tryRestoreUrl(s.audioUrl);
    }
    updateMini();
    if (wantMini()) showMini();
  }

  function siteSearchUrl(kw) {
    return '/search/' + encodeURIComponent(kw).replace(/%/g, 'oOo') + '/lastupdate/1.html';
  }
  function searchInputIn(scope) {
    if (!scope || !scope.querySelector) return null;
    return scope.querySelector('#desktopSearchInput')
        || scope.querySelector('#mobileSearchInput')
        || scope.querySelector('input[type="search"]')
        || scope.querySelector('.search-bar input[type="text"]');
  }
  function isSearchBox(el) {
    if (!el || !el.getAttribute) return false;
    var id = el.id || '';
    if (id === 'desktopSearchInput' || id === 'mobileSearchInput') return true;
    var type = (el.getAttribute('type') || '').toLowerCase();
    return (type === 'search' || type === 'text') &&
           !!(el.closest && el.closest('.search-bar'));
  }
  function runSearch(kw) {
    if (window.GP && window.GP.searchIntercept === false) return false;
    if (!kw) return false;
    kw = String(kw).replace(/^\s+|\s+$/g, '');
    if (!kw) return false;
    navigate(siteSearchUrl(kw));
    return true;
  }
  function onSearchKey(e) {
    if (e.key !== 'Enter' && e.keyCode !== 13) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (!isSearchBox(e.target)) return;
    if (runSearch(e.target.value)) { e.preventDefault(); e.stopPropagation(); }
  }
  function onSearchClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('.gp-mini-dot') || t.closest('#gp-mini')) return;
    var b = t.closest('#desktopSearchBtn, .search-bar button');
    if (!b) return;
    var scope = b.closest('.search-bar') || b.closest('form') || b.parentNode;
    var input = searchInputIn(scope);
    if (!input) return;
    if (runSearch(input.value)) { e.preventDefault(); e.stopPropagation(); }
  }
  function onSearchSubmit(e) {
    var f = e.target;
    if (!f || f.tagName !== 'FORM') return;
    var input = searchInputIn(f);
    if (!input) return;
    if (runSearch(input.value)) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      else e.stopPropagation();
    }
  }

  function forceHeaderToggle(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var hitNav = t.closest('#mobileNavToggle');
    var hitSea = t.closest('#mobileSearchToggle');
    if (!hitNav && !hitSea) return;
    var navOv = document.getElementById('mobileNavOverlay');
    var seaOv = document.getElementById('mobileSearchOverlay');
    if (!navOv && !seaOv) return;
    var own = hitNav ? navOv : seaOv;
    var theOther = hitNav ? seaOv : navOv;
    if (!own) return;
    var wantOpen = !own.classList.contains('open');
    var isNav = !!hitNav;
    setTimeout(function () {
      if (!own.isConnected) return;
      own.classList.toggle('open', wantOpen);
      if (theOther && wantOpen) theOther.classList.remove('open');
      if (isNav) {
        var btn = document.getElementById('mobileNavToggle');
        if (btn) btn.innerHTML = wantOpen
          ? '<i class="fas fa-times"></i>'
          : '<i class="fas fa-bars"></i>';
      } else if (wantOpen) {
        var inp = document.getElementById('mobileSearchInput');
        if (inp) setTimeout(function () { try { inp.focus(); } catch (err) {} }, 120);
      }
    }, 0);
  }

  window.GP = {
    audio: audio,
    bareAudio: bareAudio,
    isFxAvailable: function () { return curCanFx; },
    currentElement: function () { return cur; },
    state: st,
    version: '1.0',

    on: on, off: off, pageOn: pageOn, domOn: domOn, emit: emit,

    play: play, pause: pause, toggle: toggle,
    seekTo: seekTo, seekBy: seekBy,
    setRate: setRate, setVolume: setVolume, setNode: setNode,
    setSkip: setSkip, setTimer: setTimer,
    next: next, prev: prev,

    enterPlayPage: enterPlayPage,
    sync: syncPlayPage,
    updateNav: updateNav,
    mountMini: mountMini,
    showMini: showMini,
    hideMini: hideMini,

    navigate: navigate,
    go: navigate,
    searchIntercept: true,
    pjaxEnabled: true,
    showOnPlayPage: true,
    searchUrl: siteSearchUrl,
    ready: ready,
    pageInterval: pageInterval,
    pageTimeout: pageTimeout,
    playMode: 'sequence',
    enableReadyReplay: function () { replayReadyFlag = true; },
    isPlayPage: function () { return !!st.onPlayPage; },
    reloadCurrentAudio: function() {
      if (!curUrl) return;
      var t = cur.currentTime;
      var playing = !cur.paused;
      setAudioSrcSafely(curUrl, playing, t); 
    },
    fmt: fmt, toast: toast, persist: persist,

    settings: { get rate() { return st.rate; }, get volume() { return st.volume; }, get node() { return st.node; },
                get skipStart() { return st.skipStart; }, get skipEnd() { return st.skipEnd; }, get timer() { return st.timer; } }
  };

  try { window.dispatchEvent(new Event('gp-ready')); } catch (e) {}

  function boot() {
    headScriptsLoaded = {};
    loadSettings();
    mountMini();
    var mountTimer = null;
    window.addEventListener('resize', function () {
      if (mountTimer) return;
      mountTimer = setTimeout(function () {
        mountTimer = null;
        if (miniEl) mountMini();
      }, 200);
    });
    markInitialPageStyles();
    markInitialOnceScripts();
    try { miniClosed = sessionStorage.getItem(HIDE_KEY) === '1'; } catch (e) {}
    if (canPjax) {
      document.addEventListener('click', onClickCapture, true);
      document.addEventListener('keydown', onSearchKey, true);
      document.addEventListener('click', onSearchClick, true);
      document.addEventListener('submit', onSearchSubmit, true);
      document.addEventListener('submit', onSubmitCapture, true);
      window.addEventListener('popstate', function () {
        navigate(location.href, { replace: true });
      });
    }
    document.addEventListener('click', watchStuckOverlay);
    document.addEventListener('click', forceHeaderToggle, true);
    window.addEventListener('beforeunload', persist);
    st.onPlayPage = !!document.getElementById('playerContent');
    restore();
    updateMini();
    if (wantMini()) showMini();
    diag('boot v' + (window.GP ? window.GP.version : '?'));
    emit('ready');
  }
  window.addEventListener('error', function (ev) {
    diag('onerror: ' + ((ev && ev.message) || '未知') +
         ' @ ' + ((ev && ev.filename) || '?') + ':' + ((ev && ev.lineno) || '?'));
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();