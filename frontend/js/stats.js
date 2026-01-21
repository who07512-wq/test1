import { auth, db, doc, setDoc, getDoc, collection, query, where, getDocs } from "./auth-config.js";

/**
 * Saves or updates a user's performance for a specific subject and topic.
 * @param {string} subject - The subject name
 * @param {string} topic - The topic name
 * @param {number} score - Number of correct answers
 * @param {number} total - Total questions attempted
 * @param {string} semester - The current semester
 */
export async function saveUserStats(subject, topic, score, total, semester, revise = 0, hard = 0) {
    const user = auth.currentUser;
    if (!user) {
        console.warn("Cannot save stats: No user logged in.");
        return;
    }

    const userStatsRef = doc(db, "user_stats", user.uid);
    const subjectId = subject.replace(/\s+/g, '_').toLowerCase();
    const topicId = (topic || "General").replace(/\s+/g, '_').toLowerCase();

    try {
        const now = new Date();
        const accuracy = Math.round((score / total) * 100);

        // Fetch current doc to merge topics manually (Firestore merge:true handles top level better)
        const docSnap = await getDoc(userStatsRef);
        let currentData = docSnap.exists() ? docSnap.data() : {};
        let subjectData = currentData[subjectId] || { subject: subject, topics: {} };

        // Update specific topic
        if (!subjectData.topics) subjectData.topics = {};
        subjectData.topics[topicId] = {
            topic: topic || "General",
            lastScore: score,
            totalQuestions: total,
            revise: revise,
            hard: hard,
            accuracy: accuracy,
            lastPlayed: now
        };

        // Update top-level subject metadata (latest activity)
        subjectData.lastPlayed = now;
        subjectData.subject = subject;

        const updatedStats = {
            [subjectId]: subjectData,
            lastActivity: now,
            email: user.email
        };

        await setDoc(userStatsRef, updatedStats, { merge: true });
        console.log(`✅ Stats saved for ${subject} -> ${topic || 'General'}`);

        // Sync to global leaderboard (Fetch full stats first to ensure we don't lose other subjects)
        const finalSnap = await getDoc(userStatsRef);
        if (finalSnap.exists()) {
            syncToLeaderboard(finalSnap.data(), semester);
        }
    } catch (error) {
        console.error("Error saving stats to Firestore:", error);
    }
}

/**
 * Syncs the user's overall progress to the global leaderboard.
 */
async function syncToLeaderboard(allStats, currentSemester) {
    const user = auth.currentUser;
    if (!user) return;

    try {
        // Fetch structure to get question totals
        const res = await fetch("/api/structure", {
            headers: { "x-api-key": "super-secret-bca-key" }
        });
        const structure = await res.json();
        const totals = structure.metadata?.totals || {};

        let totalMastered = 0;
        let globalTotalQuestions = 0;
        let accuracySum = 0;
        let subjectsAttempted = 0;

        // Iterate over all subjects in user stats
        Object.entries(allStats).forEach(([key, data]) => {
            if (key === "lastActivity" || key === "email" || typeof data !== "object") return;

            const subjectId = key;
            const subjectTotal = totals[data.subject] || 0;
            if (subjectTotal === 0) return;

            let subjectMastered = 0;
            let subjectAccuracySum = 0;
            let topicsCount = 0;

            if (data.topics) {
                Object.values(data.topics).forEach(topic => {
                    subjectMastered += (topic.lastScore || 0);
                    subjectAccuracySum += (topic.accuracy || 0);
                    topicsCount++;
                });
            }

            totalMastered += subjectMastered;
            globalTotalQuestions += subjectTotal;
            accuracySum += (topicsCount > 0 ? (subjectAccuracySum / topicsCount) : 0);
            subjectsAttempted++;
        });

        if (globalTotalQuestions === 0) return;

        const masteryPercentage = (totalMastered / globalTotalQuestions) * 100;
        const avgAccuracy = subjectsAttempted > 0 ? (accuracySum / subjectsAttempted) : 0;

        // Points Formula: (Mastery * 10) + (Accuracy * 2) + (Attempted Subjects * 5)
        const totalPoints = (masteryPercentage * 10) + (avgAccuracy * 2) + (subjectsAttempted * 5);

        // Update global_leaderboard
        const lbRef = doc(db, "global_leaderboard", user.uid);
        await setDoc(lbRef, {
            uid: user.uid,
            displayName: user.displayName || user.email.split('@')[0],
            photoURL: user.photoURL || "",
            masteryPercentage,
            accuracy: avgAccuracy,
            totalPoints,
            semester: parseInt(currentSemester) || null,
            lastUpdated: new Date()
        }, { merge: true });

        console.log("🏆 Global Leaderboard synced with semester:", currentSemester);
    } catch (e) {
        console.error("Leaderboard sync failed:", e);
    }
}

/**
 * Checks for new achievements and updates user's badge collection.
 */
async function checkAchievements(stats) {
    const user = auth.currentUser;
    if (!user) return;

    const badges = stats.badges || [];
    const newBadges = [...badges];

    // Rule 1: Subject Sage - Master your first subject (100% mastery)
    const hasSubjectSage = badges.some(b => b.id === "subject_sage");
    if (!hasSubjectSage) {
        const anySubjectMastered = Object.values(stats).some(data =>
            data.topics && Object.values(data.topics).length > 0 &&
            data.subject && (data.masteryPercentage === 100) // This logic might need subject totals
        );
        // Note: We might need a more concrete check here. Let's simplify for the demo.
        // For now, if they practice once, let's give them a "Quick Starter"
        if (!badges.some(b => b.id === "quick_starter")) {
            newBadges.push({
                id: "quick_starter",
                name: "Quick Starter",
                icon: "🚀",
                awardDate: new Date()
            });
        }
    }

    // Rule 2: Precision King - 100% accuracy in any topic
    const hasPrecisionKing = badges.some(b => b.id === "precision_king");
    if (!hasPrecisionKing) {
        const perfectTopic = Object.values(stats).some(data =>
            data.topics && Object.values(data.topics).some(t => t.accuracy === 100)
        );
        if (perfectTopic) {
            newBadges.push({
                id: "precision_king",
                name: "Precision King",
                icon: "🎯",
                awardDate: new Date()
            });
        }
    }

    if (newBadges.length > badges.length) {
        await setDoc(doc(db, "user_stats", user.uid), { badges: newBadges }, { merge: true });
        console.log("🏅 New Achievements Unlocked!");
    }
}

/**
 * Fetches the current user's statistics from Firestore.
 * @returns {Promise<Object|null>} The stats object or null if not found/logged out.
 */
export async function getUserStats() {
    const user = auth.currentUser;
    if (!user) return null;

    try {
        const docRef = doc(db, "user_stats", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            console.log("No stats found for this user.");
            return null;
        }
    } catch (error) {
        console.error("Error fetching stats:", error);
        return null;
    }
}
