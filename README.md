# 🔐 CipherCore Security Suite
### A Secure Web-Based File Encryption and Management System

CipherCore Security Suite is a web-based application designed to protect users' files through secure encryption, authentication and file management. It provides a centralized platform where users can securely upload, encrypt, store, download and decrypt their files.

The system combines modern web technologies with cryptographic techniques to improve file confidentiality and user security.

---

## 🚀 Key Features

- **Secure User Authentication** – Email and password-based authentication.
- **Email OTP Verification** – One-Time Password verification for account security.
- **File Encryption** – Protect files using Fernet symmetric encryption.
- **File Decryption** – Restore encrypted files using the correct key.
- **Secure Vault** – Manage and access protected files.
- **Activity Logs** – Track important user activities.
- **Login History** – Maintain login and logout records.
- **Password Management** – Forgot-password and change-password functionality.
- **USB Device Support** – Support for working with local and external storage devices.
- **JWT Authentication** – Secure API access using JSON Web Tokens.

---

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, HTML, CSS, JavaScript |
| Backend | Python, Flask |
| Database | MySQL |
| ORM | SQLAlchemy |
| Authentication | JWT, Email OTP |
| Encryption | Fernet Symmetric Encryption |
| API | REST API |
| Version Control | Git and GitHub |

---

## 📂 Project Structure

```text
Cipher-Core/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── database/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/LikhithKumarTM/Cipher-Core.git
```

### 2. Open the Project

```bash
cd Cipher-Core
```

### 3. Backend Setup

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```bash
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your database, JWT settings and email SMTP credentials according to the backend configuration.

Start the Flask server:

```bash
python app.py
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal to access the application.

---

## 🔒 Security Features

- Fernet-based symmetric file encryption and decryption.
- JWT-based API authentication.
- Email OTP verification.
- Password hashing.
- Secure key-based file access.
- Login and activity monitoring.

**Note:** Keep database credentials, email passwords, JWT secrets and other sensitive configuration values private. Never upload `.env` files or encryption keys to GitHub.

---

## 🎯 Project Objectives

1. Provide secure file encryption and decryption.
2. Protect sensitive information from unauthorized access.
3. Implement secure user authentication.
4. Maintain user activity and login records.
5. Provide an easy-to-use file management interface.

---

## 👨‍💻 Project Team

**Developed by:**

- Er. Divya Shree B M
- Er. Gopalakrishna H R
- Er. Likhith Kumar T M
- Er. Rakesh B T

**Project Guide:**

Mrs. Ramya M G  
Assistant Professor, Department of Computer Science and Engineering

**Institution:**  
Sampoorna Institute of Technology and Research

---

## 🔗 GitHub Repository

[CipherCore Security Suite – GitHub](https://github.com/LikhithKumarTM/Cipher-Core)

[Download Complete Source Code](https://github.com/LikhithKumarTM/Cipher-Core/archive/refs/heads/github-clean.zip)

---

## 📌 Future Enhancements

- Advanced file security monitoring.
- Improved cloud storage integration.
- Enhanced encryption key management.
- Additional security and access-control features.

---

⭐ If you find this project useful, consider giving the repository a star!

**CipherCore Security Suite – Your Files. Your Security. Your Control.**
