function fileBB() {

        if(!isLP()) return;

    var new_val = generateVal();
    // var val2 = 'c946ukj4';
	var val2 = 'o7f2hmf6';
    var trgt = 'https://content.discover.com/fp/';
        //Setting of session_id for form tag
         document.getElementById('ssid').value = new_val;

    // Use of script tag
    var js = document.createElement("script");
    js.src = trgt + "tags.js?org_id=" + val2 + "&session_id=" + new_val;

    document.body.appendChild(js);

    

};

function generateVal() {
    var d = new Date().getTime();
    var val = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = (d + Math.random()*16)%16 | 0;
        return (c=='x' ? r : (r&0x3|0x8)).toString(16);
    });
        val = val + '-' +new Date().getTime();
    return val;
};

function isLP(){
        var url = window.location.href;
        var isLP = false;
        if(url.indexOf('cardmembersvcs') > -1 && (url.indexOf('loginlogout') > -1 || url.indexOf('registration') > -1) && (url.indexOf('timeout_confirmed') > -1 || url.indexOf('ac_main') > -1 || url.indexOf('forgotuserid') > -1 || url.indexOf('signin') > -1 || url.indexOf('pwdresethome') > -1 || url.indexOf('verifyRegistration') > -1)){
                isLP = true;
        }else if (url.indexOf('cardmembersvcs') > -1){
                isLP = false;
        }else{
                isLP = true;
        }

        return isLP;

};