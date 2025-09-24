#include <SPI.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <MFRC522.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>
Servo s;
LiquidCrystal_I2C lcd(0x27 , 16 , 2);
int sensor = 3;
int sensor1=5;
int test = 8;
int lp=6;
int bz=2;
#define SS_PIN 10
#define RST_PIN 9
MFRC522 mfrc522(SS_PIN, RST_PIN);
char name[16];
String myname;
char bal[6];
int time;
int balance;     
char * delim = "&";
int rate = 2;

void setup() {
  Serial.begin(9600);
  SPI.begin();
  mfrc522.PCD_Init();
   pinMode(sensor,INPUT);
   pinMode(sensor1,INPUT);
   pinMode(bz,OUTPUT);
   pinMode(lp,OUTPUT);
    pinMode(test,OUTPUT);
  lcd.init();
  lcd.backlight();
  Serial.println("RFID Ready");
  s.attach(4);
 // lcd.cursor();
}

void loop() {
  if(digitalRead(sensor1)==LOW){
  s.write(90);
  delay(2000);}

  lcd.clear();
  lcd.setCursor(0,0);
  lcd.print("Welcome , park");
  lcd.setCursor(0,1);
  lcd.print("your car here");
 
  delay(800);
 
  if (digitalRead(sensor) == LOW) {
    s.write(0);
  digitalWrite(lp,HIGH);
  
  if ( ! mfrc522.PICC_IsNewCardPresent() || ! mfrc522.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  // Show some details of the card
  Serial.print("UID:");
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    //Serial.print("uid:");
    Serial.print(mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(mfrc522.uid.uidByte[i], HEX);
  }
   Serial.println();

  mfrc522.PICC_HaltA(); // Halt PICC
   digitalWrite(bz,HIGH);
   delay(1000);
digitalWrite(bz,LOW);
 delay(1000);
 while(Serial.available()==0){}
  if(Serial.available() > 0){
String data = "";
char string1[16];
while (Serial.available() > 0){
  data += Serial.readString();

}
delay(300);
for (int i=0; i<data.length();i++){
string1[i] = data.charAt(i);
}

delay(200);
unsigned count = 0;  
char * token = strtok(string1, delim);
count++;  
    //strcpy(name , token);
         //printf("%s\n",  token);  
    while (token != NULL) {          
       // printf("Token no. %d :%s\n", count, token);  
        if(count==1){
          //name.toCharArray(string1, 16);
        
       strcpy(name , token);}
       myname = String(name);
       if(count==2){
       strcpy(bal , token);}

        token = strtok(NULL, delim);
        count++;      
    }
  delay(500);
    
lcd.clear();
    balance = atoi(bal);
    time = balance/rate;

lcd.setCursor(0,0);
    lcd.print("b: ");
    lcd.print(balance);
    lcd.setCursor(10,0);
    lcd.print("t: ");
    lcd.print(time);
    lcd.setCursor(0,1);
    lcd.print(myname);
   // Serial.print(name);
    delay(2000);
    while((time !=0)&&(digitalRead(sensor) == LOW)){
      time--;
      digitalWrite(test,HIGH);
    lcd.setCursor(10,0);
    lcd.print("t: ");
    lcd.print(time);
    delay(1000);
    
    }
    delay(100);
  digitalWrite(test,LOW);
     Serial.print("TIME:");
     Serial.print(time);
     Serial.println();
time = 0;
balance = 0; 
myname = "";
  }

  }
  else{
  digitalWrite(lp,LOW);}

}