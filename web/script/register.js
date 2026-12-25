var countdownNum = 120;
   $("#btn_click").click(function(){
        	var self = $(this);
        	$.ajax('/user/public/register_post', {
		        type: "post",
		        dataType: "json",
		        data: {
			        email: $("#email").val(),
		        },
		        success: function(t) {
			        if(t.status == 200){
			        	countdown(self);
		        	}else{
		        		alert(t.msg)
		        	}
		        }
	        })
            
    })
    function countdown(obj) {
            if(countdownNum == 0) {
                obj.attr('disabled', false); 
                // obj.html('点击获取');
                obj.text('点击获取');
                countdownNum = 120;
                return;
            } else {
                obj.attr('disabled', true);
                // obj.html(countdownNum + '秒');
                obj.text(countdownNum + '秒');
                countdownNum--;
            }
 
            setTimeout(function () {
                countdown(obj);
            }, 1000);  
        }
        
    $("#bts_click").click(function(){
        	var self = $(this);
        	$.ajax('/user/public/register_name', {
		        type: "post",
		        dataType: "json",
		        data: {
			        name: $("#username").val(),
		        },
		        success: function(t) {
			        self.html(t.msg);
		        }
	        })
            
    })