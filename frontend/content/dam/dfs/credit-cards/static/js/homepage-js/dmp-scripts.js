/*
 * This script file contains all javascript code
 * to be associated with any placement in DMP.
 * 
 * Naming Standard:
 *    All placement specific function names should be 
 *    prefixed with the corresponding wscr number to avoid conflicts
 *
 * This file is uinque for each application
 */
(function(){
window.discover = window.discover || {};
discover.dmp_scripts = (function(){

  var scripts= {};
  
//CR170203-04  WT  3_2016_DMP_5 Percent 2Q_2017_Pre-Enroll
   $(document).on("click tap",".left-box",function(){
				$(this).parent().find("a")[0].click();
            });
			$(document).on("click tap",".dmp-img-link",function(){
        $(this).closest(".dmp-slide").find(".dmp-link")[0].click();
      });
//CR170203-04  WT  3_2016_DMP_5 Percent 2Q_2017_Pre-Enroll

//CR170404-04 : DMP  NCD239_DSL_Cross-Sell_2017_LOG_OFF & D.Com - MAY
   scripts.CR170404_04_ImageToLink = function(){
    //console.log("inside CR170404_04_ImageToLink");
    $("#middleBox").click(function() {
    var href = $(this).parent().find("a").attr("href");
      window.location.href = href; 
    });
  },
  scripts.adobe_deepBTPOC = function(){	
	$(document).on('click','.adobe-deep',function(){
		$(".dmp-track").click();
		var deepLink =  $(".adobe-deep-link");
		if(deepLink.length > 0){
			var isQuestionMark = $(".login-box-modal .login-container").find("form").attr("action").indexOf("?");			
			if(isQuestionMark < 0 ){
				var returnUrl=deepLink.val();
				setTimeout(function(){$(".login-box-modal .login-container").find("form").attr("action", $(".login-box-modal .login-container").find("form").attr("action") + "?link=" + returnUrl)}, 250);
			}
			else{
				var returnUrl=deepLink.val();
				setTimeout(function(){$(".login-box-modal .login-container").find("form").attr("action", $(".login-box-modal .login-container").find("form").attr("action") + "&link=" + returnUrl)}, 250);
			}
		}
	});
}
//CR170404-04 : DMP  NCD239_DSL_Cross-Sell_2017_LOG_OFF & D.Com - MAY
  
  /* End placement specific functions */

/*Do not modify below this line */
  function init(){
   // console.log("in init");
    //find all elements that has a script defined
    $("[data-omu-script]").each(function(){
      var fnName = this.getAttribute("data-omu-script");
      //console.log("identified " + fnName);
      if(fnName && fnName!=="" && scripts[fnName]){
          scripts[fnName]();
      };
    })
  }

  return {init:init};
})();
})();