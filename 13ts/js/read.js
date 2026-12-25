(function() {
    'use strict';

    /* ================================================================
       2. localStorage 存储键名
       ================================================================ */
    var STORAGE_KEY = 'player_settings';
    var VOLUME_KEY = 'player_volume';
    
    /* ================================================================
       3. 播放器核心
       ================================================================ */
    var audio = new Audio();
    var isPlaying = false;
    var isLoaded = false;
    var loadToken = 0;

    /* ================================================================
       预加载音频对象
       ================================================================ */
    var preloadAudio = new Audio();
    var preloadData = null;
    var isPreloading = false;
    
    var currentPlaybackRate = 1.0;
    var timerMinutes = 0;
    var timerInterval = null;
    var skipStartSeconds = 0;
    var skipEndSeconds = 0;

    /* 音量 */
    var currentVolume = 1.0;
    /* 音频节点 */
    var audioNode = 1;
    /* DOM 元素 */
    var playerContent = document.getElementById('playerContent');
    var playBtn = document.getElementById('playBtn');
    var rewindBtn = document.getElementById('rewindBtn');
    var forwardBtn = document.getElementById('forwardBtn');
    var progressBar = document.getElementById('progressBar');
    var progressFill = document.getElementById('progressFill');
    var progressThumb = document.getElementById('progressThumb');
    var currentTimeEl = document.getElementById('currentTime');
    var durationTimeEl = document.getElementById('durationTime');
    var bookNameEl = document.getElementById('bookName');
    var chapterNameEl = document.getElementById('chapterName');
    var coverImg = document.getElementById('coverImg');
    var speedBtn = document.getElementById('speedBtn');
    var speedMenu = document.getElementById('speedMenu');
    var speedLabel = document.getElementById('speedLabel');
    var timerBtn = document.getElementById('timerBtn');
    var timerPopup = document.getElementById('timerPopup');
    var timerCloseBtn = document.getElementById('timerCloseBtn');
    var timerCancelBtn = document.getElementById('timerCancelBtn');
    var timerOptions = document.getElementById('timerOptions');
    var skipBtn = document.getElementById('skipBtn');
    var skipPopup = document.getElementById('skipPopup');
    var skipStartInput = document.getElementById('skipStartInput');
    var skipEndInput = document.getElementById('skipEndInput');
    var skipConfirmBtn = document.getElementById('skipConfirmBtn');
    var skipCancelBtn = document.getElementById('skipCancelBtn');
    var skipClearBtn = document.getElementById('skipClearBtn');
    var collectBtn = document.getElementById('collectBtn');
    var collectText = document.getElementById('collectText');
    var transtype = typeof getCookie_trans === 'function' && getCookie_trans(targetEncodingCookie) && getCookie_trans(targetEncodingCookie) != 2 ? true : false;
    var nodeBtn = document.getElementById('nodeBtn');
    var nodePopup = document.getElementById('nodePopup');
    var nodeOptions = document.getElementById('nodeOptions');
    var nodeCloseBtn = document.getElementById('nodeCloseBtn');
    var controlArea = document.getElementById('controlArea');
    var controlLoading = document.getElementById('controlLoading');
    var controlError = document.getElementById('controlError');
    var playerControls = document.getElementById('playerControls');
    var progressWrapper = document.getElementById('progressWrapper');

    /* 当前播放数据 */
    var currentData = {
        novelid: novelId,
        chapterid: chapterId,
        audioUrl: '',
        preUrl: '',
        nextUrl: '',
        bookName: novelName,
        chapterName: chapterName,
        cover: coverUrl,
        nextSign: '',
        nextChapterId: '',
        nextPreloaded: false
    };
    if (transtype && typeof Traditionalized === 'function') {
        currentData.bookName = Traditionalized(currentData.bookName);
    }
    
    /* ================================================================
       4. 设置存储函数
       ================================================================ */
    function saveSettings() {
        try {
            var settings = {
                speed: currentPlaybackRate,
                timer: timerMinutes,
                skipStart: skipStartSeconds,
                skipEnd: skipEndSeconds,
                volume: currentVolume,
                audioNode: audioNode
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch (e) {}
    }
    
        /* 显示控制区（正常播放态） */
    function showControlArea() {
        if (controlLoading) controlLoading.style.display = 'none';
        if (controlError) controlError.style.display = 'none';
        if (playerControls) playerControls.style.display = 'flex';
        if (progressWrapper) progressWrapper.style.display = 'block';
    }
    
    /* 显示加载状态（隐藏控制按钮和进度条） */
    function showControlLoading() {
        if (controlError) controlError.style.display = 'none';
        if (playerControls) playerControls.style.display = 'none';
        if (progressWrapper) progressWrapper.style.display = 'none';
        if (controlLoading) controlLoading.style.display = 'block';
    }
    
    /* 显示错误状态 */
    function showControlError(html) {
        if (controlLoading) controlLoading.style.display = 'none';
        if (playerControls) playerControls.style.display = 'none';
        if (progressWrapper) progressWrapper.style.display = 'none';
        if (controlError) {
            controlError.innerHTML = html;
            controlError.style.display = 'block';
        }
    }
    function loadSettings() {
        try {
            var data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                var settings = JSON.parse(data);
                currentPlaybackRate = settings.speed || 1.0;
                timerMinutes = settings.timer || 0;
                skipStartSeconds = settings.skipStart || 0;
                skipEndSeconds = settings.skipEnd || 0;
                currentVolume = settings.volume !== undefined ? settings.volume : 1.0;
                audioNode = settings.audioNode !== undefined ? settings.audioNode : 1;
                return true;
            }
        } catch (e) {}
        return false;
    }

    /* ================================================================
       5. 页面跳转函数
       ================================================================ */
    function goToPage(url) {
        if (url && url !== '#') {
            saveSettings();
            window.location.href = url;
        }
    }

    /* ================================================================
       7. 应用持久化设置
       ================================================================ */
    function applyGlobalSettings() {
        audio.playbackRate = currentPlaybackRate;
        speedLabel.textContent = currentPlaybackRate.toFixed(2) + '×';
        speedMenu.querySelectorAll('.speed-item').forEach(function(item) {
            var speed = parseFloat(item.dataset.speed);
            item.classList.toggle('active', Math.abs(speed - currentPlaybackRate) < 0.01);
        });

        /* 应用音量 */
        audio.volume = currentVolume;
        updateVolumeUI();

        if (isLoaded && skipStartSeconds > 0 && audio.currentTime < skipStartSeconds) {
            audio.currentTime = Math.min(skipStartSeconds, audio.duration);
        }

        if (timerMinutes > 0) {
            startTimer(timerMinutes);
            timerOptions.querySelectorAll('button').forEach(function(btn) {
                var mins = parseInt(btn.dataset.minutes, 10);
                btn.classList.toggle('active', mins === timerMinutes);
            });
        }
        /* 同步节点选择状态 */
        if (nodeOptions) {
            nodeOptions.querySelectorAll('button').forEach(function(btn) {
                var node = parseInt(btn.dataset.node, 10);
                btn.classList.toggle('active', node === audioNode);
            });
        }
    }

    /* ================================================================
       8. 定时器
       ================================================================ */
    function startTimer(minutes) {
        if (timerInterval) { clearInterval(timerInterval);
            timerInterval = null; }
        timerMinutes = minutes;
        if (minutes <= 0) return;
        var remainingSeconds = minutes * 60;
        timerInterval = setInterval(function() {
            remainingSeconds--;
            if (remainingSeconds <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                if (isPlaying) {
                    audio.pause();
                    isPlaying = false;
                    playBtn.innerHTML = '<i class="fas fa-play"></i>';
                }
                timerPopup.classList.remove('open');
                alert('⏰ 定时停止已生效');
                timerMinutes = 0;
                saveSettings();
            }
        }, 1000);
    }

    /* ================================================================
       9. 更新上一集/下一集按钮的 href
       ================================================================ */
    function updateNavButtons() {
        var prevBtn = document.getElementById('prev');
        var nextBtn = document.getElementById('next');

        if (prevBtn) {
            if (currentData.preUrl && currentData.preUrl !== '#') {
                prevBtn.href = currentData.preUrl;
                prevBtn.style.opacity = '1';
                prevBtn.style.pointerEvents = 'auto';
                prevBtn.title = '上一集';
            } else {
                prevBtn.href = '#';
                prevBtn.style.opacity = '0.4';
                prevBtn.style.pointerEvents = 'none';
                prevBtn.title = '已是第一集';
            }
        }

        if (nextBtn) {
            if (currentData.nextUrl && currentData.nextUrl !== '#') {
                nextBtn.href = currentData.nextUrl;
                nextBtn.style.opacity = '1';
                nextBtn.style.pointerEvents = 'auto';
                nextBtn.title = '下一集';
            } else {
                nextBtn.href = '#';
                nextBtn.style.opacity = '0.4';
                nextBtn.style.pointerEvents = 'none';
                nextBtn.title = '已是最后一集';
            }
        }
    }
    /* ================================================================
    重置预加载数据（切换节点时调用）
    ================================================================ */
    function resetPreload() {
        /* 停止并清空预加载音频，释放资源 */
        try {
            preloadAudio.pause();
            preloadAudio.removeAttribute('src');
            preloadAudio.load();
        } catch (e) {}
    
        preloadData = null;
        isPreloading = false;
    
        /* 允许下一集在当前进度达到 80% 时重新触发预加载 */
        currentData.nextPreloaded = false;
    }
    /* ================================================================
       10. 加载章节（支持传入 chapterId 和 sign）
       ================================================================ */
    function loadChapter(chapterId, sign) {
        var token = ++loadToken;
        var targetChapterId = chapterId || currentData.chapterid;
        var targetSign = sign || salt;
        currentData.sign = targetSign;
    
        resetPreload();
        currentData.nextPreloaded = false;
    
        /* 不再隐藏整个 playerContent，只重置控制区 */
        playerContent.style.display = 'block';
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
        isPlaying = false;
        isLoaded = false;
    
        showControlLoading();
    
        bookNameEl.textContent = currentData.bookName || '未知书名';
        chapterNameEl.textContent = currentData.chapterName || '未知章节';
        if (currentData.cover) { coverImg.src = currentData.cover; }
    
        var data = {
            novelid: novelId,
            chapterid: targetChapterId,
            salt: targetSign,
            audioNode: audioNode
        };
        var jsonStr = JSON.stringify(data);
        var encodedData = btoa(unescape(encodeURIComponent(jsonStr)));
    
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/key/readplayss', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (token !== loadToken) return;
                if (xhr.status === 200) {
                    try {
                        var response = JSON.parse(xhr.responseText);
                        handleAudioResponse(response);
                    } catch (e) {
                        showControlError('<i class="fas fa-exclamation-circle"></i><p>数据解析失败</p>');
                    }
                } else {
                    showControlError('<i class="fas fa-exclamation-circle"></i><p>请求失败: ' + xhr.status + '</p>');
                }
            }
        };
        xhr.onerror = function() {
            showControlError('<i class="fas fa-exclamation-circle"></i><p>网络异常</p>');
        };
        xhr.send('encodedData=' + encodeURIComponent(encodedData));
    }

    /* ================================================================
       处理音频响应数据
       ================================================================ */
    function handleAudioResponse(response) {
        if (response.status == 406) {
            showControlError(
                '<i class="fas fa-exclamation-circle"></i><p>' + (response.msg || '加载失败') + '</p>' +
                '<p style="margin-top:10px;"><a href="' + response.loginurl + '">' + (response.loginname || '点击详情') + '</a></p>'
            );
            return;
        }
        if (response.status !== 200) {
            showControlError('<i class="fas fa-exclamation-circle"></i><p>' + (response.msg || '加载失败') + '</p>');
            return;
        }
    
        currentData.audioUrl = response.audioUrl || '';
        currentData.preUrl = response.preinfo && response.preinfo.url ? response.preinfo.url : '';
        currentData.nextUrl = response.nextinfo && response.nextinfo.url ? response.nextinfo.url : '';
        currentData.chapterid = response.infoid || currentData.chapterid;
        
        /* 关键：保存章节名称 - 优先使用 response.name 或 response.chapterName */
        if (response.bookName) currentData.bookName = response.bookName;
        if (response.name) {
            currentData.chapterName = response.name;
        } else if (response.chapterName) {
            currentData.chapterName = response.chapterName;
        }
        if (response.cover) currentData.cover = response.cover;
    
        /* 保存签名和下一集ID */
        currentData.nextSign = response.nextinfo && response.nextinfo.sign ? response.nextinfo.sign : '';
        currentData.nextChapterId = response.nextinfo && response.nextinfo.id ? response.nextinfo.id : '';
    
        /* 更新UI */
        bookNameEl.textContent = currentData.bookName;
        chapterNameEl.textContent = currentData.chapterName;
        if (currentData.cover) { coverImg.src = currentData.cover; }
    
        audio.src = currentData.audioUrl;
        audio.load();
    
        updateNavButtons();
    
        audio.oncanplaythrough = function() {
            isLoaded = true;
            showControlArea();          /* 恢复控制按钮和进度条 */
            durationTimeEl.textContent = formatTime(audio.duration);
            applyGlobalSettings();
    
            audio.play().then(function() {
                isPlaying = true;
                playBtn.innerHTML = '<i class="fas fa-pause"></i>';
            }).catch(function() {
                isPlaying = false;
                playBtn.innerHTML = '<i class="fas fa-play"></i>';
            });
        };
    
        audio.onerror = function() {
            showControlError('<i class="fas fa-exclamation-circle"></i><p>音频加载失败</p>');
        };
    
        audio.ontimeupdate = updateProgress;
        audio.onended = function() { handleAudioEnd(); };
    }

    /* ================================================================
       11. 播放控制
       ================================================================ */
    function togglePlay() {
        if (!isLoaded) return;
        if (isPlaying) {
            audio.pause();
            isPlaying = false;
            playBtn.innerHTML = '<i class="fas fa-play"></i>';
        } else {
            audio.play().then(function() {
                isPlaying = true;
                playBtn.innerHTML = '<i class="fas fa-pause"></i>';
            }).catch(function() {});
        }
    }

    function forward(seconds) {
        if (!isLoaded) return;
        audio.currentTime = Math.min(audio.currentTime + seconds, audio.duration);
    }

    function rewind(seconds) {
        if (!isLoaded) return;
        audio.currentTime = Math.max(audio.currentTime - seconds, 0);
    }

    function goToPrev() {
        if (currentData.preUrl) { goToPage(currentData.preUrl); }
    }

    function goToNext() {
        if (currentData.nextUrl) { goToPage(currentData.nextUrl); }
    }
    
    /* ================================================================
       12. 进度更新（支持预加载下一集）
       ================================================================ */
    function updateProgress() {
        if (!isLoaded || audio.duration === 0) return;
        var percent = (audio.currentTime / audio.duration) * 100;
        progressFill.style.width = percent + '%';
        progressThumb.style.left = percent + '%';
        currentTimeEl.textContent = formatTime(audio.currentTime);
        durationTimeEl.textContent = formatTime(audio.duration);
    
        /* 片尾跳过 */
        if (skipEndSeconds > 0 && audio.currentTime >= audio.duration - skipEndSeconds) {
            handleAudioEnd();
            return;
        }
    
        /* ===== 预加载下一集（进度达到80%时） ===== */
        if (currentData.nextSign && currentData.nextChapterId && !currentData.nextPreloaded) {
            if (percent >= 80) {
                currentData.nextPreloaded = true;
                preloadNextChapter(currentData.nextChapterId, currentData.nextSign);
            }
        }
    }
    
    /* ================================================================
       预加载下一集音频
       ================================================================ */
    function preloadNextChapter(chapterId, sign) {
        if (isPreloading) return;
        isPreloading = true;
    
        var data = {
            novelid: novelId,
            chapterid: chapterId,
            salt: sign,
            audioNode: audioNode
        };
        var jsonStr = JSON.stringify(data);
        var encodedData = btoa(unescape(encodeURIComponent(jsonStr)));
    
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/key/readplayss', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                isPreloading = false;
                if (xhr.status === 200) {
                    try {
                        var response = JSON.parse(xhr.responseText);
                        if (response.status === 200 && response.audioUrl) {
                            /* 保存完整的预加载数据，包含章节名称 */
                            preloadData = {
                                audioUrl: response.audioUrl || '',
                                preUrl: response.preinfo && response.preinfo.url ? response.preinfo.url : '',
                                nextUrl: response.nextinfo && response.nextinfo.url ? response.nextinfo.url : '',
                                infoid: response.infoid || '',
                                bookName: response.bookName || currentData.bookName,
                                chapterName: response.name || response.chapterName || '未知章节',
                                cover: response.cover || currentData.cover,
                                nextSign: response.nextinfo && response.nextinfo.sign ? response.nextinfo.sign : '',
                                nextChapterId: response.nextinfo && response.nextinfo.id ? response.nextinfo.id : '',
                                audioNode: audioNode,
                                sign: sign
                            };
                            /* 预加载音频 */
                            preloadAudio.src = response.audioUrl;
                            preloadAudio.preload = 'auto';
                            preloadAudio.load();
                        }
                    } catch (e) {
                        console.warn('⚠️ 预加载下一集失败:', e);
                    }
                }
            }
        };
        xhr.onerror = function() {
            isPreloading = false;
            console.warn('⚠️ 预加载网络异常');
        };
        xhr.send('encodedData=' + encodeURIComponent(encodedData));
    }
    
    /* ================================================================
       播放结束处理（使用预加载的数据）
       ================================================================ */
    function handleAudioEnd() {
        if (preloadData && preloadData.audioNode !== audioNode) {
            resetPreload();
        }
        /* 优先使用预加载的数据 */
        if (preloadData && preloadData.audioUrl) {
            audio.pause();
            audio.currentTime = 0;
            
            /* ===== 完整更新当前数据 ===== */
            currentData.audioUrl = preloadData.audioUrl;
            currentData.preUrl = preloadData.preUrl || '';
            currentData.nextUrl = preloadData.nextUrl || '';
            currentData.chapterid = preloadData.infoid || currentData.chapterid;
            currentData.bookName = preloadData.bookName || currentData.bookName;
            currentData.chapterName = preloadData.chapterName || '未知章节';
            currentData.cover = preloadData.cover || currentData.cover;
            /* 关键：同步当前这一集自己的 sign */
            currentData.sign = preloadData.sign || currentData.sign;
            /* 保存下一集的签名和ID */
            currentData.nextSign = preloadData.nextSign || '';
            currentData.nextChapterId = preloadData.nextChapterId || '';
            currentData.nextPreloaded = false;
            
            /* 重置预加载数据 */
            preloadData = null;
            preloadAudio.src = '';
            
            /* ===== 更新UI（确保章节名称更新） ===== */
            bookNameEl.textContent = currentData.bookName;
            chapterNameEl.textContent = currentData.chapterName;
            if (currentData.cover) { coverImg.src = currentData.cover; }
            
            /* 设置音频源并播放 */
            showControlLoading();
            audio.src = currentData.audioUrl;
            audio.load();
            
            audio.oncanplaythrough = function() {
                isLoaded = true;
                showControlArea();
                durationTimeEl.textContent = formatTime(audio.duration);
                applyGlobalSettings();
                
                audio.play().then(function() {
                    isPlaying = true;
                    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
                }).catch(function() {
                    isPlaying = false;
                    playBtn.innerHTML = '<i class="fas fa-play"></i>';
                });
            };
            
            audio.onerror = function() {
                showControlError('<i class="fas fa-exclamation-circle"></i><p>音频加载失败</p>');
            };
            
            audio.ontimeupdate = updateProgress;
            audio.onended = function() { handleAudioEnd(); };
            updateNavButtons();
            return;
        }
        
        /* 备选：使用 sign + nextChapterId（无预加载时） */
        if (currentData.nextSign && currentData.nextChapterId) {
            console.log('🔄 使用 sign + id 加载下一集（无预加载）');
            currentData.chapterid = currentData.nextChapterId;
            currentData.nextPreloaded = false;
            loadChapter(currentData.nextChapterId, currentData.nextSign);
            return;
        }
    
        /* 备选：使用 nextUrl 跳转页面 */
        if (currentData.nextUrl && currentData.nextUrl !== '#') {
            goToPage(currentData.nextUrl);
            return;
        }
    
        isPlaying = false;
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
        showToast('已播放完最后一集');
    }

    function formatTime(seconds) {
        if (isNaN(seconds) || seconds === Infinity || seconds < 0) return '00:00';
        var m = Math.floor(seconds / 60);
        var s = Math.floor(seconds % 60);
        return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    progressBar.addEventListener('click', function(e) {
        if (!isLoaded) return;
        var rect = progressBar.getBoundingClientRect();
        var x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        audio.currentTime = x * audio.duration;
    });

    /* ================================================================
       13. 倍速控制
       ================================================================ */
    speedBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        speedMenu.classList.toggle('open');
    });

    speedMenu.querySelectorAll('.speed-item').forEach(function(item) {
        item.addEventListener('click', function() {
            var speed = parseFloat(this.dataset.speed);
            currentPlaybackRate = speed;
            audio.playbackRate = speed;
            speedLabel.textContent = speed.toFixed(2) + '×';
            speedMenu.querySelectorAll('.speed-item').forEach(function(s) {
                s.classList.toggle('active', s === item);
            });
            speedMenu.classList.remove('open');
            saveSettings();
        });
    });

    document.addEventListener('click', function(e) {
        if (!speedMenu.contains(e.target) && !speedBtn.contains(e.target)) {
            speedMenu.classList.remove('open');
        }
    });

    /* ================================================================
       14. 定时停止
       ================================================================ */
    timerBtn.addEventListener('click', function() {
        timerPopup.classList.add('open');
    });

    timerOptions.querySelectorAll('button').forEach(function(btn) {
        btn.addEventListener('click', function() {
            timerOptions.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            var minutes = parseInt(this.dataset.minutes, 10);
            startTimer(minutes);
            saveSettings();
            timerPopup.classList.remove('open');
        });
    });

    timerCloseBtn.addEventListener('click', function() {
        timerPopup.classList.remove('open');
    });

    timerCancelBtn.addEventListener('click', function() {
        if (timerInterval) { clearInterval(timerInterval);
            timerInterval = null; }
        timerMinutes = 0;
        timerOptions.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
        timerPopup.classList.remove('open');
        saveSettings();
        alert('⏰ 已取消定时停止');
    });

    timerPopup.addEventListener('click', function(e) {
        if (e.target === timerPopup) {
            timerPopup.classList.remove('open');
        }
    });

    /* ================================================================
       15. 跳过设置
       ================================================================ */
    skipBtn.addEventListener('click', function() {
        skipStartInput.value = skipStartSeconds;
        skipEndInput.value = skipEndSeconds;
        skipPopup.classList.add('open');
    });

    skipConfirmBtn.addEventListener('click', function() {
        skipStartSeconds = parseInt(skipStartInput.value, 10) || 0;
        skipEndSeconds = parseInt(skipEndInput.value, 10) || 0;

        if (skipStartSeconds > 0 && isLoaded) {
            audio.currentTime = Math.min(skipStartSeconds, audio.duration);
        }

        saveSettings();
        skipPopup.classList.remove('open');
        alert('✅ 跳过设置已更新\n片头: ' + skipStartSeconds + '秒\n片尾: ' + skipEndSeconds + '秒');
    });

    skipCancelBtn.addEventListener('click', function() {
        skipPopup.classList.remove('open');
    });

    skipClearBtn.addEventListener('click', function() {
        skipStartInput.value = 0;
        skipEndInput.value = 0;
        skipStartSeconds = 0;
        skipEndSeconds = 0;
        saveSettings();
        skipPopup.classList.remove('open');
        alert('✅ 已清除跳过设置');
    });

    skipPopup.addEventListener('click', function(e) {
        if (e.target === skipPopup) {
            skipPopup.classList.remove('open');
        }
    });

    /* ================================================================
       15.5 音量控制
       ================================================================ */
    var volumeBtn = document.getElementById('volumeBtn');
    var volumePopup = document.getElementById('volumePopup');
    var volumeSlider = document.getElementById('volumeSlider');
    var volumeFill = document.getElementById('volumeFill');
    var volumePercent = document.getElementById('volumePercent');
    var volumeMuteBtn = document.getElementById('volumeMuteBtn');
    var isMuted = false;
    var previousVolume = currentVolume;

    function updateVolumeUI() {
        var percent = Math.round(currentVolume * 100);
        if (volumeFill) volumeFill.style.width = percent + '%';
        if (volumePercent) volumePercent.textContent = percent + '%';
        if (volumeSlider) volumeSlider.value = currentVolume;
        
        /* 更新图标 */
        if (volumeBtn) {
            var icon = volumeBtn.querySelector('i');
            if (icon) {
                if (currentVolume === 0 || isMuted) {
                    icon.className = 'fas fa-volume-mute';
                } else if (currentVolume < 0.5) {
                    icon.className = 'fas fa-volume-down';
                } else {
                    icon.className = 'fas fa-volume-up';
                }
            }
        }
    }

    function setVolume(value) {
        value = Math.max(0, Math.min(1, value));
        currentVolume = value;
        audio.volume = currentVolume;
        if (isMuted && value > 0) {
            isMuted = false;
        }
        updateVolumeUI();
        saveSettings();
    }

    /* 音量按钮点击切换弹出 */
    if (volumeBtn) {
        volumeBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            volumePopup.classList.toggle('open');
        });
    }

    /* 音量滑块 */
    if (volumeSlider) {
        volumeSlider.addEventListener('input', function() {
            var val = parseFloat(this.value);
            setVolume(val);
        });
    }

    /* 静音切换 */
    if (volumeMuteBtn) {
        volumeMuteBtn.addEventListener('click', function() {
            if (isMuted) {
                /* 取消静音，恢复之前的音量 */
                isMuted = false;
                setVolume(previousVolume > 0 ? previousVolume : 0.5);
            } else {
                /* 静音 */
                isMuted = true;
                previousVolume = currentVolume;
                setVolume(0);
            }
        });
    }
    

    /* 点击外部关闭音量弹窗 */
    document.addEventListener('click', function(e) {
        if (volumePopup && volumeBtn && !volumePopup.contains(e.target) && !volumeBtn.contains(e.target)) {
            volumePopup.classList.remove('open');
        }
    });

    /* 键盘快捷键：上下箭头调节音量 */
    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            setVolume(Math.min(1, currentVolume + 0.1));
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setVolume(Math.max(0, currentVolume - 0.1));
        }
    });
    
    /* ================================================================
       节点切换
    ================================================================ */
    if (nodeBtn) {
        nodeBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            if (nodePopup) nodePopup.classList.add('open');
        });
    }
    
    if (nodeOptions) {
        nodeOptions.querySelectorAll('button').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var node = parseInt(this.dataset.node, 10);
                if (node === audioNode) {
                    if (nodePopup) nodePopup.classList.remove('open');
                    return;
                }
                audioNode = node;
                nodeOptions.querySelectorAll('button').forEach(function(b) {
                    b.classList.toggle('active', parseInt(b.dataset.node, 10) === audioNode);
                });
                saveSettings();
                if (nodePopup) nodePopup.classList.remove('open');
    
                resetPreload(); 
    
                if (currentData.chapterid) {
                    loadChapter(currentData.chapterid, currentData.sign || salt);
                }
            });
        });
    }
    if (nodePopup) {
        nodePopup.addEventListener('click', function(e) {
            if (e.target === nodePopup) {
                nodePopup.classList.remove('open');
            }
        });
    }
    
    
    if (nodeCloseBtn) {
        nodeCloseBtn.addEventListener('click', function() {
            nodePopup.classList.remove('open');
        });
    }
    /* ================================================================
       16. 收藏功能（支持登录重定向检测）
       ================================================================ */
    if (collectBtn) {
        collectBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            /* 禁用按钮防止重复点击 */
            this.disabled = true;
            var originalText = collectText.textContent;
            collectText.textContent = '处理中';
            
            var isCollected = this.dataset.collected === '1';
            var action = isCollected ? 'del' : 'add';
            var url = '/user/mark/ajaxadds?novelid=' + novelId + '&chapterid=' + currentData.chapterid + '&type=' + action;
    
            var xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.withCredentials = true;
            
            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    /* 恢复按钮状态 */
                    collectBtn.disabled = false;
                    collectText.textContent = originalText;
                    
                    /* 检测是否被重定向到登录页 */
                    if (xhr.status === 302 || xhr.status === 303 || xhr.status === 301) {
                        var location = xhr.getResponseHeader('Location');
                        if (location && location.indexOf('/user/public/login') !== -1) {
                            if (confirm('您还未登录，是否前往登录？')) {
                                window.location.href = location;
                            }
                            return;
                        }
                    }
                    
                    /* 检测响应内容是否为HTML（重定向到登录页的HTML） */
                    var contentType = xhr.getResponseHeader('Content-Type') || '';
                    if (contentType.indexOf('text/html') !== -1) {
                        var responseText = xhr.responseText;
                        if (responseText && (responseText.indexOf('login') !== -1 || responseText.indexOf('登录') !== -1)) {
                            if (confirm('您还未登录，是否前往登录？')) {
                                window.location.href = '/user/public/login.html';
                            }
                            return;
                        }
                    }
                    
                    if (xhr.status === 200) {
                        try {
                            var response = JSON.parse(xhr.responseText);
                            if (response.code === 1) {
                                var newStatus = !isCollected;
                                collectBtn.dataset.collected = newStatus ? '1' : '0';
                                collectBtn.classList.toggle('collected', newStatus);
                                collectText.textContent = newStatus ? '已收藏' : '收藏';
                                showToast(response.msg || (newStatus ? '✅ 收藏成功' : '✅ 已取消收藏'));
                            } else {
                                /* 检查是否是未登录错误码 */
                                if (response.code === 401 || response.code === 1001 || response.msg === '未登录' || response.msg === '请先登录' || (response.msg && response.msg.indexOf('登录') !== -1)) {
                                    if (confirm('⚠️ ' + (response.msg || '您还未登录，是否前往登录？'))) {
                                        window.location.href = '/user/public/login.html';
                                    }
                                    return;
                                }
                                showToast('❌ ' + (response.msg || '操作失败，请稍后重试'));
                            }
                        } catch (e) {
                            /* 如果解析JSON失败，检查是否为HTML登录页 */
                            var responseText = xhr.responseText;
                            if (responseText && (responseText.indexOf('login') !== -1 || responseText.indexOf('登录') !== -1)) {
                                if (confirm('您还未登录，是否前往登录？')) {
                                    window.location.href = '/user/public/login.html';
                                }
                            } else {
                                showToast('❌ 请求异常，请稍后重试');
                            }
                        }
                    } else if (xhr.status === 401 || xhr.status === 403) {
                        if (confirm('您还未登录或会话已过期，是否前往登录？')) {
                            window.location.href = '/user/public/login.html';
                        }
                    } else {
                        showToast('❌ 网络异常，请检查网络连接');
                    }
                }
            };
            
            xhr.onerror = function() {
                collectBtn.disabled = false;
                collectText.textContent = originalText;
                showToast('❌ 网络异常，请检查网络连接');
            };
            xhr.send();
        });
    }
    
    /* ================================================================
       Toast 提示函数
       ================================================================ */
    function showToast(message) {
        var existingToast = document.querySelector('.custom-toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        var toast = document.createElement('div');
        toast.className = 'custom-toast';
        toast.textContent = message;
        toast.style.cssText = 
            'position:fixed;' +
            'bottom:100px;' +
            'left:50%;' +
            'transform:translateX(-50%);' +
            'background:rgba(30,42,58,0.88);' +
            'color:#f0eee9;' +
            'padding:0.6rem 1.8rem;' +
            'border-radius:30px;' +
            'font-size:0.9rem;' +
            'font-weight:500;' +
            'z-index:99999;' +
            'box-shadow:0 4px 20px rgba(0,0,0,0.15);' +
            'pointer-events:none;' +
            'animation:fadeInUp 0.3s ease;' +
            'max-width:90%;' +
            'text-align:center;';
        
        /* 如果是长文本，允许换行 */
        if (message.length > 20) {
            toast.style.whiteSpace = 'normal';
            toast.style.padding = '0.6rem 1.2rem';
            toast.style.fontSize = '0.82rem';
            toast.style.maxWidth = '85%';
            toast.style.lineHeight = '1.5';
        } else {
            toast.style.whiteSpace = 'nowrap';
        }
        
        /* 添加动画样式（如果还没有） */
        if (!document.querySelector('#toastStyle')) {
            var style = document.createElement('style');
            style.id = 'toastStyle';
            style.textContent = 
                '@keyframes fadeInUp {' +
                '  from { opacity:0; transform:translateX(-50%) translateY(20px); }' +
                '  to { opacity:1; transform:translateX(-50%) translateY(0); }' +
                '}' +
                '@keyframes fadeOutDown {' +
                '  from { opacity:1; transform:translateX(-50%) translateY(0); }' +
                '  to { opacity:0; transform:translateX(-50%) translateY(20px); }' +
                '}';
            document.head.appendChild(style);
        }
        
        document.body.appendChild(toast);
        
        /* 2.5秒后自动消失 */
        setTimeout(function() {
            toast.style.animation = 'fadeOutDown 0.3s ease';
            setTimeout(function() {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 2500);
    }

    /* ================================================================
       17. 底部导航按钮事件（阻止空链接跳转）
       ================================================================ */
    var navBtns = document.querySelectorAll('.player-nav .nav-btn');
    navBtns.forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            var href = this.getAttribute('href');
            if (href === '#' || !href) {
                e.preventDefault();
                return;
            }
            if (href && href !== '#') {
                saveSettings();
            }
        });
    });

    /* ================================================================
       18. 右侧推荐列表
       ================================================================ */
    var recommendList = document.getElementById('recommendList');

    function fetchRecommend() {
        if (!recommendList) return;
        recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:0.85rem;">加载中...</div>';

        var url = '/novelsearch/list/rank?type=votenum&category=' + categoryId + '&num=11';
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    try {
                        var response = JSON.parse(xhr.responseText);
                        renderRecommend(response);
                    } catch (e) {
                        recommendList.innerHTML =
                        '<div style="text-align:center;padding:1rem;color:#999;font-size:0.85rem;">加载失败</div>';
                    }
                } else {
                    recommendList.innerHTML =
                    '<div style="text-align:center;padding:1rem;color:#999;font-size:0.85rem;">加载失败</div>';
                }
            }
        };
        xhr.onerror = function() {
            recommendList.innerHTML = '<div style="text-align:center;padding:1rem;color:#999;font-size:0.85rem;">网络异常</div>';
        };
        xhr.send();
    }

    function renderRecommend(response) {
        if (!recommendList) return;
        var items = response && response.data ? response.data : [];
        if (items.length === 0) {
            recommendList.innerHTML =
                '<div style="text-align:center;padding:1rem;color:#999;font-size:0.85rem;">暂无推荐</div>';
            return;
        }

        var html = '';
        items.forEach(function(item, index) {
            var rank = index + 1;
            var rankClass = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
            var novelName = item.novelname || item.name || '未知书名';
            var novelId = item.novelid || item.id || '';
            var infoUrl = item.urlinfo || '/info/' + novelId + '.html';
            var cover = item.image || item.cover || '';
            var visitNum = item.allvisit || 0;
            var numText = visitNum > 10000 ? (visitNum / 10000).toFixed(1) + '万' : visitNum;

            html += '<div class="recommend-item" onclick="location.href=\'' + infoUrl + '\'">';
            html += '<span class="rec-rank ' + rankClass + '">' + rank + '</span>';
            html += '<div class="rec-cover">' +
                (cover ? '<img src="' + cover + '" alt="' + novelName + '">' : '<i class="fas fa-book" style="display:flex;align-items:center;justify-content:center;height:100%;color:#bbb;font-size:1rem;"></i>') +
                '</div>';
            html += '<span class="rec-name"><a href="' + infoUrl + '">' + novelName + '</a></span>';
            html += '<span class="rec-hot">' + numText + '</span>';
            html += '</div>';
        });

        recommendList.innerHTML = html;
    }

    /* ================================================================
       19. 事件绑定
       ================================================================ */
    playBtn.addEventListener('click', togglePlay);
    prevBtn.addEventListener('click', goToPrev);
    nextBtn.addEventListener('click', goToNext);
    rewindBtn.addEventListener('click', function() { rewind(10); });
    forwardBtn.addEventListener('click', function() { forward(10); });

    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === ' ' || e.key === 'Space') { e.preventDefault();
            togglePlay(); }
        if (e.key === 'ArrowRight') { e.preventDefault();
            forward(10); }
        if (e.key === 'ArrowLeft') { e.preventDefault();
            rewind(10); }
    });
    
    /* ================================================================
       20. 初始化
       ================================================================ */
    loadSettings();

    /* 启动播放器（正常加载 + 渲染） */
    function startPlayer() {
        if (novelId && chapterId && novelId !== 'null' && chapterId !== 'null') {
            loadChapter();
            fetchRecommend();
        } else {
            playerContent.style.display = 'block';
            showControlError('<i class="fas fa-exclamation-circle"></i><p>缺少必要参数</p>');
        }
    }
    
    /* ================================================================
       21. 收藏跳转提示（有则先弹窗，取消后才加载播放器）
       ================================================================ */
    function showMarkedJumpConfirm(info, onCancel) {
        if (!info || !info.url) {
            onCancel();
            return;
        }
        
        var bookname = info.bookname || '本书';
        var name = info.name || '';
        var msg = '同步《' + bookname + '》收听进度到 “' + name +'”，需要跳转吗？';
    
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
        showMarkedJumpConfirm(window.__markedInfo, startPlayer);
    } else {
        /* 无提示：直接加载 */
        startPlayer();
    }

})();