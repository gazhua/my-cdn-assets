window.οnlοad = historyAjax();

// window.οnlοad = 
//# sourceMappingURL=js.cookie.min.js.map
// 播放记录
$('.search').on('click', function () {
    $(this).addClass('open').siblings().removeClass('open')
    $('.shade-box').show()
    $('.tcc').show()
    stop()
})
$('.closetc-btn,.shade-box').on('click', function (e) {
e.stopPropagation()
$('.filter.open').removeClass('open')
$('.shade-box').hide()
$('.tcc').hide()
move()
})
$(".read-more").click(function() {
        $(this).find("span").text() == "查看更多" ? $(this).find("span").text("点击收起") : $(this).find("span").text("查看更多");
        $(".book-des").toggleClass("ellipsis");
    });
    $("#appsior").click(function() {
        $("foot").toggle();
    })

//图片延迟加载
  jQuery(document).ready(function ($) {
     $("img.lazy").lazyload({
         effect : "fadeIn"
     });

  });

function loadpl(id, limit) {
	var xmlhttp;
	if (window.XMLHttpRequest) {
		xmlhttp = new XMLHttpRequest()
	} else {
		xmlhttp = new ActiveXObject("Microsoft.XMLHTTP")
	}
	xmlhttp.onreadystatechange = function() {
		if (xmlhttp.readyState == 4 && xmlhttp.status == 200) {
			document.getElementById("morepl" + limit).innerHTML = xmlhttp.responseText
		}
	}
	xmlhttp.open("GET", "/api/ajax/comment?id=" + id + "&page=" + limit, true);
	xmlhttp.send()
}

/*返回顶部*/
$(document).ready(function(){
	$('#roll_top').hide();
	$(window).scroll(function () {
		if ($(window).scrollTop() > 300) {
			$('#roll_top').fadeIn(400);//当滑动栏向下滑动时，按钮渐现的时间
		} else {
			$('#roll_top').fadeOut(0);//当页面回到顶部第一屏时，按钮渐隐的时间
		}
	});
	$('#roll_top').click(function () {
		$('html,body').animate({
			scrollTop : '0px'
		}, 300);//返回顶部所用的时间 返回顶部也可调用goto()函数
	});
});
$("#roll_app").on('click',function (){
    window.open("/app/index.html");
})
function goto(selector){
	$.scrollTo(selector , 1000);	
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
//验证客户端类型
function checkClientIP(){  
    var sUserAgent  =  navigator .userAgent.toLowerCase(); 
    var isIpad  =  sUserAgent .match(/ipad/i) == "ipad";    
    var isIphoneOs  =  sUserAgent .match(/iphone os/i) == "iphone os";   
    var isAndroid  =  sUserAgent .match(/android/i) == "android";   
    //var bIsSafari  =  sUserAgent .match(/safari/i) == "safari";   
	if(isIpad || isIphoneOs || isAndroid){
		return 1;	//Ipad 或者 Iphone
	}else{
		return 0;	//PC客户端
	}
}

//选项卡效果	
function nTabs(thisObj,Num){
if(thisObj.className == "active")return;
var tabObj = thisObj.parentNode.id;
var tabList = document.getElementById(tabObj).getElementsByTagName("h3");
// var tabList = document.getElementsByClassName("mark-tab").getElementsByTagName("h3");
for(i=0; i <tabList.length; i++)
{
  if (i == Num)
  {
   thisObj.className = "active"; 
      document.getElementById(tabObj+"_Content"+i).style.display = "block";
      document.getElementById(tabObj+"_bottom"+i).style.display = "block";
      document.getElementById(tabObj+"_top"+i).style.display = "block";
  }else{
   tabList[i].className = "normal"; 
   document.getElementById(tabObj+"_Content"+i).style.display = "none";
   document.getElementById(tabObj+"_bottom"+i).style.display = "none";
   document.getElementById(tabObj+"_top"+i).style.display = "none";
  }
} 
}
//选项卡效果	
function topnTabs(thisObj,Num){
    if(thisObj.className == "active")return;
    var tabObj = thisObj.parentNode.id;
    var tabList = document.getElementById(tabObj).getElementsByTagName("h3");
    for(i=0; i <tabList.length; i++)
    {
        if (i == Num)
        {
            thisObj.className = "active"; 
            document.getElementById(tabObj+"_Content"+i).style.display = "block";
        }else{
            tabList[i].className = "normal"; 
            document.getElementById(tabObj+"_Content"+i).style.display = "none";
        }
    } 
}
//下载
$(".soft-tiquma a").on('click', function () {
    var wpurltqm = $(this).attr('ref');
    var urltqm = '';
    var wpurl = '';
    var wptqm = '';
    if (wpurltqm.indexOf("@") != -1) {
        urltqm = wpurltqm.split('@');
        wpurl = urltqm[0];
        wptqm = urltqm[1];
        wpurl = "<a href=\"" + wpurl + "\" class=\"wangpan_download\" rel=\"nofollow\" target=\"_blank\">下载</a>";

        $("#tiquma .fixed_bg").show();
        $("html").addClass("w_h_100");
        $(".fixed_bg .tiquma p").text(wptqm);
        $(".wangpan_download").html(wpurl);
    } else {
        window.open(wpurltqm);
    };

})
$(".shut_tiquma").on('click',function (){
    $("#tiquma .fixed_bg").hide();
    $("html").removeClass("w_h_100");
})
function nGabTkx(){
    var gecim = new Date().getTime();
    var randoms = {
	    ads_codes: ['<script src="/public/tingshu/footers.js?'+gecim+'"><'+'/script>','<script src="/public/tingshu/footer.js?'+gecim+'"><'+'/script>'],
	    ads_weight: [10,10],

	    get_random: function(weight) {
		    var s = eval(weight.join('+'));
		    var r = Math.floor(Math.random() * s);
		    var w = 0;
		    var n = weight.length - 1;
		    for(var k in weight){w+=weight[k];if(w>=r){n=k;break;}};
		    return n;
	    },
	    init: function() {

		    var rand = randoms.get_random(randoms.ads_weight);
		    document.write(randoms.ads_codes[rand]);

	    }
    }
    randoms.init();
}
$(function () {
    $('input[name=image][value=5]').attr('checked', 'checked');
});
function historyAjax(){
    $.ajax({
        type: "post",
        url: '/user/history/ajax',
        data: {pagesign:pagesign},
        dataType: "json",
        success: function(data) {
            $('#tcc').html('');
            var html = '';
            html += '<dl class="tcc-dl" id="history">';
            if (data.code == 200) {
                var list = data.list;
                if(data.tolnum > 0){
                    for (var i in list) {
                        var item = list[i];
                        html += '<dd class="tcc-dd" id="nid' + item.bookid + '">';
                        html += '<div class="jl-book-title">';
                        html += '<h4 class="book-title"><a onClick="__ajax(' + item.bookid + ');" title="把' + item.bookname + '移除书架"><em class="dot" style="font-size: .22rem;color: #ef450a;margin-right: .2rem;border: 1px solid #fd490f;">删除</em></a><a href="' + item.bookurl + '" title="' + item.bookname + '有声小说">' + item.bookname + '</a></h4>';
                        html += '<span class="gray"><a onClick="markdd(' + item.bookid + ',' + item.hasnewid + ',' + item.userid + ');" title="把' + item.bookname + '放入书架" style="padding: 0 0.16rem;border-radius: 0.1rem;color: #d9534f;border: 1px solid #d9534f">收藏</a></span>';
                        html += '</div>';
                        html += '<div style="margin-top: .1rem;">';
                        html += '<div style="width: 70%;overflow: hidden;white-space: nowrap;text-overflow: ellipsis;font-size: .28rem;">';
                        html += '<div class="ell">听至：' + item.notesname + '</div>';
                        html += '</div>';
                        html += '<a href="' + item.notesurl + '" title="继续收听' + item.bookname + ' ' + item.notesname + '" style="padding: 0 0.16rem;border-radius: 0.1rem;color: #259a63;border: 1px solid #259a63;font-size: .28rem;float: right;margin-top: -0.4rem;">继续</a>';
                        html += '</div></dd>';
                    }
                }else{
                    html += '<div style="font-size: .28rem;text-align: center;">暂无记录</div>';
                }
                $('#historynum').html("容量："+data.tolnum+"/20");
            } else {
                html += '<div style="font-size: .28rem;text-align: center;">加载失败</div>';
            }
            html += '</dl>';
            $('#tcc').append(html);
        },
    })
}
function __ajax(novelid){
        $.ajax("/user/history/ajaxdel", {
            type: "get",
            dataType: "json",
            data: {novelid:novelid},
            success: function(t) {
                $("#nid"+novelid).remove();
		        webToast(t.msg,"middle",3000);
		        if(t.num == 0){
		            $("#tcc").html("<dl class=\"tcc-dl\" id=\"history\"><div style=\"font-size: .28rem;text-align: center;\">暂无记录</div></dl>")
		        }else{
		            $('#historynum').html(t.num+"/20");
		        }
            }
        })
   }


// jQuery(document).ready(function ($) {
//     historyAjax();
//     if(getCookie_trans(targetEncodingCookie) && getCookie_trans(targetEncodingCookie) != 2){
//         currentEncoding = 1;
//         targetEncoding = 2;
// 		translatePage();
// 	}
// 	if(GetQueryString("play")){
// 	    GetQuery();
// 	}

//  })