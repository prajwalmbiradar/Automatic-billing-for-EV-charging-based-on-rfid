function togglew() {
    document.getElementById('navigation').style.display ="flex";
}
function togglen() {
    document.getElementById('navigation').style.display ="none";
}
var token = "";
var urlself = location.search.substring(1);
console.log(urlself);
var urlobje = JSON.parse('{"' + decodeURI(urlself).replace(/"/g, '\\"').replace(/&/g, '","').replace(/=/g,'":"') + '"}')
token= urlobje.token
function loadasset(tokenval) {
var request = new XMLHttpRequest();
var data = 'request=details&token=' + tokenval;
request.open('POST', '/details', true);
request.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
request.send(data)
request.onload = function () {
    console.log('got response');
    var resj = JSON.parse(this.responseText);
    document.getElementById('titlename').innerHTML = resj[0].firstname + " " + resj[0].lastname ;
   
    document.getElementById('balancevalue').innerHTML = resj[0].balance;
    document.getElementById('acnumber').innerHTML = resj[0].acno;
}
};
loadasset(token);
function transactions(tokenval) {
    var request = new XMLHttpRequest();
    var data = 'request=details&token=' + tokenval;
    request.open('POST', '/transactions', true);
    request.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    request.send(data)
    request.onload = function () {
        console.log(' response');
        var resj = JSON.parse(this.responseText);
        var html = '';
        for (let i = 0; i < resj.length; i++) {
            html +=  '<li><div class="upper"><div class="place" style="color: black;">RVCE Bangalore</div><div class="amount" style="color: green;"><span class="material-symbols-outlined icons"style="font-size: 30px;">currency_rupee</span>' +  resj[i].amount  + '</div></div><div class="dates" style="color: black;">01/09/20203</div></li>';
            
        }
        console.log(html);
       document.getElementById('trans').innerHTML = html ;
    }
    };
    transactions(token);
    