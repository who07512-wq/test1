import { auth, onAuthStateChanged } from "./auth-config.js";
import { getUserStats } from "./stats.js";

document.addEventListener("DOMContentLoaded", () => {
    let userStats = {};
    let courseStructure = {};

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        document.getElementById("userEmail").textContent = user.displayName || user.email.split('@')[0];

        // 1. Fetch User Stats
        userStats = await getUserStats();

        // 2. Fetch Course Structure
        try {
            const res = await fetch("/api/structure", {
                headers: { "x-api-key": "super-secret-bca-key" }
            });
            if (res.ok) {
                courseStructure = await res.json();
            } else {
                throw new Error("Structure fetch failed");
            }
        } catch (e) {
            console.error("Error fetching structure", e);
        }

        renderStats(userStats);
        renderAnalytics(userStats);
        setupSemesterTracker();

        function renderAnalytics(stats) {
            const strongCont = document.getElementById("strongAreas");
            const weakCont = document.getElementById("weakAreas");
            const topTopicsCont = document.getElementById("topTopicsList");

            if (!stats || Object.keys(stats).length <= 4) return;

            const subjects = [];
            const accuracyData = [];
            const strongAreas = [];
            const weakAreas = [];
            const topicCounts = {};
            const marksCounts = { "2.5": 0, "5": 0, "7.5": 0, "10": 0, "12.5": 0 };

            Object.entries(stats).forEach(([key, data]) => {
                if (key === 'email' || key === 'lastActivity' || key === 'badges' || typeof data !== 'object') return;

                const name = data.subject || key.replace(/_/g, ' ').toUpperCase();
                subjects.push(name);
                accuracyData.push(data.accuracy || 0);

                if (data.accuracy >= 70) strongAreas.push(name);
                if (data.accuracy > 0 && data.accuracy < 40) weakAreas.push(name);

                if (data.topics) {
                    Object.entries(data.topics).forEach(([tName, tData]) => {
                        topicCounts[tName] = (topicCounts[tName] || 0) + (tData.known || 0) + (tData.revise || 0) + (tData.hard || 0);
                    });
                }
            });

            // Update Strong/Weak UI
            if (strongAreas.length > 0) {
                strongCont.innerHTML = strongAreas.map(a => `<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill">${a}</span>`).join('');
            }
            if (weakAreas.length > 0) {
                weakCont.innerHTML = weakAreas.map(a => `<span class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill">${a}</span>`).join('');
            }

            // Top Topics Aggregate (Simulated from user data + structure)
            const sortedTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
            if (sortedTopics.length > 0) {
                topTopicsCont.innerHTML = sortedTopics.map(([name, count]) => `
                    <div class="list-group-item border-0 px-0 d-flex justify-content-between align-items-center bg-transparent">
                        <span class="fw-medium small">${name}</span>
                        <span class="badge bg-opacity-10 bg-primary text-primary border rounded-pill">${count} Attempts</span>
                    </div>
                `).join('');
            }

            // Charts
            const marksCtx = document.getElementById('marksChart').getContext('2d');
            new Chart(marksCtx, {
                type: 'bar',
                data: {
                    labels: subjects,
                    datasets: [{
                        label: 'Accuracy %',
                        data: accuracyData,
                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                        borderColor: 'rgb(59, 130, 246)',
                        borderWidth: 2,
                        borderRadius: 8,
                        hoverBackgroundColor: 'rgba(59, 130, 246, 0.4)'
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, max: 100 } }
                }
            });

            // Simulated Dist Chart
            const distCtx = document.getElementById('distChart').getContext('2d');
            new Chart(distCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Easy (5m)', 'Medium (10m)', 'Hard (12.5m)'],
                    datasets: [{
                        data: [45, 35, 20],
                        backgroundColor: ['#22c55e', '#eab308', '#ef4444'],
                        borderWidth: 0,
                        hoverOffset: 10
                    }]
                },
                options: {
                    cutout: '70%',
                    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } } }
                }
            });
        }

        function setupSemesterTracker() {
            const select = document.getElementById("profileSemester");
            const summary = document.getElementById("semesterSummary");

            select.onchange = () => {
                const sem = select.value;
                renderStats(userStats, sem);

                if (!sem) {
                    summary.classList.add("d-none");
                    return;
                }

                const course = "BCA";
                const subjectsInSem = courseStructure[course]?.[sem] || [];

                if (subjectsInSem.length === 0) {
                    summary.classList.add("d-none");
                    return;
                }

                // Calculate progress (Normalize keys to match Firestore)
                let totalInSem = 0;
                let masteredInSem = 0;

                subjectsInSem.forEach(sub => {
                    const normalizedSub = sub.replace(/\s+/g, '_').toLowerCase();
                    const totalInSub = courseStructure.metadata?.totals?.[sub] || 0;
                    totalInSem += totalInSub;

                    const data = userStats[normalizedSub];
                    if (data && data.topics) {
                        Object.values(data.topics).forEach(t => {
                            masteredInSem += t.lastScore || 0;
                        });
                    } else if (data) {
                        masteredInSem += data.lastScore || 0;
                    }
                });

                const percent = totalInSem > 0 ? Math.round((masteredInSem / totalInSem) * 100) : 0;
                const count = subjectsInSem.filter(sub => userStats[sub.replace(/\s+/g, '_').toLowerCase()]).length;
                const total = subjectsInSem.length;

                document.getElementById("semProgressTitle").textContent = `Semester ${sem} Progress`;
                document.getElementById("semPercent").textContent = `${percent}%`;
                document.getElementById("semProgressBar").style.width = `${percent}%`;
                document.getElementById("semProgressText").textContent = `You've mastered ${masteredInSem} out of ${totalInSem} questions across ${total} subjects.`;
                summary.classList.remove("d-none");
            };
        }

        function renderStats(stats, semesterFilter = "") {
            const container = document.getElementById("statsContainer");
            const emptyState = document.getElementById("emptyStats");

            if (!stats) {
                container.classList.add("d-none");
                emptyState.classList.remove("d-none");
                return;
            }

            const allSubjects = Object.entries(stats).filter(([key, val]) =>
                key !== 'email' && key !== 'lastActivity' && key !== 'badges' && typeof val === 'object'
            );

            if (allSubjects.length === 0) {
                container.classList.add("d-none");
                emptyState.classList.remove("d-none");
                return;
            }

            container.innerHTML = "";
            container.classList.remove("d-none");
            emptyState.classList.add("d-none");

            let filteredSubjects = allSubjects;
            if (semesterFilter) {
                const course = "BCA";
                const allowedInSem = (courseStructure[course]?.[semesterFilter] || []).map(s =>
                    s.replace(/\s+/g, '_').toLowerCase()
                );
                filteredSubjects = allSubjects.filter(([key]) => allowedInSem.includes(key));
            }

            if (filteredSubjects.length === 0) {
                container.innerHTML = `
                    <div class="col-12 text-center py-5">
                        <div class="card glass border-0 p-5 opacity-75 rounded-4">
                             <i class="bi bi-calendar-x mb-2" style="font-size: 2rem;"></i>
                             <p class="mb-0 fw-bold">No activity found for Semester ${semesterFilter}</p>
                             <p class="small text-muted">Try practicing some subjects from this semester!</p>
                        </div>
                    </div>
                `;
                return;
            }

            let totalAccuracy = 0;
            let subjectCount = 0;

            filteredSubjects.forEach(([key, data]) => {
                const subjectName = data.subject || key.replace(/_/g, ' ').toUpperCase();
                const totalInSubject = courseStructure.metadata?.totals?.[data.subject] || 0;

                let masteredCount = 0;
                let reviseCount = 0;
                let hardCount = 0;
                let totalTopicAcc = 0;
                let topicCount = 0;

                if (data.topics) {
                    Object.values(data.topics).forEach(t => {
                        masteredCount += t.lastScore || 0;
                        reviseCount += t.revise || 0;
                        hardCount += t.hard || 0;
                        totalTopicAcc += t.accuracy || 0;
                        topicCount++;
                    });
                } else {
                    masteredCount = data.lastScore || 0;
                }

                const subjectAccuracy = totalInSubject > 0 ? Math.round((masteredCount / totalInSubject) * 100) : 0;
                subjectCount++;
                totalAccuracy += topicCount > 0 ? Math.round(totalTopicAcc / topicCount) : (data.accuracy || 0);

                const card = document.createElement("div");
                card.className = "col-md-6 fade-in-up";
                card.innerHTML = `
                    <div class="card subject-card-premium border-0 h-100 overflow-hidden shadow-sm">
                        <div class="card-body p-4 text-start">
                            <div class="d-flex justify-content-between align-items-start mb-3">
                                <h5 class="fw-bold mb-0 tracking-tight">${subjectName}</h5>
                                <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold">
                                    <i class="bi bi-patch-check-fill me-1 x-small"></i> ${subjectAccuracy}% Mastery
                                </span>
                            </div>
                            
                            <div class="progress mb-3 overflow-hidden" style="height: 10px; background: var(--bg-body);">
                                <div class="progress-bar bg-primary-gradient shimmer rounded-pill progress-glow" role="progressbar" 
                                     style="width: ${subjectAccuracy}%"></div>
                            </div>
                            
                            <div class="d-flex justify-content-between x-small text-muted fw-bold mb-2">
                                <span><i class="bi bi-check2-circle text-primary me-1"></i> ${masteredCount} / ${totalInSubject} Mastery</span>
                                <span><i class="bi bi-calendar3 me-1"></i> ${new Date(data.lastPlayed.seconds * 1000).toLocaleDateString()}</span>
                            </div>

                            <div class="d-flex gap-2 mt-3 pt-3 border-top">
                                <span class="badge bg-warning-subtle text-warning border-0 rounded-pill px-2">
                                    <i class="bi bi-arrow-repeat me-1 text-warning"></i> ${reviseCount} Revise
                                </span>
                                <span class="badge bg-danger-subtle text-danger border-0 rounded-pill px-2">
                                    <i class="bi bi-exclamation-circle me-1 text-danger"></i> ${hardCount} Hard
                                </span>
                            </div>
                        </div>
                    </div>
                `;
                container.appendChild(card);
            });

            document.getElementById("totalSubjects").textContent = allSubjects.length;
            const avg = allSubjects.length > 0 ? Math.round(totalAccuracy / subjectCount) : 0;
            document.getElementById("avgAccuracy").textContent = avg + "%";

            const badge = document.getElementById("countBadge");
            if (badge) badge.textContent = semesterFilter ? `Semester ${semesterFilter} Subjects` : "All Subjects";
        }
    });
});
