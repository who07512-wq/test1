function parseBody(req, cb) {
  let body = "";
  req.on("data", chunk => body += chunk);
  req.on("end", () => cb(JSON.parse(body || "{}")));
}

function login(req, res) {
  parseBody(req, data => {
    if (
      data.username === process.env.ADMIN_USER &&
      data.password === process.env.ADMIN_PASS
    ) {
      res.writeHead(200, {
        "Set-Cookie": "admin_session=true; HttpOnly",
        "Content-Type": "application/json"
      });
      res.end(JSON.stringify({ success: true }));
    } else {
      res.writeHead(401);
      res.end(JSON.stringify({ error: "Invalid credentials" }));
    }
  });
}

function isAdmin(req) {
  return (req.headers.cookie || "").includes("admin_session=true");
}

module.exports = { login, isAdmin };
