
var global_username = "";
var progress = document.getElementById("progress_container").style;
function showp() {
  showpass = document.getElementById("show-password")
  passbox = document.getElementById("password")
  if (showpass.checked) {
    passbox.type = "Text";
  } else {
    passbox.type = "password";
  }
};
//************************************** *//
function submitform() {
  un = document.forms["crform"]["username"].value;
  pw = document.forms["crform"]["password"].value;
  formd = new FormData(document.getElementById('logform'));
  recap = formd.get('g-recaptcha-response')
  terms = document.getElementById("terms")
  if (terms.checked) {
    if (un == "", pw == "") {
      alert("please fill credentials")
    } else {
      if (recap == "") {
        alert("please check the recaptcha")
      } else {
     
      
      re = new XMLHttpRequest()
      usn = document.forms["crform"]["username"].value;
      pass = document.forms["crform"]["password"].value;
      var data = "username=" + usn + "&password=" + pass + "&recaptcha=" + recap;
      

      re.open('POST', '/form_validate', true);

      re.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
      re.send(data)
      re.onload = function () {
        console.log(this.responseText)
        var resj = JSON.parse(this.responseText);
        
        if (resj.auth == "success") {
          var token = resj.token ; 
          document.getElementById('verstatus').innerHTML = '<div style="color: rgb(3, 181, 3)"><span class="material-symbols-outlined" style="font-size: 24px;">check</span><span>verification successful</span></div>';
         
          setTimeout(()=> {
            document.getElementById('verstatus').innerHTML = '<div style = "color: red"><span>Redirecting...</span></div>';
            urlofsite = "/session?authontication=login&token=" + token ;

         window.opener.location.href = urlofsite ;
         setTimeout(()=> {
          self.close()
      
       } , 1500 );
            } , 1500);


          
        } else if(resj.auth == "nousername") {
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>usename not found, try again</span></div>'
         setTimeout(() => {
          location.reload()
         }, 1000);
        } else if(resj.auth == "invalidcap"){
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>server error try again after sometime</span></div>'
          setTimeout(() => {
            location.reload()
           }, 1000);
        }else if(resj.auth == "blocked"){
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>user blocked</span></div>'
        window.close();
        }else{
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>server error try again after sometime</span></div>'
        }
      }

    };
    };

  } else {
    alert("please accept the terms")
  }

};



//********* *****************************************//
//new function
function submitf(){
  
  usn = document.forms["crform"]["username"].value;
  
  formd = new FormData(document.getElementById('logform'));
  recap = formd.get('g-recaptcha-response')


    if (usn == "") {
      alert("please fill username")
    } else {
      if (recap == "") {
        alert("please check the recaptcha")
      } else {
     
        document.getElementById("progress_container").style.display = "block";
      re = new XMLHttpRequest()
     
      var data = "username=" + usn +  "&recaptcha=" + recap;
      

      re.open('POST', '/form_validate', true);

      re.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
      re.send(data)
      re.onload = function () {
        document.getElementById("progress_container").style.display = "none";
        console.log(this.responseText)
        var resj = JSON.parse(this.responseText);
       
        if (resj.auth == "userfound") {
  
          global_username += usn;
          
          let username = "Hello " + resj.name ;
          document.getElementById('helloname').innerHTML = username;
          document.getElementById('verstatus').innerHTML = '<div style="color: green"><span class="material-symbols-outlined" style="font-size: 24px; color="red">check</span><span>username found</span></div>'
          setTimeout(()=> {
         var u = document.getElementById('usernameverify');
         console.log(u);
          u.style.display = "none";
         var v = document.getElementById('passwordverify');
         console.log(v);
          v.style.display = "block";
          
        
         } , 900);
          
        } else if(resj.auth == "usernotfound") {
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>usename not found, try again</span></div>'
          setTimeout(() => {
            location.reload()
           }, 1000);
        } else if(resj.auth == "invalidcap"){
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>Captcha error try again</span></div>'
          setTimeout(() => {
            location.reload()
           }, 1000);
        }else if(resj.auth == "blocked"){
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>Captcha error try again</span></div>'
          setTimeout(() => {
            window.close()
           }, 1000);
        }else{
          document.getElementById('verstatus').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>server error try again after sometime</span></div>'
        }
      }

    };
    };

  

}
//*********************************************** *//
function submitpas(){
 
  var pas = document.forms["crform"]["password"].value;
    if (pas == "") {
      alert("please fill password")
    } else {
      document.getElementById("progress_container").style.display = "block";
     var re = new XMLHttpRequest()
      var data = "password=" + pas +  "&username=" + global_username;
      console.log(data);
      re.open('POST', '/pas_validate', true);

      re.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
      re.send(data)
      re.onload = function () {
        document.getElementById("progress_container").style.display = "none";
        var resj = JSON.parse(this.responseText);
        if (resj.auth == "success") {
          console.log(resj);
          
          var token = resj.token ; 
          document.getElementById('verstatuspas').innerHTML = '<div style="color: rgb(3, 181, 3)"><span class="material-symbols-outlined" style="font-size: 24px;">check</span><span>verification successful</span></div>';
         
          setTimeout(()=> {
            document.getElementById('verstatuspas').innerHTML = '<div style = "color: red"><span>Redirecting...</span></div>';
            urlofsite = "/session?authontication=login&token=" + token ;

         window.opener.location.href = urlofsite ;
         setTimeout(()=> {
          self.close()
      
       } , 1500 );
            } , 1500);


          
        } else if(resj.auth == "wrong") {
          document.getElementById('verstatuspas').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>wrong password 2 attempt left</span></div>'
         
        } else{
          document.getElementById('verstatuspas').innerHTML = '<div style="color: red"><span class="material-symbols-outlined" style="font-size: 24px; color="red">close</span><span>server error try again after sometime</span></div>'
        }
      }

  
    };

  

}