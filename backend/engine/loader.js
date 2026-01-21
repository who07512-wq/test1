const fs = require("fs");
const path = require("path");

const PYQ_BASE = path.join(__dirname, "../../pyq");

let pyqCache = null;

function loadAllPYQs(forceReload = false) {
  if (pyqCache && !forceReload) {
    return pyqCache;
  }

  let allQuestions = [];

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);

    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        walk(filePath);
      } else if (file.endsWith(".json")) {
        try {
          const raw = fs.readFileSync(filePath, "utf-8");
          const data = JSON.parse(raw);

          const relativePath = path.relative(PYQ_BASE, filePath);
          const pathParts = relativePath.split(path.sep);

          // Structure: Course/Semester/Subject/File.json
          // pathParts: ["BCA", "SEM1", "FIT", "2008-15.json"]
          const course = pathParts[0] || "BCA";
          const semFolder = pathParts[1] || "";
          const subject = pathParts[2] || "General";

          if (Array.isArray(data)) {
            data.forEach((q, index) => {
              allQuestions.push({
                id: `${course}-${subject}-${file}-${index}`.replace(/\s+/g, "_"),
                subject: subject,
                semester: parseInt(semFolder.replace(/\D/g, "")) || null,
                course: course,
                ...q
              });
            });
          }
        } catch (e) {
          console.error(`❌ ERROR IN JSON FILE: ${filePath}`);
          console.error(`Reason: ${e.message}`);
        }
      }
    });
  }

  walk(PYQ_BASE);
  pyqCache = allQuestions;
  return allQuestions;
}

function clearCache() {
  pyqCache = null;
}

module.exports = { loadAllPYQs, clearCache };
