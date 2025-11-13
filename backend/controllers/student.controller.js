const axios = require('axios');
const db = require('../config/db');

exports.getDashboard = (req, res) => {
  res.send({ message: 'Welcome to Dashboard!' });
};

exports.getCompiler = async (req, res) => {
  const { language, code, stdin } = req.body;

  if (!language || !code) {
    return res.status(400).json({ error: "Language and code are required." });
  }

  try {
    const response = await axios.post("https://emkc.org/api/v2/piston/execute", {
      language,
      version: "*",
      files: [{ name: "main." + language, content: code }],
      stdin: stdin || "",
    });

    res.json({
      message: "Execution successful",
      output: response.data.run.output,
      status: response.data.run.code,
    });
  } catch (error) {
    console.error("Piston API Error:", error.response?.data || error.message);
    res.status(500).json({
      error: "Code execution failed",
      details: error.response?.data || error.message,
    });
  }
};

exports.getDragDropActivity = (req, res) => {
  res.send({ message: 'Drag and Drop!' });
};

exports.getTodo = (req, res) => {
  res.send({ message: 'No Activity Nice!' });
};

exports.getQuiz = (req, res) => {
  res.send({ message: 'You can now take the quiz!' });
};

exports.getArchived = (req, res) => {
  res.send({ message: 'Archived Subjects!' });
};

exports.getSetting = (req, res) => {
  res.send({ message: 'User Settings Access granted!' });
};

// GET /student/subjects - enrolled active subjects for current student
exports.getSubjects = (req, res) => {
  const studentId = req.userId;
  const sql = `
    SELECT s.*
    FROM subjects s
    INNER JOIN student_subjects ss ON s.subject_id = ss.subject_id
    WHERE ss.student_id = ?
      AND (s.is_archived = FALSE OR s.is_archived IS NULL)
    ORDER BY s.created_at DESC
  `;
  db.query(sql, [studentId], (err, rows) => {
    if (err) {
      console.error('Error fetching student subjects:', err);
      return res.status(500).json({ message: 'Failed to load subjects.' });
    }
    return res.json({ subjects: rows });
  });
};

// GET /student/subjects/archived - enrolled archived subjects for current student
exports.getArchivedSubjects = (req, res) => {
  const studentId = req.userId;
  const sql = `
    SELECT s.*
    FROM subjects s
    INNER JOIN student_subjects ss ON s.subject_id = ss.subject_id
    WHERE ss.student_id = ?
      AND s.is_archived = TRUE
    ORDER BY s.created_at DESC
  `;
  db.query(sql, [studentId], (err, rows) => {
    if (err) {
      console.error('Error fetching archived student subjects:', err);
      return res.status(500).json({ message: 'Failed to load archived subjects.' });
    }
    return res.json({ subjects: rows });
  });
};
