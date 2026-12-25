(function() {
  'use strict';
  var GP = window.GP;
  var _handover = [];

  if (!GP) {
    GP = {
      _local: true,
      domOn: function (t, ty, fn, o) { if (t) t.addEventListener(ty, fn, o); },
      ready: function (k, fn) {
        if (typeof k === 'function') { fn = k; k = 'anon' + _handover.length; }
        _handover.push([k, fn]);
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', function () {
            try { fn(); } catch (e) { console.error(e); }
          });
        } else { try { fn(); } catch (e) { console.error(e); } }
      },
      pageInterval: function (f, m) { return setInterval(f, m); },
      pageTimeout: function (f, m) { return setTimeout(f, m); }
    };

    window.addEventListener('gp-ready', function () {
      var real = window.GP;
      if (!real || real._local || real === GP) return;
      for (var i = 0; i < _handover.length; i++) {
        real.ready(_handover[i][0], _handover[i][1], true);
      }
      _handover = [];
      GP = real;
      console.warn('[main.js] 曾先于 player-core.js 执行，已把初始化补交接给内核');
    });
  }
  function gpGo(url) {
    if (!url) return;
    if (window.GP && GP.navigate) GP.navigate(url);
    else window.location.href = url;
  }

  function __siteInit() {

  function getEl(id) {
    var el = document.getElementById(id);
    return el;
  }

  function getElSafe(id) {
    var el = document.getElementById(id);
    return el;
  }

  var descEl = getEl('bookDesc');
  var descToggleBtn = getEl('descToggleBtn');
  var isDescExpanded = false;
  var transtype = false;
    try {
      if (typeof getCookie_trans === 'function' && typeof targetEncodingCookie !== 'undefined') {
        transtype = (getCookie_trans(targetEncodingCookie) != 2);
      }
    } catch (e) { }
  var transmobile = getEl('translatelinks');
    var transweb = getEl('translatelink');
    
    if (transmobile) {
      transmobile.addEventListener('click', function() {
        translatePage();
      });
    }
    if (transweb) {
      transweb.addEventListener('click', function() {
        translatePage();
      });
    }
  if (descEl && descToggleBtn) {
    function checkOverflow() {
      var lineHeight = parseFloat(getComputedStyle(descEl).lineHeight) || 28;
      var maxHeight = lineHeight * 3;
      var isOverflow = descEl.scrollHeight > maxHeight + 2;

      if (!isOverflow) {
        descToggleBtn.style.display = 'none';
      } else {
        descToggleBtn.style.display = 'inline-block';
      }
    }

    descToggleBtn.addEventListener('click', function() {
      isDescExpanded = !isDescExpanded;
      if (isDescExpanded) {
        descEl.classList.add('expanded');
        this.innerHTML = '收起 <i class="fas fa-chevron-up"></i>';
      } else {
        descEl.classList.remove('expanded');
        this.innerHTML = '展开 <i class="fas fa-chevron-down"></i>';
      }
    });

    GP.pageTimeout(checkOverflow, 200);
    GP.domOn(window, 'resize', checkOverflow);
  }

  var categoryToggleBtn = getEl('categoryToggleBtn');
  var dropdown = getEl('categoryDropdown');
  var toggleIcon = getEl('toggleIcon');
  var isOpen = false;

  if (categoryToggleBtn && dropdown) {
    categoryToggleBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      isOpen = !isOpen;
      dropdown.classList.toggle('open', isOpen);
      if (toggleIcon) {
        toggleIcon.className = isOpen ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
      }
    });

    GP.domOn(document, 'click', function(e) {
      var t = e.target;
      if (t && t.closest && t.closest('#categoryWrapper')) return;

      var dd = document.getElementById('categoryDropdown');
      if (dd) dd.classList.remove('open');
      var ti = document.getElementById('toggleIcon');
      if (ti) ti.className = 'fas fa-chevron-down';
      isOpen = false;
    });

    dropdown.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', function() {
        dropdown.classList.remove('open');
        if (toggleIcon) toggleIcon.className = 'fas fa-chevron-down';
        isOpen = false;
        var display = getEl('currentCategoryDisplay');
        if (display) {
          var text = this.textContent.trim();
          var sortWords = ['新书', '更新', '人气', '收藏', '推荐', '连载', '完结'];
          if (sortWords.indexOf(text) === -1) {
            display.textContent = text;
          }
        }
      });
    });
  }

  var navToggle = getEl('mobileNavToggle');
  var searchToggle = getEl('mobileSearchToggle');
  var navOverlay = getEl('mobileNavOverlay');
  var searchOverlay = getEl('mobileSearchOverlay');

  if (navToggle && navOverlay) {
    navToggle.addEventListener('click', function(e) {
      e.stopPropagation();
      var isOpenNav = navOverlay.classList.contains('open');
      if (searchOverlay) searchOverlay.classList.remove('open');
      navOverlay.classList.toggle('open');
      this.innerHTML = isOpenNav ? '<i class="fas fa-bars"></i>' : '<i class="fas fa-times"></i>';
    });
  }

  if (searchToggle && searchOverlay) {
    searchToggle.addEventListener('click', function(e) {
      e.stopPropagation();
      var isOpenSearch = searchOverlay.classList.contains('open');
      if (navOverlay) navOverlay.classList.remove('open');
      if (navToggle) navToggle.innerHTML = '<i class="fas fa-bars"></i>';
      searchOverlay.classList.toggle('open');
      if (!isOpenSearch) {
        setTimeout(function() {
          var input = document.getElementById('mobileSearchInput');
          if (input) input.focus();
        }, 100);
      }
    });
  }

  GP.domOn(document, 'click', function(e) {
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
    }
  });

  GP.domOn(window, 'resize', function() {
    if (window.innerWidth > 768) {
      if (navOverlay) navOverlay.classList.remove('open');
      if (searchOverlay) searchOverlay.classList.remove('open');
      if (navToggle) navToggle.innerHTML = '<i class="fas fa-bars"></i>';
      if (dropdown) dropdown.classList.remove('open');
      if (toggleIcon) toggleIcon.className = 'fas fa-chevron-down';
      isOpen = false;
    }
  });

  if (navOverlay) {
    navOverlay.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', function() {
        navOverlay.classList.remove('open');
        if (navToggle) navToggle.innerHTML = '<i class="fas fa-bars"></i>';
      });
    });
  }

    function doSearch(keyword) {
        var val = keyword.trim();
        if (!val) {
            return false;
        }
        var textval = encodeURIComponent(val).replace(/%/g, 'oOo');
        gpGo('/search/' + textval + '/lastupdate/1.html');
        return true;
    }
    
    function bindEnterSearch(inputEl, callback) {
        if (!inputEl) return;
        
        var handler = function(e) {
            var key = e.key || e.keyCode;
            if (key === 'Enter' || key === 13) {
                e.preventDefault();
                e.stopPropagation();
                callback(this.value);
                return false;
            }
        };
        
        inputEl.addEventListener('keydown', handler);
        inputEl.addEventListener('keypress', handler);
        
        var form = inputEl.closest('form');
        if (form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                callback(inputEl.value);
                return false;
            });
        }
    }
    
    var desktopInput = getEl('desktopSearchInput');
    var desktopBtn = getEl('desktopSearchBtn');
    
    if (desktopBtn) {
        desktopBtn.addEventListener('click', function() {
            if (desktopInput) doSearch(desktopInput.value);
        });
    } else {
        var desktopBtnFallback = document.querySelector('#desktopSearch .search-bar button, #desktopSearch button');
        if (desktopBtnFallback) {
            desktopBtnFallback.addEventListener('click', function() {
                var input = document.querySelector('#desktopSearch input');
                if (input) doSearch(input.value);
            });
        }
    }
    
    bindEnterSearch(desktopInput, doSearch);
    
    var mobileInput = document.querySelector('.mobile-search-overlay .search-bar input');
    var mobileBtn = document.querySelector('.mobile-search-overlay .search-bar button');
    var searchOverlay = document.getElementById('mobileSearchOverlay');

    if (mobileBtn) {
        mobileBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (mobileInput) {
                var success = doSearch(mobileInput.value);
                if (success && searchOverlay) {
                    searchOverlay.classList.remove('open');
                    mobileInput.blur();
                }
            }
        });
    }

    if (mobileInput) {
        var triggerMobileSearch = function(e) {
            var key = e.key || e.keyCode;
            if (key === 'Enter' || key === 13) {
                if (e.isComposing || e.keyCode === 229) return; 
                e.preventDefault();
                e.stopPropagation();
                
                var success = doSearch(mobileInput.value);
                if (success && searchOverlay) {
                    searchOverlay.classList.remove('open');
                    mobileInput.blur();
                }
            }
        };

        mobileInput.addEventListener('keydown', triggerMobileSearch);
        
        var mobileForm = mobileInput.closest('form');
        if (mobileForm) {
            mobileForm.addEventListener('submit', function(e) {
                e.preventDefault();
                var success = doSearch(mobileInput.value);
                if (success && searchOverlay) {
                    searchOverlay.classList.remove('open');
                    mobileInput.blur();
                }
            });
        }
    }

  var tabBtns = document.querySelectorAll('.profile-tabs button');
  var panelMap = {
    shelf: document.getElementById('panel-shelf'),
    history: document.getElementById('panel-history'),
    profile: document.getElementById('panel-profile'),
    vipcrown: document.getElementById('panel-vipcrown')
  };

  tabBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      tabBtns.forEach(function(b) { b.classList.remove('active'); });
      this.classList.add('active');

      var target = this.getAttribute('data-target');
      Object.keys(panelMap).forEach(function(key) {
        if (panelMap[key]) {
          panelMap[key].classList.remove('active');
        }
      });
      if (panelMap[target]) {
        panelMap[target].classList.add('active');
      }
    });
  });

  function fetchData(url, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            callback(null, response);
          } catch (e) {
            callback(e, null);
          }
        } else {
          callback(new Error('请求失败: ' + xhr.status), null);
        }
      }
    };
    xhr.onerror = function() {
      callback(new Error('网络异常'), null);
    };
    xhr.send();
  }

  function convertToTraditional(obj) {
    if (!obj) return obj;
    
    if (typeof obj === 'string') {
      if (/[\u4e00-\u9fa5]/.test(obj) && typeof Traditionalized === 'function') {
        try {
          return Traditionalized(obj);
        } catch (e) {
          return obj;
        }
      }
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(function(item) {
        return convertToTraditional(item);
      });
    }
    
    if (typeof obj === 'object') {
      var result = {};
      for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
          result[key] = convertToTraditional(obj[key]);
        }
      }
      return result;
    }
    
    return obj;
  }

  function deleteItem(url, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            callback(null, response);
          } catch (e) {
            callback(e, null);
          }
        } else {
          callback(new Error('请求失败: ' + xhr.status), null);
        }
      }
    };
    xhr.onerror = function() {
      callback(new Error('网络异常'), null);
    };
    xhr.send();
  }

  var shelfGrid = document.getElementById('bookshelfGrid');
  var shelfCount = document.getElementById('shelfCount');
  var shelfViewMore = document.getElementById('shelfViewMore');
  var DISPLAY_LIMIT = 12;

  function loadBookshelf() {
    if (!shelfGrid) return;
    shelfGrid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner"></i> 加载中...</div>';

    fetchData('/user/mark/marklists', function(err, response) {
      if (err || !shelfGrid) {
        if (shelfGrid) shelfGrid.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>加载失败，请稍后重试</p></div>';
        console.error('书架加载失败:', err);
        return;
      }

      if (response.code !== 1) {
        shelfGrid.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>' + (response.msg || '数据加载失败') + '</p></div>';
        return;
      }

      var data = response.data || [];
      var totalnum = response.totalnum || 0;

      if (shelfCount) shelfCount.textContent = totalnum;

      if (totalnum > DISPLAY_LIMIT && shelfViewMore) {
        shelfViewMore.style.display = 'block';
      } else if (shelfViewMore) {
        shelfViewMore.style.display = 'none';
      }

      var displayData = data.slice(0, DISPLAY_LIMIT);

      if (displayData.length === 0) {
        shelfGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-book-open"></i><p>书架空空如也，快去添加喜欢的书籍吧！</p></div>';
        return;
      }

      shelfGrid.innerHTML = displayData.map(function(item) {
        var coverUrl = item.image || '';
        var novelName = item.novelname || '未知书名';
        var novelId = item.novelid || '';
        var readName = item.readname || '开始收听';
        var readUrl = item.readurl || '#';
        var infoUrl = item.urlinfo || '#';
        var playTime = item.playTime || 0;
        var progress = item.oid || 0;
        var total = item.num || 0;
        var percent = Math.round((progress / total) * 100);
        var coverHtml = coverUrl ? '<img src="' + coverUrl + '" alt="' + novelName + '">' : '<i class="fas fa-book"></i>';

        return '<div class="bookshelf-item" data-novelid="' + novelId + '">' +
          '<div class="bookshelf-cover" onclick="location.href=\'' + infoUrl + '\'">' +
          coverHtml +
          '<div class="play-icon" onclick="event.stopPropagation();location.href=\'' + readUrl + '\'"><i class="fas fa-play"></i></div>' +
          '</div>' +
          '<button class="delete-btn" onclick="event.stopPropagation();deleteShelfItem(\'' + novelId + '\', \'' + novelName + '\')" title="移除"><i class="fas fa-times"></i></button>' +
          '<div class="bookshelf-info" onclick="location.href=\'' + infoUrl + '\'">' +
          '<h4>' + novelName + '</h4>' +
          '<div class="progress-text">' + progress + '/' + total + '集<span class="progress-text-item"> · ' + percent + '%</span></div>' +
          '<div class="progress-bar-mini"><div class="fill" style="width:' + percent + '%;"></div></div>' +
          '</div>' +
          '</div>';
      }).join('');
    });
  }

  window.deleteShelfItem = function(novelId, novelName) {
    if (!novelId) return;
    if (!confirm('确定要从书架上移除《' + novelName + '》吗？')) return;

    deleteItem('/user/mark/ajaxdels?novelid=' + encodeURIComponent(novelId), function(err, response) {
      if (err) {
        alert('删除失败：' + err.message);
        return;
      }
      if (response.code === 200) {
        if (response.num !== undefined && shelfCount) {
          shelfCount.textContent = response.num;
        }
        loadBookshelf();
      } else {
        alert(response.msg || '删除失败，请稍后重试');
      }
    });
  };

  var historyList = document.getElementById('historyList');
  var historyCount = document.getElementById('historyCount');
  var historyViewMore = document.getElementById('historyViewMore');

  function loadHistory() {
    if (!historyList) return;
    historyList.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner"></i> 加载中...</div>';

    fetchData('/user/history/marklists', function(err, response) {
      if (err || !historyList) {
        if (historyList) historyList.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>加载失败，请稍后重试</p></div>';
        console.error('收听记录加载失败:', err);
        return;
      }

      if (response.code !== 1) {
        historyList.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>' + (response.msg || '数据加载失败') + '</p></div>';
        return;
      }

      var data = response.data || [];
      var totalnum = response.totalnum || 0;

      if (historyCount) historyCount.textContent = totalnum;

      if (totalnum > DISPLAY_LIMIT && historyViewMore) {
        historyViewMore.style.display = 'block';
      } else if (historyViewMore) {
        historyViewMore.style.display = 'none';
      }

      var displayData = data.slice(0, DISPLAY_LIMIT);

      if (displayData.length === 0) {
        historyList.innerHTML = '<div class="empty-state"><i class="fas fa-history"></i><p>暂无收听记录，快去听书吧！</p></div>';
        return;
      }

      historyList.innerHTML = displayData.map(function(item) {
        var novelName = item.novelname || '未知书名';
        var novelId = item.novelid || '';
        var readName = item.readname || '未命名章节';
        var readUrl = item.readurl || '#';
        var playTime = item.playTime || 0;
        var progress = item.oid || 0;
        var total = item.num || 0;
        var percent = Math.round((progress / total) * 100);

        var timeStr = progress + '/' + total + '集<span class="progress-text-item"> · ' + percent + '%</span>';

        return '<div class="history-item" data-novelid="' + novelId + '">' +
          '<div class="history-cover" onclick="location.href=\'' + readUrl + '\'">' +
          (item.image ? '<img src="' + item.image + '" alt="' + novelName + '">' : '<i class="fas fa-book"></i>') +
          '</div>' +
          '<div class="history-info" onclick="location.href=\'' + readUrl + '\'">' +
          '<h4><span style="font-weight: bold;font-size: .98rem;">' + novelName + '</span> · ' + readName + '</h4>' +
          '<div class="history-meta"><span><i class="fas fa-clock"></i> ' + timeStr + '</span></div>' +
          '</div>' +
          '<span class="history-time">' + (item.updateTime || '') + '</span>' +
          '<button class="history-play-btn" onclick="event.stopPropagation();location.href=\'' + readUrl + '\'">' +
          '<i class="fas fa-play"></i> 续播</button>' +
          '<button class="history-delete-btn" onclick="event.stopPropagation();deleteHistoryItem(\'' + novelId + '\', \'' + novelName + '\')" title="删除记录"><i class="fas fa-trash-alt"></i></button>' +
          '</div>';
      }).join('');
    });
  }

  window.deleteHistoryItem = function(novelId, novelName) {
    if (!novelId) return;
    if (!confirm('确定要删除《' + novelName + '》的收听记录吗？')) return;

    deleteItem('/user/history/ajaxdels?novelid=' + encodeURIComponent(novelId), function(err, response) {
      if (err) {
        alert('删除失败：' + err.message);
        return;
      }
      if (response.code === 200) {
        if (response.num !== undefined && historyCount) {
          historyCount.textContent = response.num;
        }
        loadHistory();
      } else {
        alert(response.msg || '删除失败，请稍后重试');
      }
    });
  };

  var fileInput = getEl('fileInput');
  var uploadBtn = getEl('uploadBtn');
  var previewImg = getEl('previewImg');
  var previewPlaceholder = getEl('previewPlaceholder');
  var avatarImg = getEl('avatarImg');
  var avatarPlaceholder = getEl('avatarPlaceholder');
  var removeAvatarBtn = getEl('removeAvatarBtn');
  var profileAvatar = getEl('profileAvatar');

  var currentAvatar = null;
  var isUploading = false;

  function setAvatarDisplay(imgEl, placeholderEl, showImg, imgSrc) {
    if (imgEl) {
      if (showImg && imgSrc) {
        imgEl.src = imgSrc;
        imgEl.style.display = 'block';
      } else {
        imgEl.style.display = 'none';
      }
    }
    if (placeholderEl) {
      placeholderEl.style.display = showImg ? 'none' : 'flex';
    }
  }

  function resetAvatarDisplay() {
    setAvatarDisplay(avatarImg, avatarPlaceholder, false, '');
    setAvatarDisplay(previewImg, previewPlaceholder, false, '');
    if (fileInput) fileInput.value = '';
    currentAvatar = null;
  }

  if (profileAvatar) {
    profileAvatar.style.cursor = 'pointer';
    profileAvatar.addEventListener('click', function() {
      if (fileInput) fileInput.click();
    });
  }

  if (uploadBtn) {
    uploadBtn.addEventListener('click', function() {
      if (fileInput) fileInput.click();
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', function(e) {
      var file = this.files[0];
      if (!file) return;

      var validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (validTypes.indexOf(file.type) === -1) {
        alert('请选择 JPG、PNG、GIF 或 WebP 格式的图片');
        this.value = '';
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        alert('图片大小不能超过 2MB');
        this.value = '';
        return;
      }

      var reader = new FileReader();
      reader.onload = function(event) {
        var base64 = event.target.result;
        setAvatarDisplay(previewImg, previewPlaceholder, true, base64);
        setAvatarDisplay(avatarImg, avatarPlaceholder, true, base64);
      };
      reader.readAsDataURL(file);

      uploadAvatar(file);
    });
  }

  function uploadAvatar(file) {
    if (isUploading) return;
    isUploading = true;
    if (uploadBtn) {
      uploadBtn.disabled = true;
      uploadBtn.innerHTML = '<span class="upload-loading"></span> 上传中...';
    }

    var formData = new FormData();
    formData.append('file', file);

    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/user/info/uploadone', true);

    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        isUploading = false;
        if (uploadBtn) {
          uploadBtn.disabled = false;
          uploadBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> 选择图片';
        }

        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            if (response.success === true) {
              var avatarUrl = response.file_path || response.data || response.url;
              if (avatarUrl) {
                currentAvatar = avatarUrl;
                setAvatarDisplay(previewImg, previewPlaceholder, true, avatarUrl);
                setAvatarDisplay(avatarImg, avatarPlaceholder, true, avatarUrl);
              }
              alert('✅ ' + (response.msg || '头像上传成功！'));
            } else {
              var errMsg = response.msg || response.message || '上传失败，请稍后重试';
              alert('❌ ' + errMsg);
              resetAvatarDisplay();
            }
          } catch (e) {
            console.error('解析响应失败:', e);
            alert('❌ 上传异常，请稍后重试');
            resetAvatarDisplay();
          }
        } else {
          alert('❌ 网络异常，请检查网络连接');
          resetAvatarDisplay();
        }
      }
    };

    xhr.onerror = function() {
      isUploading = false;
      if (uploadBtn) {
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> 选择图片';
      }
      alert('❌ 网络异常，请检查网络连接');
      resetAvatarDisplay();
    };

    xhr.send(formData);
  }

  if (removeAvatarBtn) {
    removeAvatarBtn.addEventListener('click', function() {
      if (!confirm('确认移除头像吗？')) return;
      resetAvatarDisplay();
    });
  }

  window.saveProfile = function() {
    var name = document.getElementById('profileName').value.trim();
    var bio = document.getElementById('profileBio').value.trim();

    var genderRadios = document.querySelectorAll('input[name="gender"]');
    var sex = 3;
    for (var i = 0; i < genderRadios.length; i++) {
      if (genderRadios[i].checked) {
        sex = parseInt(genderRadios[i].value, 10);
        break;
      }
    }

    if (!name) {
      alert('请输入昵称');
      return false;
    }

    var formData = new FormData();
    formData.append('nickname', name);
    formData.append('sex', sex);
    formData.append('intro', bio || '');

    if (currentAvatar && currentAvatar.startsWith('http')) {
      formData.append('image', currentAvatar);
    }

    var submitBtn = document.querySelector('.btn-save');
    var originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 保存中...';

    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/user/info/useredits', true);

    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;

        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            if (response.code === 200 || response.status === 200 || response.success === true) {
              alert('✅ ' + (response.msg || '资料修改成功！'));

              var usernameEls = document.querySelectorAll('.username');
              usernameEls.forEach(function(el) {
                el.textContent = name;
              });

              var displayName = document.getElementById('displayName');
              if (displayName) {
                displayName.textContent = name;
              }

              if (response.data && response.data.image) {
                var newAvatar = response.data.image;
                currentAvatar = newAvatar;
                setAvatarDisplay(previewImg, previewPlaceholder, true, newAvatar);
                setAvatarDisplay(avatarImg, avatarPlaceholder, true, newAvatar);
              }
            } else {
              alert('❌ ' + (response.msg || response.message || '修改失败，请稍后重试'));
            }
          } catch (e) {
            console.error('解析响应失败:', e);
            alert('❌ 请求异常，请稍后重试');
          }
        } else {
          alert('❌ 网络异常，请检查网络连接');
        }
      }
    };

    xhr.onerror = function() {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
      alert('❌ 网络异常，请检查网络连接');
    };

    xhr.send(formData);

    return false;
  };

  document.querySelectorAll('.logout-btn').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      if (confirm('确认退出登录吗？')) {
      }
    });
  });

  loadBookshelf();
  loadHistory();

  var rankConfigs = [
    { key: 'postdate', icon: 'fa-calendar-week', label: '新书', color: '#4a9eff' },
    { key: 'lastupdate', icon: 'fa-clock', label: '更新', color: '#27ae60' },
    { key: 'allvisit', icon: 'fa-eye', label: '人气', color: '#e67e22' },
    { key: 'marknum', icon: 'fa-star', label: '收藏', color: '#f39c12' },
    { key: 'votenum', icon: 'fa-thumbs-up', label: '推荐', color: '#8e44ad' },
    { key: 'lianzai', icon: 'fa-spinner', label: '连载', color: '#3498db' },
    { key: 'over', icon: 'fa-calendar-day', label: '完结', color: '#db3434' },
    { key: 'downnum', icon: 'fa-download', label: '下载', color: '#05471c' },
  ];

  var rankGrid = document.getElementById('rankGrid');

  function fetchRankData(config, callback) {
    var url = '/novelsearch/list/rank?type=' + config.key + '&num=10';
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            callback(null, response);
          } catch (e) {
            callback(e, null);
          }
        } else {
          callback(new Error('请求失败: ' + xhr.status), null);
        }
      }
    };
    xhr.onerror = function() {
      callback(new Error('网络异常'), null);
    };
    xhr.send();
  }

  function renderRankCard(config, data) {
    var items = data && data.data ? data.data : [];
    var total = items.length;

    var html = '<div class="rank-card">';
    html += '<div class="rank-card-header">';
    html += '<span class="rank-icon" style="color:' + config.color + ';"><i class="fas ' + config.icon + '"></i></span>';
    html += '<h3>' + config.label + '</h3>';
    html += '<span class="rank-badge">' + (data && data.totalnum ? data.totalnum : total) + '本</span>';
    html += '</div>';
    html += '<div class="rank-list">';

    if (items.length === 0) {
      html += '<div style="text-align:center;padding:1rem 0;color:#ccc;font-size:0.85rem;">暂无数据</div>';
    } else {
      items.forEach(function(item, index) {
        var rank = index + 1;
        var numClass = '';
        if (rank === 1) numClass = 'top1';
        else if (rank === 2) numClass = 'top2';
        else if (rank === 3) numClass = 'top3';

        var novelName = item.novelname || item.name || '未知书名';
        var novelId = item.novelid || item.id || '';
        var infoUrl = item.urlinfo || '/info/' + novelId + '.html';

        var extraText = '';
        if (config.key === 'postdate' && item.postdate) {
          extraText = item.postdate;
        } else if (config.key === 'lastupdate' && item.lastupdate) {
          extraText = item.lastupdate;
        } else if (config.key === 'allvisit' && item.allvisit) {
          extraText = item.allvisit;
        } else if (config.key === 'marknum' && item.marknum) {
          extraText = item.marknum;
        } else if (config.key === 'votenum' && item.votenum) {
          extraText = item.votenum;
        } else if (config.key === 'lianzai' && item.lianzai !== undefined) {
          extraText = item.lianzai == 1 ? '连载中' : '已完结';
        }

        html += '<div class="rank-item" onclick="location.href=\'' + infoUrl + '\'">';
        html += '<span class="rank-num ' + numClass + '">' + rank + '</span>';
        html += '<span class="rank-item-name"><a href="' + infoUrl + '">' + novelName + '</a></span>';
        if (extraText) {
          html += '<span class="rank-item-extra">' + extraText + '</span>';
        }
        html += '</div>';
      });
    }

    html += '</div></div>';
    return html;
  }

  function loadAllRanks() {
    if (!rankGrid) return;
    rankGrid.innerHTML = '<div class="rank-loading"><i class="fas fa-spinner"></i> 加载中...</div>';

    var results = {};
    var completed = 0;

    rankConfigs.forEach(function(config) {
      fetchRankData(config, function(err, response) {
        completed++;
        if (err || !response || response.code !== 1) {
          results[config.key] = { data: [], totalnum: 0 };
        } else {
          results[config.key] = {
            data: response.data || [],
            totalnum: response.totalnum || 0
          };
        }

        if (completed === rankConfigs.length) {
          renderAllRanks(results);
        }
      });
    });
  }

  function renderAllRanks(results) {
    if (!rankGrid) return;

    var html = '';
    rankConfigs.forEach(function(config) {
      var data = results[config.key] || { data: [], totalnum: 0 };
      html += renderRankCard(config, data);
    });

    rankGrid.innerHTML = html;
  }

  var tabBtnsRank = document.querySelectorAll('.rank-tabs .tab-btn');
  var currentTab = 'dayvisit';

  if (tabBtnsRank && tabBtnsRank.length > 0) {
    tabBtnsRank.forEach(function(btn) {
      btn.addEventListener('click', function() {
        tabBtnsRank.forEach(function(b) { b.classList.remove('active'); });
        this.classList.add('active');
        currentTab = this.dataset.tab;
        loadSingleRank(currentTab);
      });
    });
  }

  function loadSingleRank(type) {
    if (!rankGrid) return;
    rankGrid.innerHTML = '<div class="rank-loading"><i class="fas fa-spinner"></i> 加载中...</div>';

    var config = rankConfigs.find(function(c) { return c.key === type; });
    if (!config) {
      var tabConfigs = {
        'dayvisit': { key: 'dayvisit', icon: 'fa-calendar-day', label: '日榜', color: '#3498db' },
        'weekvisit': { key: 'weekvisit', icon: 'fa-calendar-week', label: '周榜', color: '#2ecc71' },
        'monthvisit': { key: 'monthvisit', icon: 'fa-calendar-alt', label: '月榜', color: '#e67e22' }
      };
      config = tabConfigs[type];
      if (!config) return;
    }

    fetchRankData(config, function(err, response) {
      if (err || !response || response.code !== 1) {
        rankGrid.innerHTML = '<div class="rank-empty"><i class="fas fa-exclamation-circle"></i><p>加载失败，请稍后重试</p></div>';
        return;
      }

      var html = '<div class="rank-card" style="grid-column:1/-1;max-width:600px;margin:0 auto;width:100%;">';
      html += '<div class="rank-card-header">';
      html += '<span class="rank-icon" style="color:' + config.color + ';"><i class="fas ' + config.icon + '"></i></span>';
      html += '<h3>' + config.label + '</h3>';
      html += '<span class="rank-badge">' + (response.totalnum || 0) + '本</span>';
      html += '</div>';
      html += '<div class="rank-list">';

      var items = response.data || [];
      if (items.length === 0) {
        html += '<div style="text-align:center;padding:1rem 0;color:#ccc;font-size:0.85rem;">暂无数据</div>';
      } else {
        items.forEach(function(item, index) {
          var rank = index + 1;
          var numClass = '';
          if (rank === 1) numClass = 'top1';
          else if (rank === 2) numClass = 'top2';
          else if (rank === 3) numClass = 'top3';

          var novelName = item.novelname || item.name || '未知书名';
          var novelId = item.novelid || item.id || '';
          var infoUrl = item.urlinfo || '/info/' + novelId + '.html';

          var extraText = '';
          if (type === 'dayvisit' && item.dayvisit) {
            extraText = item.dayvisit;
          } else if (type === 'weekvisit' && item.weekvisit) {
            extraText = item.weekvisit;
          } else if (type === 'monthvisit' && item.monthvisit) {
            extraText = item.monthvisit;
          } else if (type === 'postdate' && item.postdate) {
            extraText = item.postdate;
          } else if (type === 'lastupdate' && item.lastupdate) {
            extraText = item.lastupdate;
          } else if (type === 'allvisit' && item.allvisit) {
            extraText = item.allvisit;
          } else if (type === 'marknum' && item.marknum) {
            extraText = item.marknum;
          } else if (type === 'votenum' && item.votenum) {
            extraText = item.votenum;
          } else if (type === 'downnum' && item.downnum) {
            extraText = item.downnum;
          }

          html += '<div class="rank-item" onclick="location.href=\'' + infoUrl + '\'">';
          html += '<span class="rank-num ' + numClass + '">' + rank + '</span>';
          html += '<span class="rank-item-name"><a href="' + infoUrl + '">' + novelName + '</a></span>';
          if (extraText) {
            html += '<span class="rank-item-extra">' + extraText + '</span>';
          }
          html += '</div>';
        });
      }

      html += '</div></div>';
      rankGrid.innerHTML = html;
    });
  }

  function initRank() {
    var tabsExist = document.querySelectorAll('.rank-tabs .tab-btn').length > 0;
    if (tabsExist) {
      loadSingleRank('dayvisit');
    } else {
      loadAllRanks();
    }
  }

  initRank();

  }

  GP.ready('site', __siteInit);

})();

(function () {
  var GP = window.GP || {
    domOn: function (t, ty, fn, o) { if (t) t.addEventListener(ty, fn, o); },
    ready: function (k, fn) {
      if (typeof k === 'function') fn = k;
      if (document.readyState === 'loading') GP.domOn(document, 'DOMContentLoaded', fn);
      else fn();
    }
  };

  GP.ready('backTop', function () {
    var backBtn = document.getElementById('backToTop');
    if (!backBtn) return;
    var scrollThreshold = 300;

    function onScroll() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop
        || document.body.scrollTop || 0;
      backBtn.classList.toggle('show', scrollTop > scrollThreshold);
    }

    GP.domOn(window, 'scroll', onScroll);
    GP.domOn(backBtn, 'click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    onScroll();
  });
})();