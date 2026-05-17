const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "password",
  database: "db_college",
});

db.connect((err) => {
  if (err) throw err;
  console.log("✅ Connected to MySQL database");
});

// ============================================
// AUTHENTICATION & REGISTRATION
// ============================================

// User Registration
app.post("/register-user", (req, res) => {
  const { name, email, password, phone, role, dept_id, office_location } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  if (role === 'student') {
    db.query(
      "INSERT INTO students (name, email, password, phone, enrollment_date, status) VALUES (?, ?, ?, ?, NOW(), 'Active')",
      [name, email, password, phone],
      (err, result) => {
        if (err) {
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: "Email already registered" });
          }
          return res.status(500).json({ message: err.message });
        }
        res.json({ success: true, message: "Student registered successfully", id: result.insertId });
      }
    );
  } else if (role === 'admin') {
    if (!dept_id) {
      return res.status(400).json({ message: "Department is required for admin" });
    }
    
    db.query(
      "INSERT INTO admins (name, email, password, phone, dept_id, office_location) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, password, phone, dept_id, office_location],
      (err, result) => {
        if (err) {
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: "Email already registered" });
          }
          return res.status(500).json({ message: err.message });
        }
        res.json({ success: true, message: "Admin registered successfully", id: result.insertId });
      }
    );
  } else {
    res.status(400).json({ message: "Invalid role" });
  }
});

// Login
app.post("/login", (req, res) => {
  const { email, password, role } = req.body;

  const demoUsers = {
    student: { email: "student@college.edu", password: "student123", name: "Demo Student", id: 0 },
    admin: { email: "admin@college.edu", password: "admin123", name: "Admin", id: 0 }
  };

  if (role === 'student') {
    if (email === demoUsers.student.email && password === demoUsers.student.password) {
      return res.json({ success: true, name: demoUsers.student.name, role: 'student', id: 0, phone: '' });
    }
    
    db.query("SELECT * FROM students WHERE email = ?", [email], (err, results) => {
      if (err) return res.status(500).json({ message: err.message });
      
      if (results.length > 0 && results[0].password === password) {
        res.json({ 
          success: true, 
          name: results[0].name, 
          role: 'student',
          id: results[0].id,
          phone: results[0].phone
        });
      } else {
        res.status(401).json({ message: "Invalid credentials" });
      }
    });
  } else if (role === 'admin') {
    if (email === demoUsers.admin.email && password === demoUsers.admin.password) {
      return res.json({ success: true, name: demoUsers.admin.name, role: 'admin', id: 0, phone: '' });
    }
    
    db.query("SELECT * FROM admins WHERE email = ?", [email], (err, results) => {
      if (err) return res.status(500).json({ message: err.message });
      
      if (results.length > 0 && results[0].password === password) {
        res.json({ 
          success: true, 
          name: results[0].name, 
          role: 'admin',
          id: results[0].admin_id,
          phone: results[0].phone
        });
      } else {
        res.status(401).json({ message: "Invalid admin credentials" });
      }
    });
  } else {
    res.status(400).json({ message: "Invalid role" });
  }
});

// ============================================
// PROFILE ENDPOINTS
// ============================================

app.get("/student-profile/:email", (req, res) => {
  const email = req.params.email;
  
  db.query("SELECT * FROM students WHERE email = ?", [email], (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    if (results.length === 0) return res.status(404).json({ message: "Student not found" });
    
    res.json(results[0]);
  });
});

app.get("/admin-profile/:email", (req, res) => {
  const email = req.params.email;
  
  db.query(
    `SELECT a.*, d.dept_name 
     FROM admins a 
     LEFT JOIN departments d ON a.dept_id = d.dept_id 
     WHERE a.email = ?`,
    [email],
    (err, results) => {
      if (err) return res.status(500).json({ message: err.message });
      if (results.length === 0) return res.status(404).json({ message: "Admin not found" });
      
      res.json(results[0]);
    }
  );
});

app.put("/update-student-profile", (req, res) => {
  const { name, email, phone, currentEmail } = req.body;
  
  db.query(
    "UPDATE students SET name = ?, email = ?, phone = ? WHERE email = ?",
    [name, email, phone, currentEmail],
    (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ message: "Email already in use" });
        }
        return res.status(500).json({ message: err.message });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json({ success: true, message: "Profile updated successfully" });
    }
  );
});

app.put("/update-admin-profile", (req, res) => {
  const { name, email, phone, office_location, currentEmail } = req.body;
  
  db.query(
    "UPDATE admins SET name = ?, email = ?, phone = ?, office_location = ? WHERE email = ?",
    [name, email, phone, office_location, currentEmail],
    (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ message: "Email already in use" });
        }
        return res.status(500).json({ message: err.message });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Admin not found" });
      }
      res.json({ success: true, message: "Profile updated successfully" });
    }
  );
});

// ============================================
// COURSE NOTES ENDPOINTS
// ============================================

// Upload course notes (Admin only)
app.post("/admin/upload-note", upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const { course_code, title, description, uploaded_by } = req.body;

  if (!course_code || !title) {
    // Delete uploaded file if validation fails
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: "Course code and title are required" });
  }

  const noteData = {
    course_code,
    title,
    description: description || '',
    file_name: req.file.originalname,
    file_path: req.file.path,
    file_type: req.file.mimetype,
    file_size: req.file.size,
    uploaded_by: uploaded_by || 'Admin'
  };

  db.query(
    "INSERT INTO course_notes (course_code, title, description, file_name, file_path, file_type, file_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [noteData.course_code, noteData.title, noteData.description, noteData.file_name, noteData.file_path, noteData.file_type, noteData.file_size, noteData.uploaded_by],
    (err, result) => {
      if (err) {
        fs.unlinkSync(req.file.path);
        return res.status(500).json({ message: err.message });
      }
      res.json({ success: true, message: "Note uploaded successfully", note_id: result.insertId });
    }
  );
});

// Get all notes for a course
app.get("/course-notes/:courseCode", (req, res) => {
  const courseCode = req.params.courseCode;

  db.query(
    "SELECT * FROM course_notes WHERE course_code = ? ORDER BY upload_date DESC",
    [courseCode],
    (err, results) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json(results);
    }
  );
});

// Get all notes (for admin dashboard)
app.get("/admin/all-notes", (req, res) => {
  db.query(
    `SELECT cn.*, c.name as course_name 
     FROM course_notes cn
     LEFT JOIN courses c ON cn.course_code = c.code
     ORDER BY cn.upload_date DESC`,
    (err, results) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json(results);
    }
  );
});

// Delete a note
app.delete("/admin/delete-note/:noteId", (req, res) => {
  const noteId = req.params.noteId;

  // First get the file path
  db.query("SELECT file_path FROM course_notes WHERE note_id = ?", [noteId], (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Note not found" });
    }

    const filePath = results[0].file_path;

    // Delete from database
    db.query("DELETE FROM course_notes WHERE note_id = ?", [noteId], (err, result) => {
      if (err) return res.status(500).json({ message: err.message });

      // Delete file from filesystem
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      res.json({ success: true, message: "Note deleted successfully" });
    });
  });
});

// Download a note
app.get("/download-note/:noteId", (req, res) => {
  const noteId = req.params.noteId;

  db.query("SELECT * FROM course_notes WHERE note_id = ?", [noteId], (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Note not found" });
    }

    const note = results[0];
    const filePath = path.resolve(note.file_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found" });
    }

    res.download(filePath, note.file_name);
  });
});

// ============================================
// STUDENT ENDPOINTS
// ============================================

app.post("/register", (req, res) => {
  const { studentName, studentEmail, courseSelect } = req.body;

  if (!studentName || !studentEmail || !courseSelect) {
    return res.status(400).send("Missing fields");
  }

  db.query(
    "INSERT IGNORE INTO students (name, email) VALUES (?, ?)",
    [studentName, studentEmail],
    (err) => {
      if (err) return res.status(500).send(err.message);

      db.query(
        "SELECT id FROM students WHERE email = ?",
        [studentEmail],
        (err, result) => {
          if (err) return res.status(500).send(err.message);
          const student_id = result[0].id;

          // 1. Check for existing registration
          db.query(
            "SELECT id, status FROM registrations WHERE student_id = ? AND course_code = ?",
            [student_id, courseSelect],
            (err, existingReg) => {
              if (err) return res.status(500).send(err.message);

              if (existingReg.length > 0) {
                const regId = existingReg[0].id;
                const status = existingReg[0].status;

                if (status === 'Dropped' || status === 'Withdrawn') {
                  // Re-register: Update status to 'Enrolled' and registration_date
                  db.query(
                    "UPDATE registrations SET status = 'Enrolled', registration_date = NOW() WHERE id = ?",
                    [regId],
                    (err) => {
                      if (err) return res.status(500).send(err.message);
                      res.send(`✅ ${studentName}, you have re-registered for ${courseSelect}.`);
                    }
                  );
                } else if (status === 'Enrolled') {
                  return res.status(400).send("You are already actively enrolled in this course");
                } else if (status === 'Completed') {
                  return res.status(400).send("You have already completed this course");
                } else {
                  return res.status(400).send("An existing registration for this course was found.");
                }
              } else {
                // No existing registration, perform new insert
                db.query(
                  "INSERT INTO registrations (student_id, course_code, registration_date, status) VALUES (?, ?, NOW(), 'Enrolled')",
                  [student_id, courseSelect],
                  (err) => {
                    if (err) return res.status(500).send(err.message);
                    res.send(`✅ ${studentName}, you have registered for ${courseSelect}.`);
                  }
                );
              }
            }
          );
        }
      );
    }
  );
});

app.get("/courses", (req, res) => {
  db.query(
    `SELECT c.code, c.name, c.description, c.credits, d.dept_name 
     FROM courses c 
     LEFT JOIN departments d ON c.dept_id = d.dept_id`,
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.get("/schedules", (req, res) => {
  db.query(
    `SELECT cs.schedule_id, cs.course_code, co.name as course_name, cs.section, 
            cs.days, cs.start_time, cs.end_time, cs.room, cs.capacity, cs.enrolled_count,
            i.name as instructor, s.semester_name
     FROM course_schedules cs
     JOIN courses co ON cs.course_code = co.code
     LEFT JOIN instructors i ON cs.instructor_id = i.instructor_id
     JOIN semesters s ON cs.semester_id = s.semester_id
     WHERE s.is_active = TRUE`,
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.get("/student-registrations/:email", (req, res) => {
  const email = req.params.email;

  db.query(
    `SELECT r.id, c.code, c.name, r.registration_date, r.status, g.grade
     FROM registrations r
     JOIN students s ON r.student_id = s.id
     JOIN courses c ON r.course_code = c.code
     LEFT JOIN grades g ON r.id = g.registration_id
     WHERE s.email = ?
     ORDER BY r.registration_date DESC`,
    [email],
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.delete("/drop-course/:registrationId", (req, res) => {
  const registrationId = req.params.registrationId;

  db.query(
    "UPDATE registrations SET status = 'Dropped' WHERE id = ?",
    [registrationId],
    (err, result) => {
      if (err) return res.status(500).send(err.message);
      if (result.affectedRows === 0) {
        return res.status(404).send("Registration not found");
      }
      res.send("✅ Course dropped successfully");
    }
  );
});

app.get("/departments", (req, res) => {
  db.query("SELECT * FROM departments", (err, results) => {
    if (err) return res.status(500).send(err.message);
    res.json(results);
  });
});

app.get("/instructors", (req, res) => {
  db.query(
    `SELECT i.instructor_id, i.name, i.email, i.phone, i.office_location, 
            d.dept_name
     FROM instructors i
     LEFT JOIN departments d ON i.dept_id = d.dept_id`,
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.get("/prerequisites/:courseCode", (req, res) => {
  const courseCode = req.params.courseCode;

  db.query(
    `SELECT p.required_course_code, c.name as required_course_name, p.min_grade
     FROM prerequisites p
     JOIN courses c ON p.required_course_code = c.code
     WHERE p.course_code = ?`,
    [courseCode],
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.post("/submit-grade", (req, res) => {
  const { registrationId, grade, gradePoints, remarks } = req.body;

  db.query(
    "INSERT INTO grades (registration_id, grade, grade_points, remarks) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE grade = ?, grade_points = ?, remarks = ?",
    [registrationId, grade, gradePoints, remarks, grade, gradePoints, remarks],
    (err) => {
      if (err) return res.status(500).send(err.message);
      res.send("✅ Grade submitted successfully");
    }
  );
});

app.get("/transcript/:email", (req, res) => {
  const email = req.params.email;

  db.query(
    `SELECT s.name as student_name, c.code, c.name as course_name, 
            c.credits, g.grade, g.grade_points, r.registration_date
     FROM students s
     JOIN registrations r ON s.id = r.student_id
     JOIN courses c ON r.course_code = c.code
     LEFT JOIN grades g ON r.id = g.registration_id
     WHERE s.email = ? AND r.status = 'Completed'
     ORDER BY r.registration_date`,
    [email],
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      
      let totalPoints = 0;
      let totalCredits = 0;
      results.forEach(row => {
        if (row.grade_points) {
          totalPoints += row.grade_points * row.credits;
          totalCredits += row.credits;
        }
      });
      const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;

      res.json({
        student: results[0]?.student_name || "Unknown",
        courses: results,
        gpa: gpa,
        totalCredits: totalCredits
      });
    }
  );
});

// ============================================
// ADMIN ENDPOINTS
// ============================================

app.post("/admin/add-course", (req, res) => {
  const { code, name, description, credits, dept_id } = req.body;

  if (!code || !name || !credits) {
    return res.status(400).send("Missing required fields");
  }

  db.query(
    "INSERT INTO courses (code, name, description, credits, dept_id) VALUES (?, ?, ?, ?, ?)",
    [code, name, description, credits, dept_id],
    (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).send("Course code already exists");
        }
        return res.status(500).send(err.message);
      }
      res.send(`✅ Course ${code} added successfully`);
    }
  );
});

app.delete("/admin/delete-course/:code", (req, res) => {
  const code = req.params.code;

  db.query("DELETE FROM courses WHERE code = ?", [code], (err, result) => {
    if (err) return res.status(500).send(err.message);
    if (result.affectedRows === 0) {
      return res.status(404).send("Course not found");
    }
    res.send("✅ Course deleted successfully");
  });
});

app.get("/admin/all-students", (req, res) => {
  db.query("SELECT * FROM students ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).send(err.message);
    res.json(results);
  });
});

app.get("/admin/recent-registrations", (req, res) => {
  db.query(
    `SELECT r.id as registration_id, s.name as student_name, s.email as student_email,
            c.code as course_code, c.name as course_name, r.registration_date, r.status
     FROM registrations r
     JOIN students s ON r.student_id = s.id
     JOIN courses c ON r.course_code = c.code
     ORDER BY r.registration_date DESC
     LIMIT 100`,
    (err, results) => {
      if (err) return res.status(500).send(err.message);
      res.json(results);
    }
  );
});

app.post("/admin/add-instructor", (req, res) => {
  const { name, email, phone, dept_id, office_location } = req.body;

  if (!name || !email || !dept_id) {
    return res.status(400).send("Missing required fields");
  }

  db.query(
    "INSERT INTO instructors (name, email, phone, dept_id, office_location) VALUES (?, ?, ?, ?, ?)",
    [name, email, phone, dept_id, office_location],
    (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).send("Email already exists");
        }
        return res.status(500).send(err.message);
      }
      res.send(`✅ Instructor ${name} added successfully`);
    }
  );
});

app.put("/admin/complete-registration/:id", (req, res) => {
  const id = req.params.id;

  db.query(
    "UPDATE registrations SET status = 'Completed' WHERE id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).send(err.message);
      if (result.affectedRows === 0) {
        return res.status(404).send("Registration not found");
      }
      res.send("✅ Registration completed");
    }
  );
});

app.post("/admin/add-department", (req, res) => {
  const { dept_code, dept_name, head_of_dept, building, contact_email } = req.body;

  if (!dept_code || !dept_name) {
    return res.status(400).send("Missing required fields");
  }

  db.query(
    "INSERT INTO departments (dept_code, dept_name, head_of_dept, building, contact_email) VALUES (?, ?, ?, ?, ?)",
    [dept_code, dept_name, head_of_dept, building, contact_email],
    (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).send("Department code already exists");
        }
        return res.status(500).send(err.message);
      }
      res.send(`✅ Department ${dept_name} added successfully`);
    }
  );
});

app.get("/admin/statistics", (req, res) => {
  const stats = {};

  db.query("SELECT COUNT(*) as count FROM courses", (err, result) => {
    if (err) return res.status(500).send(err.message);
    stats.totalCourses = result[0].count;

    db.query("SELECT COUNT(*) as count FROM students", (err, result) => {
      if (err) return res.status(500).send(err.message);
      stats.totalStudents = result[0].count;

      db.query("SELECT COUNT(*) as count FROM registrations WHERE status = 'Enrolled'", (err, result) => {
        if (err) return res.status(500).send(err.message);
        stats.activeRegistrations = result[0].count;

        db.query("SELECT COUNT(*) as count FROM instructors", (err, result) => {
          if (err) return res.status(500).send(err.message);
          stats.totalInstructors = result[0].count;

          res.json(stats);
        });
      });
    });
  });
});

// ============================================
// START SERVER
// ============================================
const PORT = 5500;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));