(function () {
  'use strict';

  var GP = window.GP || {
    domOn: function (t, ty, fn, o) { if (t) t.addEventListener(ty, fn, o); },
    ready: function (k, fn) {
      if (typeof k === 'function') fn = k;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    },
    pageInterval: function (f, m) { return setInterval(f, m); },
    pageTimeout: function (f, m) { return setTimeout(f, m); }
  };
  function gpGo(url) {
    if (!url) return;
    if (window.GP && GP.navigate) GP.navigate(url);
    else window.location.href = url;
  }
  var bannerSlider = document.getElementById('bannerSlider');
  var bannerDots = document.getElementById('bannerDots');

  var bannerCurrentIndex = 0;
  var bannerTotalSlides = 0;
  var bannerData = [];
  var bannerAutoPlayTimer = null;
  var bannerIsTransitioning = false;

  function fetchBannerData(callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/novelsearch/list/banner', true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try { callback(null, JSON.parse(xhr.responseText)); }
          catch (e) { callback(e, null); }
        } else {
          callback(new Error('请求失败: ' + xhr.status), null);
        }
      }
    };
    xhr.onerror = function () { callback(new Error('网络异常'), null); };
    xhr.send();
  }

  function renderBannerSlides(data) {
    if (!bannerSlider) return;
    bannerData = data;
    bannerTotalSlides = data.length;

    var html = '';
    data.forEach(function (item, index) {
      var activeClass = index === 0 ? 'active' : '';
      var shortIntro = item.intro || '';
      html += '<div class="banner-slide ' + activeClass + '" data-index="' + index + '" data-url="' + item.url + '">';
      html += '<div class="slide-inner"><img src="' + (item.cover || '') + '" alt="' + (item.novelname || '未知书名') + '" loading="lazy">';
      html += '<div class="banner-overlay"><div class="banner-title">' + (item.novelname || '未知书名') + '</div>';
      html += '<div class="banner-intro">' + shortIntro + '</div></div></div></div>';
    });
    bannerSlider.innerHTML = html;

    bannerSlider.addEventListener('click', function (e) {
      var slide = e.target.closest('.banner-slide');
      if (!slide || e.target.closest('.banner-btn') || e.target.closest('.banner-dots')) return;
      var url = slide.getAttribute('data-url');
      if (url && url !== '#') gpGo(url);
    });

    renderBannerDots();
  }

  function renderBannerDots() {
    if (!bannerDots) return;
    var html = '';
    for (var i = 0; i < bannerTotalSlides; i++) {
      html += '<span class="' + (i === bannerCurrentIndex ? 'active' : '') + '" data-index="' + i + '"></span>';
    }
    bannerDots.innerHTML = html;
    bannerDots.querySelectorAll('span').forEach(function (dot) {
      dot.addEventListener('click', function (e) {
        e.stopPropagation();
        goToBannerSlide(parseInt(this.dataset.index, 10));
      });
    });
  }

  function goToBannerSlide(index) {
    if (bannerIsTransitioning || index === bannerCurrentIndex || bannerTotalSlides === 0) return;
    bannerIsTransitioning = true;
    bannerSlider.querySelectorAll('.banner-slide').forEach(function (slide, i) {
      slide.classList.toggle('active', i === index);
    });
    if (bannerDots) {
      bannerDots.querySelectorAll('span').forEach(function (dot, i) {
        dot.classList.toggle('active', i === index);
      });
    }
    bannerCurrentIndex = index;
    bannerIsTransitioning = false;
  }

  function nextBannerSlide() {
    if (bannerTotalSlides === 0) return;
    goToBannerSlide((bannerCurrentIndex + 1) % bannerTotalSlides);
  }

  function prevBannerSlide() {
    if (bannerTotalSlides === 0) return;
    goToBannerSlide((bannerCurrentIndex - 1 + bannerTotalSlides) % bannerTotalSlides);
  }

  function startBannerAutoPlay() {
    if (bannerAutoPlayTimer) { clearInterval(bannerAutoPlayTimer); bannerAutoPlayTimer = null; }
    if (bannerTotalSlides <= 1) return;
    bannerAutoPlayTimer = GP.pageInterval(nextBannerSlide, 4000);   /* [改] 换页自动清 */
  }

  function stopBannerAutoPlay() {
    if (bannerAutoPlayTimer) {
      clearInterval(bannerAutoPlayTimer);
      bannerAutoPlayTimer = null;
    }
  }

  var bannerPrevBtn = document.getElementById('bannerPrev');
  var bannerNextBtn = document.getElementById('bannerNext');

  if (bannerPrevBtn) {
    bannerPrevBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      stopBannerAutoPlay();
      prevBannerSlide();
      startBannerAutoPlay();
    });
  }
  if (bannerNextBtn) {
    bannerNextBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      stopBannerAutoPlay();
      nextBannerSlide();
      startBannerAutoPlay();
    });
  }

  var bannerWrapper = document.querySelector('.banner-left');
  if (bannerWrapper) {
    bannerWrapper.addEventListener('mouseenter', stopBannerAutoPlay);
    bannerWrapper.addEventListener('mouseleave', startBannerAutoPlay);
    bannerWrapper.addEventListener('touchstart', stopBannerAutoPlay);
    bannerWrapper.addEventListener('touchend', startBannerAutoPlay);
  }

  function initBanner() {
    fetchBannerData(function (err, response) {
      var fallback = '<div style="display:flex;align-items:center;justify-content:center;min-height:140px;color:#999;font-size:0.9rem;">';
      if (err || !response || response.code !== 1) {
        if (bannerSlider) bannerSlider.innerHTML = fallback + 'Banner 加载失败</div>';
        return;
      }
      var data = response.data || [];
      if (data.length === 0) {
        if (bannerSlider) bannerSlider.innerHTML = fallback + '暂无 Banner 数据</div>';
        return;
      }
      renderBannerSlides(data);
      startBannerAutoPlay();
    });
  }

  var hotList = document.getElementById('hotList');

  function fetchHotList(callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/novelsearch/list/rank?type=dayvisit&num=7', true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try { callback(null, JSON.parse(xhr.responseText)); }
          catch (e) { callback(e, null); }
        } else {
          callback(new Error('请求失败: ' + xhr.status), null);
        }
      }
    };
    xhr.onerror = function () { callback(new Error('网络异常'), null); };
    xhr.send();
  }

  function renderHotList(data) {
    if (!hotList) return;
    var items = (data && data.data) ? data.data : [];
    if (items.length === 0) {
      hotList.innerHTML = '<div style="color:rgba(255,255,255,0.3);text-align:center;padding:1rem 0;font-size:0.85rem;">暂无数据</div>';
      return;
    }
    var html = '';
    items.forEach(function (item, index) {
      var rank = index + 1;
      var rankClass = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
      var novelName = item.novelname || item.name || '未知书名';
      var novelId = item.novelid || item.id || '';
      var infoUrl = item.urlinfo || ('/info/' + novelId + '.html');
      var visitNum = item.dayvisit || item.allvisit || 0;
      var numText = visitNum > 10000 ? (visitNum / 10000).toFixed(1) + '万' : visitNum;
      html += '<div class="hot-item" onclick="location.href=\'' + infoUrl + '\'">';
      html += '<span class="hot-rank ' + rankClass + '">' + rank + '</span>';
      html += '<span class="hot-name"><a href="' + infoUrl + '">' + novelName + '</a></span>';
      html += '<span class="hot-num">' + numText + '</span>';
      html += '</div>';
    });
    hotList.innerHTML = html;
  }

  function loadHotList() {
    fetchHotList(function (err, response) {
      if (err || !response || response.code !== 1) {
        if (hotList) {
          hotList.innerHTML = '<div style="color:rgba(255,255,255,0.3);text-align:center;padding:1rem 0;font-size:0.85rem;">加载失败</div>';
        }
        return;
      }
      renderHotList(response);
    });
  }
  initBanner();
  loadHotList();
})();