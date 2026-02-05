import json
import os

JSON_DIR = "json_files"

def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


for file in sorted(os.listdir(JSON_DIR)):
    if not file.endswith(".json"):
        continue

    file_path = os.path.join(JSON_DIR, file)
    data = load_json(file_path)

    institutes = set()
    categories = set()

    for item in data:
        if item.get("institute"):
            institutes.add(item["institute"].strip())
        if item.get("category"):
            categories.add(item["category"].strip())

    # ================== INSTITUTES ==================
    print("\n" + "=" * 60)
    print(f"📄 FILE: {file}")
    print("=" * 60)

    print("🏫 INSTITUTES")
    print("-" * 40)
    for i, inst in enumerate(sorted(institutes), 1):
        print(f"{i}. {inst}")
    print(f"\nTotal institutes in {file}: {len(institutes)}")

    # ================== CATEGORIES ==================
    print("\n🏷️ CATEGORIES")
    print("-" * 40)
    for i, cat in enumerate(sorted(categories), 1):
        print(f"{i}. {cat}")
    print(f"\nTotal categories in {file}: {len(categories)}")
