const BCA_STRUCTURE = require("../config/bcaStructure");

function applySemesterMapping(questions) {
  return questions.map(q => {
    if (q.semester) return q;

    const course = q.course || "BCA";
    const subject = q.subject;

    const semesters = BCA_STRUCTURE[course];
    if (!semesters || !subject) {
      q.semester = null;
      return q;
    }

    for (const sem in semesters) {
      if (semesters[sem].includes(subject)) {
        q.semester = Number(sem);
        return q;
      }
    }

    q.semester = null;
    return q;
  });
}

module.exports = { applySemesterMapping };

