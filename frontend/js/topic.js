import { auth, onAuthStateChanged } from "./auth-config.js";

const API_KEY = "super-secret-bca-key";
const BASE_URL = "";

document.addEventListener("DOMContentLoaded", () => {
  onAuthStateChanged(auth, user => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }
    loadTopic();
  });
});

async function loadTopic() {
  const params = new URLSearchParams(window.location.search);
  const course = params.get("course") || "BCA";
  const semester = params.get("semester");
  const subject = params.get("subject");
  const topic = params.get("topic");

  const list = document.getElementById("questionList");
  const topicTitle = document.getElementById("topicTitle");

  if (!subject || !topic) {
    topicTitle.textContent = "Invalid Parameters";
    return;
  }

  // Show Loading Spinner
  list.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border text-primary" role="status"></div>
      <p class="text-muted mt-2">Loading questions...</p>
    </div>`;

  try {
    // CRITICAL: We must encode the topic name because it contains '&'
    const apiUrl = `${BASE_URL}/api/pyq?course=${course}&semester=${semester}&subject=${subject}&topic=${encodeURIComponent(topic)}`;
    
    const res = await fetch(apiUrl, { 
      headers: { "x-api-key": API_KEY } 
    });

    if (!res.ok) throw new Error("Server Error");

    const questions = await res.json();
    list.innerHTML = ""; // Clear loader

    if (questions.length === 0) {
      list.innerHTML = `
        <div class="alert alert-warning fade-in">
          <i class="bi bi-info-circle me-2"></i> No questions found for this specific topic in the database.
        </div>`;
      return;
    }

    // Set SEO & UI
    document.title = `${topic} | ${subject}`;
    topicTitle.textContent = topic;
    document.getElementById("topicMeta").textContent = `${course} · Semester ${semester} · ${subject}`;

    // Update Breadcrumbs
    const bc = document.getElementById("breadcrumb");
    if(bc) {
        bc.innerHTML = `
            <li class="breadcrumb-item"><a href="index.html">Home</a></li>
            <li class="breadcrumb-item"><a href="topics.html?course=${course}&semester=${semester}&subject=${subject}">${subject}</a></li>
            <li class="breadcrumb-item active">${topic}</li>
        `;
    }

    // Render Questions
    questions.forEach(q => {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex justify-content-between align-items-start p-3 mb-2 border rounded shadow-sm fade-in";
      li.innerHTML = `
        <div class="ms-2 me-auto">
          <div class="fw-bold">${q.question}</div>
          <small class="text-muted">Year: ${q.year || 'N/A'} | Unit: ${q.unit || 'N/A'}</small>
        </div>
        <span class="badge bg-primary rounded-pill">${q.marks} Marks</span>
      `;
      list.appendChild(li);
    });

    document.getElementById("practiceBtn").onclick = () => {
      window.location.href = `practice.html?course=${course}&semester=${semester}&subject=${subject}&topic=${encodeURIComponent(topic)}`;
    };

  } catch (err) {
    list.innerHTML = `
      <div class="alert alert-danger p-4 text-center">
        <h5>Failed to load topic</h5>
        <p>${err.message}</p>
        <button class="btn btn-primary btn-sm" onclick="location.reload()">Try Again</button>
      </div>`;
  }
}
