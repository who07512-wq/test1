function generateQuestionBank(questions) {
  return questions.filter(q => {
    if (q.exam_priority === "very-high") return true;
    if (q.repeat_count >= 3) return true;
    if (q.marks >= 10) return true;
    return false;
  });
}

module.exports = { generateQuestionBank };
