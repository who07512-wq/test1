function checkApiKey(req, res) {
  const incomingKey = req.headers["x-api-key"];
  const expectedKey = process.env.API_KEY;

  // DEBUG LOGS (You will see these in your terminal)
  console.log("--- Auth Check ---");
  console.log("Incoming Key from Browser:", incomingKey);
  console.log("Expected Key from .env:", expectedKey);

  if (!expectedKey) {
    console.error("CRITICAL: API_KEY is not defined in your .env file!");
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Server missing .env configuration" }));
    return false;
  }

  if (!incomingKey || incomingKey !== expectedKey) {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Unauthorized: Invalid API Key" }));
    return false;
  }

  return true;
}

module.exports = { checkApiKey };
