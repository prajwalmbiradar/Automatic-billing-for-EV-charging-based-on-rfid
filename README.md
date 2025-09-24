# RFID-Based Automatic Billing System for Electric Vehicle Charging

A Node.js + Express application with a web dashboard, login flow (with reCAPTCHA), and Arduino RFID integration over serial. The Arduino reads an RFID tag, the server responds with the user name and balance, and time-based charging can generate transactions.

This repository also includes a mobile-friendly UI variant.

---

## Features
- Two-step login (username first, then password), with Google reCAPTCHA verification.
- Token-based session gate for the dashboard.
- Dashboard displays user profile, account balance, and transactions.
- Arduino serial integration (RFID):
  - Arduino sends `UID:<hex>`; server responds with `name&balance`.
  - Arduino sends `TIME:<value>` after countdown; server logs a transaction (if DB is enabled).
- MySQL-backed storage (credentials, details, tokens, transactions, RFID card mapping).

---

## Project Structure
```
automatic billing systrm/
  dashboard/              # Web dashboard UI
  login/                  # Web login UI
  mobileapp/              # Mobile variant of login & dashboard
  server2.js              # Express server (serial + API endpoints)
  sketch_jun27a_copy_20250627194535.ino  # Arduino sketch
  database/               # (Optional) place DB files/scripts here
  README.md
```

---

## Prerequisites
- Node.js LTS (v18+ recommended)
- npm (comes with Node.js)
- MySQL Server (8.x recommended)
- An Arduino board with RFID module (MFRC522) and I2C LCD (for hardware testing)
- Windows (paths/commands here are Windows-focused; adapt as needed)

---

## Installation
1) Clone the repository
```
 git clone <your-fork-or-repo-url>
 cd automatic billing systrm
```

2) Install dependencies
```
 npm install
```
If there is no package.json yet, initialize and install:
```
 npm init -y
 npm i express body-parser nodemailer serialport @serialport/parser-readline
```

3) Configure environment variables
The server reads these environment variables (examples below):
- SERIAL_PORT: COM port of your Arduino (e.g., COM3, COM7). Default: COM7
- SERIAL_BAUD: Serial baud rate. Default: 9600
- RECAPTCHA_SECRET: Your Google reCAPTCHA secret key
- SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM: Mail settings for OTP (optional)

Windows PowerShell example:
```
 $env:SERIAL_PORT="COM7";
 $env:SERIAL_BAUD="9600";
```
Command Prompt example:
```
 set SERIAL_PORT=COM7 && set SERIAL_BAUD=9600
```

4) Start the server
```
 node server2.js
```
Expected output:
```
 server started
 Serial port open on COM7 @ 9600
```

---

## MySQL Setup
The app includes endpoints that depend on MySQL. Create a database and tables matching what the server queries.

Run the following SQL in MySQL (Workbench/CLI):
```sql
-- Create database
CREATE DATABASE IF NOT EXISTS webd;
USE webd;

-- Users/credentials (store hashed passwords in production)
CREATE TABLE IF NOT EXISTS credentials (
  username      VARCHAR(64) PRIMARY KEY,
  password      VARCHAR(255) NOT NULL,
  name          VARCHAR(128) NOT NULL,
  validity      ENUM('active','blocked') NOT NULL DEFAULT 'active'
);

-- User profile/details shown on dashboard
CREATE TABLE IF NOT EXISTS details (
  username      VARCHAR(64) PRIMARY KEY,
  firstname     VARCHAR(64) NOT NULL,
  lastname      VARCHAR(64) NOT NULL,
  fullname      VARCHAR(128) GENERATED ALWAYS AS (CONCAT(firstname, ' ', lastname)) VIRTUAL,
  acno          VARCHAR(32) NOT NULL,
  balance       INT NOT NULL DEFAULT 0,
  address       VARCHAR(255) NOT NULL,
  vehiclenumber VARCHAR(32) NOT NULL,
  CONSTRAINT fk_details_user FOREIGN KEY (username) REFERENCES credentials(username)
);

-- RFID card to username mapping
CREATE TABLE IF NOT EXISTS rfidcards (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  cardnumber   VARCHAR(128) UNIQUE NOT NULL,
  username     VARCHAR(64) NOT NULL,
  CONSTRAINT fk_rfid_user FOREIGN KEY (username) REFERENCES credentials(username)
);

-- Session tokens
CREATE TABLE IF NOT EXISTS tokens (
  token       VARCHAR(128) PRIMARY KEY,
  username    VARCHAR(64) NOT NULL,
  lastupdate  BIGINT NOT NULL,
  expiry      BIGINT NOT NULL,
  CONSTRAINT fk_tokens_user FOREIGN KEY (username) REFERENCES credentials(username)
);

-- Transactions (logged from dashboard or Arduino TIME events)
CREATE TABLE IF NOT EXISTS transactions (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(64) NOT NULL,
  amount      INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tx_user FOREIGN KEY (username) REFERENCES credentials(username)
);

-- Compatibility helper for existing code paths (legacy pattern)
CREATE TABLE IF NOT EXISTS logics (
  status  VARCHAR(16) PRIMARY KEY,
  result  ENUM('true','false') NOT NULL
);

INSERT INTO logics (status, result) VALUES
  ('success','true')
ON DUPLICATE KEY UPDATE result=VALUES(result);

INSERT INTO logics (status, result) VALUES
  ('failure','false')
ON DUPLICATE KEY UPDATE result=VALUES(result);
```

Seed some demo data (optional):
```sql
USE webd;
INSERT INTO credentials (username, password, name, validity)
VALUES ('demo_user', 'demo_password', 'Demo User', 'active')
ON DUPLICATE KEY UPDATE name=VALUES(name);

INSERT INTO details (username, firstname, lastname, acno, balance, address, vehiclenumber)
VALUES ('demo_user', 'Demo', 'User', '3477 4577 1244', 18000, 'At post:inchageri tq:chadachan', 'KA28KL0001')
ON DUPLICATE KEY UPDATE balance=VALUES(balance);

INSERT INTO rfidcards (cardnumber, username)
VALUES ('1234ABCD', 'demo_user')
ON DUPLICATE KEY UPDATE username=VALUES(username);
```

Important:
- Use hashed passwords (e.g., bcrypt) in production.
- Parameterize SQL queries to prevent injection.

---

## Arduino Integration
- Sketch: `sketch_jun27a_copy_20250627194535.ino`
- Protocol:
  - Arduino → Server: `UID:<hex_uid>` (CRLF terminated)
  - Server → Arduino: `name&balance` (name truncated to 15 chars to fit a `char name[16]` buffer)
  - Arduino → Server: `TIME:<value>` after countdown
- Serial (defaults):
  - Port: COM7 (override with `SERIAL_PORT`)
  - Baud: 9600 (override with `SERIAL_BAUD`)

Close the Arduino IDE Serial Monitor before starting the server; only one process can use the COM port.

---

## Running the App
- Start the server:
```
 node server2.js
```
- Open the login page:
```
 http://localhost:3000/loginresponse
```
After login you will be redirected to the dashboard via `/session?token=...`.

Note:
- The root route (`/`) redirects to `/loginresponse`.

---

## Environment and Secrets
- Secrets are provided via environment variables. Do not commit secrets.
- Required/optional variables:
  - RECAPTCHA_SECRET (required for captcha validation; if missing, captcha is bypassed for local dev)
  - SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM (optional; enables OTP email)
  - SERIAL_PORT, SERIAL_BAUD (hardware serial config)
  - MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE (if enabling DB)
- Create a `.env` file locally (do not commit) or set variables in your shell/session.

---

## Security Recommendations
- Replace plain text password storage with bcrypt hashes.
- Replace string-concatenated SQL queries with parameterized queries.
- Use cryptographically secure tokens (e.g., `crypto.randomBytes(32).toString('hex')`) and enforce token expiry everywhere.
- Sanitize all outputs rendered in HTML to prevent XSS.

---

## API (Selected Endpoints)
- `POST /form_validate`  body: `username`, `recaptcha` → `{auth: 'userfound', name: '...'} | {auth: 'usernotfound' | 'blocked' | 'invalidcap'}`
- `POST /pas_validate`   body: `username`, `password` → `{auth: 'success', token: '...'} | {auth: 'wrong'}`
- `GET /session?token=...` → serves dashboard if token is valid
- `POST /details`        body: `token` → user details JSON
- `POST /transactions`   body: `token` → array of transactions `{amount, ...}`

---

## Prepare and Push to GitHub
1) Initialize Git (if not already):
```
 git init
```
2) Create a `.gitignore` (recommended):
```
 node_modules/
 .env
 .DS_Store
 Thumbs.db
```
3) Commit:
```
 git add .
 git commit -m "Initial commit: Automatic Billing System with Arduino RFID integration"
```
4) Create a new repo on GitHub and push:
```
 git remote add origin https://github.com/<your-username>/<your-repo>.git
 git branch -M main
 git push -u origin main
```

---

## Roadmap / Improvements
- Replace hard-coded secrets with environment variables; add `.env.example`.
- Add `package.json` scripts (e.g., `start`, `dev`).
- Fix `/` route to redirect to `/loginresponse`.
- Parameterize SQL and implement password hashing.
- Enforce token expiry on protected endpoints.
- Deduplicate static assets to reduce repetition.
- Add Docker and optional docker-compose for local MySQL + app stack.
- Add tests for backend endpoints.

---

## License
Choose a license (e.g., MIT) and add a LICENSE file if you plan to make this public.
