const PurchaseManager = {
    api: {
        createOrder: '/user/public/visitorPurchase',
        checkOrderStatus: '/user/public/checkOrderStatus',
        checkPurchase: '/user/public/getHiddenContent',
        balancePay: '/user/info/balancePay',
        submitBd: '/user/public/submitBd'
    },
    baseUrl: '/user/public',
    postId: 0,
    amount: 0,
    cid: 0,
    paysort:1,
    pollTimer: null,
    countdownTimer: null,
    currentOrderNo: null,
    selectedPayType: 'wechat',
    isCreatingOrder: false,
    qrExpired: false,
    userEmail: '',
    isSubmittingBd: false,
    payPrompt: false,

    init: function(options) {
        if (options && options.postId) {
            this.postId = options.postId;
        } else if (typeof NOVEL_CONFIG !== 'undefined' && NOVEL_CONFIG.postId) {
            this.postId = NOVEL_CONFIG.postId;
        } else {
            this.postId = this.getPostIdFromPage();
        }
        if (options && options.amount) {
            this.amount = options.amount;
        } else if (typeof NOVEL_CONFIG !== 'undefined' && NOVEL_CONFIG.amount) {
            this.amount = NOVEL_CONFIG.amount;
        } else {
            this.amount = this.getAmountFromPage();
        }
        if (options && options.cid) {
            this.cid = options.cid;
        } else if (typeof NOVEL_CONFIG !== 'undefined' && NOVEL_CONFIG.cid) {
            this.cid = NOVEL_CONFIG.cid;
        }
        if (options && options.paysort) {
            this.paysort = options.paysort;
        } else if (typeof NOVEL_CONFIG !== 'undefined' && NOVEL_CONFIG.paysort) {
            this.paysort = NOVEL_CONFIG.paysort;
        } 
        if (options && options.payPrompt) {
            this.payPrompt = options.payPrompt;
        } else if (typeof NOVEL_CONFIG !== 'undefined' && NOVEL_CONFIG.payPrompt) {
            this.payPrompt = NOVEL_CONFIG.payPrompt;
        }
        console.log('初始化配置:', { postId: this.postId, amount: this.amount , cid: this.cid, paysort: this.paysort});
        if (!this.postId || this.postId === 0) {
            console.error('无法获取postId');
            return;
        }
        this.checkPurchaseStatus();
        this.bindEvents();
    },

    getPostIdFromPage: function() {
        const $hiddenContent = $('#hiddenContentArea');
        if ($hiddenContent.length && $hiddenContent.data('post-id')) {
            return $hiddenContent.data('post-id');
        }
        const $postIdInput = $('#post_id_input');
        if ($postIdInput.length && $postIdInput.val()) {
            return parseInt($postIdInput.val());
        }
        return 0;
    },

    getAmountFromPage: function() {
        const $modalAmount = $('#modalAmount');
        if ($modalAmount.length) {
            const text = $modalAmount.text();
            const match = text.match(/[\d.]+/);
            if (match) {
                return parseFloat(match[0]);
            }
        }
        const $payBtn = $('#payBtn');
        if ($payBtn.length && $payBtn.data('amount')) {
            return $payBtn.data('amount');
        }
        return 0;
    },

    getVisitorIdFromCookie: function() {
        const name = 'visitor_id=';
        const decodedCookie = decodeURIComponent(document.cookie);
        const ca = decodedCookie.split(';');
        for (let i = 0; i < ca.length; i++) {
            let c = ca[i];
            while (c.charAt(0) === ' ') c = c.substring(1);
            if (c.indexOf(name) === 0) {
                return c.substring(name.length, c.length);
            }
        }
        return null;
    },

    displayVisitorId: function() {
        const visitorId = this.getVisitorIdFromCookie();
        const $display = $('#visitorIdDisplay');
        if ($display.length === 0) return;
        if (visitorId) {
            $display.text(visitorId);
            $display.attr('title', '点击复制设备标识');
            $display.off('click').on('click', () => {
                this.copyToClipboard(visitorId);
                this.showToast('设备标识已复制', true);
            });
        } else {
            $display.text('等待后端生成...');
        }
    },

    checkPurchaseStatus: function() {
        const $purchaseBadge = $('#purchaseBadge');
        const $payBtn = $('#payBtn');
        $.ajax({
            url: `${this.baseUrl}/getHiddenContent`,
            type: 'POST',
            data: { post_id: this.postId },
            dataType: 'json',
            success: (res) => {
                this.displayVisitorId();
                if (res.code === 1 && res.purchased) {
                    this.renderContent(res.content);
                    if ($purchaseBadge.length) {
                        $purchaseBadge.text('✅已购买').removeClass('badge-warning').addClass('badge-success');
                    }
                    if ($payBtn.length) {
                        $payBtn.prop('disabled', true).text('✅内容已解锁');
                    }
                } else {
                    if ($purchaseBadge.length) {
                        $purchaseBadge.text('⭕未购买').removeClass('badge-success').addClass('badge-warning');
                    }
                }
            },
            error: (err) => {
                console.error('检查购买状态失败:', err);
                if ($purchaseBadge.length) {
                    $purchaseBadge.text('❌检测失败');
                }
                this.displayVisitorId();
            }
        });
    },

    renderContent: function(contentHtml) {
        const $contentWrapper = $('#contentWrapper');
        const $payButtonArea = $('#payButtonArea');
        if ($contentWrapper.length) {
            $contentWrapper.html(`<div class="unlocked-content">${contentHtml}</div>`);
        }
        if ($payButtonArea.length) {
            $payButtonArea.fadeOut();
        }
    },

    bindEvents: function() {
        const $payBtn = $('#payBtn');
        const $confirmPayBtn = $('#confirmPayMethodBtn');
        const $backToPayBtn = $('#backToPayMethodBtn');
        const $refreshBtn = $('#refreshQrBtn');
        const $closeModalBtn = $('#closeModalBtn');
        const $payModal = $('#payModal');
        const $saveQrcodeBtn = $('#saveQrcodeBtn');
        const $submitBdBtn = $('#submitBdBtn');

        if ($payBtn.length) {
            $payBtn.off('click').click(() => this.showPaymentModal());
        }
        if ($confirmPayBtn.length) {
            $confirmPayBtn.off('click').click(() => this.handleConfirmPay());
        }
        if ($backToPayBtn.length) {
            $backToPayBtn.off('click').click(() => {
                this.stopPolling();
                this.stopCountdown();
                this.showPayMethodSelect();
            });
        }
        if ($refreshBtn.length) {
            $refreshBtn.off('click').click(() => this.refreshQR());
        }
        if ($closeModalBtn.length) {
            $closeModalBtn.off('click').click(() => this.hidePaymentModal());
        }
        if ($payModal.length) {
            $payModal.off('click').click((e) => {
                if (e.target === $payModal[0]) this.hidePaymentModal();
            });
        }
        
        // 保存二维码按钮
        if ($saveQrcodeBtn.length) {
            $saveQrcodeBtn.off('click').click(() => this.saveQRCodeToAlbum());
        }
        
        // ✅ 补单按钮事件
        if ($submitBdBtn.length) {
            $submitBdBtn.off('click').click(() => this.submitBd());
        }
        
        // ✅ 邮箱发送选项切换（默认选中"是"）
        $('#sendEmailYes').off('change').on('change', function() {
            if ($(this).is(':checked')) {
                $('#emailInputArea').slideDown(300);
                $('#userEmail').prop('required', true);
                $('#emailWarning').slideUp(300);
                setTimeout(() => $('#userEmail').focus(), 350);
            }
        });
        
        $('#sendEmailNo').off('change').on('change', function() {
            if ($(this).is(':checked')) {
                $('#emailInputArea').slideUp(300);
                $('#userEmail').prop('required', false);
                $('#emailWarning').slideDown(300);
        
                PurchaseManager.showEmailConfirm(
                    // 用户点击"确定继续"
                    function() {
                        $('#emailWarning').show();
                    },
                    // 用户点击"返回填写邮箱"
                    function() {
                        $('#sendEmailYes').prop('checked', true);
                        $('#sendEmailNo').prop('checked', false);
                        $('#emailInputArea').slideDown(300);
                        $('#userEmail').prop('required', true);
                        $('#emailWarning').slideUp(300);
                        setTimeout(() => $('#userEmail').focus(), 350);
                    }
                );
            }
        });

        // 邮箱输入框回车触发支付
        $('#userEmail').off('keydown').on('keydown', (e) => {
            if (e.key === 'Enter') {
                $('#confirmPayMethodBtn').click();
            }
        });

        $(document).off('click', '.method-item').on('click', '.method-item', function() {
            $('.method-item').removeClass('selected');
            $(this).addClass('selected');
            PurchaseManager.selectedPayType = $(this).data('method');
        });

        $(document).off('keydown').on('keydown', (e) => {
            if (e.key === 'Escape' && $payModal.hasClass('active')) {
                this.hidePaymentModal();
            }
        });
    },
    
    saveQRCodeToAlbum: function() {
        const $canvas = $('#qrcodeImg canvas');
        const $img = $('#qrcodeImg img');

        if ($canvas.length) {
            const canvas = $canvas[0];
            const imgData = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = 'qrcode.png';
            link.href = imgData;
            link.click();
            this.showToast('✅ 二维码已保存，请打开微信/支付宝扫一扫', true);
        } else if ($img.length) {
            const imgUrl = $img.attr('src');
            if (imgUrl && imgUrl.startsWith('data:image')) {
                const link = document.createElement('a');
                link.download = 'qrcode.png';
                link.href = imgUrl;
                link.click();
                this.showToast('✅ 二维码已保存，请打开微信/支付宝扫一扫', true);
            } else {
                this.showToast('请长按二维码截图保存', false);
            }
        } else {
            this.showToast('二维码未生成，请稍后重试', false);
        }
    },
    
    // ✅ 验证邮箱格式
    isValidEmail: function(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    // ✅ 处理确认支付（含邮箱验证和余额支付）
    handleConfirmPay: function() {
        if ($('#sendEmailYes').is(':checked')) {
            const email = $('#userEmail').val().trim();
            if (!email) {
                this.showToast('请输入您的邮箱地址', false);
                $('#userEmail').focus();
                return;
            }
            if (!this.isValidEmail(email)) {
                this.showToast('请输入正确的邮箱地址（如：user@example.com）', false);
                $('#userEmail').focus();
                return;
            }
            this.userEmail = email;
        } else {
            // ✅ 选择"否"时，再次确认（所有支付方式都适用）
            this.showEmailConfirm(
                // 用户点击"确定继续"：允许不填邮箱继续支付
                () => {
                    this.userEmail = '';
                    this.proceedPayByType();
                },
                // 用户点击"返回填写邮箱"：切回"是"并聚焦输入框
                () => {
                    $('#sendEmailYes').prop('checked', true);
                    $('#sendEmailNo').prop('checked', false);
                    $('#emailInputArea').slideDown(300);
                    $('#userEmail').prop('required', true);
                    $('#emailWarning').slideUp(300);
                    setTimeout(() => $('#userEmail').focus(), 350);
                }
            );
            return;
        }
        this.proceedPayByType();
    },
    
    // ✅ 按支付方式分流（邮箱已处理完毕）
    proceedPayByType: function() {
        if (this.selectedPayType === 'balance') {
            this.balancePay();
        } else {
            this.createOrderAndShowQR();
        }
    },

    // ✅ 余额支付
    balancePay: function() {
        if (this.payPrompt && !this._payPromptConfirmed && !this.isPayPromptSuppressedToday()) {
            this.showPayPrompt(() => {
                this._payPromptConfirmed = true;
                this.balancePay();
            });
            return;
        }
        if (this.isCreatingOrder) {
            this.showToast('正在处理，请稍候...', false);
            return;
        }

        this.isCreatingOrder = true;
        // 显示加载状态
        $('#payMethodSelectArea').hide();
        $('#qrcodeArea').hide();
        $('#balanceLoading').show();

        const postData = {
            post_id: this.postId,
            amount: this.amount,
            cid: this.cid
        };

        // 如果选择了发送邮箱，添加邮箱字段
        if ($('#sendEmailYes').is(':checked') && this.userEmail) {
            postData.email = this.userEmail;
            postData.send_email = 1;
        }

        $.ajax({
            url: this.api.balancePay,
            type: 'POST',
            data: postData,
            dataType: 'json',
            success: (res) => {
                this.isCreatingOrder = false;
                console.log('余额支付响应:', res);

                if (res.code === 1) {
                    // 支付成功
                    this.showToast('🎉 余额支付成功！', true);
                    // 如果有内容直接渲染
                    if (res.data && res.data.content) {
                        this.renderContent(res.data.content);
                        this.hidePaymentModal();
                        $('#payBtn').prop('disabled', true).text('✅内容已解锁');
                        $('#purchaseBadge').text('✅已购买').removeClass('badge-warning').addClass('badge-success');
                    } else {
                        // 重新检查购买状态
                        this.checkPurchaseStatus();
                        this.hidePaymentModal();
                    }
                } else {
                    // ❌ 支付失败（例如余额不足）
                    // 恢复界面
                    $('#balanceLoading').hide();
                    $('#payMethodSelectArea').show();

                    // 关键修改：直接使用 alert 弹出后台返回的错误信息
                    if (res.msg) {
                        alert(res.msg); 
                    } else {
                        alert('余额支付失败，请重试');
                    }

                    // 如果是余额不足，刷新余额显示
                    if (res.msg && res.msg.indexOf('余额不足') !== -1) {
                        this.refreshBalance();
                    }
                }
            },
            error: (err) => {
                this.isCreatingOrder = false;
                console.error('余额支付错误:', err);
                
                // 恢复界面
                $('#balanceLoading').hide();
                $('#payMethodSelectArea').show();
                
                alert('网络错误，请重试');
            }
        });
    },

    // ✅ 刷新余额
    refreshBalance: function() {
        $.ajax({
            url: '/user/info/getBalance',
            type: 'GET',
            dataType: 'json',
            success: (res) => {
                if (res.code === 1 && res.data) {
                    $('#userBalance').text('余额：' + res.data.balance + '元');
                }
            }
        });
    },
    
    // ✅ 提交补单
    submitBd: function() {
        // 防止重复提交
        if (this.isSubmittingBd) {
            this.showToast('正在提交补单，请稍候...', false);
            return;
        }

        if (!this.currentOrderNo) {
            this.showToast('无效订单号，请重新下单', false);
            return;
        }

        this.isSubmittingBd = true;
        const $btn = $('#submitBdBtn');
        const originalText = $btn.text();
        $btn.text('提交中...').prop('disabled', true);

        $.ajax({
            url: this.api.submitBd,
            type: 'POST',
            data: {
                order_no: this.currentOrderNo
            },
            dataType: 'json',
            success: (res) => {
                this.isSubmittingBd = false;
                $btn.text(originalText).prop('disabled', false);
                console.log('补单响应:', res);

                // 弹出后端返回的msg
                if (res.msg) {
                    alert(res.msg);
                } else {
                    alert('补单请求已提交，请稍后查看');
                }

                // 如果是成功状态，重新检查购买状态
                if (res.status === 'success') {
                    setTimeout(() => {
                        this.checkPurchaseStatus();
                        this.hidePaymentModal();
                    }, 2000);
                }
            },
            error: (err) => {
                this.isSubmittingBd = false;
                $btn.text(originalText).prop('disabled', false);
                console.error('补单请求失败:', err);
                alert('补单请求失败，请稍后重试或联系管理员');
            }
        });
    },
    
    showPaymentModal: function() {
        this.showPayMethodSelect();
        $('#payModal').addClass('active');
        // 重置加载状态
        $('#balanceLoading').hide();
        this.disableScroll();
    },

    showPayMethodSelect: function() {
        $('#payMethodSelectArea').show();
        $('#qrcodeArea').hide();
        $('#balanceLoading').hide();
        $('.method-item').removeClass('selected');
        $('.method-item[data-method="wechat"]').addClass('selected');
        this.selectedPayType = 'wechat';
        this.qrExpired = false;
        // ✅ 默认选中"是"，显示邮箱输入框
        $('#sendEmailYes').prop('checked', true);
        $('#sendEmailNo').prop('checked', false);
        $('#emailInputArea').slideDown(0).show();
        $('#emailWarning').hide();
        $('#userEmail').prop('required', true);
        if (!this.userEmail) {
            $('#userEmail').val('');
        }
    },

    showQRCodeArea: function() {
        $('#payMethodSelectArea').hide();
        $('#balanceLoading').hide();
        if (this.paysort == 2) {
            $('#qrcodeArea').hide();
            $('#goLoading').show();
        } else {
            $('#goLoading').hide();
            $('#qrcodeArea').show();
        }
    },
    
    showEmailConfirm: function(onConfirm, onCancel) {
        const $modal = $('#emailConfirmModal');
        $modal.addClass('active');
        $('#emailConfirmOkBtn').off('click').on('click', () => {
            $modal.removeClass('active');
            if (typeof onConfirm === 'function') onConfirm();
        });
        $('#emailConfirmCancelBtn').off('click').on('click', () => {
            $modal.removeClass('active');
            if (typeof onCancel === 'function') onCancel();
        });
    },
    
    isPayPromptSuppressedToday: function() {
        try {
            const saved = localStorage.getItem('payPromptNoShowDate');
            const today = new Date().toLocaleDateString('zh-CN'); // 如 2026/11/30
            return saved === today;
        } catch (e) {
            return false;
        }
    },
    
    suppressPayPromptToday: function() {
        try {
            const today = new Date().toLocaleDateString('zh-CN');
            localStorage.setItem('payPromptNoShowDate', today);
        } catch (e) {
            console.warn('localStorage 不可用，无法记录今日不再提示', e);
        }
    },

    showPayPrompt: function(onConfirm) {
        const $modal = $('#payPromptModal');
        $modal.addClass('active');
        $('#payPromptNoShowToday').prop('checked', false);
    
        $('#payPromptConfirmBtn').off('click').on('click', () => {
            if ($('#payPromptNoShowToday').is(':checked')) {
                this.suppressPayPromptToday();
            }
            $modal.removeClass('active');
            if (typeof onConfirm === 'function') onConfirm();
        });
    
        $('#payPromptCancelBtn').off('click').on('click', () => {
            $modal.removeClass('active');
            this.showToast('已取消支付', false);
        });
    },
    
    hidePaymentModal: function() {
        $('#payModal').removeClass('active');
        this.stopPolling();
        this.stopCountdown();
        this.qrExpired = false;
        $('#balanceLoading').hide();
        this.enableScroll();
    },

    stopCountdown: function() {
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }
    },

    stopPolling: function() {
        if (this.pollTimer) {
            console.log('停止轮询');
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
    },
    // ✅ 禁止滚动
    disableScroll: function() {
        // 保存当前滚动位置
        this.scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        document.body.classList.add('no-scroll');
        document.body.style.top = '-' + this.scrollTop + 'px';
    },
    
    // ✅ 恢复滚动
    enableScroll: function() {
        document.body.classList.remove('no-scroll');
        document.body.style.top = '';
        if (this.scrollTop !== undefined) {
            window.scrollTo(0, this.scrollTop);
        }
    },
    showExpiredView: function() {
        $('#qrcodeImg').html(`
            <div style="text-align:center;padding:20px 20px;color:#e74c3c;">
                <div style="font-size:48px;margin-bottom:15px;">⏰</div>
                <div style="font-size:16px;font-weight:bold;margin-bottom:10px;">二维码已过期</div>
                <div style="font-size:12px;color:#999;">请点击下方按钮刷新</div>
            </div>
        `);
        this.qrExpired = true;
        $('#refreshQrBtn').prop('disabled', false).text('刷新二维码');
        this.stopPolling();
    },
    createOrderAndShowQR: function() {
        if (this.payPrompt && !this._payPromptConfirmed && !this.isPayPromptSuppressedToday()) {
            this.showPayPrompt(() => {
                this._payPromptConfirmed = true;
                this.createOrderAndShowQR();
            });
            return;
        }
        if (this.isCreatingOrder) {
            this.showToast('正在创建订单，请稍候...', false);
            return;
        }
        this.isCreatingOrder = true;
        this.qrExpired = false;
        if (this.paysort == 2) {
            $('#payMethodSelectArea').hide();
            $('#qrcodeArea').hide();
            $('#balanceLoading').hide();
            $('#goLoading').show();
        } else {
            $('#payMethodSelectArea').hide();
            $('#balanceLoading').hide();
            $('#goLoading').hide();
            $('#qrcodeArea').show();
        }
    
        $('#qrcodeImg').html('<div style="text-align:center;padding:60px 0;">创建订单中...</div>');
        $('#refreshQrBtn').prop('disabled', true).text('刷新二维码');
    
        const postData = {
            post_id: this.postId,
            amount: this.amount,
            cid: this.cid,
            pay_type: this.selectedPayType,
            paysort: this.paysort
        };
    
        if ($('#sendEmailYes').is(':checked') && this.userEmail) {
            postData.email = this.userEmail;
            postData.send_email = 1;
        } else {
            postData.send_email = 0;
        }
    
        $.ajax({
            url: this.api.createOrder,
            type: 'POST',
            data: postData,
            dataType: 'json',
            success: (res) => {
                this.isCreatingOrder = false;
                console.log('创建订单响应:', res);
                if (res.code === 1) {
                    if (res.data && res.data.purchased) {
                        this.renderContent(res.data.content);
                        this.hidePaymentModal();
                        return;
                    }
                    if (res.data && res.data.payurl) {
                        $('#payMethodSelectArea').hide();
                        $('#qrcodeArea').hide();
                        $('#balanceLoading').hide();
                        $('#goLoading').show();
                        this.redirect(res.data.payurl);
                        return;
                    }
                    if (res.data && res.data.qr_content) {
                        if (this.paysort == 2) {
                            return;
                        }
                        this.currentOrderNo = res.data.order_no;
                        console.log('订单号已保存:', this.currentOrderNo);
                        this.displayQRCode(res.data.qr_content);
                        this.startCountdown(300);
                        setTimeout(() => {
                            console.log('准备开始轮询,订单号:', this.currentOrderNo);
                            this.startPolling();
                        }, 1000);
                        $('#refreshQrBtn').prop('disabled', false).text('刷新二维码');
                    } else {
                        this.showToast('获取支付信息失败', false);
                        if (this.paysort == 2) {
                            $('#goLoading').hide();
                            $('#payMethodSelectArea').show();
                        } else {
                            $('#qrcodeImg').html('<div style="text-align:center;padding:60px 0;color:#e74c3c;">获取支付信息失败，请重试</div>');
                            $('#refreshQrBtn').prop('disabled', false).text('刷新二维码');
                        }
                    }
                } else {
                    this.showToast(res.msg || '创建订单失败', false);
                    if (this.paysort == 2) {
                        $('#goLoading').hide();
                        $('#payMethodSelectArea').show();
                    } else {
                        $('#qrcodeImg').html('<div style="text-align:center;padding:60px 0;color:#e74c3c;">创建订单失败，请重试</div>');
                        $('#refreshQrBtn').prop('disabled', false).text('刷新二维码');
                    }
                }
            },
            error: (err) => {
                this.isCreatingOrder = false;
                console.error('创建订单错误:', err);
                this.showToast('网络错误，请重试', false);
                if (this.paysort == 2) {
                    $('#goLoading').hide();
                    $('#payMethodSelectArea').show();
                } else {
                    $('#qrcodeImg').html('<div style="text-align:center;padding:60px 0;color:#e74c3c;">网络错误，请重试</div>');
                    $('#refreshQrBtn').prop('disabled', false).text('刷新二维码');
                }
            }
        });
    },

    startPolling: function() {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
        if (!this.currentOrderNo) {
            console.log('❌订单号为空，无法开始轮询');
            this.showToast('订单信息错误，请重新创建订单', false);
            return;
        }
        if (this.qrExpired) {
            console.log('二维码已过期，停止轮询');
            return;
        }
        console.log('✅开始轮询,订单号:', this.currentOrderNo);
        let pollCount = 0;
        const maxPolls = 100;
        this.doPollingRequest();
        this.pollTimer = setInterval(() => {
            pollCount++;
            if (!this.currentOrderNo) {
                console.log('❌订单号丢失，停止轮询');
                clearInterval(this.pollTimer);
                this.pollTimer = null;
                return;
            }
            if (this.qrExpired) {
                console.log('二维码已过期，停止轮询');
                clearInterval(this.pollTimer);
                this.pollTimer = null;
                return;
            }
            if (pollCount >= maxPolls) {
                console.log('轮询次数已达上限，停止轮询');
                clearInterval(this.pollTimer);
                this.pollTimer = null;
                this.showToast('查询超时，请手动刷新页面查看', false);
                return;
            }
            console.log(`轮询第${pollCount}次,订单号:${this.currentOrderNo}`);
            this.doPollingRequest();
        }, 3000);
    },

    doPollingRequest: function() {
        if (!this.currentOrderNo) {
            console.log('❌订单号为空，跳过请求');
            return;
        }
        if (this.qrExpired) {
            console.log('二维码已过期，跳过轮询');
            return;
        }
        console.log('发起请求,订单号:', this.currentOrderNo);
        $.ajax({
            url: this.api.checkOrderStatus,
            type: 'POST',
            data: { order_no: this.currentOrderNo, post_id: this.postId },
            dataType: 'json',
            timeout: 10000,
            success: (res) => {
                console.log('轮询响应:', res);
                if (res.status === 'paid') {
                    console.log('🎉支付成功！');
                    if (this.pollTimer) {
                        clearInterval(this.pollTimer);
                        this.pollTimer = null;
                    }
                    if (this.countdownTimer) {
                        clearInterval(this.countdownTimer);
                        this.countdownTimer = null;
                    }
                    this.showToast('🎉支付成功！正在加载内容...', true);
                    if (res.content) {
                        this.renderContent(res.content);
                        this.hidePaymentModal();
                        $('#payBtn').prop('disabled', true).text('✅内容已解锁');
                        $('#purchaseBadge').text('✅已购买').removeClass('badge-warning').addClass('badge-success');
                    } else {
                        this.checkPurchaseStatus();
                        this.hidePaymentModal();
                    }
                } else if (res.status === 'expired') {
                    console.log('订单已过期');
                    if (this.pollTimer) {
                        clearInterval(this.pollTimer);
                        this.pollTimer = null;
                    }
                    this.showExpiredView();
                } else {
                    console.log('等待支付中...');
                }
            },
            error: (err) => {
                console.error('轮询请求失败:', err);
            }
        });
    },

    displayQRCode: function(qrContent) {
        console.log('生成二维码内容:', qrContent);
        if (!qrContent) {
            $('#qrcodeImg').html('<div style="text-align:center;padding:60px 0;color:#e74c3c;">二维码内容为空</div>');
            return;
        }
        $('#qrcodeAmount').text('¥' + this.amount);
        if (qrContent.startsWith('wxp://')) {
            $('#payMethodName').text('微信');
        } else if (qrContent.startsWith('https://') || qrContent.startsWith('http://')) {
            $('#payMethodName').text('支付宝');
        }
        $('#qrcodeImg').empty();
        try {
            new QRCode(document.getElementById("qrcodeImg"), {
                text: qrContent,
                width: 180,
                height: 180,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
            setTimeout(() => {
                $('#qrcodeImg canvas, #qrcodeImg img').css('cursor', 'pointer').attr('title', '点击复制支付链接');
                $('#qrcodeImg canvas, #qrcodeImg img').click(() => {
                    if (this.qrExpired) {
                        this.showToast('二维码已过期，请刷新后重试', false);
                        return;
                    }
                    this.copyToClipboard(qrContent);
                    this.showToast('支付链接已复制，请在微信中打开', true);
                });
            }, 100);
        } catch (e) {
            console.error('生成二维码失败:', e);
            $('#qrcodeImg').html(`<div style="text-align:center;padding:20px;">生成二维码失败<br><a href="${qrContent}" target="_blank" style="color:#3498db;">点击打开支付链接</a></div>`);
        }
    },

    refreshQR: function() {
        this.stopPolling();
        this.stopCountdown();
        this.showToast('正在刷新二维码...', true);
        this.createOrderAndShowQR();
    },

    startCountdown: function(seconds) {
        this.stopCountdown();
        let remaining = seconds;
        const updateDisplay = () => {
            const mins = Math.floor(remaining / 60);
            const secs = remaining % 60;
            $('#countdown').text(`剩余时间: ${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
            if (remaining <= 0) {
                clearInterval(this.countdownTimer);
                this.showExpiredView();
            }
            remaining--;
        };
        updateDisplay();
        this.countdownTimer = setInterval(updateDisplay, 1000);
    },

    goUrl: function(url) {
        if (!url) {
            console.error('URL为空');
            return;
        }
        window.open(url, '_blank');
    },

    redirect: function(url) {
        if (!url) {
            console.error('URL为空');
            return;
        }
        window.location.href = url;
    },

    copyToClipboard: function(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        this.showToast('已复制到剪贴板', true);
    },

    showToast: function(message, isSuccess = true) {
        const toast = $('#toast');
        if (toast.length === 0) {
            console.log(message);
            return;
        }
        toast.text(message);
        toast.css('background', isSuccess ? '#27ae60' : '#e74c3c');
        toast.addClass('show');
        setTimeout(() => {
            toast.removeClass('show');
        }, 3000);
    }
};

// 全局函数
window.copyToClipboard = function(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    const toast = $('#toast');
    if (toast.length) {
        toast.text('已复制到剪贴板');
        toast.css('background', '#27ae60');
        toast.addClass('show');
        setTimeout(() => {
            toast.removeClass('show');
        }, 2000);
    } else {
        alert('已复制：' + text);
    }
};

// 页面初始化
$(document).ready(function() {
    if (typeof NOVEL_CONFIG !== 'undefined') {
        PurchaseManager.init(NOVEL_CONFIG);
    } else {
        PurchaseManager.init();
    }
});