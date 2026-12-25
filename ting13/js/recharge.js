(function () {
  'use strict';

  function initRecharge() {
    if (!window.jQuery) { setTimeout(initRecharge, 50); return; }
    var $ = window.jQuery;

    var $ulOption = $("#ulOption");
    if (!$ulOption.length) return;
    if ($ulOption.data("rcBound")) return;
    $ulOption.data("rcBound", 1);

    var $btn = $("#btnSubmit");
    var $form = $("#payForm");
    var $modalOverlay = $("#payModalOverlay");
    var $modalBox = $("#payModalBox");

    var PENDING_KEY = 'rc_pay_pending';

    function showLoading(text) {
      var $mask = $("#rcLoadingMask");
      if (!$mask.length) {
        $mask = $(
          '<div id="rcLoadingMask" style="' +
          'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);' +
          'display:flex;align-items:center;justify-content:center;">' +
          '<div style="background:#fff;border-radius:12px;padding:24px 32px;' +
          'text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.2);min-width:220px;">' +
          '<div style="width:36px;height:36px;margin:0 auto 14px;' +
          'border:3px solid #f3b34c;border-top-color:transparent;border-radius:50%;' +
          'animation:rcSpin .8s linear infinite;"></div>' +
          '<div id="rcLoadingText" style="font-size:15px;color:#333;font-weight:500;"></div>' +
          '</div></div>'
        );
        if (!$("#rcSpinStyle").length) {
          $("head").append(
            '<style id="rcSpinStyle">@keyframes rcSpin{to{transform:rotate(360deg)}}</style>'
          );
        }
        $("body").append($mask);
      }
      $("#rcLoadingText").text(text || "正在前往支付页面，请稍候…");
      $mask.show();
    }

    function hideLoading() {
      $("#rcLoadingMask").hide();
    }

    function showPayModal() {
      $modalOverlay.fadeIn(200);
      $modalBox.css("display", "flex").hide().fadeIn(200);
    }

    function resetAfterReturn() {
      hideLoading();
      $btn.prop("disabled", false).text("确认支付");
    }

    function closePayModal() {
      $modalOverlay.fadeOut(200);
      $modalBox.fadeOut(200);
      resetAfterReturn();
      try { sessionStorage.removeItem(PENDING_KEY); } catch (e) {}
    }

    $("#ulOption > li").click(function () {
      var n = $(this);
      n.children("a").addClass("z-sel");
      n.siblings().children("a").removeClass("z-sel");
      var needMoney = parseFloat(n.attr("money")).toFixed(2);
      if (needMoney <= 0) needMoney = 0.01;
      $("#price").val(needMoney);
      $("#title").text(n.attr("title"));
      $("#pay_sort").val(n.attr("sort"));
      $("#pay_pose").val(n.attr("money"));
    });

    $("#ulBankList > li[paytype]").click(function () {
      var n = $(this);
      $("#pay_type").val(n.attr("paytype"));
      n.children("a").addClass("z-initsel");
      $("#ulBankList > li[paytype]").not(n).children("a").removeClass("z-initsel");
    });

    $form.on("submit", function (e) {
      e.preventDefault();
      var price = parseFloat($("#price").val());
      var payType = $("#pay_type").val();
      if (!price || price <= 0) { alert("请选择充值套餐"); return false; }
      if (!payType) { alert("请选择支付方式"); return false; }

      $btn.prop("disabled", true).text("提交中...");
      showLoading("正在创建支付订单，请稍候…");

      $.ajax({
        url: $form.attr("action"),
        type: "POST",
        data: $form.serialize(),
        dataType: "json",
        timeout: 15000,
        success: function (res) {
          if (res.code === 0 && res.url) {
            try { sessionStorage.setItem(PENDING_KEY, '1'); } catch (e) {}
            showLoading("订单创建成功，正在跳转支付页面…");
            setTimeout(function () {
              hideLoading();
              window.location.href = res.url;
            }, 300);
          } else {
            hideLoading();
            alert(res.msg || "获取支付链接失败，请重试");
            $btn.prop("disabled", false).text("确认支付");
          }
        },
        error: function () {
          hideLoading();
          alert("网络请求失败，请稍后重试");
          $btn.prop("disabled", false).text("确认支付");
        }
      });
    });

    $("#paySuccessBtn").on("click", function () {
      var $successBtn = $(this);
      $successBtn.prop("disabled", true).text("刷新中...");
      $.ajax({
        url: "/user/info/resetrefresh",
        type: "POST",
        data: { sort: 1 },
        dataType: "json",
        success: function (res) {
          if (res.code === 1) {
            try { sessionStorage.removeItem(PENDING_KEY); } catch (e) {}
            location.reload();
          } else {
            alert(res.msg || "刷新失败，请重试");
            $successBtn.prop("disabled", false).text("我已付款");
          }
        },
        error: function () {
          alert("网络请求失败，请稍后重试");
          $successBtn.prop("disabled", false).text("我已付款");
        }
      });
    });

    $("#payFailBtn").on("click", closePayModal);
    $("#payModalClose").on("click", closePayModal);
    $modalOverlay.on("click", closePayModal);

    try {
      if (sessionStorage.getItem(PENDING_KEY) === '1') {
        setTimeout(function () {
          if ($modalOverlay.length && $modalBox.length) {
            showPayModal();
          } else {
            window.location.reload();
          }
        }, 300);
      }
    } catch (e) {}

    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        resetAfterReturn();
        try {
          if (sessionStorage.getItem(PENDING_KEY) === '1' && $modalOverlay.length && $modalBox.length) {
            showPayModal();
          }
        } catch (er) {}
      }
    });
  }

  if (window.GP && typeof window.GP.ready === 'function') {
    window.GP.ready('recharge', initRecharge);
  } else {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initRecharge);
    } else {
      initRecharge();
    }
  }
})();