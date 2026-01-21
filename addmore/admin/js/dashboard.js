function addCourse() {
  fetch("/api/admin/course", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: course.value })
  }).then(() => alert("Course added"));
}

function addSubject() {
  fetch("/api/admin/subject", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: subject.value })
  }).then(() => alert("Subject added"));
}

function runValidation() {
  fetch("/api/admin/validate")
    .then(res => res.text())
    .then(out => validationOutput.textContent = out);
}
