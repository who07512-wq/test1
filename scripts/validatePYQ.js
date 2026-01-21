/**
 * =====================================
 * PYQ VALIDATOR — REAL EXAM DATA SAFE
 * =====================================
 */

const fs = require("fs");
const path = require("path");

const DATA_DIR = "/home/hackersage/Desktop/re/website/pyq";

console.log("📁 DATA DIRECTORY:", DATA_DIR);

// ---------- HELPERS ----------
function getAllJsonFiles(dir) {
  let results = [];
  fs.readdirSync(dir).forEach(file => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results = results.concat(getAllJsonFiles(full));
    } else if (file.endsWith(".json")) {
      results.push(full);
    }
  });
  return results;
}

function extractQuestion(q) {
  if (typeof q === "string") return q.trim();
  if (typeof q === "object" && q !== null) {
    return q.question || q.q || q.text || "";
  }
  return "";
}

function isJunk(text) {
  const junkPatterns = [
    /^section/i,
    /^unit/i,
    /^or$/i,
    /^attempt/i,
    /^part/i,
    /^[ivx]+$/i,
    /^\d+$/,
  ];
  return junkPatterns.some(rx => rx.test(text.trim()));
}

function isValidQuestion(text) {
  if (!text) return false;
  if (text.length < 8) return false;
  if (isJunk(text)) return false;
  return true;
}

// ---------- MAIN ----------
function run() {
  const report = {
    summary: {
      total_files: 0,
      total_items: 0,
      valid_questions: 0,
      ignored_items: 0
    },
    samples_ignored: [],
    schema: {}
  };

  const files = getAllJsonFiles(DATA_DIR);
  report.summary.total_files = files.length;

  files.forEach(filePath => {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));

    if (!Array.isArray(raw)) return;

    report.schema.array_of_strings ??= 0;
    report.schema.array_of_strings++;

    raw.forEach(item => {
      report.summary.total_items++;

      const text = extractQuestion(item);

      if (isValidQuestion(text)) {
        report.summary.valid_questions++;
      } else {
        report.summary.ignored_items++;
        if (report.samples_ignored.length < 10) {
          report.samples_ignored.push({
            file: filePath,
            value: text
          });
        }
      }
    });
  });

  const outDir = path.join(__dirname, "../reports");
  fs.mkdirSync(outDir, { recursive: true });

  const outFile = path.join(outDir, "pyq-validation-report.json");
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));

  console.log("✅ VALIDATION COMPLETE");
  console.log("📊 FILES:", report.summary.total_files);
  console.log("📄 TOTAL ITEMS:", report.summary.total_items);
  console.log("✅ VALID QUESTIONS:", report.summary.valid_questions);
  console.log("🗑️ IGNORED (HEADERS/JUNK):", report.summary.ignored_items);
  console.log("📄 REPORT:", outFile);
}

run();

