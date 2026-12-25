(function() {
'use strict';

var codeTimer = null;
var codeCountdown = 0;

document.getElementById('getCodeBtn').addEventListener('click', function() {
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

  /* 发送验证码请求 */
  var xhr = new XMLHttpRequest();
  xhr.open('POST', '/user/public/register_post', true);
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

  /* 倒计时 */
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

document.getElementById('randomPwdBtn').addEventListener('click', function() {
  var pwd = generateRandomPassword();
  var input = document.getElementById('passwordInput');
  input.value = pwd;
  /* 触发密码强度检测 */
  input.dispatchEvent(new Event('input'));
});

document.getElementById('togglePassword').addEventListener('click', function() {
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

  /* 长度评分 */
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;

  /* 字符类型评分 */
  if (/[a-z]/.test(pwd)) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^a-zA-Z0-9]/.test(pwd)) score++;

  /* 综合评分（满分6分，映射到0-4档） */
  if (score <= 1) return { score: 0, level: 'weak', text: '弱 - 请增加密码复杂度' };
  if (score <= 2) return { score: 1, level: 'weak', text: '弱 - 建议包含大小写字母和数字' };
  if (score <= 3) return { score: 2, level: 'medium', text: '中等 - 建议增加特殊字符' };
  if (score <= 4) return { score: 3, level: 'medium', text: '中等 - 密码强度不错' };
  return { score: 4, level: 'strong', text: '强 - 密码非常安全' };
}

passwordInput.addEventListener('input', function() {
  var pwd = this.value;
  var result = checkPasswordStrength(pwd);

  /* 重置所有条 */
  strengthBars.forEach(function(bar) {
    bar.className = 'strength-bar';
  });

  var level = result.level;
  var activeCount = result.score;

  for (var i = 0; i < strengthBars.length; i++) {
    if (i < activeCount) {
      strengthBars[i].classList.add('active', level);
    }
  }

  strengthText.textContent = result.text;
  strengthText.style.color = level === 'strong' ? '#27ae60' : level === 'medium' ? '#f39c12' : '#e74c3c';
});

window.validateRegisterForm = function() {
  var email = document.getElementById('emailInput').value.trim();
  var code = document.getElementById('codeInput').value.trim();
  var password = document.getElementById('passwordInput').value;
  var agree = document.getElementById('agreeCheck').checked;

  if (!email) {
    alert('请输入邮箱地址');
    document.getElementById('emailInput').focus();
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert('请输入有效的邮箱地址');
    document.getElementById('emailInput').focus();
    return false;
  }
  if (!code) {
    alert('请输入验证码');
    document.getElementById('codeInput').focus();
    return false;
  }
  if (code.length !== 6) {
    alert('请输入6位验证码');
    document.getElementById('codeInput').focus();
    return false;
  }
  if (!password) {
    alert('请设置密码');
    document.getElementById('passwordInput').focus();
    return false;
  }
  if (password.length < 6) {
    alert('密码长度不能少于6位');
    document.getElementById('passwordInput').focus();
    return false;
  }
  if (!agree) {
    alert('请先阅读并同意用户协议和隐私政策');
    document.getElementById('agreeCheck').focus();
    return false;
  }

  return true;
};

document.getElementById('passwordInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    document.getElementById('registerForm').submit();
  }
});

document.getElementById('codeInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    document.getElementById('registerForm').submit();
  }
});

})();