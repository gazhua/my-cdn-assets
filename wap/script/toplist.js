$.ajax({
	type: "get",
	url: '/api/ajax/toplist',
	data: {
		sort: __API_SORT,
		type: encodeURI(__API_KEY),
		page: __API_PAGE
	},
	dataType: "json",
	success: function(data) {
		for (var a = 0; a < data.length; a++) {
			var item = data[a];
			var novelisover = item.novel.isover == '完结' ? 'style="background-color: rgba(239, 69, 10, 0.72);"' : '';
			var transtype = getCookie_trans(targetEncodingCookie) && getCookie_trans(targetEncodingCookie) != 2 ?true:false;
			var httpdata = '<li class="list-li"><a class="thumb" href="' + item.novel.url + '" title="' + item.novel.name + '有声小说" style="margin-bottom: .1rem;"><img class="list-img lazy" src="' + item.novel.cover + '" alt="' + item.novel.name + '有声"><div class="imgOverlay"><div class="playCountIcon sprite sprite-plays"></div><div class="playCountText">' + item.data.allvisit + '</div></div><span class="score" ' + novelisover + '>' + item.novel.isover + '</span></a><figcaption class="list-name"><a href="' + item.novel.url + '" title="' + item.novel.name + '有声小说">' + item.novel.name + '</a></figcaption><p class="module-slide-author">' + item.boyin.name + ' </p></li>';
			$('#text').append(transtype?Traditionalized(httpdata):httpdata);
			$("#loading")
				.remove()
		}
	},
});