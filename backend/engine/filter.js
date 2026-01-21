function filterQuestions(questions, query) {
  if (!query || Object.keys(query).length === 0) return questions;

  return questions.filter(q => {
    // 1. Course
    if (query.course && q.course.toLowerCase() !== query.course.toLowerCase()) return false;

    // 2. Semester (Robust: "1" matches 1, "1" matches "SEM1")
    if (query.semester) {
      const qSem = q.semester ? q.semester.toString().replace(/\D/g, "") : "";
      const reqSem = query.semester.toString().replace(/\D/g, "");
      if (qSem !== reqSem) return false;
    }

    // 3. Subject
    if (query.subject && q.subject.toLowerCase() !== query.subject.toLowerCase()) return false;

    // 4. Topic (Special Character Handling)
    if (query.topic) {
      const qTopic = (q.topic || "").toLowerCase().trim();
      const reqTopic = query.topic.toLowerCase().trim();
      if (qTopic !== reqTopic) return false;
    }

    // 5. Marks
    if (query.marks && parseFloat(q.marks) !== parseFloat(query.marks)) return false;

    // 6. Year Range
    const qYear = parseInt(q.year);
    if (!isNaN(qYear)) {
      if (query.year_min && qYear < parseInt(query.year_min)) return false;
      if (query.year_max && qYear > parseInt(query.year_max)) return false;
    } else if (query.year_min || query.year_max) {
      // If question has no year but user filtered by year, exclude it?
      // Or keep it? Usually, filtering implies strictness. 
      // Let's exclude if user specifies a range and we don't know the year.
      return false;
    }

    return true;
  });
}

module.exports = { filterQuestions };
