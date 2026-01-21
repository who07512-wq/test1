const { loadAllPYQs } = require("../engine/loader");
const { filterQuestions } = require("../engine/filter");
const { search } = require("../engine/searchEngine");

console.log("🔍 Starting Verification...");

// 1. Verify Loader
const allQuestions = loadAllPYQs();
const sample = allQuestions[0];
console.log("1. Loader Check:");
console.log(`   - Total Questions: ${allQuestions.length}`);
console.log(`   - Sample Course: ${sample.course} (Expected: BCA or similar)`);
console.log(`   - Sample Subject: ${sample.subject}`);
console.log(`   - Sample Semester: ${sample.semester}`);

if (sample.course !== "BCA") {
    console.warn("⚠️ Warning: First question course is not BCA. This might be correct if your data layout changed.");
}

// 2. Verify Filter (Year Range)
console.log("\n2. Filter Check (Year 2015-2017):");
const filtered = filterQuestions(allQuestions, { year_min: 2015, year_max: 2017 });
const outOfRange = filtered.filter(q => q.year < 2015 || q.year > 2017);
console.log(`   - Questions in range: ${filtered.length}`);
if (filtered.length === 0) {
    console.error("❌ ERROR: Filter returned no results for a valid range!");
} else if (outOfRange.length > 0) {
    console.error("❌ ERROR: Filter included out-of-range years!");
} else {
    console.log("✅ Filter working correctly.");
}

// 3. Verify Search (Auto Topic Tagging)
console.log("\n3. Search Check:");
const results = search("Memory");
const topicResult = results.find(r => r.type === "Topic");
const questionResult = results.find(r => r.type === "Question");

if (topicResult) console.log(`   - Found Topic: ${topicResult.title}`);
if (questionResult) console.log(`   - Found Question: ${questionResult.title} (URL: ${questionResult.url})`);

if (questionResult && questionResult.url.includes("topic=General") && questionResult.title.toLowerCase().includes("memory")) {
    console.warn("⚠️ Warning: Question search result still using 'General' topic despite potential match.");
} else {
    console.log("✅ Search results look good.");
}

console.log("\n✅ Verification Completed.");
