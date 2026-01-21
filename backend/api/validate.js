// ================= ALLOWED VALUES =================
const ALLOWED_COURSES = ["BCA"];

function isSafeString(value, maxLen = 60) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLen &&
    /^[a-zA-Z0-9\s\-]+$/.test(value)
  );
}

// ================= VALIDATOR =================
function validateQuery(query) {
  if (!query) return true;

  // course
  if (query.course) {
    if (!ALLOWED_COURSES.includes(query.course)) {
      return false;
    }
  }

  // semester
  if (query.semester) {
    const sem = Number(query.semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
      return false;
    }
  }

  // subject
  if (query.subject) {
    if (!isSafeString(query.subject)) {
      return false;
    }
  }

  // topic (free text but safe)
  if (query.topic) {
    if (!isSafeString(query.topic)) {
      return false;
    }
  }

  // slug (for question pages)
  if (query.slug) {
    if (!isSafeString(query.slug, 100)) {
      return false;
    }
  }

  return true;
}

module.exports = { validateQuery };

