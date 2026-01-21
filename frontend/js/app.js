import { saveUserStats } from "./stats.js";
import { auth, onAuthStateChanged } from "./auth-config.js";

document.addEventListener("DOMContentLoaded", () => {
    const API_KEY = "super-secret-bca-key";

    // UI Elements
    const questionsDiv = document.getElementById("questions");
    const statusDiv = document.getElementById("status");
    const selCourse = document.getElementById("selCourse");
    const selSemester = document.getElementById("selSemester");
    const selSubject = document.getElementById("selSubject");
    const selTopic = document.getElementById("selTopic");
    const btnStart = document.getElementById("btnStart");
    const analysisSection = document.getElementById("analysisSection");
    const summaryDiv = document.getElementById("predictionSummary");

    let courseStructure = {};
    let questions = [];
    let currentIndex = 0;
    let sessionStats = { known: 0, revise: 0, hard: 0 };

    onAuthStateChanged(auth, (user) => {
        if (!user) { window.location.href = "login.html"; return; }
        loadStructure();
    });

    async function loadStructure() {
        try {
            const res = await fetch(`/api/structure`, { headers: { "x-api-key": API_KEY } });
            courseStructure = await res.json();
            setupControls();
        } catch (e) { console.error("Structure Load Failed", e); }
    }

    function setupControls() {
        const updateSemesters = () => {
            const course = selCourse.value;
            selSemester.innerHTML = '<option value="">Select Semester</option>';
            selSubject.innerHTML = '<option value="">Select Subject</option>';
            selSubject.disabled = true;

            if (courseStructure[course]) {
                Object.keys(courseStructure[course]).forEach(sem => {
                    selSemester.innerHTML += `<option value="${sem}">Semester ${sem}</option>`;
                });
            }
        };

        // When Course Changes
        selCourse.onchange = updateSemesters;
        updateSemesters(); // Initial run

        // When Semester Changes
        selSemester.onchange = () => {
            const course = selCourse.value;
            const sem = selSemester.value;
            selSubject.innerHTML = '<option value="">Select Subject</option>';

            if (sem && courseStructure[course][sem]) {
                courseStructure[course][sem].forEach(sub => {
                    selSubject.innerHTML += `<option value="${sub}">${sub}</option>`;
                });
                selSubject.disabled = false;
            } else {
                selSubject.disabled = true;
            }
        };

        // When Subject Changes
        selSubject.onchange = async () => {
            const sub = selSubject.value;
            const course = selCourse.value;
            const sem = selSemester.value;
            if (!sub) return;

            btnStart.disabled = false;
            loadTopics(course, sem, sub);
            loadAnalysis(sub);
        };

        btnStart.onclick = () => startSession();
    }

    async function loadTopics(course, sem, sub) {
        try {
            const res = await fetch(`/api/topics?course=${course}&semester=${sem}&subject=${sub}`, { headers: { "x-api-key": API_KEY } });
            if (!res.ok) throw new Error("Failed to load topics");
            const topics = await res.json();
            selTopic.innerHTML = '<option value="">All Topics</option>';
            topics.forEach(t => selTopic.innerHTML += `<option value="${t.topic}">${t.topic} (${t.count})</option>`);
            selTopic.disabled = false;
        } catch (e) {
            console.error("Topics Load Failed", e);
            selTopic.innerHTML = '<option value="">Failed to load topics</option>';
            selTopic.disabled = true;
        }
    }

    async function loadAnalysis(sub) {
        analysisSection.classList.remove("d-none");
        try {
            const res = await fetch(`/api/analysis?subject=${sub}`, { headers: { "x-api-key": API_KEY } });
            const stats = await res.json();
            renderRepeatedTopics(stats);
        } catch (e) { console.error("Analysis Load Failed", e); }
    }

    function renderRepeatedTopics(stats) {
        summaryDiv.innerHTML = "";
        stats.sort((a, b) => b.frequency - a.frequency);
        const maxFreq = stats[0]?.frequency || 1;

        stats.slice(0, 10).forEach(s => {
            const percentage = (s.frequency / maxFreq) * 100;
            const isHigh = s.frequency > 10;
            const col = document.createElement('div');
            col.className = "col-md-6";
            col.innerHTML = `
                <div class="p-3 bg-white rounded-3 shadow-sm border-start border-4 ${isHigh ? 'border-danger' : 'border-primary'} topic-list-item" style="cursor:pointer">
                    <div class="d-flex justify-content-between mb-1">
                        <span class="fw-bold small text-truncate" style="max-width: 70%">${s.topic}</span>
                        <span class="badge ${isHigh ? 'bg-danger' : 'bg-primary'} rounded-pill">${s.frequency} Times</span>
                    </div>
                    <div class="progress" style="height: 4px;">
                        <div class="progress-bar ${isHigh ? 'bg-danger' : 'bg-primary'}" style="width: ${percentage}%"></div>
                    </div>
                </div>
            `;
            col.querySelector('.topic-list-item').onclick = () => {
                selTopic.value = s.topic;
                startSession();
                window.scrollTo({ top: questionsDiv.offsetTop - 100, behavior: 'smooth' });
            };
            summaryDiv.appendChild(col);
        });
    }

    async function startSession() {
        const course = selCourse.value;
        const sem = selSemester.value;
        const sub = selSubject.value;
        const top = selTopic.value;
        const marks = document.getElementById("selMarks").value;
        const yMin = document.getElementById("yearMin").value;
        const yMax = document.getElementById("yearMax").value;

        let url = `/api/pyq?course=${course}&semester=${sem}&subject=${sub}`;
        if (top) url += `&topic=${encodeURIComponent(top)}`;
        if (marks) url += `&marks=${marks}`;
        if (yMin) url += `&year_min=${yMin}`;
        if (yMax) url += `&year_max=${yMax}`;

        const res = await fetch(url, { headers: { "x-api-key": API_KEY } });
        questions = await res.json();
        currentIndex = 0;
        sessionStats = { known: 0, revise: 0, hard: 0 };
        renderQuestion();
    }

    function renderQuestion() {
        questionsDiv.innerHTML = "";
        if (currentIndex >= questions.length) {
            renderResults();
            return;
        }

        const q = questions[currentIndex];
        const card = document.createElement("div");
        card.className = "card glass border-0 p-4 p-md-5 mb-4 shadow-lg text-start fade-in";
        card.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-3">
                <span class="badge rounded-pill bg-primary-subtle text-primary border border-primary-subtle">
                    Question ${currentIndex + 1} / ${questions.length}
                </span>
                <span class="text-muted small fw-bold">${q.year || 'PYQ'} | ${q.marks} Marks</span>
            </div>
            <h3 class="mb-4 fw-bold lh-base">${q.question}</h3>
            <div class="d-flex flex-wrap gap-2 pt-3 border-top">
                <button class="btn btn-outline-success flex-grow-1 py-2 fw-bold action-btn" data-type="known">I KNOW THIS</button>
                <button class="btn btn-outline-warning flex-grow-1 py-2 fw-bold action-btn" data-type="revise">REVISE</button>
                <button class="btn btn-outline-danger flex-grow-1 py-2 fw-bold action-btn" data-type="hard">HARD</button>
            </div>
        `;

        card.querySelectorAll(".action-btn").forEach(btn => {
            btn.onclick = () => {
                sessionStats[btn.dataset.type]++;
                currentIndex++;
                renderQuestion();
            };
        });
        questionsDiv.appendChild(card);
    }

    function renderResults() {
        questionsDiv.innerHTML = `
            <div class="card glass border-0 p-5 text-center fade-in">
                <h2 class="fw-bold mb-4">Practice Complete! 🎉</h2>
                <div class="row g-3 mb-4">
                    <div class="col-4"><div class="p-2 bg-success-subtle rounded text-success fw-bold">${sessionStats.known} Known</div></div>
                    <div class="col-4"><div class="p-2 bg-warning-subtle rounded text-warning fw-bold">${sessionStats.revise} Revise</div></div>
                    <div class="col-4"><div class="p-2 bg-danger-subtle rounded text-danger fw-bold">${sessionStats.hard} Hard</div></div>
                </div>
                <button class="btn btn-primary rounded-pill px-5" onclick="location.reload()">Start New Session</button>
            </div>
        `;
        saveUserStats(selSubject.value, selTopic.value || "General", sessionStats.known, questions.length, selSemester.value, sessionStats.revise, sessionStats.hard);
    }
});
