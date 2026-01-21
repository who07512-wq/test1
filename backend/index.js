// ================= CORE =================
const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");

// Load .env from ROOT
require("dotenv").config({ path: path.join(__dirname, "../.env") });

// ================= ENGINE =================
const { loadAllPYQs } = require("./engine/loader");
const { analyzeQuestions } = require("./engine/analyzer");
const { scoreQuestions } = require("./engine/scorer");
const { filterQuestions } = require("./engine/filter");
const { applySemesterMapping } = require("./engine/semester");
const { assignTopic } = require("./engine/topicAssigner");
const { search } = require("./engine/searchEngine");

// ================= SECURITY =================
const { checkApiKey } = require("./api/auth");
const { validateQuery } = require("./api/validate");
const { rateLimit } = require("./api/rateLimit");

// ================= RANK CHECKER =================
const rankChecker = require("./api/rankChecker");

// ================= CONFIG =================
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, "../frontend");

const app = express();

// ================= START =================
let GLOBAL_DATA = [];

function refreshGlobalData() {
  console.log("📥 Loading and Pre-processing PYQ Data...");
  try {
    let data = loadAllPYQs(true);

    data = data.map(q => ({
      ...q,
      course: q.course || "BCA",
      semester: q.semester || null
    }));

    data = analyzeQuestions(data);

    data = data.map(q => {
      if (!q.topic || q.topic === "General") {
        const result = assignTopic(q.question, q.subject);
        if (result.confidence > 0) {
          return { ...q, topic: result.topic, auto_tagged: true };
        }
      }
      return q;
    });

    data = scoreQuestions(data);
    data = applySemesterMapping(data);
    GLOBAL_DATA = data;
    console.log(`✅ Loaded ${GLOBAL_DATA.length} questions into memory.`);
  } catch (err) {
    console.error("❌ Failed to initialize global data:", err);
  }
}

// Initial Load
refreshGlobalData();

// ---------- MIDDLEWARE ----------
app.use(cors());
app.use(express.json());

// ---------- SECURITY HEADERS ----------
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// ================= HEALTH =================
app.get("/health", (req, res) => {
  res.status(200).send("✅ BCA PYQ Engine running");
});

// ================= API SECURITY =================
app.use("/api", (req, res, next) => {
  if (!rateLimit(req, res)) return;
  if (!checkApiKey(req, res)) return;
  next();
});

// ================= PYQ API =================
app.get("/api/pyq", (req, res) => {
  const query = req.query;
  if (!validateQuery(query)) {
    return res.status(400).json({ error: "Invalid query parameters" });
  }

  try {
    const data = filterQuestions(GLOBAL_DATA, query);
    return res.status(200).json(data);
  } catch (err) {
    console.error("PYQ API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= ANALYSIS API =================
app.get("/api/analysis", (req, res) => {
  const { subject } = req.query;
  if (!subject) return res.status(400).json({ error: "Subject is required" });

  try {
    const data = GLOBAL_DATA.filter(q => q.subject.toLowerCase() === subject.toLowerCase());

    const topicStats = {};
    data.forEach(q => {
      const topic = q.topic || "General";
      topicStats[topic] = (topicStats[topic] || 0) + 1;
    });

    const results = Object.entries(topicStats).map(([topic, frequency]) => ({
      topic,
      frequency
    })).sort((a, b) => b.frequency - a.frequency);

    return res.status(200).json(results);
  } catch (err) {
    console.error("ANALYSIS API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= DIAGNOSTICS =================
app.get("/api/diagnostics", (req, res) => {
  try {
    const report = { total_questions: GLOBAL_DATA.length, subjects: {} };

    GLOBAL_DATA.forEach(q => {
      report.subjects[q.subject] ??= new Set();
      if (q.topic) report.subjects[q.subject].add(q.topic);
    });

    Object.keys(report.subjects).forEach(
      s => (report.subjects[s] = [...report.subjects[s]])
    );

    return res.status(200).json(report);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ================= STRUCTURE =================
app.get("/api/structure", (req, res) => {
  try {
    const structurePath = require.resolve("./config/bcaStructure");
    delete require.cache[structurePath];
    const structure = require("./config/bcaStructure");

    const counts = {};
    GLOBAL_DATA.forEach(q => {
      counts[q.subject] = (counts[q.subject] || 0) + 1;
    });

    structure.metadata = { totals: counts };
    return res.status(200).json(structure);
  } catch (err) {
    console.error("STRUCTURE API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= TOPICS =================
app.get("/api/topics", (req, res) => {
  const query = req.query;
  try {
    const data = filterQuestions(GLOBAL_DATA, query);

    const map = {};
    data.forEach(q => {
      if (!q.topic || q.topic === "General") return;
      map[q.topic] = (map[q.topic] || 0) + 1;
    });

    const topics = Object.entries(map)
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count);

    return res.status(200).json(topics);
  } catch (err) {
    console.error("TOPICS API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= SEARCH API =================
app.get("/api/search", (req, res) => {
  const { q } = req.query;
  try {
    const results = search(q);
    return res.status(200).json(results);
  } catch (err) {
    console.error("SEARCH API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= CACHE RELOAD (Internal/Dev) =================
app.get("/api/admin/reload", (req, res) => {
  refreshGlobalData();
  res.json({ message: "Cache reloaded", count: GLOBAL_DATA.length });
});

// ================= RANK CHECKER API =================
app.get("/api/rank-checker/courses", (req, res) => {
  try {
    const courses = rankChecker.getAvailableCourses();
    return res.status(200).json(courses);
  } catch (err) {
    console.error("RANK CHECKER COURSES ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/rank-checker/details", (req, res) => {
  const { course } = req.query;
  try {
    const details = rankChecker.getDetails(course);
    return res.status(200).json(details);
  } catch (err) {
    console.error("RANK CHECKER DETAILS ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/rank-checker/search", (req, res) => {
  const { rank, category, course } = req.query;
  try {
    const userRank = parseInt(rank);
    if (isNaN(userRank)) return res.status(400).json({ error: "Invalid rank" });

    const results = rankChecker.performSearch(userRank, category, course);
    return res.status(200).json(results);
  } catch (err) {
    console.error("RANK CHECKER SEARCH ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ================= STATIC FILES =================
app.use(express.static(FRONTEND_DIR));

// Fallback for .html extensions
app.use((req, res, next) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    const filePath = path.join(FRONTEND_DIR, req.path + '.html');
    if (fs.existsSync(filePath)) {
      return res.sendFile(filePath);
    }
  }
  next();
});

// ================= 404 =================
app.use((req, res) => {
  const notFound = path.join(FRONTEND_DIR, "404.html");
  if (fs.existsSync(notFound)) {
    res.status(404).sendFile(notFound);
  } else {
    res.status(404).send("<h1>404 Not Found</h1>");
  }
});

// ================= START =================
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

