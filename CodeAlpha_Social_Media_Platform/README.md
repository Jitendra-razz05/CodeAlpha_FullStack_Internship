# PulseConnect — Social Media Platform (CodeAlpha Internship)

A simple, responsive Full Stack Social Media Platform built with HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB (Mongoose).

## Features

- **User Authentication**: Registration and login with `bcrypt` password hashing and JWT authentication.
- **User Profiles & Editing**: View user profiles, customize name, bio, and avatar URL, and browse user posts.
- **Posts (Create, Read, Edit, Delete)**: Publish posts with text and optional image URLs; edit or delete your own posts.
- **Likes & Comments**: Like and unlike posts, add comments, and delete your own comments—all persisted in MongoDB.
- **Follow System**: Discover users, follow and unfollow users, filter feed by "Following", and display followers and following lists.

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose (`codealpha_social_media`)
- **Security**: `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`

## Folder Structure

```text
CodeAlpha_Social_Media_Platform/
├── frontend/
│   ├── assets/
│   │   └── default-avatar.svg
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── config.js
│   │   ├── create-post.js
│   │   ├── feed.js
│   │   └── profile.js
│   ├── create-post.html
│   ├── feed.html
│   ├── index.html
│   ├── login.html
│   ├── profile.html
│   └── register.html
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── postController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Comment.js
│   │   ├── Post.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── commentRoutes.js
│   │   ├── postRoutes.js
│   │   └── userRoutes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

### 2. MongoDB Atlas Setup

1. Create a MongoDB Atlas cluster and database user.
2. Paste your connection string into `backend/.env` for the `codealpha_social_media` database:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/codealpha_social_media?retryWrites=true&w=majority
```

3. Start the backend server:

```bash
npm start
```

### 3. Frontend Setup

Update `PRODUCTION_API_URL` in `frontend/js/config.js` with your deployed backend URL:

```js
const PRODUCTION_API_URL = "https://your-social-media-backend.onrender.com/api";
```

Serve `frontend/` locally with any static server (e.g., `npx serve frontend`) or deploy to Vercel/Netlify.

## Environment Variables (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port (default `5002`) |
| `MONGO_URI` | MongoDB Atlas connection string for `codealpha_social_media` |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration (e.g. `7d`) |
| `FRONTEND_URL` | Comma-separated allowed CORS origins |

## API Endpoints

- `GET /api/health` — Health check
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Get current authenticated user
- `GET /api/users` — List/search users (`?search=`)
- `GET /api/users/:id` — Get user profile, followers, following, and posts
- `PUT /api/users/profile` — Edit current user's profile
- `POST /api/users/:id/follow` — Follow a user
- `POST /api/users/:id/unfollow` — Unfollow a user
- `GET /api/users/:id/followers` — List followers
- `GET /api/users/:id/following` — List following
- `GET /api/posts` — Get posts (`?feed=following` optional)
- `POST /api/posts` — Create post
- `PUT /api/posts/:id` — Edit own post
- `DELETE /api/posts/:id` — Delete own post
- `POST /api/posts/:id/like` — Like post
- `POST /api/posts/:id/unlike` — Unlike post
- `GET /api/comments/post/:postId` — Get comments for post
- `POST /api/comments/post/:postId` — Add comment to post
- `DELETE /api/comments/:id` — Delete own comment

## Deployment Instructions

1. **MongoDB Atlas**: Configure network access and copy the `MONGO_URI` for `codealpha_social_media`.
2. **Backend (Render)**: Deploy `backend/` as a Node Web Service (`npm install` / `npm start`) and configure `.env` variables.
3. **Frontend (Vercel or Netlify)**: Set `PRODUCTION_API_URL` in `frontend/js/config.js`, deploy `frontend/`, and add the deployed domain to `FRONTEND_URL` in Render.

## Screenshots

- _Add screenshots of Landing, Feed, Create Post, and Profile pages here after deployment._
