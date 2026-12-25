function fonhen_jplayer_player(){
    var name = $("meta[name='_n']").attr('content');
    var title = $("meta[name='_t']").attr('content');
    var html = '<div id="jquery_jplayer_1" class="jp-jplayer"></div><div id="jp_container_1" class="jp-audio"><div class="jp-type-single"><div class="jp-gui jp-interface"><ul class="jp-controls"><li><a href="javascript:;" class="jp-play" tabindex="1">play</a></li><li><a href="javascript:;" class="jp-pause" tabindex="1">pause</a></li><li><a href="javascript:;" class="jp-stop" tabindex="1">stop</a></li><li><a href="javascript:;" class="jp-mute" tabindex="1" title="mute">mute</a></li><li><a href="javascript:;" class="jp-unmute" tabindex="1" title="unmute">unmute</a></li><li><a href="javascript:;" class="jp-volume-max" tabindex="1" title="max volume">max volume</a></li></ul><div class="jp-progress"><div class="jp-seek-bar"><div class="jp-play-bar"></div></div></div><div class="jp-volume-bar"><div class="jp-volume-bar-value"></div></div><div class="jp-time-holder"><div class="jp-current-time"></div><div class="jp-duration"></div><ul class="jp-toggles"><li><a href="javascript:;" class="jp-repeat" tabindex="1" title="repeat">repeat</a></li><li><a href="javascript:;" class="jp-repeat-off" tabindex="1" title="repeat off">repeat off</a></li></ul></div></div><div class="jp-title"><ul><li style="width: 95%;display: -webkit-box;"><span style="color: #eee;margin-left: 20%;margin-right: 20%;display: -webkit-box;-webkit-box-orient: vertical;-webkit-line-clamp: 1;">正在播放：'+name+'_'+title+'</span><a href="javascript:location.reload();" style="color: #eee;">刷新</a></li></ul></div><div class="jp-no-solution"> <span>Update Required</span> To play the media you will need to either update your browser to a recent version or update your <a href="http://get.adobe.com/flashplayer/" target="_blank">Flash plugin</a>. </div></div>';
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
	$("#jquery_jplayer_1").on($.jPlayer.event.error,function(e){
	    alert('抱歉,音频加载失败！')
	});
	
	
}

function ajaxLoadData(){
    var nid = $("meta[name='_b']").attr('content');
    var cid = $("meta[name='_p']").attr('content');
    var sortNme = $("meta[name='_d']").attr('content');
    $('.lred').text('');
    var h = {};
    h['sc'] = $("meta[name='_c']").attr('content');
	$.ajax({
		url : '/api/mapi/play',
		data : {nid:nid,cid:cid,sort:sortNme},
		dataType : 'json',
		type: "POST",
		headers: h,
		success : function(data){
			if(data.status == 200){
				$("#jquery_jplayer_1").jPlayer("setMedia",{mp3:data.url,m4a:data.url}).jPlayer('play');	
			}else{
			 //   alert(data.msg)
			    $("#tiquma .fixed_bg").show();
			    $(".fixed_bg .tiquma p").text(data.msg);
			 //   $('.lred').text(data.msg)
			}
		}
	});
}
function FonHen_NextData(){
    window.location.href = document.getElementById("nexturl").href;
}