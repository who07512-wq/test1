const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");

const dataDir = path.join(__dirname, "../data");

function writeJSON(file, value) {
  const f = path.join(dataDir, file);
  let data = [];
  try {
    data = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
  } catch (e) {
    console.error(`Error reading ${file}:`, e);
  }

  if (!data.includes(value)) {
    data.push(value);
    fs.writeFileSync(f, JSON.stringify(data, null, 2));
    return true;
  }
  return false;
}

module.exports = app => {

  app.post("/api/admin/course", (req, res) => {
    const success = writeJSON("courses.json", req.body.name);
    res.json({ success, message: success ? "Course added" : "Course already exists" });
  });

  app.post("/api/admin/subject", (req, res) => {
    const success = writeJSON("subjects.json", req.body.name);
    res.json({ success, message: success ? "Subject added" : "Subject already exists" });
  });

  app.post("/api/admin/upload", (req, res) => {
    res.json({ success: true, message: "Uploaded" }); // plug multer later if needed
  });

  app.get("/api/admin/validate", (req, res) => {
    exec("node scripts/validatePYQ.js", (e, out) => {
      if (e) return res.status(500).json({ error: e.message });
      res.json({ report: out });
    });
  });

  app.get("/api/admin/stats", (req, res) => {
    try {
      const courses = fs.existsSync(path.join(dataDir, "courses.json")) ? JSON.parse(fs.readFileSync(path.join(dataDir, "courses.json"))) : [];
      const subjects = fs.existsSync(path.join(dataDir, "subjects.json")) ? JSON.parse(fs.readFileSync(path.join(dataDir, "subjects.json"))) : [];
      res.json({
        courses: courses.length,
        subjects: subjects.length
      });
    } catch (e) {
      res.status(500).json({ error: "Failed to load stats" });
    }
  });

};
