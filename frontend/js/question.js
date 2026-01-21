// ================= CONFIG =================
const API_KEY = "super-secret-bca-key";
const BASE_URL = "";

// ================= SLUG (DEV + PROD) =================
let slug = null;

// Local: ?slug=
const params = new URLSearchParams(window.location.search);
slug = params.get("slug");

// Production: /question/slug
if (!slug) {
  const parts = window.location.pathname.split("/").filter(Boolean);
  slug = parts[parts.length - 1];
}

if (!slug || slug === "question.html") {
  document.body.innerHTML = "<h3>Question not found</h3>";
  throw new Error("Invalid slug");
}

// ================= LOAD QUESTION =================
async function loadQuestion() {
  try {
    const res = await fetch(`${BASE_URL}/api/question?slug=${slug}`, {
      headers: { "x-api-key": API_KEY }
    });

    if (!res.ok) throw new Error("Failed to load question");

    const q = await res.json();

    // ================= SEO =================
    document.title = q.question;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.content = q.answer.slice(0, 150);

    const canonical = document.getElementById("canonicalLink");
    if (canonical) {
      canonical.href = `${window.location.origin}/question/${slug}`;
    }

    // ================= BREADCRUMBS =================
    const bc = document.getElementById("breadcrumbs");
    bc.innerHTML = "";

    q.breadcrumbs.forEach(item => {
      const li = document.createElement("li");
      li.className = "breadcrumb-item";

      if (item.url) {
        const a = document.createElement("a");
        a.href = item.url;
        a.textContent = item.label;
        li.appendChild(a);
      } else {
        li.classList.add("active");
        li.textContent = item.label;
      }

      bc.appendChild(li);
    });

    // ================= CONTENT =================
    document.getElementById("questionTitle").textContent = q.question;

    const metaDiv = document.getElementById("questionMeta");
    metaDiv.innerHTML = "";

    const subjectLink = document.createElement("a");
    subjectLink.href = `/index.html?subject=${encodeURIComponent(q.subject)}`;
    subjectLink.textContent = q.subject;

    const topicLink = document.createElement("a");
    topicLink.href = `/index.html?topic=${encodeURIComponent(q.topic)}`;
    topicLink.textContent = q.topic;

    metaDiv.append(
      document.createTextNode("Subject: "),
      subjectLink,
      document.createTextNode(" | Topic: "),
      topicLink
    );

    document.getElementById("questionAnswer").textContent = q.answer;

    // ================= RELATED =================
    const list = document.getElementById("relatedQuestions");
    list.innerHTML = "";

    if (q.related && q.related.length) {
      q.related.forEach(item => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `/question/${item.slug}`;
        a.textContent = item.question;
        li.appendChild(a);
        list.appendChild(li);
      });
    } else {
      list.innerHTML = "<li>No related questions</li>";
    }

    // ================= FAQ SCHEMA =================
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": q.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": q.answer
          }
        }
      ]
    };

    document.getElementById("schemaFaq").textContent =
      JSON.stringify(faqSchema);

  } catch (err) {
    console.error(err);
    document.body.innerHTML = "<h3>Error loading question</h3>";
  }
}

loadQuestion();
// ================= BREADCRUMB SCHEMA =================
const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": q.breadcrumbs.map((item, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": item.label,
    "item": item.url
      ? `${window.location.origin}${item.url}`
      : `${window.location.origin}/question/${slug}`
  }))
};

const bcSchemaScript = document.getElementById("schemaBreadcrumb");
if (bcSchemaScript) {
  bcSchemaScript.textContent = JSON.stringify(breadcrumbSchema);
}


