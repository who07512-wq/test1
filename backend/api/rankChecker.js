const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data/rank-checker');

/**
 * Loads all course data from JSON files.
 */
function loadAllData() {
    const allData = {};
    if (!fs.existsSync(DATA_DIR)) {
        console.error(`ERROR: Data directory '${DATA_DIR}' not found!`);
        return {};
    }

    const courses = fs.readdirSync(DATA_DIR).filter(f => fs.statSync(path.join(DATA_DIR, f)).isDirectory());

    courses.forEach(courseName => {
        const coursePath = path.join(DATA_DIR, courseName);
        allData[courseName] = {};

        const jsonFiles = fs.readdirSync(coursePath)
            .filter(f => f.endsWith('.json'))
            .sort()
            .reverse(); // Latest year first

        jsonFiles.forEach(filename => {
            const yearKey = filename.replace('.json', '');
            const filepath = path.join(coursePath, filename);
            try {
                const content = fs.readFileSync(filepath, 'utf-8');
                allData[courseName][yearKey] = JSON.parse(content);
            } catch (err) {
                console.error(`Error loading ${filepath}:`, err);
            }
        });
    });

    return allData;
}

let ALL_DATA = loadAllData();

/**
 * Helper: get last round closing rank
 */
function getFinalClosingRank(entry) {
    try {
        const rounds = entry.rounds;
        if (!rounds || Object.keys(rounds).length === 0) return null;
        const lastRound = Math.max(...Object.keys(rounds).map(r => parseInt(r)));
        return rounds[String(lastRound)].closing_rank;
    } catch (err) {
        return null;
    }
}

/**
 * Get available courses
 */
const getAvailableCourses = () => Object.keys(ALL_DATA).sort();

/**
 * Get categories for a course (LATEST YEAR ONLY)
 */
function getDetails(course) {
    if (!course || !ALL_DATA[course]) return { categories: [] };

    const courseData = ALL_DATA[course];
    const allYears = Object.keys(courseData);
    if (allYears.length === 0) return { categories: [] };

    const latestYear = allYears[0];
    const latestYearData = courseData[latestYear];

    const categories = [...new Set(latestYearData.map(e => e.category).filter(Boolean))].sort();

    return {
        latest_year: latestYear,
        categories
    };
}

/**
 * Search logic
 */
function performSearch(userRank, userCategory, userCourse) {
    if (!ALL_DATA[userCourse]) return [];

    const courseData = ALL_DATA[userCourse];
    const allYears = Object.keys(courseData).sort().reverse();

    if (allYears.length === 0) return [];

    const latestYear = allYears[0];
    const latestYearData = courseData[latestYear];

    // Step 1: Get institutes/programs from latest year
    const latestColleges = [];
    latestYearData.forEach(entry => {
        if (entry.category === userCategory && entry.institute && entry.program) {
            latestColleges.push({ institute: entry.institute, program: entry.program });
        }
    });

    if (latestColleges.length === 0) return [];

    // Step 2: Rank analysis using ALL years
    const results = [];

    latestColleges.forEach(({ institute, program }) => {
        const historicalRanks = [];

        allYears.forEach(year => {
            const entry = courseData[year].find(e =>
                e.institute === institute &&
                e.program === program &&
                e.category === userCategory
            );

            if (entry) {
                const closingRank = getFinalClosingRank(entry);
                if (closingRank !== null) {
                    historicalRanks.push({ year, rank: closingRank });
                }
            }
        });

        if (historicalRanks.length === 0) return;

        const latestCutoff = historicalRanks[0].rank;
        const maxCutoff = Math.max(...historicalRanks.map(r => r.rank));

        let chance = "Low";
        if (userRank <= latestCutoff) {
            chance = "High";
        } else if (userRank > latestCutoff && userRank <= maxCutoff) {
            chance = "Fair";
        }

        if (chance !== "Low") {
            results.push({
                institute,
                program,
                chance,
                your_rank: userRank,
                latest_cutoff: latestCutoff,
                rank_difference: userRank - latestCutoff,
                historical_data: historicalRanks
            });
        }
    });

    // High chance first, then better cutoff
    results.sort((a, b) => {
        if (a.chance === "High" && b.chance !== "High") return -1;
        if (a.chance !== "High" && b.chance === "High") return 1;
        return a.latest_cutoff - b.latest_cutoff;
    });

    return results;
}

module.exports = {
    getAvailableCourses,
    getDetails,
    performSearch,
    reloadAllData: () => { ALL_DATA = loadAllData(); }
};
