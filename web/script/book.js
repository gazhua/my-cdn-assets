/*查看更多
$(".read-more").click(function () {
$(this).find("span").text() == "查看更多" ? $(this).find("span").text("点击收起") : $(this).find("span").text("查看更多");
$(".book-des").toggleClass("ellipsis");})*/

/*播放列表*/
$(function () {

	

	// 列表页 排序
// 	$("#read_fx").click(function () {
// 		if ($(this).attr("class") == "atz") {
// 			$(this).attr("class", "zta");
// 		} else {
// 			$(this).attr("class", "atz");
// 		}
// 		Order();
// 	});

	/*章节划分*/
// 	var groupCount = 40; 
// 	var chapterArray = $("#playlist").find("li");
// 	var chapterCount =  $("#zjcount").val();
// 	var chapterGroupArray = [];
// 	var chapterItemArray = [];
// 	for(var i=0; i<chapterCount; i+=groupCount){
// 		var start = i+1;
// 		var end = i+groupCount;
// 		chapterGroupArray.push(chapterArray.slice(i,chapterCount));
// 		if(end>chapterCount){
// 			end=chapterCount
// 		}
// 		chapterItemArray.push([start+'~'+end])
// 	}
// 	$("#playlist").find("ul").html(chapterArray)
	
	/*章节选集*/
// 	let chapterItemLi = "";
// 	for(var i=0;i<chapterItemArray.length;i++){
// 		chapterItemLi+=`<li class="chapter-item js_chapter_item" data-item-index="${i}"><a href="javascript:;">${chapterItemArray[i]}</a></li>`
// 	}
// 	$(".js_chapter_ul").html(chapterItemLi);

	/*章节显示与隐藏*/
	$(".js_show_chapter").click(function () {
		var maskHeight;
		var obj = $('.js_chapter_wrap');
		var objHeight = obj.height();
		var wh = $(window).height();
		var objOffsetTop = obj.offset().top; 
		var docScrollTop = $(document).scrollTop();
		maskHeight = wh - (objOffsetTop - docScrollTop);

		$(this).toggleClass("show");
		$(".js_chapter_wrap").toggleClass("show");


	})

	/*章节选择*/
	$(".js_chapter_item").click(function () {
		var thisItemIndex = $(this).data("itemIndex");
		$(this).addClass("active");
		$(this).siblings(".js_chapter_item").removeClass("active");
		$(".js_chapter_wrap, .js_show_chapter").removeClass("show");
        // zlist(thisItemIndex);
		/*$("#playlist").find("ul").html(chapterGroupArray[thisItemIndex]);*/
		if ($("#read_fx").attr("class") == "zta") {
			$("#read_fx").attr("class", "atz");
		}
	})
    /*下载*/
    

});

function Order() {
	var box, tag, leng, i, uhtml;
	box = document.getElementById('playlist');
	tag = box.getElementsByTagName('li');
	leng = tag.length;
	uhtml = "";
	for (i = leng - 1; i >= 0; i--) {
		uhtml += '<li>' + tag[i].innerHTML + '</li>';
	}
	uhtml = "<ul>" + uhtml + "</ul>";
	$('#playlist').html(uhtml);
}
function zlist($oid){
    $.ajax({
    type: "post",
    url: '/api/ajax/zlist',
    data: {
        nid: $("#novelid").val(),
        oid: $oid,
        sid:$("#siteid").val(),
    },
    dataType: "json",
    success: function(json) {
        if (null != json.data && "" != json.data) {
            $("#playlist").find("ul").html(json.data); 
        } else {
            $("#playlist").find("ul").html("无章节");
        }
    },
});
}