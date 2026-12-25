var i = 0;
$(window).scroll(function() {
    var t = $(this).scrollTop();
    var h = $(this).height();
    var h1 = $('#loadmore').offset().top;
    if (h1 - t < h) {
        if (i == 0) {
            i = 1;
            $('#loadmore').click()
        }
    }
});
$.ajax({
    type: "get",
    url: '/api/ajax/solist',
    data: {
        word: encodeURI(__API_SORT),
        type: encodeURI(__API_KEY),
        page: __API_PAGE,
        order: __API_ORDER
    },
    dataType: "json",
    beforeSend: function(XMLHttpRequest) {
        $("#loading").html("<img src='/public/script.xinexin.cn/cdn/wap/image/loading.gif' />")
    },
    success: function(json) {
        if (null != json.data && "" != json.data) {
            $("#loading").remove();
            $("#loatext").remove();
            $("#tnum").html(json.cnum)
            for (var a in json.data) {
                var item = json.data[a];
                var isover = item.novel.isover == 2 ? ' style="background-color: rgba(239, 69, 10, 0.52);"' : '';
                 $('#text').append('<li class="book-li"><a href="' + item.novel.url + '" title="' + item.novel.name + '有声小说" style="position: relative;float: left;"><img class="book-cover lazy" src="' + item.novel.cover + '" alt="' + item.novel.name + '有声小说"><span class="score"' + isover +'>' + item.novel.isovername + '</span><div class="imgOverlay"><div class="playCountIcon sprite sprite-plays"></div><div class="playCountText">' + item.data.allvisit + '</div></div></a><div class="book-cell"><h4 class="book-title" style="width: 95%;"><span style="float: right;color: #6ba8d8;font-size: .24rem;font-weight: 400;">' + item.novel.lasttime + '</span><a href="' + item.novel.url + '" title="' + item.novel.name + '有声小说">' + item.novel.name + '</a></h4><p class="book-desc" style="height: .8rem;">' + item.novel.intro + '</p><div class="book-meta" style="padding: 0 0;"><i class="iconfont icon-all"></i>' + item.novel.lastname + '</div><div class="book-meta"><i class="iconfont icon-zhubo"></i>' + item.boyin.name + '</div></div></li>');
                if (a > 8) {
                    $("#loadmore").html("<img src='/public/script.xinexin.cn/cdn/wap/image/56.gif' />")
                } else {
                    $("#loadmore").html("没有了")
                }
            }
        } else {
            $("#loadmore").remove();
            $("#text").remove();
            $("#loading").remove();
            $('#loatext').html("暂无书籍")
        }
        i = 0
    },
});
$('#loadmore').click(function() {
    __API_PAGE++;
    $.ajax({
        type: "get",
        url: '/api/ajax/solist',
        data: {
            word: encodeURI(__API_SORT),
            type: encodeURI(__API_KEY),
            page: __API_PAGE,
            order: __API_ORDER
        },
        dataType: "json",
        beforeSend: function(XMLHttpRequest) {
            $("#loading").html("<img src='/public/script.xinexin.cn/cdn/wap/image/56.gif' />")
        },
        success: function(json) {
            if (null != json.data && "" != json.data) {
                $("#loading").remove();
                for (var a in json.data) {
                    var item = json.data[a];
                    var isover = item.novel.isover == 2 ? ' style="background-color: rgba(239, 69, 10, 0.52);"' : '';
                 $('#text').append('<li class="book-li"><a href="' + item.novel.url + '" title="' + item.novel.name + '有声小说" style="position: relative;float: left;"><img class="book-cover lazy" src="' + item.novel.cover + '" alt="' + item.novel.name + '有声小说"><span class="score"' + isover +'>' + item.novel.isovername + '</span><div class="imgOverlay"><div class="playCountIcon sprite sprite-plays"></div><div class="playCountText">' + item.data.allvisit + '</div></div></a><div class="book-cell"><h4 class="book-title" style="width: 95%;"><span style="float: right;color: #6ba8d8;font-size: .24rem;font-weight: 400;">' + item.novel.lasttime + '</span><a href="' + item.novel.url + '" title="' + item.novel.name + '有声小说">' + item.novel.name + '</a></h4><p class="book-desc" style="height: .8rem;">' + item.novel.intro + '</p><div class="book-meta" style="padding: 0 0;"><i class="iconfont icon-all"></i>' + item.novel.lastname + '</div><div class="book-meta"><i class="iconfont icon-zhubo"></i>' + item.boyin.name + '</div></div></li>');
                }
                $("#loadmore").html("<img src='/public/script.xinexin.cn/cdn/wap/image/56.gif' />")
            } else {
                $("#loadmore").html("没有了")
            }
            i = 0
        },
    })
});