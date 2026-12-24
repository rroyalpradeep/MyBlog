# 📝 MyBlog

A dynamic and responsive **Blog Web Application** built using **React.js**, **Express.js**, **Node.js**, and **MongoDB** (MERN Stack). This platform allows users to **create, read, update, and delete** blog posts with a seamless UI and secure backend.

## 🚀 Features

- ✍️ **Create Blog Posts** – Add titles, descriptions, and rich content
- 🗂️ **Categorize Posts** – Organize posts under custom tags
- 🔐 **User Authentication** – Register, log in, and manage sessions securely
- ✏️ **Update & Delete** – Only authors can edit or delete their own posts
- 📱 **Responsive Design** – Works flawlessly across devices
- 🌐 **RESTful API Integration** – Built with Express and MongoDB

---

## 🛠️ Tech Stack

| Frontend        | Backend         | Database  | Tools       |
|-----------------|------------------|-----------|-------------|
| React.js        | Node.js          | MongoDB   | Postman     |
| HTML, CSS, JS   | Express.js       | Mongoose  | Git & GitHub |
| Axios, React Router | bcrypt, JWT |           | VS Code     |

---

## 📸 Screenshots

![MyBlog Homepage](Images/homepage.png)
![Admin Panel](Images/admin_panel.png)
![About Me](Images/about_me.png)
![Skills Set](Images/skills_set.png)
![Contact Us](Images/contact_us.png)


## 📂 Folder Structure


MyBlog/
├── client/ # React frontend
│ ├── src/
│ │ ├── components/ # UI Components
│ │ ├── pages/ # Main page views
│ │ └── App.js
│ └── ...
├── server/ # Node.js backend
│ ├── routes/ # API routes
│ ├── models/ # Mongoose models
│ ├── controllers/ # Route logic
│ └── server.js
└── .env



---

## 📦 Installation & Setup

```bash
git clone https://github.com/rroyalpradeep/MyBlog.git
cd MyBlog
npm install
node index.js
```

Open <http://localhost:8080/posts>.

## Contact email configuration

Blog pages work without email settings; contact submissions return HTTP 503 until email is configured.

Use your environment or deployment secret manager for:
- `SMTP_USER`: authenticated Gmail address.
- `SMTP_PASS`: a newly generated Gmail app password or SMTP credential; never commit it.
- `SMTP_TO` (optional): contact-message destination; defaults to `SMTP_USER`.

For local development with Node.js 20.6+:

```bash
cp .env.example .env
# Edit .env privately and supply your own newly rotated credentials.
node --env-file=.env index.js
```

The contact form uses the configured account as the sender and the visitor's email as Reply-To. Do not expose real credentials in screenshots, logs, code, or Git. If credentials were previously committed, revoke and rotate them; removing them from the current source does not remove them from Git history.

Run `npm test` (Node.js 20+) for the contact-route regression tests. They mock SMTP and never send real email.

---

🔐 Authentication
User passwords are hashed using bcrypt

Tokens are issued using JWT

Routes are protected and role-based actions are enforced (e.g., only post authors can edit/delete)

📌 To-Do / Improvements
Add WYSIWYG editor support

Comment system for blog posts

Rich image uploading and media support

Improve mobile responsiveness

Add user profile pages

🤝 Contributing
Contributions, issues and feature requests are welcome!
Feel free to open an issue or submit a pull request.

📄 License
This project is licensed under the MIT License.

🙋‍♂️ Author
Pradeep Soni
📧 pradeepsoniofficial@gmail.com
🔗 GitHub • LinkedIn
