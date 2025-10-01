//headers
const https = require('node:https');
//const http = require('http')
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const fs = require("fs");
const urlencodedParser = bodyParser.urlencoded({ extended: true });
const url = require('url');
const { error } = require('node:console');
const { json } = require('body-parser');
const crypto = require('node:crypto');

const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET;
var nodemailer = require('nodemailer');
//var mysql = require('mysql2');
const { parse, stringify } = require('node:querystring');
//const { request } = require('node:http');
const console = require('node:console');
app.use(express.static(__dirname + "/serverfolder"));
app.use("/app_login", express.static(__dirname + "/mobileapp/login"));
app.use("/loginresponse", express.static(__dirname + "/login"));
app.use("/session", express.static(__dirname + "/dashboard"));
var activeuser = '';


/*var con = mysql.createConnection({
  host: "localhost",
  user: "username",
  password: "password",
  database: "webd"
});
con.connect(function (err1) {
  if (err1) {
    console.log("error connecting to database")
  } else {
    console.log("connected to database")
  }
});*/

/*
var port = new SerialPort({
  path: 'COM7',
  baudRate: 9600,
  dataBits: 8,
  parity: 'none',
  stopBits: 1,
  flowControl: false
});
let parser = port.pipe(new ReadlineParser({ delimiter: '\r\n' }));
port.on("open", () => {
  console.log('serial port open');
});
*/

//******************************************************************* *//
//interaction with ardiuno

// Arduino serial integration
const SERIAL_PORT = process.env.SERIAL_PORT || 'COM7';
const SERIAL_BAUD = parseInt(process.env.SERIAL_BAUD || '9600', 10);
let port;
let parser;
try {
  port = new SerialPort({
    path: SERIAL_PORT,
    baudRate: SERIAL_BAUD,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    autoOpen: true,
  });
  parser = port.pipe(new ReadlineParser({ delimiter: '\r\n' }));
  port.on('open', () => console.log(`Serial port open on ${SERIAL_PORT} @ ${SERIAL_BAUD}`));
  port.on('error', (e) => console.error('Serial port error:', e.message));
} catch (e) {
  console.error('Failed to initialize serial port:', e.message);
}

function safeString(s, max) {
  return (s || '').toString().substring(0, max);
}

function sendToArduino(name, balance) {
  const nm = safeString(name, 15); // Arduino sketch has name[16]
  const bal = String(parseInt(balance || 0, 10));
  const payload = `${nm}&${bal}`;
  if (port && port.writable) {
    port.write(payload, (err) => {
      if (err) console.error('Error writing to serial:', err.message);
      else console.log('Sent to Arduino:', payload);
    });
  } else {
    console.warn('Serial port not writable; could not send:', payload);
  }
}

if (parser) {
  parser.on('data', (data) => {
    try {
      const parts = String(data).trim().split(':');
      const cmd = (parts[0] || '').trim().toUpperCase();
      const val = (parts[1] || '').trim();
      console.log('Serial data:', cmd, val);

      if (cmd === 'UID') {
        const rfidnumber = val.replace(/\s+/g, '').toUpperCase();
        // If DB connection exists, look up the user; otherwise use demo values
        if (typeof con !== 'undefined' && con && typeof con.query === 'function') {
          const q1 = 'SELECT username FROM rfidcards WHERE cardnumber = ?';
          con.query(q1, [rfidnumber], (err, result) => {
            if (err || !result || !result[0]) {
              console.error('RFID lookup failed', err || 'No match');
              return;
            }
            const username = result[0].username;
            activeuser = username;
            const q2 = 'SELECT fullname, balance FROM details WHERE username = ?';
            con.query(q2, [username], (e2, rows) => {
              if (e2 || !rows || !rows[0]) {
                console.error('User details lookup failed', e2 || 'No user');
                return;
              }
              const name = rows[0].fullname || username;
              const bal = rows[0].balance || 0;
              sendToArduino(name, bal);
            });
          });
        } else {
          // Demo fallback for when DB is not connected
          activeuser = 'demo_user';
          sendToArduino('Demo User', 18000);
        }
      } else if (cmd === 'TIME') {
        const remaining = parseInt(val, 10);
        // Note: Arduino sends TIME after countdown; remaining is likely 0 here
        const rate = 2;
        const amount = Math.max(0, rate * Math.max(0, remaining));
        console.log(`Received TIME=${remaining}; computed amount=${amount}; user=${activeuser}`);
        if (typeof con !== 'undefined' && con && typeof con.query === 'function' && activeuser) {
          const qi = 'INSERT INTO transactions (username, amount) VALUES (?, ?)';
          con.query(qi, [activeuser, amount], (err) => {
            if (err) console.error('Failed to insert transaction', err);
          });
        }
      }
    } catch (e) {
      console.error('Error handling serial data:', e);
    }
  });
}

/*
parser.on('data', data => {
  var arr = data.split(":");
  console.log(arr);
  var query = arr[0].trim();
if (query == "UID") {
  var rfidnumber = arr[1].trim();
  var qstrr = 'select * from rfidcards where cardnumber="' + rfidnumber + '"'
  console.log(qstrr);
  con.query(qstrr, (err, result) => {
    if (err) {
     // port.write("error");
    } else {
      console.log(result[0]);
      if (result[0] == undefined) {
       // port.write("error");
        console.log('error');
      } else {
        let username = result[0].username ;
        let query = 'select fullname,balance from details where username="' + username + '"';
        con.query(query,(err, result) => {
          if (err) {
            //port.write("error");
          } else {
           let nameofc = result[0].fullname;
           activeuser = username;
           console.log(activeuser);
           let bal = result[0].balance;
           console.log(nameofc);
           console.log(bal);
           var datall =  nameofc + "&" + bal  ; 
console.log(datall);

            port.write(datall);
          }
        })
      }

    }
  });}
  if (query == "TIME") {
    var time = arr[1].trim();
    var amount = parseInt(time*2);
    var q = "INSERT INTO `webd`.`transactions` (`username`, `amount`) VALUES ('" + activeuser + "', '" + amount +"')";
    console.log(q);
    con.query(q,(err, result) => {
      console.log(result);
    })
  }
  console.log(data);
});
*/


//********************************************************************** *//
//captcha check
function checkcaptcha(recaptcha) {


  return new Promise((resolve, reject) => {
    var statusofcapt;
    if (!RECAPTCHA_SECRET) {
      console.warn('RECAPTCHA_SECRET not set; bypassing captcha validation.');
      resolve(true);
      return;
    }
    var rdata = {
      secret: RECAPTCHA_SECRET,
      response: recaptcha
    };
    var rddata = JSON.stringify(rdata);
    var options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      }
    };
    var urls = "https://www.google.com/recaptcha/api/siteverify?secret=" + RECAPTCHA_SECRET + "&response=" + recaptcha;
    let grdata = "";
    const reqq = https.request(urls, options, (respo) => {

      respo.on("data", (cd) => {
        grdata += cd

      });

      respo.on('end', () => {

        grdata = JSON.parse(grdata);

        if (grdata.success == true) {

          statusofcapt = true;


        } else {

          statusofcapt = false;

        }
        resolve(statusofcapt);
      });
    });
    reqq.write(rddata);
    reqq.end();
    reqq.on('error', (error) => {
      console.error(`problem with request`);
      console.log(error);
      statusofcapt = false;
      resolve(statusofcapt);
    });

  });

};


//*****************************************************************//
//generate token
function generatetoken() {
  return crypto.randomBytes(32).toString('hex');
}

//****************************************************************//
//generate otp
function generateotp() {
let otp = "";
  const characters = '0123456789';
  const charactersLength = characters.length;
  let counter = 0;
  while (counter < 6) {
    otp += characters.charAt(Math.floor(Math.random() * charactersLength));
    counter += 1;
  }
  return otp;
}

//***************************************************************//
//mail service (configured via environment; disabled if not configured)
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined;
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER;
let transporter = null;
if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT || 465,
    secure: SMTP_SECURE || true,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
} else {
  console.warn('SMTP not configured; signup email sending is disabled.');
}


//***************************************************************** *//
//login response

app.get("/loginresponse", (req, res) => {

  console.log("request incoming")
  
  console.log(__dirname + "/login/loginform.html");
  res.sendFile(__dirname + "/login/loginform.html");
});


//****************************************************************** *//
// main request coding
app.get("/", (req, res) => {
  console.log("request incoming");
  res.redirect('/loginresponse');
});

//********************************************************************* *//
//form username validate
app.post('/form_validate', urlencodedParser, function (req, res) {
  console.log("got a request");
  un = req.body.username;
  recaptcha = req.body.recaptcha;


  checkcaptcha(recaptcha).then(function (respone) {
    console.log("enter then " + respone);
    if (respone == true) {

      //mysql data search


      var qstr = 'select result from logics where if(exists(select * from credentials where username="' + un + '") , status="success", status="failure")'

      con.query(qstr, function (err, result) {
        if (err) {
          console.log(err);
        } else {

          var el = result[0];
          console.log(el.result);
          if (el.result == 'true') {
            var qstrr = 'select username,name,validity from credentials where username="' + un + '"'
            con.query(qstrr, (err, result) => {
              if (err) {
                var response4 = {
                  "auth": "error"
                };
                res.send(JSON.stringify(response4));
                res.end();
              } else {

                re = result[0];
                console.log(re);
                var validity = re.validity;
                if (validity == 'active') {
                  var uname = re.name;
                  console.log(uname);
                  var response4 = {
                    "name": uname,
                    "auth": "userfound"
                  };
                  res.send(JSON.stringify(response4));
                  res.end();
                } else {
                  var response4 = {
                    "auth": "blocked"
                  };
                  res.send(JSON.stringify(response4));
                  res.end();
                }


              }
            })
          } else {
            response4 = {
              "auth": "usernotfound"
            };
            res.send(JSON.stringify(response4));
            res.end();
          }



        }

      });
    } else {
      response4 = {
        "auth": "invalidcap"
      };
      res.send(JSON.stringify(response4));
      res.end();
    };

  });

});

//session coding
//************************************************************** *//
//session coding starts
app.get("/session", (req, res) => {
  var queryData = url.parse(req.url, true).query;
  tokenval = queryData.token;
  var qstr = 'select result from logics where if(exists(select * from tokens where token="' + tokenval + '") , status="success", status="failure")'

  con.query(qstr, (error, result) => {
    if (error) {
      res.sendFile(__dirname + "/dashboard/" + "error.html");
    } else {
      el = result[0];
      if (el.result == "true") {
        console.log("hello");
        res.sendFile(__dirname + "/dashboard/" + "dashboard.html");
      } else {
        res.sendFile(__dirname + "/dashboard/" + "error.html");
      }
    }
  })

});
app.get("/sessionapp", (req, res) => {
  var queryData = url.parse(req.url, true).query;
  app.use(express.static(__dirname + "/mobileapp/dashboard"));
  tokenval = queryData.token;
  var qstr = 'select result from logics where if(exists(select * from tokens where token="' + tokenval + '") , status="success", status="failure")'

  con.query(qstr, (error, result) => {
    if (error) {
      res.sendFile(__dirname + "/mobileapp/dashboard/" + "error.html");
    } else {
      el = result[0];
      if (el.result == "true") {
        console.log("hello");
        res.sendFile(__dirname + "/mobileapp/dashboard/" + "dashboard.html");
      } else {
        res.sendFile(__dirname + "/mobileapp/dashboard/" + "error.html");
      }
    }
  })

});

//*************************************************************** *//
//details to display in dashboard
app.post("/details", urlencodedParser, (req, res) => {
  //var requesttype = req.body.request;
  
  var token = req.body.token;
  var query = 'select username from tokens where token="' + token + '"'
  con.query(query , (err1 , result)=>{
    console.log(result);
    var query = 'select * from details where username="' + result[0].username + '"'
    con.query(query , (err , result)=>{
      console.log(result)
      res.send(JSON.stringify(result));
                res.end();
    })
  })


});

app.post("/transactions", urlencodedParser, (req, res) => {
  //var requesttype = req.body.request;
  
  var token = req.body.token;
  var query = 'select username from tokens where token="' + token + '"'
  con.query(query , (err1 , result)=>{
    console.log(result);
    var query = 'select amount from transactions where username="' + result[0].username + '"'
    con.query(query , (err , result)=>{
      console.log(result)
      res.send(JSON.stringify(result));
                res.end();
    })
  })


});

//*************************************************************//
//signup
app.get('/signup', function (req, res) {
  var queryData = url.parse(req.url, true).query;
  qq = queryData.req;

console.log(qq);
if (qq == "signuppage") {
  app.use( express.static(__dirname + "/serverfolder"));
  console.log("request incoming")
  console.log(__dirname + "/login/loginform.html");
  res.sendFile(__dirname + "/serverfolder/signup.html");
}

});
app.post('/signup',urlencodedParser, function (req, res) {
qq = req.body.req;
console.log(qq);
if (qq == "otpg") {
  
  console.log("got a requests h");// Prepare output in JSON format
  var email = req.body.email;
  var recaptcha = req.body.recaptcha;


  checkcaptcha(recaptcha).then(function (respone) {

    if (respone == true) {
      var totp = generateotp();
      const mailOptions = {
        from: SMTP_FROM,
        to: email,
        subject: 'Your OTP for RFID-Based Automatic Billing System for Electric Vehicle Charging',
        text: 'Your OTP is ' + totp + '. Do not share this code with anyone.'
      };

      if (!transporter || !mailOptions.from) {
        console.warn('Email transport not configured; cannot send OTP.');
        const response6 = { auth: "email_disabled" };
        res.send(JSON.stringify(response6));
      } else {
        transporter.sendMail(mailOptions, function (error, info) {
          if (error) {
            console.log(error);
            const response6 = {
              auth: "wrongemail"
            };
            res.send(JSON.stringify(response6));
          } else {
            const response4 = {
              auth: "success"
            };
            res.send(JSON.stringify(response4));
          }
        });
      }


    } else {
      response5 = {
        auth: "wrongcapt"
      };
      res.send(JSON.stringify(response5));
    }

  });

}

});
//*********************************************************************** *//
//app pages
app.get('/app_login', function (req, res) {
  console.log("request incoming from app")
  res.sendFile(__dirname + "/mobileapp/login/loginform.html");

});


//***********************************************************************//
//app request
app.post('/app_validate', urlencodedParser, function (req, res) {
  console.log("got a request");// Prepare output in JSON format

  un = req.body.username;
  pw = req.body.password;
  //pw = req.body.password;

  // checkcaptcha(recaptcha);

  console.log(un);
  console.log(pw);
  response7 = {
    auth: "success",
    pass: "jdjdjdjdj"
  }
  res.send(JSON.stringify(response7))
  res.end()
});


//**********************************************//
//password validation
app.post('/pas_validate', urlencodedParser, (req, res) => {

  userna = req.body.username;
  pw = req.body.password;
  console.log(pw)

  var qstrr = 'select username,password from credentials where username="' + userna + '"'
  console.log(qstrr);
  con.query(qstrr, function (err, result) {
    console.log(result);
    if (err) {
      console.log(err);
    } else {
      var al = result[0];
      console.log(al);
      if (pw == al.password) {
        function tokenvalidate() {
          console.log('enterd section');
          var tokenvalue = generatetoken();
          var tval = 'select result from logics where if(exists(select * from tokens where token="' + tokenvalue + '") , status="success", status="failure")'
          con.query(tval, (err, result) => {
            el = result[0]
            if (err) {
              console.log(err)
            } else {
              if (el.result == 'false') {


                date = new Date()
                console.log(date);
                date = date.getTime()
                console.log(date);
                expire = date + 600000
                console.log(expire);
                query = 'INSERT INTO tokens (token, username, lastupdate, expiry) VALUES ("' + tokenvalue + '","' + userna + '",' + date + ',' + expire + ')';
                console.log(query);
                con.query(query, (err, result) => {
                  console.log(result);
                  if (err) {
                    var response4 = {
                      "auth": "error"
                    };
                    res.send(JSON.stringify(response4));
                    res.end();
                  } else {
                    var response4 = {
                      "auth": "success",
                      "token": tokenvalue
                    };
                    res.send(JSON.stringify(response4));
                    res.end();
                    console.log("success");
                  }
                })
              } else {
                tokenvalidate();
              }
            }
          })
        }
        tokenvalidate();
      } else {
        console.log("entered wrong password");
        var response4 = {
          "auth": "wrong"
        };
        res.send(JSON.stringify(response4));
        res.end();
      };

    }
  });
});

//********************************************************************************//
//server starting
var server = app.listen(3000, '0.0.0.0', function () {
  console.log("server started");
});
date = new Date()
console.log(date);
date = date.getTime()
console.log(date);
expire = date + 600000
console.log(expire);
