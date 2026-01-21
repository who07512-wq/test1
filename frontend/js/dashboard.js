import { auth, onAuthStateChanged, db } from "./auth-config.js";
import { getUserStats } from "./stats.js";

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, async (user) => {
        const dashboardSection = document.getElementById("dashboardSection");
        if (!dashboardSection) return;

        if (!user) {
            dashboardSection.innerHTML = ""; // No dashboard for guest users
            return;
        }

        try {
            const stats = await getUserStats();
            const hasStats = stats && Object.keys(stats).filter(k => k !== 'email' && k !== 'lastActivity').length > 0;

            if (!hasStats) {
                renderNewUserCard(user, dashboardSection);
            } else {
                renderReturningUserCard(user, stats, dashboardSection);
            }
        } catch (error) {
            console.error("Dashboard error:", error);
        }
    });

    function renderNewUserCard(user, container) {
        container.innerHTML = `
            <div class="card shadow-lg border-0 rounded-4 overflow-hidden welcome-card fade-in">
                <div class="card-body p-5">
                    <div class="row align-items-center">
                        <div class="col-md-7">
                            <span class="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle rounded-pill px-3 py-2 mb-3 fw-bold">🚀 NEW JOURNEY</span>
                            <h2 class="display-6 fw-bold mb-3">Welcome to BCA Prep, <span class="text-primary">${user.displayName || user.email.split('@')[0]}</span>!</h2>
                            <p class="lead text-muted mb-4">You haven't started your practice journey yet. Let's get you ready for your exams with our curated PYQs.</p>
                            <div class="d-flex gap-3">
                                <a href="practice.html" class="btn btn-primary btn-lg px-4 rounded-pill shadow">Start Practicing</a>
                                <a href="leaderboard.html" class="btn btn-outline-secondary btn-lg px-4 rounded-pill">View Leaderboard</a>
                            </div>
                        </div>
                        <div class="col-md-5 d-none d-md-block text-center">
                            <i class="bi bi-rocket-takeoff text-primary opacity-25" style="font-size: 8rem;"></i>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderReturningUserCard(user, stats, container) {
        const subjectsCount = Object.keys(stats).filter(k => k !== 'email' && k !== 'lastActivity').length;
        container.innerHTML = `
            <div class="card shadow-lg border-0 rounded-4 overflow-hidden returning-card fade-in">
                <div class="card-body p-5">
                    <div class="row align-items-center">
                        <div class="col-md-8">
                            <span class="badge bg-success bg-opacity-10 text-success border border-success-subtle rounded-pill px-3 py-2 mb-3 fw-bold">🔥 WELCOME BACK</span>
                            <h2 class="display-6 fw-bold mb-3">Ready for more, <span class="text-primary">${user.displayName || user.email.split('@')[0]}</span>?</h2>
                            <p class="lead text-muted mb-4">You've already started mastering <strong>${subjectsCount} subjects</strong>. Keep up the great work!</p>
                            <div class="d-flex gap-3">
                                <a href="practice.html" class="btn btn-primary btn-lg px-4 rounded-pill shadow">Continue Practice</a>
                                <a href="profile.html" class="btn btn-outline-primary btn-lg px-4 rounded-pill">My Progress</a>
                            </div>
                        </div>
                        <div class="col-md-4 d-none d-md-block text-center">
                            <div class="stat-circle p-4 rounded-circle bg-primary bg-opacity-10 d-inline-block">
                                <i class="bi bi-trophy text-primary" style="font-size: 4rem;"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
});
