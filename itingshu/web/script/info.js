$(function(){ 
	$(".tcc").load("/user/history/index.html #history"); 
}) 

function __ajax(strVar)
{
if( strVar == "" )
{
return;
}
if( window.XMLHttpRequest )
{
xmlhttp = new XMLHttpRequest();
}
else
{
xmlhttp = new ActiveXObject("Microsoft.XMLHTTP");
}

xmlhttp.onreadystatechange = function()
{  
if( xmlhttp.readyState == 4 && xmlhttp.status == 200 ) 
{
document.getElementById("history").innerHTML = xmlhttp.responseText;  
}	
}
xmlhttp.open( "GET", "/user/history/webajaxdel.html?novelid="+strVar, true );
xmlhttp.send();
}

//选项卡效果	
function nTabs(thisObj,Num){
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

//百度统计
var _hmt = _hmt || [];
(function () {
  var hm = document.createElement("script");
  hm.src = "//hm.baidu.com/hm.js?ed17a21d5463b3e4ea51e1f7e5ee6901";
  var s = document.getElementsByTagName("script")[0]; 
  s.parentNode.insertBefore(hm, s);
})();
//百度推送
(function(){
    var bp = document.createElement('script');
    var curProtocol = window.location.protocol.split(':')[0];
    if (curProtocol === 'https') {
        bp.src = '//zz.bdstatic.com/linksubmit/push.js';
    }
    else {
        bp.src = 'http://push.zhanzhang.baidu.com/push.js';
    }
    var s = document.getElementsByTagName("script")[0];
    s.parentNode.insertBefore(bp, s);
})();
//360自动收录
(function () {
var src = (document.location.protocol == "http:") ? "http://js.passport.qihucdn.com/11.0.1.js?0a157104a69545b3bce0324e24a8382c":"//jspassport.ssl.qhimg.com/11.0.1.js?0a157104a69545b3bce0324e24a8382c";
document.write('<script src="' + src + '" id="sozz"><\/script>');
})();
