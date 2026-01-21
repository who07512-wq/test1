import { auth, onAuthStateChanged } from "./auth-config.js";

document.addEventListener("DOMContentLoaded", () => {
  const API_KEY = "super-secret-bca-key";
  const BASE_URL = ""; 

  const topicList = document.getElementById("topicList");
  const meta = document.getElementById("meta");

  // Helper: Create a Loading Spinner
  const showLoading = () => {
    if (topicList) {
      topicList.innerHTML = `
        <div class="text-center py-5 fade-in">
          <div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;"></div>
          <p class="mt-3 text-muted fw-bold">Fetching latest data...</p>
        </div>`;
    }
  };

  // Helper: Create an Error Message
  const showError = (msg) => {
    if (topicList) {
      topicList.innerHTML = `
        <div class="alert alert-danger shadow-sm border-0 d-flex align-items-center fade-in" role="alert">
          <i class="bi bi-exclamation-triangle-fill me-3 fs-3"></i>
          <div>
            <strong>Oops! Connection Error</strong><br>
            ${msg || "Failed to reach the server. Please check your internet or refresh."}
            <button class="btn btn-sm btn-outline-danger ms-3" onclick="location.reload()">Retry</button>
          </div>
        </div>`;
    }
  };

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const course = params.get("course") || "BCA";
    const semester = params.get("semester");
    const subject = params.get("subject");

    if (topicList && meta) {
      if (semester && subject) {
        meta.textContent = `${course} · Semester ${semester} · ${subject}`;
        loadTopics(course, semester, subject);
      } else {
        meta.textContent = `${course} · Course Structure`;
        loadStructure(course);
      }
    }
  });

  async function loadStructure(courseName) {
    showLoading();
    try {
      const res = await fetch(`${BASE_URL}/api/structure`, {
        headers: { "x-api-key": API_KEY }
      });
      
      if (!res.ok) throw new Error(`Server returned ${res.status}`);

      const data = await res.json();
      const structure = data[courseName];

      if (!structure) {
        showError("Course structure not found in the database.");
        return;
      }

      topicList.innerHTML = "";
      Object.keys(structure).forEach(sem => {
        const subjects = structure[sem];
        if (subjects.length === 0) return;

        const card = document.createElement("div");
        card.className = "card border-0 shadow-sm mb-4 glass p-4 fade-in";
        card.innerHTML = `<h5 class="fw-bold text-primary mb-3">Semester ${sem}</h5>`;

        const listGroup = document.createElement("div");
        listGroup.className = "list-group list-group-flush";

        subjects.forEach(sub => {
          listGroup.innerHTML += `
            <a href="topics.html?course=${courseName}&semester=${sem}&subject=${sub}" 
               class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3 bg-transparent">
              <div class="d-flex align-items-center">
                <i class="bi bi-book text-muted me-3"></i>
                <span class="fw-medium">${sub}</span>
              </div>
              <span class="badge bg-white text-primary border rounded-pill small">Browse Topics</span>
            </a>`;
        });
        card.appendChild(listGroup);
        topicList.appendChild(card);
      });
    } catch (err) {
      showError(err.message);
    }
  }

  async function loadTopics(course, semester, subject) {
    showLoading();
    try {
      const url = `${BASE_URL}/api/topics?course=${course}&semester=${semester}&subject=${subject}`;
      const res = await fetch(url, { headers: { "x-api-key": API_KEY } });
      
      if (!res.ok) throw new Error("Failed to load topics for this subject.");

      const topics = await res.json();
      topicList.innerHTML = "";

      if (!Array.isArray(topics) || topics.length === 0) {
        topicList.innerHTML = `<div class="p-5 text-center text-muted card glass fade-in">No topics categorized for this subject yet.</div>`;
        return;
      }

      const ul = document.createElement("ul");
      ul.className = "list-group shadow-sm fade-in";
      topics.forEach(t => {
        ul.innerHTML += `
          <li class="list-group-item d-flex justify-content-between align-items-center position-relative">
            <a href="topic.html?course=${course}&semester=${semester}&subject=${subject}&topic=${encodeURIComponent(t.topic)}" 
               class="text-decoration-none text-dark fw-medium stretched-link">
              ${t.topic}
            </a>
            <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill">${t.count} Qs</span>
          </li>`;
      });
      topicList.appendChild(ul);
    } catch (err) {
      showError(err.message);
    }
  }
});
