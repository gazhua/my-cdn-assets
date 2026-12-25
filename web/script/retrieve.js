   var countdownNum = 120;
   $("#btn_click").click(function(){
        	var self = $(this);
        	$.ajax('/user/public/retrieve_post', {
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
                // obj.val('点击获取');
                obj.text('点击获取');
                countdownNum = 120;
                return;
            } else {
                obj.attr('disabled', true);
                // obj.val(countdownNum + '秒');
                obj.text(countdownNum + '秒');
                countdownNum--;
            }
 
            setTimeout(function () {
                countdown(obj);
            }, 1000);  
        }

        