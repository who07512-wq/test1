const test = require("node:test");
const assert = require("node:assert");
const { assignTopic } = require("../engine/topicAssigner");

test("TC: communication basics", () => {
  const topic = assignTopic(
    "Explain the process of communication and its importance.",
    "TC"
  );
  assert.strictEqual(topic, "basics of communication");
});

test("TC: listening skills", () => {
  const topic = assignTopic(
    "Explain the principles of good listening.",
    "TC"
  );
  assert.strictEqual(topic, "listening skills");
});

test("PWC: functions", () => {
  const topic = assignTopic(
    "Explain recursion with example.",
    "PWC"
  );
  assert.strictEqual(topic, "functions");
});

test("FIT: operating systems", () => {
  const topic = assignTopic(
    "Explain multiprogramming and multitasking.",
    "FIT"
  );
  assert.strictEqual(topic, "operating systems");
});

test("Unknown subject fallback", () => {
  const topic = assignTopic(
    "Some random question",
    "UNKNOWN"
  );
  assert.strictEqual(topic, "General");
});
