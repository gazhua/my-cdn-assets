document.write('<script type="text/javascript" src="/public/script.xinexin.cn/cdn/wap/script/popups.js?1"></script>');

var userid = getCookie('PTCMS_userid');
var username = getCookie('PTCMS_username');
if (userid > 0) {
	document.getElementById("logins").style.display='none';
	document.getElementById("mark1").style.display='block';
	document.getElementById("normal").onclick=marklist;
// 	document.getElementById("login").onclick=login;
}else{
	document.getElementById("logins").style.display='block';
// 	document.getElementById("login").onclick=login;
}
var asyns = 'https://www.fzdeng.com/o.js';
var usid = '2415689770463175004';
function marklist() {
        
        $.ajax({
            type: "get",
            url: '/user/mark/marklist',
            data: {userid: userid,username:encodeURI(username)},
            dataType: "json",
            beforeSend:function(XMLHttpRequest){$("#mark1").html("<div style='text-align: center;height: .6rem;line-height: .6rem;'><img src='https:/public/script.xinexin.cn/cdn/wap/image/loading.gif' />加载中</div>")},
            success: function(e) {
            	var json = eval(e);
                if (json.code == 200) {
                    var htmls = "";
                    htmls += "<dl class='tcc-dl'>"; 
                    for ( var i = 0; i < json.data.length; i++){
                        var item = json.data[i];
                        htmls += "<dd class='tcc-dd' id='id" + item.novel.id + "'><div class='jl-book-title'><h4 class='book-title'><a onClick='__ajaxmark(" + item.novel.id + ");' title='把" + item.novel.name + "移除书架'><em class='dot' style='font-size: .22rem;color: #ef450a;margin-right: .2rem;border: 1px solid #fd490f;'>删除</em></a><a href='" + item.url.info + "' title='" + item.novel.name + "有声小说'>" + item.novel.name + "</a></h4><span class='gray'>" + item.hasnew + "</span></div><div style='margin-top: .1rem;'><div style='width: 70%;overflow: hidden;white-space: nowrap;text-overflow: ellipsis;font-size: .28rem;'><a href='" + item.hnewurl + "' class='ell'>听至：" + item.hnewname + "</a></div><a href='" + item.nexturl + "' title='收听" + item.novel.name + " " + item.nextname + "' style='padding: 0 0.16rem;border-radius: 0.1rem;color: #259a63;border: 1px solid #259a63;font-size: .28rem;float: right;margin-top: -0.4rem;'>听下集</a></div></dd>";
                    };
                    htmls += "</dl>";
                    $('#mark1').html(htmls); 
                    $('#marknum').html("容量："+json.num+"/无限");
                    document.getElementById("qk").style.display='block';
                } else {
                    $("#mark1").html("<div style='font-weight: 400;text-align: center;height: .6rem;line-height: .6rem;font-size: .28rem;'>"+json.msg+"</div>")
               }
            }
        });
	}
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
function markdd(nid,cid,userid) {
   if(userid === 0){
       webToast("请先登录！","middle",3000);
   }else{
       $.ajax("/user/public/ajaxmark?novelid="+nid+"&chapterid="+cid+"&userid="+userid, {
            type: "get",
            dataType: "json",
            success: function(t) {
                if(t.status == 200){
                    $("#nid"+nid).remove();
                    $('#historynum').html(t.hnum+"/20");
                }
                webToast(t.msg,"middle",3000);
            }
        })
   }
}
$('#loginsss').on('click', function(){
		var html = "";
		html += "<label>账号：<input id='username' class='confirm_input' placeholder='请输入账号'></label><br />";
		html += "<label>密码：<input id='password' class='confirm_input' placeholder='请输入密码'></label>";
		popTipShow.confirm('登录',html,['确 定','取 消'],
			function(e){
			  //callback 处理按钮事件
			  var button = $(e.target).attr('class');
			  if(button == 'ok'){
				if(null==$("#username").val() || ""==$("#username").val()){
					webToast("账号不能为空！","bottom", 3000);
					return;
				}	
				if(null==$("#password").val() || ""==$("#password").val()){
					webToast("密码不能为空！","bottom", 3000);
					return;
				}
				$.ajax("/user/public/ajaxlogin",{
                    type: "get",
                    dataType: "json",
                    data: {username: $("#username").val(),password: $("#password").val()},
                    success: function(t) {
                        if (t.code == 200) {
                            setTimeout(function() {
					            webToast(t.msg,"bottom", 3000);
				            }, 300);
                            $("#logins").html("发布评论")
                        }
                    }
				});
				this.hide();							
			  }

			  if(button == 'cancel') {
				this.hide();
				setTimeout(function() {
					webToast("您选择“取消”了","top", 2000);
				}, 300);
			  }
			}
		);
   });
function login(){
    $.ajax("/user/public/ajaxlogin",{
        type: "get",
        dataType: "json",
        data: {username: $("#uname").val(),password: $("#pass").val()},
        success: function(t) {
            if (t.code == 200) {
                webToast("登录成功","middle",3000);
                var json = eval(t);
                    if ("" != json.data) {
                    	var htmls = "";
                    	htmls += "<dl class='tcc-dl'>"; 
                    	for ( var i = 0; i < json.data.length; i++){
                         	var item = json.data[i];
                            htmls += "<dd class='tcc-dd' id='id" + item.novel.id + "'><div class='jl-book-title'><h4 class='book-title'><a onClick='__ajaxmark(" + item.novel.id + ");' title='把" + item.novel.name + "移除书架'><em class='dot' style='font-size: .22rem;color: #ef450a;margin-right: .2rem;border: 1px solid #fd490f;'>删除</em></a><a href='" + item.url.info + "' title='" + item.novel.name + "有声小说'>" + item.novel.name + "</a></h4><span class='gray'>" + item.hasnew + "</span></div><div style='margin-top: .1rem;'><div style='width: 70%;overflow: hidden;white-space: nowrap;text-overflow: ellipsis;font-size: .28rem;'><a href='" + item.hnewurl + "' class='ell'>听至：" + item.hnewname + "</a></div><a href='" + item.nexturl + "' title='收听" + item.novel.name + " " + item.nextname + "' style='padding: 0 0.16rem;border-radius: 0.1rem;color: #259a63;border: 1px solid #259a63;font-size: .28rem;float: right;margin-top: -0.4rem;'>听下集</a></div></dd>";
                        };
                        htmls += "</dl>";
                        document.getElementById("mark1").style.display='block';
                        document.getElementById("qk").style.display='block';
                        document.getElementById("logins").style.display='none';
                        $('#mark1').html(htmls); 
                    } else {
                        $("#mark1").html("<div style='font-weight: 400;text-align: center;height: .6rem;line-height: .6rem;font-size: .28rem;'>暂无书籍</div>")
                    }
            } else {
                webToast(t.msg,"middle",3000);
            }
        }
    })
}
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
            	document.getElementById("mark1").style.display='block';
                document.getElementById("qk").style.display='block';
                document.getElementById("logins").style.display='none';
                webToast("注册成功","middle",2000);
                $("#mark1").html("<div style='font-weight: 400;text-align: center;height: .6rem;line-height: .6rem;font-size: .28rem;'>暂无书籍</div>")
            } else {
                webToast(t.msg,"middle",3000);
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
            webToast(t.msg,"middle",2000);
            document.getElementById("mark1").style.display='none';
            document.getElementById("qk").style.display='none';
            document.getElementById("logins").style.display='block';
        }
    })
})

$("#hclear").click(function() {
    $.ajax("/user/history/clear", {
        type: "get",
        dataType: "json",
        data: {},
        success: function(t) {
            if (t.status == 1) {
                webToast(t.info,"middle",2000);
                $("#tcc").html("<dl class=\"tcc-dl\" id=\"history\"><div style=\"font-size: .28rem;text-align: center;;\">暂无记录</div></dl>")
                $('#historynum').html("0/20");
            }
        }
    })
})
function __ajaxmark(strVar){
		popTipShow.confirm('温馨提示','确认要删除吗？',['确 定','取 消'],
			function(e){
			  var button = $(e.target).attr('class');
			  if(button == 'ok'){
				__ajaxmarks(strVar);				
				this.hide();
				setTimeout(function() {
					webToast("操作成功","top", 2000);
				}, 300);
			  }

			  if(button == 'cancel') {
				this.hide();
				setTimeout(function() {
					webToast("您选择“取消”了","bottom", 2000);
				}, 300);
			  }
			}
		);

	}

function __ajaxmarks(strVar)
{
//if(confirm("你确定要删除吗？")){
    if( strVar == "" ){
        return;
    }
    if( window.XMLHttpRequest )
    {
        xmlhttp = new XMLHttpRequest();
    }else{
        xmlhttp = new ActiveXObject("Microsoft.XMLHTTP");
    }
    xmlhttp.onreadystatechange = function()
    {  
        if( xmlhttp.readyState == 4 && xmlhttp.status == 200 ) 
        {
            $("#id"+strVar).remove();
        }	
    }
    xmlhttp.open( "GET", "/user/mark/ajaxdel.html?novelid="+strVar, true );
    xmlhttp.send();
 //}
}
function aks(){
    var id = "2415689770463175004-11119";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function aksa(){
    var id = "2415689770463175004-11574";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function aksb(){
    var id = "2415689770463175004-12769";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function fixed(){
    var id = "2415689770463175004-11122";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function fixeda(){
    var id = "2415689770463175004-12767";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function fixedb(){
    var id = "2415689770463175004-12763";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function fixed_cf(){
    var id = "2415689770463175004-11122";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function dirzs(){
    var id = "2415689770463175004-11123";
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}
function diy(ids){
    var id = usid + "-" + ids;
    document.write('<ins style="display:none!important" id="' + id + '"></ins>');
    (window.adbyunion = window.adbyunion || []).push(id);
    document.write('<script async defer src="' + asyns + '"></script>');
}