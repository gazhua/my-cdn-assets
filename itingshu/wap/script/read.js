var v = window.location.pathname,
f = v.substring(1),
h = f.split("/"),
b = h[1],
g = b.split("_"),
i = g[0],
n = g[2],
m = n.split("."),
x = m[0],
date = m[0];
// jQuery(document).ready(function ($) {
    var image = $("meta[name='_i']").attr('content');
    var html = '<div id="jquery_jplayer_1" class="jp-jplayer"></div><div id="jp_container_1" class="fonhen-player-box"><div id="fonhen-player-title" class="fonhen-player-title"></div><div class="jp-bar-wrap"><!--<img src="'+image+'">--!><div id="jp-progress" class="jp-progress"><div class="jp-seek-bar"><div class="jp-play-bar" id="played" style="background:#FF6666;width:0%;"><span class="jplayer-thumb" style="background:#FF6666;"></span></div></div></div><div class="fonhen-player-time no-select"><span class="jp-current-time" role="timer" aria-label="time">00:00</span><span class="jp-duration" role="timer" aria-label="duration">00:00</span><div class="jp-play"></div><div class="jp-pause"></div></div></div></div>';
    $('#thisbody').html(html);
	$("#jquery_jplayer_1").jPlayer({
        swfPath: "jplayer",
		supplied: "mp3,m4a",
		wmode: "window",
		useStateClassSkin: true
	});
    
	ajaxLoadData();
	$("#jquery_jplayer_1").on($.jPlayer.event.ended,function(e){
		FonHen_NextData();
	});
	$("#jquery_jplayer_1").on($.jPlayer.event.loadeddata,function(e){
	   songDuration = e.jPlayer.status.duration;
	   if(songDuration > 0){
	       $('#thisbody').show();
	       $("#play").hide();
	   }
	});
	$("#jquery_jplayer_1").on($.jPlayer.event.play,function(e){
	    $('#thisbody').show();
		$("#play").hide();
	});
	$("#jquery_jplayer_1").on($.jPlayer.event.error,function(e){
	    $("#play").hide();
	   // $('#thisbody').show();
	   // $("#play").hide();
	    document.getElementsByClassName("lred")[0].style.cssText="padding:50px 5px;";
	    $('.lred').html('抱歉,音频加载失败!请尝试换浏览器或切换播放源！')
	});
// });
$(".pt-feedback-btn").click(function() {
	$(".pt-pop-feedback-shade").toggle(),
	$(".pt-pop-set").hide()
	stop()
});
$(".pt-pop-feedback-close").click(function() {
	$(".pt-pop-feedback-shade").toggle()
	move()
});
$("#pt-feedback-submit").click(function() {
	content = $("#pt-feedback-content"),
	content.val().length && $.ajax('/email/feed/add.html', {
		type: "get",
		dataType: "json",
		data: {
			novelid: $("meta[name='_b']").attr('content'),
			oid: $("meta[name='_p']").attr('content'),
			ip: returnCitySN.cip,
			cname: returnCitySN.cname,
			content: content.val()
		},
		success: function(t) {
			t.code ? (webToast(t.msg, "middle", 2000), t.data.redirect && (window.location.href = t.data.redirect)) : (webToast("提交成功", "middle", 2000), content.val(""), $(".pt-pop-feedback-close").click())
		},
		error: function() {
			alert("提交失败！请登录！")
		}
	})
});
$("#markadd").click(function() {
	$.ajax("/user/public/ajaxmark", {
		type: "get",
		dataType: "json",
		data: {
			novelid: i,
			chapterid: $("meta[name='_p']").attr('content'),
			userid: getCookie('PTCMS_userid'),
		},
		success: function(t) {
			webToast(t.msg, "middle", 2000);
			if (t.status == 200) {
				$("#markadd").html("已收藏")
			}
		}
	})
});
$('.showdir').click(function() {
	$('.sel').removeClass('ptm-hide')
	stop()
});
$('.ptm-alert-shade').click(function() {
	$('.sel').addClass('ptm-hide')
	move()
});

