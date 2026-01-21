const { loadAllPYQs } = require("./loader");
const bcaStructure = require("../config/bcaStructure");
const { assignTopic } = require("./topicAssigner");

function search(query) {
    if (!query || query.trim().length < 2) return [];

    const q = query.toLowerCase().trim();
    const allQuestions = loadAllPYQs();
    const results = [];

    // 1. Search Subjects (Highest Priority)
    const subjectsSeen = new Set();
    for (const course in bcaStructure) {
        if (course === "metadata") continue;
        for (const sem in bcaStructure[course]) {
            bcaStructure[course][sem].forEach(subject => {
                if (subject.toLowerCase().includes(q) && !subjectsSeen.has(subject)) {
                    results.push({
                        title: subject,
                        type: "Subject",
                        subtitle: `${course} - Semester ${sem}`,
                        url: `/practice.html?course=${encodeURIComponent(course)}&semester=${encodeURIComponent(sem)}&subject=${encodeURIComponent(subject)}`,
                        score: subject.toLowerCase() === q ? 100 : 80
                    });
                    subjectsSeen.add(subject);
                }
            });
        }
    }

    // 2. Search Topics (Medium Priority)
    const topicsSeen = new Set();
    allQuestions.forEach(item => {
        let topic = item.topic;
        if (!topic || topic === "General") {
            const result = assignTopic(item.question, item.subject);
            if (result.confidence > 0) topic = result.topic;
        }

        if (topic && topic.toLowerCase().includes(q) && !topicsSeen.has(topic)) {
            results.push({
                title: topic,
                type: "Topic",
                subtitle: `Subject: ${item.subject}`,
                url: `/practice.html?course=${encodeURIComponent(item.course)}&semester=${encodeURIComponent(item.semester)}&subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(topic)}`,
                score: topic.toLowerCase() === q ? 70 : 50
            });
            topicsSeen.add(topic);
        }
    });

    // 3. Search Question Text (Low Priority)
    allQuestions.forEach(item => {
        if (item.question.toLowerCase().includes(q)) {
            let topic = item.topic;
            if (!topic || topic === "General") {
                const result = assignTopic(item.question, item.subject);
                topic = result.confidence > 0 ? result.topic : "General";
            }

            results.push({
                title: item.question.length > 60 ? item.question.substring(0, 60) + "..." : item.question,
                type: "Question",
                subtitle: `${item.subject} | ${item.year || 'PYQ'}`,
                url: `/practice.html?course=${encodeURIComponent(item.course)}&semester=${encodeURIComponent(item.semester)}&subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(topic)}`,
                score: 30 + (item.question.toLowerCase().startsWith(q) ? 10 : 0)
            });
        }
    });

    // Sort by score and limit
    return results
        .sort((a, b) => b.score - a.score)
        .filter((v, i, a) => a.findIndex(t => (t.url === v.url)) === i) // Dedupe by URL
        .slice(0, 15);
}

module.exports = { search };
