import os

PROJECT_DIR = "./"              # change if needed
OUTPUT_FILE = "project_dump.txt"

EXCLUDE_DIRS = {
    ".git", "node_modules", "__pycache__", ".venv", "venv"
}

EXCLUDE_FILES = {
    OUTPUT_FILE
}

def write_tree(base_dir, file):
    file.write("📁 PROJECT STRUCTURE (TREE VIEW)\n")
    file.write("=" * 50 + "\n")

    for root, dirs, files in os.walk(base_dir):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        level = root.replace(base_dir, "").count(os.sep)
        indent = "│   " * level
        file.write(f"{indent}├── {os.path.basename(root)}/\n")

        for f in files:
            if f in EXCLUDE_FILES:
                continue
            file.write(f"{indent}│   ├── {f}\n")

    file.write("\n\n")


def write_files(base_dir, file):
    file.write("📄 FILE CONTENTS\n")
    file.write("=" * 50 + "\n\n")

    for root, dirs, files in os.walk(base_dir):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

        for f in files:
            if f in EXCLUDE_FILES:
                continue

            file_path = os.path.join(root, f)

            file.write(f"\n{'='*80}\n")
            file.write(f"FILE: {file_path}\n")
            file.write(f"{'='*80}\n\n")

            try:
                with open(file_path, "r", encoding="utf-8") as fp:
                    file.write(fp.read())
            except Exception as e:
                file.write(f"[UNABLE TO READ FILE] {e}\n")


def main():
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        out.write("🚀 PROJECT SHOWCASE EXPORT\n")
        out.write("=" * 80 + "\n\n")
        write_tree(PROJECT_DIR, out)
        write_files(PROJECT_DIR, out)

    print(f"✅ Project exported successfully to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
