const { TOPIC_KEYWORDS } = require("./topicKeywords");

// ---------- PRECOMPILE KEYWORDS ----------
const COMPILED_KEYWORDS = {};

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

for (const subject in TOPIC_KEYWORDS) {
  COMPILED_KEYWORDS[subject] = [];

  for (const topic in TOPIC_KEYWORDS[subject]) {
    for (const keyword of TOPIC_KEYWORDS[subject][topic]) {
      COMPILED_KEYWORDS[subject].push({
        topic,
        keyword: normalize(keyword),
        weight: normalize(keyword).split(" ").length
      });
    }
  }
}

// ---------- ASSIGN TOPIC ----------
function assignTopic(questionText, subject) {
  if (!questionText || !subject) {
    return { topic: "General", confidence: 0 };
  }

  const text = normalize(questionText);
  const keywordList = COMPILED_KEYWORDS[subject];

  if (!keywordList) {
    return { topic: "General", confidence: 0 };
  }

  const scores = {};

  for (const item of keywordList) {
    if (text.includes(item.keyword)) {
      scores[item.topic] = (scores[item.topic] || 0) + item.weight;
    }
  }

  let bestTopic = "General";
  let bestScore = 0;

  for (const topic in scores) {
    if (scores[topic] > bestScore) {
      bestScore = scores[topic];
      bestTopic = topic;
    }
  }

  return {
    topic: bestTopic,
    confidence: bestScore
  };
}

module.exports = { assignTopic };

