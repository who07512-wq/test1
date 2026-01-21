function login() {
  fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: u.value,
      password: p.value
    })
  })
  .then(res => {
    if (res.ok) location.href = "/admin/dashboard.html";
    else alert("Invalid login");
  });
}
