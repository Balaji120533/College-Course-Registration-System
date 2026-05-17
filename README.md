# College Course Registration System

College Course Registration System is a mini project built with HTML, CSS, JavaScript, Node.js, Express, and MySQL. It provides separate student and admin flows for course registration, profile management, grading, transcript viewing, and course notes management.

## Project Overview

The application includes:

- Student and admin registration/login
- Student dashboard for course registration and course drop
- Admin dashboard for managing courses, instructors, registrations, grades, and notes
- Student and admin profile update pages
- Transcript generation with GPA calculation
- Course notes upload, listing, download, and delete

## Project Structure

```text
finalfolder/
|-- index.html              # Login page
|-- register.html           # Registration page
|-- student.html            # Student dashboard
|-- admin.html              # Admin dashboard
|-- profile.html            # Shared profile page for student/admin
|-- server1.js              # Express + MySQL backend
|-- uploads/                # Uploaded course notes
|-- Balaji.session.sql      # SQL file in repo (currently empty)
`-- README.md
```

## Tech Stack

- Frontend: HTML5, CSS3, vanilla JavaScript
- Backend: Node.js, Express.js
- Database: MySQL
- File upload: Multer
- Middleware: CORS, body-parser

## Backend Configuration

The backend in [server1.js](/d:/balaji/DBMS%20MINI%20PROJECT/finalfolder/server1.js) runs on:

- `http://localhost:5500`

Current MySQL connection settings:

```js
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "password",
  database: "db_college",
});
```

Update these values in `server1.js` before running the project if your local MySQL setup is different.

## Required Node Packages

Install these dependencies:

```bash
npm install express mysql2 body-parser cors multer
```

`path` and `fs` are built into Node.js and do not need installation.

## How To Run

1. Create a MySQL database named `db_college`.
2. Create the tables required by `server1.js`.
3. Install backend dependencies:

```bash
npm install express mysql2 body-parser cors multer
```

4. Start the backend:

```bash
node server1.js
```

5. Open `index.html` in a browser.

If the browser blocks local file access behavior, serve the HTML files with a simple local static server or VS Code Live Server.

## Main Pages

- `index.html`: login page for student/admin
- `register.html`: account creation page
- `student.html`: student dashboard
- `admin.html`: admin dashboard
- `profile.html`: editable profile page for both roles

## Features By Role

### Student

- Register and log in
- View available courses
- Register for a course
- View current registrations
- Drop enrolled courses
- View prerequisites
- View transcript and GPA
- Download course notes for registered courses
- Update profile details

### Admin

- Register and log in
- View dashboard statistics
- Add and delete courses
- View all students
- View recent registrations
- Add instructors
- Submit grades
- Mark registrations as completed
- Upload, list, download, and delete course notes
- Update profile details

## Important API Endpoints

### Authentication and Profile

- `POST /register-user`
- `POST /login`
- `GET /student-profile/:email`
- `GET /admin-profile/:email`
- `PUT /update-student-profile`
- `PUT /update-admin-profile`

### Student Operations

- `POST /register`
- `GET /courses`
- `GET /schedules`
- `GET /student-registrations/:email`
- `DELETE /drop-course/:registrationId`
- `GET /departments`
- `GET /instructors`
- `GET /prerequisites/:courseCode`
- `GET /transcript/:email`

### Admin Operations

- `POST /admin/add-course`
- `DELETE /admin/delete-course/:code`
- `GET /admin/all-students`
- `GET /admin/recent-registrations`
- `POST /admin/add-instructor`
- `PUT /admin/complete-registration/:id`
- `POST /admin/add-department`
- `GET /admin/statistics`

### Grades and Notes

- `POST /submit-grade`
- `POST /admin/upload-note`
- `GET /course-notes/:courseCode`
- `GET /admin/all-notes`
- `DELETE /admin/delete-note/:noteId`
- `GET /download-note/:noteId`

## Database Tables Expected By The Backend

The backend queries these tables:

- `students`
- `admins`
- `departments`
- `courses`
- `course_schedules`
- `registrations`
- `instructors`
- `prerequisites`
- `grades`
- `semesters`
- `course_notes`

You need to create these tables manually
## File Upload Notes

- Upload directory: `uploads/`
- Max upload size: `50 MB`
- Uploaded files are served through `/uploads`
- Notes are downloaded through `/download-note/:noteId`
