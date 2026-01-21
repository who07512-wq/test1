function scoreQuestions(questions) {
  return questions.map(q => {
    let score = 0;

    if (q.repetitive) score += 40;
    if (q.marks >= 10) score += 30;
    if (q.marks >= 5) score += 15;
    if (q.short_or_long === "long") score += 15;

    let priority = "normal";
    if (score >= 70) priority = "very-high";
    else if (score >= 40) priority = "high";

    return {
      ...q,
      importance_score: score,
      exam_priority: priority
    };
  });
}

module.exports = { scoreQuestions };
