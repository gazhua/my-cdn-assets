$.ajax({
    type: "get",
    url: '/api/ajax/comment',
    data: {
        id: __API_id,
        page: __API_PAGE
    },
    beforeSend:function(XMLHttpRequest){$("#loading").html("<img src='/public/script.xinexin.cn/cdn/wap/image/loading.gif' />")},
    dataType: "json",
    success: function(data) {
        if(data.status  == 200){
        for (var a = 0; a < data.length; a++) {
            var item = data[a];
            $('#text').append('<li class="clearfix" id="com' + item.id + '"><div class="avatar" style="width:70px;padding-top: 1px;"><a rel="nofollow" href="#"><img src="' + item.image + '" alt="头像"></a><figcaption style="width:70px;font-size: 10px;color: #ccc;padding-top: 4px;text-align: center;">' + item.time + '</figcaption></div><div class="item" style="margin-left: 80px;"><span class="username">' + item.names + '</span><span class="plfool">' + item.uid + '楼</span><span class="usercom" id="postid' + item.id + '">' + item.content + '</span><span class="time" style="float: right;">' + item.os + ' ' + item.agent + '</span></li>');
            $("#loading").remove()
        }
        }else{
            $('#text').append('没有了');
            $("#loading").remove()
        }
    },
});