# Sphere | Premium Real-time Social Media Network

Sphere is a full-stack, production-ready social media platform built using the MERN Stack. Inspired by modern platforms like Instagram, Threads, and X (Twitter), it features real-time interactions, live chats, presence tracking, dark/light modes, and comprehensive content moderation tools.

---

## 🚀 Key Features

### 🔐 Authentication & Session Security
- User registration, login, and secure logout.
- JWT-based authentication stored in secure, `httpOnly` cookies.
- Password hashing with `bcryptjs`.
- Client-side and server-side protected routes.

### 👤 Profile Customization
- Upload custom avatars and cover photos (backed by Cloudinary or Base64 Data URI fallbacks).
- Rich user biographies.
- Follow/Unfollow toggle actions.
- Real-time follow status sync.

### 📝 Posts & Comments Feed
- Rich post publisher supporting text and up to 10 image uploads.
- Dynamic hashtags parsing and **Trending Hashtags** panel lookups.
- Double-click or icon toggle likes, bookmark saves, and shares/reposts.
- Collapsible comment drawer containing nested inline reply threads.
- Infinite scroll pagination utilizing `IntersectionObserver`.

### 💬 Real-time Messaging (Socket.io)
- Live 1-to-1 chat threads with text and image attachments.
- Active status green dots for online users.
- Live typing indicator text ("Alice is typing...").
- Seen double-check ticks for read checkmarks.
- Floating emoji shortcuts panel.

### 🔔 Smart Notification system
- Push notifications for follows, comments, replies, and likes.
- In-app toast alerts for message received triggers.
- Mark all as read, delete single notification, or clear logs.

### 🛡️ Administrative Dashboard
- Moderation feed listing community reported content reasons.
- Force delete posts or comments violating guidelines.
- User management database view to search and block/unblock users immediately.

---

## 🛠️ Technology Stack

- **Frontend**: React.js, Vite, Tailwind CSS v3, React Router DOM, Axios, Framer Motion, React Icons.
- **Backend**: Node.js, Express.js, Socket.io, Mongoose, JWT, Multer, Cloudinary.
- **Database**: MongoDB.

---

## 📦 Setup & Installation

### Prerequisites
- Make sure [Node.js](https://nodejs.org/) (v16+) is installed.
- Make sure [MongoDB](https://www.mongodb.com/) is installed and running locally on your system, or have a MongoDB Atlas connection string ready.

### 1. Configure the Backend
Navigate to the `backend/` directory:
```bash
cd backend
```

Create a `.env` file in the `backend/` root directory (refer to the `.env` placeholder or copy the values below):
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/social_media_app
JWT_SECRET=production_ready_jwt_secret_key_12345_67890
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Cloudinary configuration (Optional - fallback to base64 Data URIs if left blank)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Install backend dependencies:
```bash
npm install
```

Seed the database with mock accounts, posts, follow networks, chats, and notification metrics:
```bash
npm run seed
```

Start the backend server:
```bash
npm start
```
The server will run on `http://localhost:5001`.

### 2. Configure the Frontend
Open a new terminal window and navigate to the `frontend/` directory:
```bash
cd frontend
```

Install client dependencies:
```bash
npm install
```

Start the Vite React development server:
```bash
npm run dev
```
The application will launch on `http://localhost:5173`.

---

## 🔑 Seeding Accounts for testing

You can log in and test interactions instantly using the mock profiles:

| Role | Email | Password | Username |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@app.com` | `password123` | `admin` |
| **User** | `john@app.com` | `password123` | `johndoe` |
| **User** | `alice@app.com` | `password123` | `alice_smith` |
| **User** | `bob@app.com` | `password123` | `bob_dev` |
| **User** | `emily@app.com` | `password123` | `emily_w` |
