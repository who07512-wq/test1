const API_KEY = "super-secret-bca-key";
const BASE_URL = "";

async function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const res = await fetch(`${BASE_URL}/api/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY
    },
    body: JSON.stringify({ username, password })
  });

  const data = await res.json();

  if (!res.ok) {
    document.getElementById("error").textContent = data.error;
    return;
  }

  localStorage.setItem("auth_token", data.token);
  location.href = "/index.html";
}
