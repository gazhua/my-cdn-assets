(function () {
  'use strict';

  if (!window.GP) {
    console.error('[read.js] 缺少 player-core.js，播放页无法工作');
    return;
  }

  var $ = function (id) { return document.getElementById(id); };

  var pageOpts = {
    novelId:     (typeof novelId     !== 'undefined' ? novelId     : ''),
    chapterId:   (typeof chapterId   !== 'undefined' ? chapterId   : ''),
    sign:        (typeof salt        !== 'undefined' ? salt        : ''),
    bookName:    (typeof novelName   !== 'undefined' ? novelName   : ''),
    chapterName: (typeof chapterName !== 'undefined' ? chapterName : ''),
    cover:       (typeof coverUrl    !== 'undefined' ? coverUrl    : ''),
    categoryId:  (typeof categoryId  !== 'undefined' ? categoryId  : '')
  };

  try {
    var transtype = typeof getCookie_trans === 'function' &&
                    getCookie_trans(targetEncodingCookie) &&
                    getCookie_trans(targetEncodingCookie) != 2;
    if (transtype && typeof Traditionalized === 'function') {
      pageOpts.bookName = Traditionalized(pageOpts.bookName);
    }
  } catch (e) {}

  var playBtn       = $('playBtn');
  var prevBtn       = $('prevBtn');
  var nextBtn       = $('nextBtn');
  var rewindBtn     = $('rewindBtn');
  var forwardBtn    = $('forwardBtn');
  var progressBar   = $('progressBar');

  var speedBtn      = $('speedBtn');
  var speedMenu     = $('speedMenu');
  var speedLabel    = $('speedLabel');

  var timerBtn      = $('timerBtn');
  var timerPopup    = $('timerPopup');
  var timerCloseBtn = $('timerCloseBtn');
  var timerCancelBtn = $('timerCancelBtn');
  var timerOptions  = $('timerOptions');

  var skipBtn       = $('skipBtn');
  var skipPopup     = $('skipPopup');
  var skipStartInput = $('skipStartInput');
  var skipEndInput  = $('skipEndInput');
  var skipConfirmBtn = $('skipConfirmBtn');
  var skipCancelBtn = $('skipCancelBtn');
  var skipClearBtn  = $('skipClearBtn');

  var volumeBtn     = $('volumeBtn');
  var volumePopup   = $('volumePopup');
  var volumeSlider  = $('volumeSlider');
  var volumeFill    = $('volumeFill');
  var volumePercent = $('volumePercent');
  var volumeMuteBtn = $('volumeMuteBtn');

  var nodeBtn       = $('nodeBtn');
  var nodePopup     = $('nodePopup');
  var nodeOptions   = $('nodeOptions');
  var nodeCloseBtn  = $('nodeCloseBtn');

  var collectBtn    = $('collectBtn');
  var collectText   = $('collectText');
  var recommendList = $('recommendList');

  var mobileSetupBtn = $('mobileSetupBtn');
  var setupPopup     = $('setupPopup');
  var setupSpeedGrid = $('setupSpeedGrid');
  var setupTimerGrid = $('setupTimerGrid');
  var setupTimerCancelBtn = $('setupTimerCancelBtn');
  var setupSkipStart = $('setupSkipStart');
  var setupSkipEnd   = $('setupSkipEnd');
  var setupCancelBtn = $('setupCancelBtn');
  var setupConfirmBtn = $('setupConfirmBtn');

  var playModeBtn     = $('playModeBtn');
  var playModeLabel   = $('playModeLabel');
  var playModePopup   = $('playModePopup');
  var playModeCancelBtn = $('playModeCancelBtn');
  var playModeConfirmBtn = $('playModeConfirmBtn');
  var setupPlayModeGrid = $('setupPlayModeGrid');

  var nodeReportBtn  = $('nodeReportBtn');
  var reportPopup    = $('reportPopup');
  var reportCancelBtn = $('reportCancelBtn');
  var reportSubmitBtn = $('reportSubmitBtn');
  var reportOtherWrap = $('reportOtherWrap');
  var reportOtherText = $('reportOtherText');
  var reportCharCount = $('reportCharCount');

  var isMuted = false;
  var lastVolume = GP.settings.volume || 1;

  var soundFxBtn       = $('soundFxBtn');
  var soundFxPopup     = $('soundFxPopup');
  var soundFxCloseBtn  = $('soundFxCloseBtn');
  var fxPresets        = $('fxPresets');
  var fxBass           = $('fxBass'),        fxBassVal      = $('fxBassVal');
  var fxBassPeak       = $('fxBassPeak'),    fxBassPeakVal  = $('fxBassPeakVal');
  var fxTreble         = $('fxTreble'),      fxTrebleVal    = $('fxTrebleVal');
  var fxWidth          = $('fxWidth'),       fxWidthVal     = $('fxWidthVal');
  var fxReverb         = $('fxReverb'),      fxReverbVal    = $('fxReverbVal');
  var fxEnableToggle   = $('fxEnableToggle');
  var fxControlsArea   = $('fxControlsArea');
  var fxSurround       = $('fxSurround'),       fxSurroundVal  = $('fxSurroundVal');
  var fxSurroundSpeed  = $('fxSurroundSpeed'),  fxSurroundSpeedVal = $('fxSurroundSpeedVal'); 
 
  var _scrollLockCount = 0;
  var _scrollLockY = 0;

  function lockBodyScroll() {
    if (_scrollLockCount === 0) {
      _scrollLockY = window.pageYOffset || document.documentElement.scrollTop || 0;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = (-_scrollLockY) + 'px';
      document.body.style.width = '100%';
      document.body.style.left = '0';
      document.body.style.right = '0';
    }
    _scrollLockCount++;
  }

  function unlockBodyScroll() {
    if (_scrollLockCount <= 0) return;
    _scrollLockCount--;
    if (_scrollLockCount === 0) {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.left = '';
      document.body.style.right = '';
      window.scrollTo(0, _scrollLockY);
    }
  }

  function openPopup(el) {
    if (!el) return;
    if (el.classList.contains('open')) return;
    el.classList.add('open');
    lockBodyScroll();
  }

  function closePopup(el) {
    if (!el) return;
    if (!el.classList.contains('open')) return;
    el.classList.remove('open');
    unlockBodyScroll();
  }

  var PLAY_MODE_KEY = 'gp_play_mode';
  var playMode = 'sequence';

  try {
    var savedMode = localStorage.getItem(PLAY_MODE_KEY);
    if (savedMode === 'repeat' || savedMode === 'sequence') playMode = savedMode;
  } catch (e) {}

  function applyPlayModeUI() {
    if (playModeLabel) {
      playModeLabel.textContent = playMode === 'repeat' ? '单曲' : '连播';
    }
    if (playModePopup) {
      var radios = playModePopup.querySelectorAll('input[name="playMode"]');
      Array.prototype.forEach.call(radios, function (r) {
        r.checked = (r.value === playMode);
      });
    }
    if (setupPlayModeGrid) {
      Array.prototype.forEach.call(setupPlayModeGrid.querySelectorAll('button'), function (b) {
        b.classList.toggle('active', b.dataset.mode === playMode);
      });
    }
  }

  function setPlayMode(mode, silent) {
    if (mode !== 'repeat' && mode !== 'sequence') return;
    playMode = mode;
    try { localStorage.setItem(PLAY_MODE_KEY, mode); } catch (e) {}
    if (window.GP) window.GP.playMode = mode;
    applyPlayModeUI();
    if (!silent) GP.toast(mode === 'repeat' ? '已切换为单曲循环' : '已切换为顺序连播');
  }

  if (playModeBtn && playModePopup) {
    playModeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      applyPlayModeUI();
      openPopup(playModePopup);
    });
    if (playModeCancelBtn) {
      playModeCancelBtn.addEventListener('click', function () {
        closePopup(playModePopup);
      });
    }
    if (playModeConfirmBtn) {
      playModeConfirmBtn.addEventListener('click', function () {
        var checked = playModePopup.querySelector('input[name="playMode"]:checked');
        if (checked) setPlayMode(checked.value);
        closePopup(playModePopup);
      });
    }
    playModePopup.addEventListener('click', function (e) {
      if (e.target === playModePopup) closePopup(playModePopup);
    });
  }

  if (setupPlayModeGrid) {
    Array.prototype.forEach.call(setupPlayModeGrid.querySelectorAll('button'), function (btn) {
      btn.addEventListener('click', function () {
        setPlayMode(this.dataset.mode);
      });
    });
  }

  function bindRateRestore() {
    var audioEl = (GP.audio) || (GP.state && GP.state.audio) || document.querySelector('audio');
    if (!audioEl) {
      setTimeout(bindRateRestore, 300);
      return;
    }
    if (audioEl.__rateBound) return;
    audioEl.__rateBound = true;

    function applyRate() {
      var rate = GP.settings.rate || 1;
      if (Math.abs(audioEl.playbackRate - rate) > 0.001) {
        try { audioEl.playbackRate = rate; } catch (e) {}
      }
    }
    audioEl.addEventListener('loadedmetadata', applyRate);
    audioEl.addEventListener('canplay', applyRate);
    audioEl.addEventListener('play', applyRate);
    audioEl.addEventListener('playing', applyRate);
  }

  function syncFxUI() {
    if (!window.SFX) return;
    var isEnabled = SFX.isEnabled();
    if (fxEnableToggle) fxEnableToggle.checked = isEnabled;
    if (fxControlsArea) fxControlsArea.classList.toggle('disabled', !isEnabled);
    
    if (!SFX.isReady()) return;
    var p = SFX.getParams();
    if (fxBass)     { fxBass.value     = p.bass;     if (fxBassVal)     fxBassVal.textContent = p.bass; }
    if (fxBassPeak) { fxBassPeak.value = p.bassPeak; if (fxBassPeakVal) fxBassPeakVal.textContent = p.bassPeak; }
    if (fxTreble)   { fxTreble.value   = p.treble;   if (fxTrebleVal)   fxTrebleVal.textContent = p.treble; }
    if (fxWidth)    { fxWidth.value    = p.width;    if (fxWidthVal)    fxWidthVal.textContent = Number(p.width).toFixed(1); }
    if (fxReverb)   { fxReverb.value   = p.reverb;   if (fxReverbVal)   fxReverbVal.textContent = p.reverb; }
    if (fxSurround) { fxSurround.value       = p.surround;       if (fxSurroundVal)       fxSurroundVal.textContent = Number(p.surround).toFixed(2); }
    if (fxSurroundSpeed)  { fxSurroundSpeed.value  = p.surroundSpeed;  if (fxSurroundSpeedVal)  fxSurroundSpeedVal.textContent = Number(p.surroundSpeed).toFixed(2); }
    if (fxPresets) {
      var current = SFX.getPresetName();
      Array.prototype.forEach.call(fxPresets.querySelectorAll('button'), function (b) {
        b.classList.toggle('active', b.dataset.preset === current);
      });
    }
  }

  var wakeUpSFX = function() {
    var audioEl = GP.audio;
    if (!audioEl) return;
    if (window.SFX && !audioEl.__sfxBound) {
      window.SFX.init(audioEl);
    }
    if (window.SFX && window.SFX._ctx && window.SFX._ctx.state === 'suspended') {
      window.SFX._ctx.resume();
    }
    document.removeEventListener('click', wakeUpSFX);
    document.removeEventListener('touchstart', wakeUpSFX);
  };
  document.addEventListener('click', wakeUpSFX);
  document.addEventListener('touchstart', wakeUpSFX);

  if (soundFxBtn && soundFxPopup) {
    soundFxBtn.addEventListener('click', function (e) {
      e.stopPropagation();

      var audioEl = GP.audio;
      if (!audioEl) {
        GP.toast('播放器未就绪');
        return;
      }

      if (!window.SFX) {
        GP.toast('音效模块未加载');
        return;
      }

      if (!audioEl.__sfxBound && window.SFX.init) {
        window.SFX.init(audioEl);
      }

      syncFxUI();
      openPopup(soundFxPopup);
    });
    
    if (fxEnableToggle) {
      fxEnableToggle.addEventListener('change', function() {
        var isChecked = this.checked;

        if (window.SFX) window.SFX.setEnabled(isChecked);
        if (fxControlsArea) fxControlsArea.classList.toggle('disabled', !isChecked);

        if (window.GP && window.GP.reloadCurrentAudio) {
          GP.toast(isChecked ? '正在尝试开启音效...' : '已关闭音效处理');
          GP.reloadCurrentAudio();
        }
      });
    }
    if (soundFxCloseBtn) soundFxCloseBtn.addEventListener('click', function () {
      closePopup(soundFxPopup);
    });
    
    soundFxPopup.addEventListener('click', function (e) {
      if (e.target === soundFxPopup) closePopup(soundFxPopup);
    });

    if (fxPresets) {
      Array.prototype.forEach.call(fxPresets.querySelectorAll('button'), function (btn) {
        btn.addEventListener('click', function () {
          if (!window.SFX) return;
          SFX.setPreset(this.dataset.preset);
          syncFxUI();
          GP.toast('已应用：' + this.textContent);
        });
      });
    }

    function bindFxSlider(el, key, label, fixed) {
      if (!el) return;
      el.addEventListener('input', function () {
        var v = parseFloat(this.value);
        if (window.SFX) SFX.set({ [key]: v });
        if (label) label.textContent = fixed ? Number(v).toFixed(fixed) : v;
      });
    }
    bindFxSlider(fxBass, 'bass', fxBassVal);
    bindFxSlider(fxBassPeak, 'bassPeak', fxBassPeakVal);
    bindFxSlider(fxTreble, 'treble', fxTrebleVal);
    bindFxSlider(fxWidth, 'width', fxWidthVal, 1);
    bindFxSlider(fxReverb, 'reverb', fxReverbVal);
    bindFxSlider(fxSurround, 'surround', fxSurroundVal, 2);
    bindFxSlider(fxSurroundSpeed, 'surroundSpeed', fxSurroundSpeedVal, 2);
  }
  
  GP.pageOn('fxstate', function (d) {
    var canFx = d && d.canFx;
    if (fxEnableToggle && fxEnableToggle.checked && !canFx) {
      fxEnableToggle.checked = false;
      if (fxControlsArea) fxControlsArea.classList.add('disabled');
      if (window.SFX) window.SFX.setEnabled(false);
      GP.toast('当前节点不支持音效处理，请尝试切换节点或保持关闭');
    }
  });

  if (playBtn) playBtn.addEventListener('click', function () { GP.toggle(); });
  if (rewindBtn) rewindBtn.addEventListener('click', function () { GP.seekBy(-10); });
  if (forwardBtn) forwardBtn.addEventListener('click', function () { GP.seekBy(10); });
  if (prevBtn) prevBtn.addEventListener('click', function () { GP.prev(); });
  if (nextBtn) nextBtn.addEventListener('click', function () { GP.next(); });

  if (progressBar) {
    progressBar.addEventListener('click', function (e) {
      if (!GP.state.loaded) return;
      var rect = progressBar.getBoundingClientRect();
      var x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      GP.seekTo(x * (GP.state.duration || 0));
    });
  }

  if (speedBtn && speedMenu) {
    speedBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      speedMenu.classList.toggle('open');
    });
    Array.prototype.forEach.call(speedMenu.querySelectorAll('.speed-item'), function (item) {
      item.addEventListener('click', function () {
        GP.setRate(parseFloat(this.dataset.speed));
        speedMenu.classList.remove('open');
        syncSetupSpeedUI(parseFloat(this.dataset.speed));
      });
    });
  }

  if (timerBtn && timerPopup) {
    timerBtn.addEventListener('click', function () { openPopup(timerPopup); });
    if (timerOptions) {
      Array.prototype.forEach.call(timerOptions.querySelectorAll('button'), function (btn) {
        btn.addEventListener('click', function () {
          Array.prototype.forEach.call(timerOptions.querySelectorAll('button'), function (b) {
            b.classList.remove('active');
          });
          this.classList.add('active');
          GP.setTimer(parseInt(this.dataset.minutes, 10));
          closePopup(timerPopup);
        });
      });
    }
    if (timerCloseBtn) timerCloseBtn.addEventListener('click', function () {
      closePopup(timerPopup);
    });
    if (timerCancelBtn) timerCancelBtn.addEventListener('click', function () {
      GP.setTimer(0);
      if (timerOptions) {
        Array.prototype.forEach.call(timerOptions.querySelectorAll('button'), function (b) {
          b.classList.remove('active');
        });
      }
      closePopup(timerPopup);
      GP.toast('已取消定时停止');
    });
    timerPopup.addEventListener('click', function (e) {
      if (e.target === timerPopup) closePopup(timerPopup);
    });
  }

  if (skipBtn && skipPopup) {
    skipBtn.addEventListener('click', function () {
      if (skipStartInput) skipStartInput.value = GP.settings.skipStart;
      if (skipEndInput) skipEndInput.value = GP.settings.skipEnd;
      openPopup(skipPopup);
    });
    if (skipConfirmBtn) skipConfirmBtn.addEventListener('click', function () {
      var s = parseInt(skipStartInput ? skipStartInput.value : 0, 10) || 0;
      var e = parseInt(skipEndInput ? skipEndInput.value : 0, 10) || 0;
      GP.setSkip(s, e);
      if (s > 0 && GP.state.loaded) GP.seekTo(s);
      closePopup(skipPopup);
      GP.toast('跳过设置已更新：片头 ' + s + ' 秒 / 片尾 ' + e + ' 秒');
    });
    if (skipCancelBtn) skipCancelBtn.addEventListener('click', function () {
      closePopup(skipPopup);
    });
    if (skipClearBtn) skipClearBtn.addEventListener('click', function () {
      skipStartInput.value = 0;
      skipEndInput.value = 0;
      GP.setSkip(0, 0);
      closePopup(skipPopup);
      GP.toast('已清除跳过设置');
    });
    skipPopup.addEventListener('click', function (ev) {
      if (ev.target === skipPopup) closePopup(skipPopup);
    });
  }

  function paintVolume(v) {
    var pct = Math.round(v * 100);
    if (volumeFill) volumeFill.style.width = pct + '%';
    if (volumePercent) volumePercent.textContent = pct + '%';
    if (volumeSlider) volumeSlider.value = v;
    if (volumeBtn) {
      var icon = volumeBtn.querySelector('i');
      if (icon) {
        if (v === 0 || isMuted) icon.className = 'fas fa-volume-mute';
        else if (v < 0.5) icon.className = 'fas fa-volume-down';
        else icon.className = 'fas fa-volume-up';
      }
    }
  }

  if (volumeBtn && volumePopup) {
    volumeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      volumePopup.classList.toggle('open');
    });
  }
  if (volumeSlider) {
    volumeSlider.addEventListener('input', function () {
      var v = parseFloat(this.value);
      isMuted = v === 0;
      if (v > 0) lastVolume = v;
      GP.setVolume(v);
    });
  }
  if (volumeMuteBtn) {
    volumeMuteBtn.addEventListener('click', function () {
      if (isMuted || GP.settings.volume === 0) {
        isMuted = false;
        GP.setVolume(lastVolume > 0 ? lastVolume : 0.5);
      } else {
        isMuted = true;
        lastVolume = GP.settings.volume;
        GP.setVolume(0);
      }
    });
  }
  paintVolume(GP.settings.volume || 0);

  if (nodeBtn && nodePopup) {
    nodeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openPopup(nodePopup);
    });
  }
  if (nodeOptions) {
    Array.prototype.forEach.call(nodeOptions.querySelectorAll('button'), function (btn) {
      btn.classList.toggle('active', parseInt(btn.dataset.node, 10) === GP.settings.node);
      btn.addEventListener('click', function () {
        var n = parseInt(this.dataset.node, 10);
        if (n === GP.settings.node) { closePopup(nodePopup); return; }
        Array.prototype.forEach.call(nodeOptions.querySelectorAll('button'), function (b) {
          b.classList.toggle('active', parseInt(b.dataset.node, 10) === n);
        });
        closePopup(nodePopup);
        GP.setNode(n);
      });
    });
  }
  if (nodePopup) {
    nodePopup.addEventListener('click', function (e) {
      if (e.target === nodePopup) closePopup(nodePopup);
    });
  }
  if (nodeCloseBtn) nodeCloseBtn.addEventListener('click', function () {
    closePopup(nodePopup);
  });

  function syncSetupSpeedUI(rate) {
    if (!setupSpeedGrid) return;
    Array.prototype.forEach.call(setupSpeedGrid.querySelectorAll('button'), function (b) {
      b.classList.toggle('active', parseFloat(b.dataset.speed) === rate);
    });
  }
  function syncSetupTimerUI(minutes) {
    if (!setupTimerGrid) return;
    Array.prototype.forEach.call(setupTimerGrid.querySelectorAll('button'), function (b) {
      b.classList.toggle('active', parseInt(b.dataset.minutes, 10) === minutes);
    });
  }
  function openSetupPopup() {
    if (setupSpeedGrid) syncSetupSpeedUI(GP.settings.rate || 1);
    if (setupSkipStart) setupSkipStart.value = GP.settings.skipStart || 0;
    if (setupSkipEnd) setupSkipEnd.value = GP.settings.skipEnd || 0;
    if (setupTimerGrid) {
      Array.prototype.forEach.call(setupTimerGrid.querySelectorAll('button'), function (b) {
        b.classList.remove('active');
      });
    }
    applyPlayModeUI();
    openPopup(setupPopup);
  }

  if (mobileSetupBtn && setupPopup) {
    mobileSetupBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openSetupPopup();
    });
    if (setupSpeedGrid) {
      Array.prototype.forEach.call(setupSpeedGrid.querySelectorAll('button'), function (btn) {
        btn.addEventListener('click', function () {
          var rate = parseFloat(this.dataset.speed);
          GP.setRate(rate);
          syncSetupSpeedUI(rate);
          if (speedLabel) speedLabel.textContent = rate.toFixed(2).replace(/\.?0+$/, '') + '×';
        });
      });
    }
    if (setupTimerGrid) {
      Array.prototype.forEach.call(setupTimerGrid.querySelectorAll('button'), function (btn) {
        btn.addEventListener('click', function () {
          var minutes = parseInt(this.dataset.minutes, 10);
          GP.setTimer(minutes);
          syncSetupTimerUI(minutes);
          GP.toast('已设置 ' + minutes + ' 分钟后停止');
        });
      });
    }
    if (setupTimerCancelBtn) {
      setupTimerCancelBtn.addEventListener('click', function () {
        GP.setTimer(0);
        if (setupTimerGrid) {
          Array.prototype.forEach.call(setupTimerGrid.querySelectorAll('button'), function (b) {
            b.classList.remove('active');
          });
        }
        GP.toast('已关闭定时停止');
      });
    }
    if (setupCancelBtn) {
      setupCancelBtn.addEventListener('click', function () {
        closePopup(setupPopup);
      });
    }
    if (setupConfirmBtn) {
      setupConfirmBtn.addEventListener('click', function () {
        var s = parseInt(setupSkipStart ? setupSkipStart.value : 0, 10) || 0;
        var e = parseInt(setupSkipEnd ? setupSkipEnd.value : 0, 10) || 0;
        GP.setSkip(s, e);
        if (s > 0 && GP.state.loaded) GP.seekTo(s);
        closePopup(setupPopup);
        GP.toast('设置已保存');
      });
    }
    setupPopup.addEventListener('click', function (e) {
      if (e.target === setupPopup) closePopup(setupPopup);
    });
  }

  function openReportPopup() {
    if (!reportPopup) return;
    var radios = reportPopup.querySelectorAll('input[name="reportReason"]');
    Array.prototype.forEach.call(radios, function (r) { r.checked = r.value === '2'; });
    if (reportOtherWrap) reportOtherWrap.classList.remove('show');
    if (reportOtherText) reportOtherText.value = '';
    if (reportCharCount) reportCharCount.textContent = '0';
    openPopup(reportPopup);
  }
  function sanitizeOtherText(raw) {
    if (!raw) return '';
    var text = String(raw).trim();
    text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    text = text.replace(/\r\n?/g, '\n');
    var chars = Array.from(text);
    if (chars.length > 150) text = chars.slice(0, 150).join('');
    return text;
  }

  if (nodeReportBtn) {
    nodeReportBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      closePopup(nodePopup);
      openReportPopup();
    });
  }

  if (reportPopup) {
    var reportRadios = reportPopup.querySelectorAll('input[name="reportReason"]');
    Array.prototype.forEach.call(reportRadios, function (radio) {
      radio.addEventListener('change', function () {
        if (this.value === '7') {
          reportOtherWrap.classList.add('show');
          if (reportOtherText) reportOtherText.focus();
        } else {
          reportOtherWrap.classList.remove('show');
        }
      });
    });
    if (reportOtherText) {
      reportOtherText.addEventListener('input', function () {
        if (reportCharCount) reportCharCount.textContent = this.value.length;
      });
    }
    if (reportCancelBtn) {
      reportCancelBtn.addEventListener('click', function () {
        closePopup(reportPopup);
      });
    }
    if (reportSubmitBtn) {
      reportSubmitBtn.addEventListener('click', function () {
        var checked = reportPopup.querySelector('input[name="reportReason"]:checked');
        if (!checked) {
          GP.toast('请选择报错原因');
          return;
        }
        var reason = checked.value;
        var reasonMap = {
          '1': '音频顺序错误',
          '2': '音频不能播放',
          '3': '音频内容和标题不符',
          '4': '音频集数不全',
          '5': '此小说应该是完结小说',
          '6': '此小说还没有完结',
          '7': '其他原因'
        };
        var reasonText = reasonMap[reason] || '未知';
        var otherText = '';
        if (reason === '7') {
          otherText = sanitizeOtherText(reportOtherText ? reportOtherText.value.trim() : '');
          if (!otherText) {
            GP.toast('请填写其他原因');
            if (reportOtherText) reportOtherText.focus();
            return;
          }
          if (otherText.length > 150) {
            GP.toast('其他原因不能超过150字');
            return;
          }
        }
        var data = {
          novelId: pageOpts.novelId,
          chapterId: GP.state.chapterId || pageOpts.chapterId,
          reason: reason,
          reasonText: reasonText,
          otherText: otherText
        };
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/key/report', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status === 200) {
            try {
              var res = JSON.parse(xhr.responseText);
              if (res.code === 1 || res.code === 0) {
                GP.toast('报错提交成功，感谢反馈');
              } else {
                GP.toast(res.msg || '提交失败，请稍后重试');
              }
            } catch (e) {
              GP.toast('报错提交成功，感谢反馈');
            }
          } else {
            GP.toast('网络异常，请稍后重试');
          }
        };
        xhr.onerror = function () {
          GP.toast('网络异常，请稍后重试');
        };
        xhr.send(
          'novel_id=' + encodeURIComponent(data.novelId) +
          '&chapter_id=' + encodeURIComponent(data.chapterId) +
          '&reason=' + encodeURIComponent(data.reason) +
          '&reason_text=' + encodeURIComponent(data.reasonText) +
          '&other_text=' + encodeURIComponent(data.otherText)
        );
        closePopup(reportPopup);
      });
    }
    reportPopup.addEventListener('click', function (e) {
      if (e.target === reportPopup) closePopup(reportPopup);
    });
  }

  GP.domOn(document, 'click', function (e) {
    if (speedMenu && speedBtn && !speedMenu.contains(e.target) && !speedBtn.contains(e.target)) {
      speedMenu.classList.remove('open');
    }
    if (volumePopup && volumeBtn && !volumePopup.contains(e.target) && !volumeBtn.contains(e.target)) {
      volumePopup.classList.remove('open');
    }
  });

  GP.domOn(document, 'keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); GP.toggle(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); GP.seekBy(10); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); GP.seekBy(-10); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); GP.setVolume(Math.min(1, GP.settings.volume + 0.1)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); GP.setVolume(Math.max(0, GP.settings.volume - 0.1)); }
  });

  GP.pageOn('volume', paintVolume);
  GP.pageOn('timerend', function () { GP.toast('定时停止已生效'); });

  function goLogin(msg) {
    if (confirm(msg || '您还未登录，是否前往登录？')) {
      location.href = '/user/public/login.html';
    }
  }

  if (collectBtn && collectText) {
    collectBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (this.disabled) return;
      var self = this;
      var originalText = collectText.textContent;
      var isCollected = self.dataset.collected === '1';
      var action = isCollected ? 'del' : 'add';
      var cid = GP.state.chapterId || pageOpts.chapterId;
      var url = '/user/mark/ajaxadds?novelid=' + pageOpts.novelId + '&chapterid=' + cid + '&type=' + action;
      self.disabled = true;
      collectText.textContent = '处理中';
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.withCredentials = true;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        self.disabled = false;
        collectText.textContent = originalText;
        if (xhr.status === 301 || xhr.status === 302 || xhr.status === 303) {
          var loc = xhr.getResponseHeader('Location');
          if (loc && loc.indexOf('/user/public/login') !== -1) { goLogin(); }
          return;
        }
        var ct = xhr.getResponseHeader('Content-Type') || '';
        if (ct.indexOf('text/html') !== -1) {
          var txt = xhr.responseText || '';
          if (txt.indexOf('login') !== -1 || txt.indexOf('登录') !== -1) { goLogin(); }
          return;
        }
        if (xhr.status === 200) {
          try {
            var res = JSON.parse(xhr.responseText);
            if (res.code === 1) {
              var now = !isCollected;
              self.dataset.collected = now ? '1' : '0';
              self.classList.toggle('collected', now);
              collectText.textContent = now ? '已收藏' : '收藏';
              GP.toast(res.msg || (now ? '收藏成功' : '已取消收藏'));
            } else if (res.code === 401 || res.code === 1001 ||
                       (res.msg && res.msg.indexOf('登录') !== -1)) {
              goLogin('您还未登录，是否前往登录？');
            } else {
              GP.toast(res.msg || '操作失败，请稍后重试');
            }
          } catch (err) {
            var t2 = xhr.responseText || '';
            if (t2.indexOf('login') !== -1 || t2.indexOf('登录') !== -1) goLogin();
            else GP.toast('请求异常，请稍后重试');
          }
        } else if (xhr.status === 401 || xhr.status === 403) {
          goLogin('您还未登录或会话已过期，是否前往登录？');
        } else {
          GP.toast('网络异常，请检查网络连接');
        }
      };
      xhr.onerror = function () {
        self.disabled = false;
        collectText.textContent = originalText;
        GP.toast('网络异常，请检查网络连接');
      };
      xhr.send();
    });
  }

  function fetchRecommend() {
    if (!recommendList) return;
    recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:.85rem;">加载中...</div>';
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/novelsearch/list/rank?type=votenum&category=' + pageOpts.categoryId + '&num=12', true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status !== 200) {
        recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:.85rem;">加载失败</div>';
        return;
      }
      try { renderRecommend(JSON.parse(xhr.responseText)); }
      catch (e) {
        recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:.85rem;">加载失败</div>';
      }
    };
    xhr.onerror = function () {
      recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:.85rem;">网络异常</div>';
    };
    xhr.send();
  }

  function renderRecommend(response) {
    if (!recommendList) return;
    var items = (response && response.data) ? response.data : [];
    if (!items.length) {
      recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:.85rem;">暂无推荐</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var rank = i + 1;
      var rankClass = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
      var name = item.novelname || item.name || '未知书名';
      var nid = item.novelid || item.id || '';
      var infoUrl = item.urlinfo || ('/info/' + nid + '.html');
      var cover = item.image || item.cover || '';
      var visit = item.allvisit || 0;
      var numText = visit > 10000 ? (visit / 10000).toFixed(1) + '万' : visit;
      html += '<div class="recommend-item" onclick="location.href=\'' + infoUrl + '\'">';
      html += '<span class="rec-rank ' + rankClass + '">' + rank + '</span>';
      html += '<div class="rec-cover">' + (cover
        ? '<img src="' + cover + '" alt="' + name + '">'
        : '<i class="fas fa-book" style="display:flex;align-items:center;justify-content:center;height:100%;color:#bbb;font-size:1rem;"></i>') + '</div>';
      html += '<span class="rec-name"><a href="' + infoUrl + '">' + name + '</a></span>';
      html += '<span class="rec-hot">' + numText + '</span>';
      html += '</div>';
    }
    recommendList.innerHTML = html;
  }

  GP.pageOn('loading', function () {
    var l = $('controlLoading'); if (l) l.style.display = 'block';
    var c = $('controlError'); if (c) c.style.display = 'none';
    var p = $('playerControls'); if (p) p.style.display = 'none';
    var w = $('progressWrapper'); if (w) w.style.display = 'none';
  });
  GP.pageOn('error', function () {
    var l = $('controlLoading'); if (l) l.style.display = 'none';
    var p = $('playerControls'); if (p) p.style.display = 'none';
    var w = $('progressWrapper'); if (w) w.style.display = 'none';
  });

  function start() {
    if (!pageOpts.novelId || !pageOpts.chapterId ||
        pageOpts.novelId === 'null' || pageOpts.chapterId === 'null') {
      var pe = $('controlError');
      if (pe) {
        pe.innerHTML = '<i class="fas fa-exclamation-circle"></i><p>缺少必要参数</p>';
        pe.style.display = 'block';
      }
      return;
    }
    var mode = GP.enterPlayPage(pageOpts);
    if (mode === 'adopt') {
      GP.sync();
      GP.updateNav();
    }
    if (setupSpeedGrid) syncSetupSpeedUI(GP.settings.rate || 1);
    applyPlayModeUI();
    if (window.GP) window.GP.playMode = playMode;
    bindRateRestore();
    if (nodeOptions) {
      Array.prototype.forEach.call(nodeOptions.querySelectorAll('button'), function (b) {
        b.classList.toggle('active', parseInt(b.dataset.node, 10) === GP.settings.node);
      });
    }
    fetchRecommend();
  }

  var markSyncPopup      = $('markSyncPopup');
  var markSyncBook       = $('markSyncBook');
  var markSyncChapter    = $('markSyncChapter');
  var markSyncCancelBtn  = $('markSyncCancelBtn');
  var markSyncConfirmBtn = $('markSyncConfirmBtn');

  function showMarkSyncPopup(info) {
    if (!markSyncPopup) {
      if (window.confirm('同步《' + (info.bookname || '本书') + '》收听进度到 “' + (info.name || '') + '”，需要跳转吗？')) {
        window.location.href = info.url;
      } else {
        start();
      }
      return;
    }
    if (markSyncBook)    markSyncBook.textContent    = info.bookname || '本书';
    if (markSyncChapter) markSyncChapter.textContent = info.name || '上次收听的章节';
    openPopup(markSyncPopup);
  }

  if (markSyncCancelBtn) {
    markSyncCancelBtn.addEventListener('click', function () {
      closePopup(markSyncPopup);
      start();
    });
  }

  if (markSyncConfirmBtn) {
    markSyncConfirmBtn.addEventListener('click', function () {
      closePopup(markSyncPopup);
      window.location.href = (window.__markedInfo && window.__markedInfo.url) || '/';
    });
  }

  if (markSyncPopup) {
    markSyncPopup.addEventListener('click', function (e) {
      if (e.target === markSyncPopup) {
        closePopup(markSyncPopup);
        start();
      }
    });
  }

  if (window.__markedInfo && window.__markedInfo.url) {
    showMarkSyncPopup(window.__markedInfo);
  } else {
    start();
  }
})();