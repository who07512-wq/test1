import { auth, onAuthStateChanged, signOut } from "./auth-config.js";

// Initialize Theme from LocalStorage immediately to prevent flash
const savedTheme = localStorage.getItem("theme") || "light";
document.documentElement.setAttribute("data-theme", savedTheme);

// Load header HTML
fetch("/header.html")
  .then(res => {
    if (!res.ok) throw new Error("Failed to load header.html");
    return res.text();
  })
  .then(html => {
    document.body.insertAdjacentHTML("afterbegin", html);
    initAuthListener();
    highlightActiveLink();
    initThemeToggle();
    initGlobalSearch();
  })
  .catch(err => console.error(err));

function highlightActiveLink() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('href') === path) {
      link.classList.add('active');
    }
  });
}

function initThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;

  const updateIcon = (theme) => {
    btn.innerHTML = theme === "dark"
      ? '<i class="bi bi-sun-fill"></i>'
      : '<i class="bi bi-moon-stars-fill"></i>';
  };

  updateIcon(document.documentElement.getAttribute("data-theme"));

  btn.onclick = () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    updateIcon(next);
  };
}

async function initGlobalSearch() {
  const input = document.getElementById("globalSearch");
  const results = document.getElementById("searchResults");
  if (!input || !results) return;

  // Search logic will be imported/defined here or in separate file
  const { initSearch } = await import("./search.js");
  initSearch(input, results);
}

function initAuthListener() {
  onAuthStateChanged(auth, user => {
    const nav = document.getElementById("navLinks");
    if (!nav) return;

    // Preserve existing theme toggle if it exists (it's in navLinks)
    // Actually themeToggle is at the start of navLinks in our new HTML
    const themeItem = `
      <li class="nav-item">
        <button class="theme-toggle" id="themeToggle" title="Toggle Dark/Light Mode">
          <i class="bi bi-moon-stars-fill"></i>
        </button>
      </li>
    `;

    if (user) {
      nav.innerHTML = themeItem + `
        <li class="nav-item">
          <a class="nav-link" href="/profile.html">Profile</a>
        </li>
        <li class="nav-item">
          <span class="nav-link text-muted small px-3">${user.displayName || user.email.split('@')[0]}</span>
        </li>
        <li class="nav-item">
          <a href="#" class="nav-link" id="logoutBtn">Logout</a>
        </li>
      `;

      initThemeToggle(); // Re-init since we replaced HTML

      document.getElementById("logoutBtn").onclick = async (e) => {
        e.preventDefault();
        await signOut(auth);
        location.href = "/index.html";
      };
    } else {
      nav.innerHTML = themeItem + `
        <li class="nav-item">
          <a class="nav-link" href="/login.html">Login</a>
        </li>
      `;
      initThemeToggle(); // Re-init since we replaced HTML
    }
  });
}
