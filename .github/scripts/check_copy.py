"""Stops site copy that credits a coding tool instead of the work.

Usage: python check_copy.py [folder]     (default: the repo itself)
Reads every page, post, script, stylesheet and file name. Exits 1 on a match.
"""
import os
import re
import sys

NAMES = r"claude|anthropic|chat ?gpt|openai|codex|copilot|cursor ai|windsurf|devin ai|gemini"
PHRASES = (
    r"vibe[- ]?cod\w*|ai slop|\bagentic\b|"
    r"\b(ai|coding) (coding )?(agents?|pair programmer)\b|\ban agent\b|"
    r"\b(built|made|written|coded|developed|designed|created|build|code|develop) "
    r"(\w+ )?(with|by|using) (an )?ai\b|\bai[- ](built|coded|written|assisted)\b|"
    r"\bai (wrote|built|coded|made|designed)\b"
)
BAD = re.compile(f"{NAMES}|{PHRASES}", re.I)

TEXT = (".html", ".md", ".txt", ".js", ".css", ".json", ".xml", ".svg", ".yml", ".webmanifest")
# robots.txt lists crawlers by name so they can find the site. The rest are
# notes for editors, which are never published.
SKIP_FILES = {"robots.txt", "_config.yml", "AGENTS.md", "CLAUDE.md", "HANDOFF.md", "README.md"}
SKIP_DIRS = {".git", ".github", ".githooks", "node_modules", "vendor", "_site"}


def check(root):
    found, read = [], 0
    for folder, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            path = os.path.join(folder, name)
            shown = os.path.relpath(path, root).replace("\\", "/")
            if shown in SKIP_FILES:
                continue
            if BAD.search(shown.replace("-", " ")):
                found.append(f"{shown}: the file name")
            if not name.endswith(TEXT):
                continue
            read += 1
            with open(path, encoding="utf-8", errors="replace") as f:
                text = f.read()
            for m in BAD.finditer(re.sub(r"\s", " ", text)):
                line = text.count("\n", 0, m.start()) + 1
                found.append(f"{shown}:{line}: \"{m.group(0)}\"")
    return found, read


if __name__ == "__main__":
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..")
    found, read = check(root)
    if not read:
        sys.exit(f"Copy check: nothing to read in {root}")
    if found:
        print("Copy check failed. Write about the work, not the tools (see AGENTS.md):")
        print("\n".join("  " + f for f in found))
        sys.exit(1)
    print(f"Copy check passed: {read} files")
