fetch("/api/admin/stats")
  .then(res => res.json())
  .then(data => {
    stats.textContent = JSON.stringify(data, null, 2);
  });
