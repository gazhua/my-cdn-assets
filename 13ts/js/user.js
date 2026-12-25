(function() {
'use strict';

var tabBtns = document.querySelectorAll('.login-tabs button');
var panelAccount = document.getElementById('panel-account');
var panelEmail = document.getElementById('panel-email');

tabBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    tabBtns.forEach(function(b) { b.classList.remove('active'); });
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


var iconLibrary = {
  animals: ['🐱', '🐶', '🐰', '🐻', '🐼', '🐨', '🦊', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🦄', '🐴', '🐺', '🐗', '🐭', '🐹'],
  nature: ['🌙', '☀️', '⭐', '🌈', '🌸', '🌺', '🌻', '🌹', '🌷', '🌴', '🌳', '🍃', '🍂', '🍁', '🌊', '⛰️', '🌋', '🏔️'],
  food: ['🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍑', '🍒', '🍍', '🥝', '🍕', '🍔', '🍟', '🌮', '🌯', '🍦', '🍩', '🍪'],
  objects: ['📱', '💻', '🖥️', '⌨️', '🖱️', '📷', '🎥', '🎵', '🎶', '🎸', '🎹', '🎮', '🎯', '🎲', '🎭', '🎨', '🎪', '🎢', '🎡', '🎠'],
  transport: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '✈️', '🚁', '🚂', '🚆', '🚇', '🚉']
};

var allIcons = [];
Object.keys(iconLibrary).forEach(function(key) {
  allIcons = allIcons.concat(iconLibrary[key]);
});

allIcons = allIcons.filter(function(item, index) {
  return allIcons.indexOf(item) === index;
});

function randomPick(arr, n) {
  var shuffled = arr.slice();
  for (var i = shuffled.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled.slice(0, n);
}

var captchaVerified = false;
var grid = document.getElementById('captchaGrid');
var prompt = document.getElementById('captchaPrompt');
var status = document.getElementById('captchaStatus');
var refreshBtn = document.getElementById('captchaRefreshBtn');

var targetIcon = '';
var correctIndices = [];
var selectedIndices = [];
var gridSize = 8;

function generateCaptcha() {
  targetIcon = allIcons[Math.floor(Math.random() * allIcons.length)];
  prompt.innerHTML = '请选出所有包含 <strong>' + targetIcon + '</strong> 的图片';

  var pool = [];
  var targetCount = 3 + Math.floor(Math.random() * 2);

  for (var i = 0; i < targetCount; i++) {
    pool.push(targetIcon);
  }

  var distractors = allIcons.filter(function(icon) { return icon !== targetIcon; });
  var needed = gridSize - targetCount;
  var pickedDistractors = randomPick(distractors, needed);

  for (var j = 0; j < pickedDistractors.length; j++) {
    pool.push(pickedDistractors[j]);
  }

  for (var k = pool.length - 1; k > 0; k--) {
    var m = Math.floor(Math.random() * (k + 1));
    var tmp = pool[k];
    pool[k] = pool[m];
    pool[m] = tmp;
  }

  correctIndices = [];
  for (var idx = 0; idx < pool.length; idx++) {
    if (pool[idx] === targetIcon) {
      correctIndices.push(idx);
    }
  }

  selectedIndices = [];
  captchaVerified = false;
  status.textContent = '请选择正确的图片完成验证';
  status.className = 'captcha-status';

  renderGrid(pool);
}

function renderGrid(icons) {
  grid.innerHTML = '';
  icons.forEach(function(icon, index) {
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

    item.addEventListener('click', function() {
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
    selectedIndices = selectedIndices.filter(function(i) { return i !== index; });
    item.classList.remove('selected');
  } else {
    selectedIndices.push(index);
    item.classList.add('selected');
  }

  checkVerification();
}

function checkVerification() {
  var correctSelected = 0;
  var wrongSelected = 0;

  for (var i = 0; i < selectedIndices.length; i++) {
    var idx = selectedIndices[i];
    if (correctIndices.indexOf(idx) !== -1) {
      correctSelected++;
    } else {
      wrongSelected++;
    }
  }

  if (correctSelected === correctIndices.length && wrongSelected === 0 && correctIndices.length > 0) {
    captchaVerified = true;
    status.textContent = '✅ 验证通过！';
    status.className = 'captcha-status success';
  } else if (selectedIndices.length > 0) {
    status.textContent = '请选出所有 ' + targetIcon ;
    status.className = 'captcha-status';
  } else {
    status.textContent = '请选择正确的图片完成验证';
    status.className = 'captcha-status';
  }
}

generateCaptcha();

if (refreshBtn) {
  refreshBtn.addEventListener('click', function() {
    generateCaptcha();
    captchaVerified = false;
    status.textContent = '请选择正确的图片完成验证';
    status.className = 'captcha-status';
  });
}

window.validateAccountForm = function() {
  var username = document.getElementById('username').value.trim();
  var password = document.getElementById('password').value.trim();

  if (!username) {
    alert('请输入账号');
    return false;
  }
  if (!password) {
    alert('请输入密码');
    return false;
  }

  if (!captchaVerified) {
    alert('请先完成选图验证');
    return false;
  }

  return true;
};

window.validateEmailForm = function() {
  var email = document.getElementById('emailInput').value.trim();
  var code = document.getElementById('emailCode').value.trim();

  if (!email) {
    alert('请输入邮箱地址');
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert('请输入有效的邮箱地址');
    return false;
  }
  if (!code) {
    alert('请输入验证码');
    return false;
  }
  if (code.length !== 6) {
    alert('请输入6位验证码');
    return false;
  }

  return true;
};

var codeTimer = null;
var codeCountdown = 0;

document.getElementById('getCodeBtn').addEventListener('click', function() {
  var email = document.getElementById('emailInput').value.trim();

  if (!email) {
    alert('请输入邮箱地址');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert('请输入有效的邮箱地址');
    return;
  }

  var btn = this;
  btn.disabled = true;
  codeCountdown = 60;
  btn.textContent = '60s';

  var xhr = new XMLHttpRequest();
  xhr.open('POST', '/user/public/login_post', true);
  xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
  
  xhr.onreadystatechange = function() {
    if (xhr.readyState === 4) {
      if (xhr.status === 200) {
        try {
          var response = JSON.parse(xhr.responseText);
          if (response.status === 200) {
            alert('📧 ' + response.msg);
          } else {
            alert('❌ ' + (response.msg || '发送失败，请稍后重试'));
            btn.disabled = false;
            btn.textContent = '获取验证码';
            clearInterval(codeTimer);
            codeTimer = null;
          }
        } catch (e) {
          alert('❌ 请求异常，请稍后重试');
          btn.disabled = false;
          btn.textContent = '获取验证码';
          clearInterval(codeTimer);
          codeTimer = null;
        }
      } else {
        alert('❌ 网络异常，请检查网络连接');
        btn.disabled = false;
        btn.textContent = '获取验证码';
        clearInterval(codeTimer);
        codeTimer = null;
      }
    }
  };
  
  xhr.onerror = function() {
    alert('❌ 网络异常，请检查网络连接');
    btn.disabled = false;
    btn.textContent = '获取验证码';
    clearInterval(codeTimer);
    codeTimer = null;
  };
  
  var params = 'email=' + encodeURIComponent(email);
  xhr.send(params);

  if (codeTimer) clearInterval(codeTimer);
  codeTimer = setInterval(function() {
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

document.getElementById('password').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    document.getElementById('accountForm').submit();
  }
});

document.getElementById('emailCode').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    document.getElementById('emailForm').submit();
  }
});

})();