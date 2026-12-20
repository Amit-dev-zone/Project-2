# Interactive Learning Management System (LMS)

Axlero Digital Transformation — Project 2: Education & EdTech.

## Architecture
- **Backend (`backend/`)**: Node.js, Express, JavaScript (ESM), MongoDB (Mongoose) following Clean Architecture (`config/`, `domain/`, `application/`, `infrastructure/`, `interfaces/`).
- **Frontend (`frontend/`)**: React + Vite + JavaScript (JSX).

## Getting Started

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Optional: populate demo instructor, student, and courses
npm run dev
```

Demo accounts created by `npm run seed`:
- **Instructor:** `instructor@axlero.dev` / `password123`
- **Student:** `student@axlero.dev` / `password123`

Run backend tests:
```bash
cd backend
npm test
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Week 1 API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a `student` or `instructor` |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/courses` | Public | List published courses (syllabus only; no `videoUrl` or quiz keys) |
| `GET` | `/api/courses/:courseId` | Public | Get published course syllabus |
| `POST` | `/api/courses/:courseId/enroll` | Student | Idempotently enroll in a published course |
| `GET` | `/api/enrollments/me` | Student | List the authenticated student's enrollments |
