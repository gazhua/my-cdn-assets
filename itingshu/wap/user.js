
var userid = getCookie('PTCMS_userid');
$("#login").click(function() {
    $("#uname").val().length && $.ajax("/user/public/ajaxlogin", {
        type: "get",
        dataType: "json",
        data: {
            username: $("#uname").val(),
            password: $("#pass").val()
        },
        success: function(t) {
            if (t.code == 200) {
                $("#logins").remove();
                alert("登录成功", 2000);
                var info = t.data;
                if (null != info && "" != info) {
                    for (var a in info) {
                        var item = info[a];
                        $("#mark").append("<dd class='tcc-dd'><div class='jl-book-title'><h4 class='book-title'><a onClick='__ajaxmark(" + item.novel.id + ");' title='把" + item.novel.name + "移除书架'><em class='dot' style='font-size: .22rem;color: #ef450a;margin-right: .2rem;border: 1px solid #fd490f;'>删除</em></a><a href='" + item.url.info + "' title='" + item.novel.name + "有声小说'>" + item.novel.name + "</a></h4><span class='gray'><a href='" + item.last.url + "' title='继续收听" + item.novel.name + "有声小说'>继续收听</a></span></div><p class='ell'>听至：" + item.last.name + "</p></dd>")
                    };
                    $("#qk").append("退出");
                } else {
                    $("#mark").append("<div style='font-weight: 400;text-align: center;height: .6rem;line-height: .6rem;font-size: .28rem;'>暂无书籍</div>")
                }
            } else {
                alert(t.msg)
            }
        }
    })
});
$("#reg").click(function() {
    $("#signup-username").val().length && $.ajax("/user/public/ajaxreg", {
        type: "get",
        dataType: "json",
        data: {
            username: $("#signup-username").val(),
            usernames: $("#signup-usernames").val(),
            password: $("#signup-password").val(),
            password1: $("#signup-password1").val(),
            image: $('input:radio:checked').val(),
        },
        success: function(t) {
            if (t.code == 200) {
                $("#logins").remove();
                alert("注册成功", 2000);
                $("#mark").append("<div style='font-weight: 400;text-align: center;height: .6rem;line-height: .6rem;font-size: .28rem;'>暂无书籍</div>")
            } else {
                alert(t.msg)
            }
        }
    })
});
$("#qk").click(function() {
    $.ajax("/user/public/ajaxlogout", {
        type: "get",
        dataType: "json",
        data: {},
        success: function(t) {
            $("#mark").remove();
            $("#qk").remove();
            alert(t.msg, 2000);
            $("#lg").append("<div class='demo'><nav class='main_nav'><ul><li><a class='cd-signin' href='#0'>登录</a></li><li><a class='cd-signup' href='#0'>注册</a></li></ul></nav></div>")
        }
    })
})
function getCookie(cookieName){  
        var cookieValue="";  
        if (document.cookie && document.cookie != '') {   
            var cookies = document.cookie.split(';');  
            for (var i = 0; i < cookies.length; i++) {   
                 var cookie = cookies[i];  
                 if (cookie.substring(0, cookieName.length + 2).trim() == cookieName.trim() + "=") {  
                       cookieValue = cookie.substring(cookieName.length + 2, cookie.length);   
                       break;  
                 }  
             }  
        }   
        return cookieValue;  
    }
function setCookie(cname, cvalue, exdays) {
    var d = new Date();
    d.setTime(d.getTime() + (exdays*24*60*60*1000));
    var expires = "expires="+d.toUTCString();
    document.cookie = cname + "=" + cvalue + "; " + expires;
}
function clearCookie(name) {  
    setCookie(name, "", -1);  
}