(function () {
  'use strict';
  if (window.SFX && window.SFX._ctx && window.SFX._ctx.state !== 'closed') {
    return;
  }
  var SFX = {};
  var ctx = null;
  var source = null;
  var bassNode, bassPeak, trebleNode, splitter, merger, gLL, gRR, gCross, delay, feedback, wet, dry, postGain;
  var surroundPanner, surroundLfo, surroundLfoGain;
  var ready = false;
  var activated = false;

  var params = {
    enabled: false,
    bass: 0,
    bassPeak: 0,
    treble: 0,
    width: 1,
    reverb: 0,
    surround: 0,
    surroundSpeed: 0.12
  };

  var KEY = 'gp_sound_fx';
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (var k in params) if (k in saved) params[k] = saved[k];
  } catch (e) {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(params)); } catch (e) {}
  }

  function canBindAudioEl(el) {
    if (!el) return false;
    var src = el.currentSrc || el.src;
    if (!src) return false;
    try {
      var u = new URL(src, window.location.href);
      if (u.protocol === 'blob:' || u.protocol === 'data:') return true;
      if (u.origin === window.location.origin) return true;
    } catch (e) {}
    var co = el.crossOrigin || (el.getAttribute && el.getAttribute('crossorigin'));
    if (co === 'anonymous' || co === 'use-credentials') return true;
    return false;
  }

  function init(audioEl) {
    if (ready) return true;
    if (!audioEl) return false;
    if (audioEl.__sfxBound) return true; 
    if (!canBindAudioEl(audioEl)) {
      console.warn('[SFX] 跨域且无CORS音频，跳过音效绑定以保证原生播放: ' +
        (audioEl.currentSrc || audioEl.src || '').substring(0, 60));
      return false;
    }

    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { console.warn('[SFX] 无 AudioContext'); return false; }

    try {
      ctx = new AC();
      source = ctx.createMediaElementSource(audioEl);
      audioEl.__sfxBound = true; 

      bassNode = ctx.createBiquadFilter();
      bassNode.type = 'lowshelf'; bassNode.frequency.value = 120; bassNode.gain.value = params.bass;

      bassPeak = ctx.createBiquadFilter();
      bassPeak.type = 'peaking'; bassPeak.frequency.value = 60; bassPeak.Q.value = 0.8; bassPeak.gain.value = params.bassPeak;

      trebleNode = ctx.createBiquadFilter();
      trebleNode.type = 'highshelf'; trebleNode.frequency.value = 8000; trebleNode.gain.value = params.treble;

      splitter = ctx.createChannelSplitter(2);
      merger = ctx.createChannelMerger(2);
      gLL = ctx.createGain(); gLL.gain.value = 1;
      gRR = ctx.createGain(); gRR.gain.value = 1;
      gCross = ctx.createGain(); gCross.gain.value = (params.width - 1) * 0.5;

      delay = ctx.createDelay(0.2); delay.delayTime.value = 0.035;
      feedback = ctx.createGain(); feedback.gain.value = 0.28;
      wet = ctx.createGain(); wet.gain.value = params.reverb;
      dry = ctx.createGain(); dry.gain.value = 1 - params.reverb * 0.5;
      postGain = ctx.createGain(); postGain.gain.value = 0.9;

      surroundPanner = ctx.createStereoPanner();
      surroundPanner.pan.value = 0;
      surroundLfo = ctx.createOscillator();
      surroundLfo.frequency.value = params.surroundSpeed;
      surroundLfoGain = ctx.createGain();
      surroundLfoGain.gain.value = params.surround * 0.35;
      surroundLfo.connect(surroundLfoGain);
      surroundLfoGain.connect(surroundPanner.pan);
      surroundLfo.start();

      source.connect(bassNode); bassNode.connect(bassPeak); bassPeak.connect(trebleNode); trebleNode.connect(splitter);
      splitter.connect(gLL, 0); gLL.connect(merger, 0, 0);
      splitter.connect(gRR, 1); gRR.connect(merger, 0, 1);
      splitter.connect(gCross, 0); gCross.connect(merger, 0, 1);
      splitter.connect(gCross, 1); gCross.connect(merger, 0, 0);
      merger.connect(dry); dry.connect(postGain);
      merger.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(wet); wet.connect(postGain);
      postGain.connect(surroundPanner);
      surroundPanner.connect(ctx.destination);

      ready = true;
      applyAll();
      SFX._ctx = ctx;
      return true;
    } catch (e) {
      console.error('[SFX] init failed', e);
      ready = false;
      return false;
    }
  }

  function applyAll() {
    if (!ready) return;
    var t = ctx.currentTime;
    
    var enabled = params.enabled;
    bassNode.gain.setTargetAtTime(enabled ? params.bass : 0, t, 0.02);
    bassPeak.gain.setTargetAtTime(enabled ? params.bassPeak : 0, t, 0.02);
    trebleNode.gain.setTargetAtTime(enabled ? params.treble : 0, t, 0.02);
    var w = enabled ? params.width : 1;
    gCross.gain.setTargetAtTime((w - 1) * 0.5, t, 0.02);
    wet.gain.setTargetAtTime(enabled ? params.reverb : 0, t, 0.05);
    dry.gain.setTargetAtTime(enabled ? 1 - params.reverb * 0.5 : 1, t, 0.05);

    var s = enabled ? params.surround : 0;
    surroundLfoGain.gain.setTargetAtTime(s * 0.35, t, 0.05);
    surroundLfo.frequency.setTargetAtTime(params.surroundSpeed, t, 0.05);
    surroundPanner.pan.setTargetAtTime(0, t, 0.05);
  }

  var PRESETS = {
    off:   { enabled: false, bass: 0,  bassPeak: 0, treble: 0, width: 1,    reverb: 0,    surround: 0,    surroundSpeed: 0.12 },
    bass:  { enabled: true,  bass: 9,  bassPeak: 5, treble: 0, width: 1,    reverb: 0,    surround: 0,    surroundSpeed: 0.12 },
    wide:  { enabled: true,  bass: 2,  bassPeak: 0, treble: 2, width: 1.3,  reverb: 0.05, surround: 0,    surroundSpeed: 0.12 },
    space: { enabled: true,  bass: 3,  bassPeak: 0, treble: 2, width: 1.2,  reverb: 0.15, surround: 0,    surroundSpeed: 0.12 },
    clear: { enabled: true,  bass: -2, bassPeak: 0, treble: 4, width: 1,    reverb: 0,    surround: 0,    surroundSpeed: 0.12 },
    flat:  { enabled: true,  bass: 0,  bassPeak: 0, treble: 0, width: 1,    reverb: 0,    surround: 0,    surroundSpeed: 0.12 },
    surround3d: { enabled: true, bass: 2, bassPeak: 0, treble: 2, width: 1.2, reverb: 0.15, surround: 0.8, surroundSpeed: 0.12 },
    surroundSlow: { enabled: true, bass: 2, bassPeak: 0, treble: 2, width: 1.2, reverb: 0.2, surround: 0.6, surroundSpeed: 0.06 }
  };

  function setPreset(name) {
    var p = PRESETS[name];
    if (!p) return false;
    for (var k in p) params[k] = p[k];
    save(); applyAll(); return true;
  }

  function set(patch) {
    for (var k in patch) if (k in params) params[k] = patch[k];
    save(); applyAll();
  }

  function getParams() { return JSON.parse(JSON.stringify(params)); }
  function isReady() { return ready; }
  function getPresetName() {
    for (var name in PRESETS) {
      var p = PRESETS[name], match = true;
      for (var k in p) if (Math.abs((p[k] || 0) - (params[k] || 0)) > 0.001) { match = false; break; }
      if (match) return name;
    }
    return 'custom';
  }

  function resume() {
    return new Promise(function (resolve) {
      if (!ready || !ctx || ctx.state === 'closed') { resolve(false); return; }
      if (ctx.state === 'running') { resolve(true); return; }
      var done = false;
      function go() { if (done) return; done = true; resolve(ctx.state === 'running'); }
      try {
        var pr = ctx.resume();
        if (pr && pr.then) pr.then(go).catch(go);
        else setTimeout(go, 50);
      } catch (e) { go(); }
      setTimeout(go, 240);
    });
  }

  SFX.resume = resume;
  SFX.init = init;
  SFX.set = set;
  SFX.setPreset = setPreset;
  SFX.getParams = getParams;
  SFX.getPresetName = getPresetName;
  SFX.isReady = isReady;
  SFX.canBind = canBindAudioEl;
  SFX.PRESETS = PRESETS;
  SFX.isEnabled = function() { return params.enabled; };
  SFX.setEnabled = function(val) {
    params.enabled = !!val;
    save();
    applyAll();
  };
  window.SFX = SFX;
})();