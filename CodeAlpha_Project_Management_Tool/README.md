# TaskBoard — Project Management Tool (CodeAlpha Internship)

A Trello-inspired Full Stack Project Management Tool built with HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB (Mongoose).

## Features

- **User Authentication**: Secure registration and login with `bcrypt` and JWT authentication.
- **Project Management**: Create group projects, view accessible projects, edit project details, and delete projects (owner only).
- **Team Member Management**: Project owners can add registered team members by email and remove members.
- **Kanban Task Boards (`project-details.html`)**: Organize tasks across `To Do`, `In Progress`, and `Completed` columns.
- **Task Controls**: Create, edit, and delete tasks; assign tasks to team members; set priorities (`Low`, `Medium`, `High`) and due dates; change task statuses.
- **Task Comments**: Discuss tasks with team members via MongoDB-persisted comment threads.
- **Dashboard & Global Tasks View**: View workspace summary stats (`dashboard.html`) and filter all tasks across projects (`tasks.html`).

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose (`codealpha_project_management`)
- **Security**: `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`

## Folder Structure

```text
CodeAlpha_Project_Management_Tool/
├── frontend/
│   ├── assets/
│   │   └── board-illustration.svg
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── config.js
│   │   ├── dashboard.js
│   │   ├── project-details.js
│   │   ├── projects.js
│   │   └── tasks.js
│   ├── dashboard.html
│   ├── index.html
│   ├── login.html
│   ├── project-details.html
│   ├── projects.html
│   ├── register.html
│   └── tasks.html
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── projectController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Comment.js
│   │   ├── Project.js
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── commentRoutes.js
│   │   ├── projectRoutes.js
│   │   └── taskRoutes.js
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
2. Paste your connection string into `backend/.env` for the `codealpha_project_management` database:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/codealpha_project_management?retryWrites=true&w=majority
```

3. Start the backend server:

```bash
npm start
```

### 3. Frontend Setup

Update `PRODUCTION_API_URL` in `frontend/js/config.js` with your deployed backend URL:

```js
const PRODUCTION_API_URL = "https://your-project-management-backend.onrender.com/api";
```

Serve `frontend/` locally with any static server (e.g., `npx serve frontend`) or deploy to Vercel/Netlify.

## Environment Variables (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port (default `5003`) |
| `MONGO_URI` | MongoDB Atlas connection string for `codealpha_project_management` |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration (e.g. `7d`) |
| `FRONTEND_URL` | Comma-separated allowed CORS origins |

## API Endpoints

- `GET /api/health` — Health check
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Get current user
- `GET /api/auth/users` — List registered users
- `GET /api/projects` — Get projects owned by or shared with current user
- `POST /api/projects` — Create project
- `GET /api/projects/:id` — Get project details and tasks
- `PUT /api/projects/:id` — Edit project (Owner only)
- `DELETE /api/projects/:id` — Delete project (Owner only)
- `POST /api/projects/:id/members` — Add member by email (Owner only)
- `DELETE /api/projects/:id/members/:userId` — Remove member (Owner only)
- `GET /api/tasks` — List tasks across user's projects (`?projectId=&status=&priority=`)
- `GET /api/tasks/project/:projectId` — List tasks for a project
- `POST /api/tasks/project/:projectId` — Create task in a project
- `PUT /api/tasks/:id` — Update task
- `DELETE /api/tasks/:id` — Delete task
- `GET /api/comments/task/:taskId` — Get comments for a task
- `POST /api/comments/task/:taskId` — Add comment to a task
- `DELETE /api/comments/:id` — Delete own comment

## Deployment Instructions

1. **MongoDB Atlas**: Configure network access and copy the `MONGO_URI` for `codealpha_project_management`.
2. **Backend (Render)**: Deploy `backend/` as a Node Web Service (`npm install` / `npm start`) and configure `.env` variables.
3. **Frontend (Vercel or Netlify)**: Set `PRODUCTION_API_URL` in `frontend/js/config.js`, deploy `frontend/`, and add the deployed domain to `FRONTEND_URL` in Render.

## Screenshots

- _Add screenshots of Dashboard, Projects, Kanban Board, and Tasks pages here after deployment._
