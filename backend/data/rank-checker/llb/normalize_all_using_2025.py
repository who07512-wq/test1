import json
import os
import re

INPUT_DIR = "json_files"
OUTPUT_DIR = "output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# =====================================================
# 🏫 INSTITUTE NORMALIZATION
# =====================================================

INSTITUTE_MAP = {
    "chandarprabhu jain": "Chandarprabhu Jain College of Higher Studies & School of Law",
    "delhi institute of rural development": "Delhi Institute of Rural Development",
    "delhi metropolitan education": "Delhi Metropolitan Education",
    "fairfield": "Fairfield Institute of Management & Technology",
    "gitarattan": "Gitarattan International Business School",
    "ideal institute": "Ideal Institute of Management and Technology",
    "jims engineering": "JIMS Engineering Management Technical Campus",
    "maharaja agrasen institute of management studies": "Maharaja Agrasen Institute of Management Studies",
    "maharaja surajmal institute": "Maharaja Surajmal Institute",
    "trinity institute of innovations": "Trinity Institute of Innovations in Professional Studies",
    "trinity institute of professional": "Trinity Institute of Professional Studies",
    "university school of law": "University School of Law & Legal Studies",
    "vivekanand": "Vivekanand Institute of Professional Studies",
    "vivekananda": "Vivekanand Institute of Professional Studies",
    "kcc institute": "KCC Institute of Legal & Higher Education",
    "don bosco": "Don Bosco Institute of Technology",
    "dr. akhilesh das gupta": "Dr. Akhilesh Das Gupta Institute of Technology & Management",
}

def normalize_institute(name):
    if not name:
        return name

    n = name.lower()

    # remove shift / timings / brackets
    n = re.sub(r"\(.*?\)", "", n)
    n = re.sub(r"timings.*", "", n)

    for key, canonical in INSTITUTE_MAP.items():
        if key in n:
            return canonical

    # fallback: cut address after comma
    return name.split(",")[0].strip()


# =====================================================
# 🏷️ CATEGORY NORMALIZATION (LOCKED TO 2025–26)
# =====================================================

def normalize_category(cat):
    if not cat:
        return cat

    c = cat.lower()

    # ---- ALL INDIA KASHMIRI MIGRANT ----
    if "kashmiri" in c:
        return "ALL INDIA KASHMIRI MIGRANT"

    # ---- OUTSIDE DELHI SC ----
    if "outside" in c and "sc" in c:
        return "OUTSIDE DELHI SC"

    # ---- OUTSIDE DELHI GENERAL ----
    if "outside" in c:
        return "OUTSIDE DELHI GENERAL"

    # ---- DELHI EWS ----
    if "ews" in c:
        return "DELHI EWS"

    # ---- DELHI OBC ----
    if "obc" in c:
        return "DELHI OBC"

    # ---- DEFAULT ----
    return "DELHI GENERAL"


# =====================================================
# 📂 FILE IO
# =====================================================

def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def save_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# =====================================================
# 🚀 PROCESS ALL FILES
# =====================================================

for file in sorted(os.listdir(INPUT_DIR)):
    if not file.endswith(".json"):
        continue

    data = load_json(os.path.join(INPUT_DIR, file))

    for row in data:
        row["institute"] = normalize_institute(row.get("institute"))
        row["category"] = normalize_category(row.get("category"))

    save_json(os.path.join(OUTPUT_DIR, file), data)
    print(f"✔ Normalized institute & category → {file}")

print("\n🎉 FINAL DONE: Data normalized to 2025–26 standard.")

