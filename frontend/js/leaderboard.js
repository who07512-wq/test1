import { auth, onAuthStateChanged } from "./auth-config.js";
import { db } from "./auth-config.js";
import { collection, query, getDocs, orderBy, limit, where } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    const semFilter = document.getElementById("semFilter");
    const leaderboardBody = document.getElementById("leaderboardBody");
    const podiumContainer = document.getElementById("podium");
    const totalUsersEl = document.getElementById("totalActiveUsers");

    let currentSemester = "all";

    async function loadLeaderboard() {
        leaderboardBody.innerHTML = '<tr><td colspan="5" class="py-5 text-center text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading rankings...</td></tr>';

        try {
            // We fetch from a 'global_leaderboard' collection
            const lbRef = collection(db, "global_leaderboard");
            let lbQuery;

            if (currentSemester === "all") {
                lbQuery = query(lbRef, orderBy("totalPoints", "desc"), limit(50));
            } else {
                lbQuery = query(lbRef, where("semester", "==", parseInt(currentSemester)), orderBy("totalPoints", "desc"), limit(50));
            }

            const querySnapshot = await getDocs(lbQuery);
            const rankings = [];
            querySnapshot.forEach(doc => rankings.push(doc.data()));

            renderLeaderboard(rankings);
            totalUsersEl.textContent = rankings.length;
        } catch (error) {
            console.error("Error loading leaderboard:", error);
            leaderboardBody.innerHTML = '<tr><td colspan="5" class="py-5 text-center text-danger">Failed to load rankings. Please try again later.</td></tr>';
        }
    }

    function renderLeaderboard(rankings) {
        leaderboardBody.innerHTML = "";
        podiumContainer.innerHTML = "";

        if (rankings.length === 0) {
            leaderboardBody.innerHTML = '<tr><td colspan="5" class="py-5 text-center text-muted">No students ranked yet. Start practicing to be the first!</td></tr>';
            return;
        }

        // --- Render Podium (Top 3) ---
        const top3 = rankings.slice(0, 3);
        const podiumOrder = [1, 0, 2]; // Render Rank 2, Rank 1, Rank 3 for visual balance

        podiumOrder.forEach(idx => {
            const user = top3[idx];
            if (!user) return;

            const rank = idx + 1;
            const card = document.createElement("div");
            card.className = "col-md-4 mb-4";
            card.innerHTML = `
                <div class="podium-card shadow-sm border">
                    <div class="rank-badge rank-${rank}">#${rank}</div>
                    <div class="podium-icon">${rank === 1 ? '👑' : (rank === 2 ? '🥈' : '🥉')}</div>
                    <img src="${user.photoURL || 'https://ui-avatars.com/api/?name=' + user.displayName}" class="podium-avatar" alt="${user.displayName}">
                    <h4 class="mb-1">${user.displayName}</h4>
                    <div class="text-primary fw-bold mb-3">${Math.round(user.masteryPercentage || 0)}% Mastery</div>
                    <div class="d-flex justify-content-center gap-2">
                        <span class="badge bg-light text-dark border">Acc: ${Math.round(user.accuracy || 0)}%</span>
                        <span class="badge bg-primary">${Math.round(user.totalPoints || 0)} pts</span>
                    </div>
                </div>
            `;
            podiumContainer.appendChild(card);
        });

        // --- Render Table (All) ---
        rankings.forEach((user, index) => {
            const rank = index + 1;
            const row = document.createElement("tr");
            row.innerHTML = `
                <td class="px-4 py-3 fw-bold text-muted">#${rank}</td>
                <td class="py-3">
                    <div class="d-flex align-items-center">
                        <img src="${user.photoURL || 'https://ui-avatars.com/api/?name=' + user.displayName}" class="rounded-circle me-3" width="40" height="40">
                        <div>
                            <div class="fw-bold">${user.displayName}</div>
                            <div class="small text-muted">Sem ${user.semester || 'N/A'}</div>
                        </div>
                    </div>
                </td>
                <td class="py-3">
                    <div class="d-flex align-items-center gap-2">
                        <div class="mastery-bar-mini">
                            <div class="mastery-progress" style="width: ${user.masteryPercentage || 0}%"></div>
                        </div>
                        <span class="small fw-bold">${Math.round(user.masteryPercentage || 0)}%</span>
                    </div>
                </td>
                <td class="py-3">
                    <span class="badge ${user.accuracy > 80 ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'} rounded-pill">
                        ${Math.round(user.accuracy || 0)}% Accuracy
                    </span>
                </td>
                <td class="px-4 py-3 text-end">
                    <span class="fw-bold text-primary">${Math.round(user.totalPoints || 0)}</span>
                </td>
            `;
            leaderboardBody.appendChild(row);
        });
    }

    semFilter.addEventListener("change", (e) => {
        currentSemester = e.target.value;
        loadLeaderboard();
    });

    loadLeaderboard();
});
