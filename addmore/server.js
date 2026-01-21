// ================= CORE =================
const express = require("express");
const path = require("path");
require("dotenv").config();

// ================= APP INIT =================
const app = express();
const PORT = 4000;

// ================= MIDDLEWARE =================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================= STATIC FILES =================
// Serve admin frontend
app.use("/admin", express.static(path.join(__dirname, "admin")));

// ================= ROOT REDIRECT =================
app.get("/", (req, res) => {
  res.redirect("/admin/login.html");
});

// ================= ADMIN LOGIN API =================
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (
    username === process.env.ADMIN_USER &&
    password === process.env.ADMIN_PASS
  ) {
    res.cookie("admin_session", "true", { httpOnly: true });
    return res.json({ success: true });
  }

  res.status(401).json({ error: "Invalid credentials" });
});

// ================= PROTECT DASHBOARD =================
app.get("/admin/dashboard.html", (req, res) => {
  const cookie = req.headers.cookie || "";

  if (cookie.includes("admin_session=true")) {
    return res.sendFile(
      path.join(__dirname, "admin/dashboard.html")
    );
  }

  res.redirect("/admin/login.html");
});

// ================= LOAD ADMIN APIs =================
// ✅ CORRECT PATH BASED ON YOUR TREE
require("./admin/api/adminData")(app);

// ================= START SERVER =================
app.listen(PORT, () => {
  console.log(`✅ Admin server running at http://localhost:${PORT}`);
});

