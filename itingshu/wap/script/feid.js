var randoms = {
	ads_codes: ['https://script.xinexin.cn/cdn/wap/ad/fixed_99.js','https://script.xinexin.cn/cdn/wap/ad/fixeda_99.js','https://script.xinexin.cn/cdn/wap/ad/fixedb_99.js'],
	ads_weight: [10,10,10],
	ads_timer: 3,
	get_cookie: function(n) {
		var a = document.cookie.match(new RegExp("(^| )" + n + "=([^;]*)(;|$)"));
		if (a != null) return decodeURI(a[2]);
		return null;
	},

	get_random: function(weight) {
		var s = eval(weight.join('+'));
		var r = Math.floor(Math.random() * s);
		var w = 0;
		var n = weight.length - 1;
		for(var k in weight){w+=weight[k];if(w>=r){n=k;break;}};
		return n;
	},
	init: function() {
		if (randoms.get_cookie('XCY_cookie_XCY')) return;

		var rand = randoms.get_random(randoms.ads_weight);
		document.write(randoms.ads_codes[rand]);
		var time = new Date();
		time.setTime(time.getTime() + randoms.ads_timer * 1000);
		document.cookie = 'XCY_cookie_XCY=1;expires=' + time.toGMTString() + ';path=/;';

	}
}
