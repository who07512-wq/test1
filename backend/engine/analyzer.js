function analyzeQuestions(questions) {
  const topicMap = {};

  // count topics
  questions.forEach(q => {
    const key = q.topic?.toLowerCase() || "unknown";
    topicMap[key] = (topicMap[key] || 0) + 1;
  });

  // annotate each question
  return questions.map(q => {
    const topicKey = q.topic?.toLowerCase() || "unknown";
    const repeatCount = topicMap[topicKey];

    let difficulty = "medium";
    const marks = Number(q.marks);
    if (marks <= 5) difficulty = "easy";
    else if (marks > 5 && marks <= 10) difficulty = "medium";
    else if (marks > 10) difficulty = "hard";

    return {
      ...q,
      repeat_count: repeatCount,
      repetitive: repeatCount >= 2,
      difficulty
    };
  });
}

module.exports = { analyzeQuestions };
