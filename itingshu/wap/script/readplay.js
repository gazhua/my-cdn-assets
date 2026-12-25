$(document).ready(function () {
    let skippedEnding = false; 
    let audioDuration; 
    let audioNextUrl,titleName,preinfo,nexturl,markid,utime,reload,samenum,sitename,samelist;
    let hasPreloaded = false;
    let audioNextType = false;
    let preloadNextPlay = false;
    let skipIntro = localStorage.getItem('skipIntro')? parseInt(localStorage.getItem('skipIntro')) : 0;
    let skipOutro = localStorage.getItem('skipOutro')? parseInt(localStorage.getItem('skipOutro')) : 0;
    $('#skip-intro').val(skipIntro);
    $('#skip-outro').val(skipOutro);
    $("#jquery_jplayer_1").jPlayer({
        swfPath: "jplayer",
        supplied: "mp3",
        wmode: "window",
        useStateClassSkin: true,
        error: function (event) {
            hideLoadingAnimation();
            console.error('音频加载失败:', event.jPlayer.error.message);
        },
        loadstart: function () {
            showLoadingAnimation();
            $(".jp-seek-bar").removeClass("jp-seek-bar").addClass("jp-seeking-bg");
        },
        loadeddata: function (event) {
            hideLoadingAnimation();
            var player = $(this);
            player.jPlayer("play", skipIntro);
            audioDuration = event.jPlayer.status.duration;
            if (isNaN(audioDuration) || audioDuration <= 0) {
                console.error('音频总时长获取失败或为无效值');
                return;
            }
            $(".jp-seeking-bg").removeClass("jp-seeking-bg").addClass("jp-seek-bar");
            if(!hasPreloaded){
                var totalMilliseconds = parseInt(audioDuration * 1000 / 2);
                var timerId = setTimeout(function () {
                    preloadNextAudio();
                    hasPreloaded = true;
                }, totalMilliseconds);
            }
        },
        timeupdate: function (event) {
            var player = $(this);
            var currentTime = event.jPlayer.status.currentTime;
            if (skipOutro === 0) {
                return;
            }
            if (!skippedEnding && typeof audioDuration === 'number' && audioDuration - currentTime <= skipOutro) {
                player.jPlayer("play", audioDuration - skipOutro);
                player.jPlayer("stop");
                skippedEnding = true;
                if(hasPreloaded){
                    playNextAudio();
                    hasPreloaded = false;
                }else{
                    preloadNextPlay = true;
                    preloadNextAudio();
                }
                if(audioNextType){
                    window.location.href = document.getElementById("listis").href;
                }
                if (audioNextUrl === undefined) {
                    preloadNextPlay = true;
                    preloadNextAudio();
                }else if (audioNextUrl.length === 0) {
                    if(nexturl === undefined){
                        window.location.href = document.getElementById("listis").href;
                    }else{
                        showLinkAlert(nexturl)
                    }
                    
                }
            }
        },
        ended: function (event) {
            if(hasPreloaded){
                playNextAudio();
                hasPreloaded = false;
            }else{
                preloadNextPlay = true;
                preloadNextAudio();
            }
            if(audioNextType){
                    window.location.href = document.getElementById("listis").href;
                }
            if (audioNextUrl === undefined) {
                preloadNextPlay = true;
                preloadNextAudio();
            }else if (audioNextUrl.length === 0) {
                if(nexturl === undefined){
                    window.location.href = document.getElementById("listis").href;
                }else{
                    showLinkAlert(nexturl)
                }
                
            }
        }
    });
    const modal = document.querySelector('.jp-load');
    const modalplay= document.querySelector('.jp-play');
    const modalpause= document.querySelector('.jp-pause');
    const modalload= document.getElementById('myModal');
    const openPopupBtn = document.querySelector('.openPopupBtn');
    const jumpingOver = document.querySelector('.jumpingOver');
    const closePopupBtn = document.getElementById('closePopupBtn');
    const popup = document.getElementById('myPopup');
    const skip = document.getElementById('myPopups');
    const overlay = document.getElementById('overlay');
    const speedText = document.querySelector('.speed-text');
    const skipText = document.querySelector('.skip-text');
    var Btntext = '1';
    var savedSpeed = localStorage.getItem('playbackRate');
    if (savedSpeed) {
        Btntext = savedSpeed;
        var speed = parseFloat(savedSpeed);
        $('#jquery_jplayer_1').jPlayer("option", "playbackRate", speed);
        if (!isNaN(speed)) {
            var lis = speedList.getElementsByTagName('li');
            for (var i = 0; i < lis.length; i++) {
                if (lis[i].getAttribute('data-value') === savedSpeed) {
                    lis[i].classList.add('selected');
                } else {
                    lis[i].classList.remove('selected');
                }
            }
        }
    }
    const resetButton = document.getElementById('rm-skip');
    const skipIntroInput = document.getElementById('skip-intro');
    const skipOutroInput = document.getElementById('skip-outro');
    
    resetButton.addEventListener('click', function () {
        skipIntroInput.value = 0;
        skipOutroInput.value = 0;
    });
    function formatSpeed(speed) {
        switch (speed) {
            case 1:
                return '1.0';
            case 2:
                return '2.0';
            default:
                return speed;
        }
    }
    speedText.textContent = formatSpeed(Number(Btntext));
    var savedTimer = localStorage.getItem('timer');
    if (savedTimer) {
        var minutes = parseInt(savedTimer);
        if (!isNaN(minutes) && minutes > 0) {
            var milliseconds = minutes * 60 * 1000;
            var timerId = setTimeout(function () {
                $('#jquery_jplayer_1').jPlayer("pause");
            }, milliseconds);
            $('#timer-input').val(minutes);
            localStorage.setItem('timerId', timerId); 
        }
    }
    $('#set-timer').on('click', function () {
        var minutes = parseInt($('#timer-input').val());
        if (!isNaN(minutes) && minutes > 0) {
            var milliseconds = minutes * 60 * 1000;
            var oldTimerId = localStorage.getItem('timerId');
            if (oldTimerId) {
                clearTimeout(oldTimerId);
            }
            var timerId = setTimeout(function () {
                $('#jquery_jplayer_1').jPlayer("pause");
            }, milliseconds);
            alert('已设置定时暂停，将在'+ minutes +'分钟后暂停播放。');
            localStorage.setItem('timer', minutes);
            localStorage.setItem('timerId', timerId); 
        } else {
            alert('请输入有效的分钟数。');
        }
    });
    function showLinkAlert(url) {
        const message = `音频加载出错，点击“确定”刷新页面`;
        if (confirm(message)) {
            window.location.href = url;
        }
    }
    function showLoginAlert(url,msg) {
        const message = msg;
        if (confirm(message)) {
            window.location.href = url;
        }
    }
    // 显示加载动画
    function showLoadingAnimation() {
        modal.style.display = 'flex';
        modalplay.style.display = 'none';
        modalpause.style.display = 'none';
    }
    function stop(){
        $('body').css({
            "overflow": "hidden",
            "height": '100%'
          })
          $('html').css({
            "overflow": "hidden",
            "height": '100%'
          })
    }
    function move(){
        $('body').css({
             "overflow": "scroll"
            })
            $('html').css({
             "overflow": "scroll"
            })
      }
    // 隐藏加载动画
    function hideLoadingAnimation() {
        modal.style.display = 'none';
        modalplay.style.display = 'flex';
    }
    // 显示弹出窗口
    function showPopup() {
        popup.style.display = 'block';
        popup.style.animation = 'slide-up 0.3s ease-out';
        overlay.style.display = 'block';
        stop()
    }
    // 显示弹出窗口
    function showPopups() {
        skip.style.display = 'block';
        skip.style.animation = 'slide-up 0.3s ease-out';
        overlay.style.display = 'block';
        stop()
    }
    // 隐藏弹出窗口
    function hidePopup() {
        popup.style.animation = 'slide-down 0.3s ease-out';
        skip.style.animation = 'slide-down 0.3s ease-out';
        setTimeout(() => {
            if(popup.style.display == 'block'){
                popup.style.display = 'none';
            }
            if(skip.style.display == 'block'){
                skip.style.display = 'none';
            }
        }, 300);
        overlay.style.display = 'none';
        move()
    }
    function playNextAudio() {
        showLoadingAnimation();
        var name = $("meta[name='_n']").attr('content');
        document.title = titleName+'在线收听_'+name+'有声小说_爱听书';
        $('#h1').text(titleName+' 在线收听');
        $("#preinfo").attr('href',preinfo);
        $("#nexturl").attr('href',nexturl);
        $("#markadd").attr('href',markid);
        $("#reload").attr('href',reload);
        $("#jquery_jplayer_1").jPlayer("setMedia", {
            mp3: audioNextUrl
        }).jPlayer("play");
    }
    function preloadNextAudio() {
        const metaTag = document.querySelector('meta[name="_p"]');
        const novelid = $("meta[name='_b']").attr('content');
        const chapterid = $("meta[name='_p']").attr('content');
        const salt = $("meta[name='_c']").attr('content');
    
        if (chapterid == 0) {
            audioNextType = true;
            audioNextUrl = '';
            hasPreloaded = false;
            preloadNextPlay = false;
            return;
        }
    
        const requestBody = {
            novelid: novelid,
            chapterid: chapterid,
            type: 2,
            salt: salt
        };
    
        const maxRetry = 3;
        let retryCount = 0;
    
        let encodedData;
        try {
            const jsonData = JSON.stringify(requestBody);
            encodedData = btoa(encodeURIComponent(jsonData));
        } catch (encodeError) {
            hideLoadingAnimation();
            console.error('数据编码失败:', encodeError);
            audioNextUrl = '';
            hasPreloaded = false;
            return;
        }
    
        function request() {
            fetch('/api/key/readplay', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'sign': salt
                },
                body: JSON.stringify({ encodedData: encodedData })
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('网络响应不正常');
                }
                return response.text();
            })
            .then(text => {
                let data;
                try {
                    data = JSON.parse(text);
                } catch (parseError) {
                    throw new Error('响应不是有效的 JSON 格式');
                }
                if (typeof data !== 'object' || data === null) {
                    throw new Error('响应不是有效的 JSON 对象');
                }
                handleData(data);
            })
            .catch(error => {
                retryCount++;
                if (retryCount <= maxRetry) {
                    request();
                } else {
                    hideLoadingAnimation();
                    console.error('获取音频链接失败:', error);
                    audioNextUrl = '';
                    hasPreloaded = false;
                }
            });
        }
    
        function handleData(data) {
            if (data.status == 200) {
                var audioUrl = data.audioUrl;
                if (audioUrl) {
                    audioNextUrl = audioUrl;
                    document.getElementsByTagName('meta')["_c"].setAttribute('content', data.sign);
                    document.querySelector('meta[name="_p"]').content = data.info.nextinfo.id;
                    if (preloadNextPlay) {
                        document.title = data.name + '在线收听_' + name + '有声小说_爱听书';
                        $('#h1').text(data.name + '在线收听');
                        $("#reload").attr('href', data.ourl);
                        $("#markadd").attr('href', data.markadd);
                        $("#preinfo").attr('href', data.info.preinfo.url);
                        $("#nexturl").attr('href', data.info.nextinfo.url);
                        $("#jquery_jplayer_1").jPlayer("setMedia", {
                            mp3: audioUrl
                        }).jPlayer("play");
                        preloadNextPlay = false;
                        if (savedSpeed) {
                            $("#jquery_jplayer_1").jPlayer("option", "playbackRate", speed);
                        }
                    } else {
                        titleName = data.name;
                        reload = data.ourl;
                        markid = data.markadd;
                        preinfo = data.info.preinfo.url;
                        nexturl = data.info.nextinfo.url;
                        const nextAudio = new Audio(audioNextUrl);
                        nextAudio.preload = 'auto';
                        nextAudio.load();
                    }
                } else {
                    hideLoadingAnimation();
                    console.error('未从 JSON 数据中获取到音频链接');
                    audioNextUrl = '';
                    hasPreloaded = false;
                }
            } else if (data.status == 406) {
                hideLoadingAnimation();
                showLoginAlert(data.loginurl, data.msg);
            } else {
                hideLoadingAnimation();
                console.error('获取音频链接失败: 未预期的状态码', data.status);
                audioNextUrl = '';
                hasPreloaded = false;
            }
        }
    
        request();
    }
    
    function getAudioUrl() {
        skippedEnding = false;
        showLoadingAnimation();
    
        const metaTag = document.querySelector('meta[name="_p"]');
        const novelid = $("meta[name='_b']").attr('content');
        const chapterid = $("meta[name='_p']").attr('content');
        const salt = $("meta[name='_c']").attr('content');
    
        const requestBody = {
            novelid: novelid,
            chapterid: chapterid,
            type: 2,
            salt: salt
        };
    
        const maxRetry = 3;
        let retryCount = 0;
    
        let encodedData;
        try {
            const jsonData = JSON.stringify(requestBody);
            encodedData = btoa(encodeURIComponent(jsonData));
        } catch (encodeError) {
            hideLoadingAnimation();
            console.error('数据编码失败:', encodeError);
            showLinkAlert(window.location.href);
            return;
        }
    
        function request() {
            fetch('/api/key/readplay', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'sign': salt
                },
                body: JSON.stringify({ encodedData: encodedData })
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('网络响应不正常');
                }
                return response.text();
            })
            .then(text => {
                let data;
                try {
                    data = JSON.parse(text);
                } catch (parseError) {
                    throw new Error('响应不是有效的 JSON 格式');
                }
                if (typeof data !== 'object' || data === null) {
                    throw new Error('响应不是有效的 JSON 对象');
                }
                handleData(data);
            })
            .catch(error => {
                retryCount++;
                if (retryCount <= maxRetry) {
                    request();
                } else {
                    hideLoadingAnimation();
                    console.error('获取音频链接失败:', error);
                    showLinkAlert(window.location.href);
                }
            });
        }
    
        function handleData(data) {
            if (data.status == 200) {
                var audioUrl = data.audioUrl;
                if (audioUrl) {
                    var name = $("meta[name='_n']").attr('content');
                    document.getElementsByTagName('meta')["_c"].setAttribute('content', data.sign);
                    document.querySelector('meta[name="_p"]').content = data.info.nextinfo.id;
                    document.title = data.name + '在线收听_' + name + '有声小说_爱听书';
                    $('#h1').text(data.name + '在线收听');
                    $("#reload").attr('href', data.ourl);
                    $("#markadd").attr('href', data.markadd);
                    $("#preinfo").attr('href', data.info.preinfo.url);
                    $("#nexturl").attr('href', data.info.nextinfo.url);
                    $("#jquery_jplayer_1").jPlayer("setMedia", {
                        mp3: audioUrl
                    }).jPlayer("play");
    
                    if (savedSpeed) {
                        $("#jquery_jplayer_1").jPlayer("option", "playbackRate", speed);
                    }
                } else {
                    hideLoadingAnimation();
                    console.error('未从 JSON 数据中获取到音频链接');
                    showLinkAlert(window.location.href);
                }
            } else if (data.status == 406) {
                hideLoadingAnimation();
                showLoginAlert(data.loginurl, data.msg);
            } else {
                hideLoadingAnimation();
                console.error('获取音频链接失败: 未预期的状态码', data.status);
                showLinkAlert(window.location.href);
            }
        }
    
        request();
    }
    function showMarkedJumpConfirm(info, onCancel) {
        if (!info || !info.url) {
            onCancel();
            return;
        }
        
        var bookname = info.bookname || '本书';
        var name = info.name || '';
        var oid = info.oid || '';
        var niname = info.niname || '书架';
        var msg = '你的' + niname + '《' + bookname + '》已经收听到 “' + name +'” ，需要同步跳转到该集吗？';
    
        if (window.confirm(msg)) {
            /* 用户确认：跳转，不加载当前页播放器 */
            window.location.href = info.url;
        } else {
            /* 用户取消：现在才加载并渲染播放器 */
            onCancel();
        }
    }
    
    if (window.__markedInfo && window.__markedInfo.url) {
        /* 有跳转提示：先不加载播放器，等用户选择 */
        showMarkedJumpConfirm(window.__markedInfo, getAudioUrl);
    } else {
        /* 无提示：直接加载 */
        getAudioUrl();
    }
    // 倍速设置功能
    $('#speedList li').on('click', function () {
        var speed = parseFloat($(this).data('value'));
        if (!isNaN(speed)) {
            $('#jquery_jplayer_1').jPlayer("option", "playbackRate", speed);
            // 移除所有 li 的 selected 类
            $('#speedList li').removeClass('selected');
            // 给当前点击的 li 添加 selected 类
            $(this).addClass('selected');
            // 保存选择的倍速到 localStorage
            localStorage.setItem('playbackRate', speed);
            console.log('缓存倍速数据2:', speed);
            // openPopupBtn.textC = '<span class="speed-text">'+formatSpeed(speed)+'</span>倍速';
            speedText.textContent = formatSpeed(Number(speed));
            popup.style.animation = 'slide-down 0.3s ease-out';
            setTimeout(() => {
                popup.style.display = 'none';
            }, 300);
            overlay.style.display = 'none';
            }
    });
    // 快退 10 秒功能
    $('#rewind-10').on('click', function () {
        var currentTime = $("#jquery_jplayer_1").data("jPlayer").status.currentTime;
        if (isNaN(currentTime)) {
            alert('无法获取当前播放时间，请稍后重试。');
            return;
        }
        var newTime = Math.max(0, currentTime-10);
        $('#jquery_jplayer_1').jPlayer("play", newTime);
    });

    // 快进 10 秒功能
    $('#forward-10').on('click', function () {
        var players = $("#jquery_jplayer_1").data("jPlayer");
        var currentTime = players.status.currentTime;
        var duration = players.status.duration;
        if (isNaN(currentTime) || isNaN(duration)) {
            alert('无法获取当前播放时间或总时长，请稍后重试。');
            return;
        }
        var newTime = Math.min(duration, currentTime + 10);
        $('#jquery_jplayer_1').jPlayer("play", newTime);
    });
    
    openPopupBtn.addEventListener('click', showPopup);
    speedText.addEventListener('click', function (e) {
        e.stopPropagation(); // 阻止事件冒泡
        showPopup();
    });
    skipText.addEventListener('click', function (e) {
        showSweetAlertWithLink()
    });
    // 点击关闭按钮时隐藏弹出窗口和遮罩层，并添加下滑动画
    closePopupBtn.addEventListener('click', hidePopup);
    
    // 点击页面任意位置关闭弹窗和隐藏遮罩层
    document.addEventListener('click', function (e) {
        if (popup.style.display === 'block') {
            if (!popup.contains(e.target) && e.target!== openPopupBtn) {
                hidePopup();
            }
        }
        if (skip.style.display === 'block') {
            if (!skip.contains(e.target) && e.target!== openPopupBtn) {
                hidePopup();
            }
        }
    });
    function showSweetAlertWithLink() {
         const swalInstance = Swal.fire({
            title: '跳过设置',
            html:
                '<label class="swal2-label">跳过片头(秒)：</label>' +
                '<button class="swal2-control-button" id="decrease1">-</button>' +
                '<input id="swal-input1" class="swal2-input" placeholder="跳过片头(秒)" value="'+skipIntro+'">' +
                '<button class="swal2-control-button" id="increase1">+</button><br />' +
                '<label class="swal2-label">跳过片尾(秒)：</label>' +
                '<button class="swal2-control-button" id="decrease2">-</button>' +
                '<input id="swal-input2" class="swal2-input" placeholder="跳过片尾(秒)" value="'+skipOutro+'">'+
                 '<button class="swal2-control-button" id="increase2">+</button>',
            focusConfirm: false,
            showCancelButton: true,
            showDenyButton: true,
            confirmButtonText: '提交',
            denyButtonText: '重置',
            cancelButtonText: '取消',
            allowOutsideClick: false,
            allowEscapeKey: false,
            preConfirm: () => {
                const input1 = document.getElementById('swal-input1').value;
                const input2 = document.getElementById('swal-input2').value;
                if (!input1 ||!input2) {
                    Swal.showValidationMessage('请输入所有信息');
                }
                return [input1, input2];
            },
            didOpen: () => {
                const denyButton = Swal.getDenyButton();
                denyButton.addEventListener('click', () => {
                    let newSkipIntro = 0;
                    let newSkipOutro = 0;
                    if (!isNaN(newSkipIntro) && newSkipIntro >= 0) {
                        skipIntro = newSkipIntro;
                        localStorage.setItem('skipIntro', skipIntro); 
                    }
                    if (!isNaN(newSkipOutro) && newSkipOutro >= 0) {
                        skipOutro = newSkipOutro;
                        localStorage.setItem('skipOutro', skipOutro); 
                    }
                });
                const decrease1 = document.getElementById('decrease1');
                const increase1 = document.getElementById('increase1');
                const input1 = document.getElementById('swal-input1');
                decrease1.addEventListener('click', () => {
                    let value = parseInt(input1.value);
                    if (!isNaN(value)) {
                        input1.value = value - 1;
                    }
                });
                increase1.addEventListener('click', () => {
                    let value = parseInt(input1.value);
                    if (!isNaN(value)) {
                        input1.value = value + 1;
                    }
                });
                const decrease2 = document.getElementById('decrease2');
                const increase2 = document.getElementById('increase2');
                const input2 = document.getElementById('swal-input2');
                decrease2.addEventListener('click', () => {
                    let value = parseInt(input2.value);
                    if (!isNaN(value)) {
                        input2.value = value - 1;
                    }
                });
                increase2.addEventListener('click', () => {
                    let value = parseInt(input2.value);
                    if (!isNaN(value)) {
                        input2.value = value + 1;
                    }
                });
            }
        });
        swalInstance.then((result) => {
            if (result.isConfirmed) {
                const [input1, input2] = result.value;
                let newSkipIntro = parseInt($('#swal-input1').val());
                let newSkipOutro = parseInt($('#swal-input2').val());
                if (!isNaN(newSkipIntro) && newSkipIntro >= 0) {
                    skipIntro = newSkipIntro;
                    localStorage.setItem('skipIntro', skipIntro); 
                }
                if (!isNaN(newSkipOutro) && newSkipOutro >= 0) {
                    skipOutro = newSkipOutro;
                    localStorage.setItem('skipOutro', skipOutro); 
                }
                Swal.fire(
                    '提交成功',
                    `跳过片头：${input1}秒，跳过片尾：${input2}秒`,
                    'success'
                );
            }
        });
    }
});