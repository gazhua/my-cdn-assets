(function() {
    historyAjax()
})();
function historyAjax() {
    $.ajax({
        type: "post",
        url: '/user/history/ajax',
        data: {
            pagesign: pagesign
        },
        dataType: "json",
        success: function(data) {
            if (data.code == 200) {
                var list = data.list;
                if (data.tolnum > 0) {
                    var html = '';
                    html += '<div class="tcctop">';
                    for (var i in list) {
                        var item = list[i];
                        html += '<dd>';
                        html += '<a href="#" onClick="__ajax(' + item.bookid + ')" title="把' + item.bookname + '移除书架" style="border: .5px solid #fd490f;margin-right: 5px;border-radius: 3px;"><s class="i-dot" style="margin: 3px;text-decoration: none;font-size:13px;text-align:center">移除</s></a>';
                        html += '<a href="' + item.bookurl + '">' + item.bookname + '</a>';
                        html += '<span class="zjs"><a href="' + item.notesurl + '" target="_blank" title="' + item.notesname + '" style="color: #f60"></a></span> <span class="jxst"><a href="' + item.notesurl + '" target="_blank" title="' + item.notesname + '">继续收听</a></span>';
                        html += '</dd>'
                    }
                    html += '</div>';
                    html += '<div class="tccbottom"><a href="#" onClick="hclear()" style="color: #259a63">清除全部</a><span id="historynum"></span></div>';
                    $('.tcc').append(html);
                    $("#historynum").html("总 " + data.tolnum + " 本")
                } else {
                    $(".tcc").html("<div class=\"tcctop\"><div style=\"text-align: center\"><span>没有历史记录</span></div></div>");
                    const element = document.querySelector('.tcctop');
                    element.style.minHeight = "30px"
                }
            } else {
                $(".tcc").html("没有了")
            }
        },
    })
}
function __ajax(strVar) {
    $.ajax({
        type: "get",
        url: '/user/history/ajaxdel',
        data: {
            novelid: strVar
        },
        dataType: "json",
        success: function(data) {
            if (data.code == 200) {
                var html = '';
                $('.tcc').html(html);
                historyAjax()
            }
        },
    })
}
function hclear() {
    $.ajax({
        type: "get",
        url: '/user/history/clear',
        data: {},
        dataType: "json",
        success: function(data) {
            if (data.status == 1) {
                var html = '';
                $('.tcc').html(html);
                historyAjax()
            }
        },
    })
}
function reply(novelid, commid, omdid) {
// 	var htmls = novelid + commid;
// 	alert(htmls);
	document.querySelector('#novelids').value = novelid;
	document.querySelector('#superior').value = commid;
	document.querySelector('#comior').value = omdid;
// 	$("#media").show();
	document.getElementById("media").style.display = "block"
    // alert(commid);
}
$(".shuts_tiquma").on('click',
function() {
    // $("#media").hide();
    document.getElementById("media").style.display = "none"
});
$(".ptm-alert-shades").on('click',
function() {
    document.getElementById("media").style.display = "none"
})
function nTabs(thisObj, Num) {
    if (thisObj.className == "active") return;
    var tabObj = thisObj.parentNode.id;
    var tabList = document.getElementById(tabObj).getElementsByTagName("h3");
    for (i = 0; i < tabList.length; i++) {
        if (i == Num) {
            thisObj.className = "active";
            document.getElementById(tabObj + "_Content" + i).style.display = "block"
        } else {
            tabList[i].className = "normal";
            document.getElementById(tabObj + "_Content" + i).style.display = "none"
        }
    }
}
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
    };
    xmlhttp.open("GET", "/api/ajax/comment?id=" + id + "&page=" + limit, true);
    xmlhttp.send()
}
var _hmt = _hmt || []; (function() {
    var hm = document.createElement("script");
    hm.src = "//hm.baidu.com/hm.js?c4a1af37fd9d082d1ee07230b37aa853";
    var s = document.getElementsByTagName("script")[0];
    s.parentNode.insertBefore(hm, s)
})(); (function() {
    var bp = document.createElement('script');
    var curProtocol = window.location.protocol.split(':')[0];
    if (curProtocol === 'https') {
        bp.src = '//zz.bdstatic.com/linksubmit/push.js'
    } else {
        bp.src = 'http://push.zhanzhang.baidu.com/push.js'
    }
    var s = document.getElementsByTagName("script")[0];
    s.parentNode.insertBefore(bp, s)
})(); (function() {
    var el = document.createElement("script");
    el.src = "https://lf1-cdn-tos.bytegoofy.com/goofy/ttzz/push.js?a595b960e39bd5ff528c3fa50142105e6008be35d3aa4b8fc28d959eee7f7b82c112ff4abe50733e0ff1e1071a0fdc024b166ea2a296840a50a5288f35e2ca42";
    el.id = "ttzz";
    var s = document.getElementsByTagName("script")[0];
    s.parentNode.insertBefore(el, s)
})(window)