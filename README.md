# CodeAlpha_EcommerceStore

A full-stack e-commerce web application built with **Node.js**, **Express**, and **SQLite3** as part of the CodeAlpha Full-Stack Development Internship.

## Features

- Product catalog browsing and detailed product views
- Shopping cart and order management workflow
- User authentication with hashed passwords (`bcryptjs`) and JWT sessions
- Persistent local database storage using **SQLite3** (`store.db`)
- Responsive frontend served directly from Express

## Tech Stack

- **Backend:** Node.js, Express
- **Database:** SQLite3
- **Auth & Security:** JSON Web Tokens (JWT), bcryptjs
- **Frontend:** HTML, CSS, Vanilla JavaScript

## Project Structure

```text
CodeAlpha_EcommerceStore/
├── public/
│   ├── index.html      # Main storefront UI
│   ├── styles.css      # Styling
│   └── app.js          # Frontend logic & API calls
├── server.js           # Express server & API routes
├── db.js               # SQLite database connection & schema setup
├── store.db            # SQLite database file
├── package.json        # Dependencies and scripts
├── package-lock.json
└── .gitignore
```

## Local Setup

```cmd
git clone [https://github.com/bharath71000-max/CodeAlpha_EcommerceStore.git](https://github.com/bharath71000-max/CodeAlpha_EcommerceStore.git)
cd CodeAlpha_EcommerceStore
npm install
node server.js
```

Open `http://localhost:3000` in your browser (or the port configured in `server.js`).

## Deployment (Render)

- **Build Command:** `npm install`
- **Start Command:** `node server.js`
- **Environment Variables:** Set any required secrets (such as `JWT_SECRET` and `PORT`) in the Render dashboard.

## Author

Bharath Kumar A — [github.com/bharath71000-max](https://github.com/bharath71000-max)
