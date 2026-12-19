#!/usr/bin/env python3
"""Make a redacted copy of this project's Claude Code sessions for pylon.

The originals are only read, never changed. Every e-mail address, the value of
NIRO_TOKEN, and every line of the private word list are replaced. The word list
lives outside the repo so that it is never published itself.

Usage: python3 tools/clean_sessions.py
"""
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SLUG = re.sub(r"[^A-Za-z0-9]", "-", str(REPO))
SOURCE = Path.home() / ".claude" / "projects" / SLUG
TARGET_ROOT = Path.home() / ".local" / "state" / "rage-of-the-snowman" / "projects"
PRIVATE_WORDS = Path.home() / ".config" / "rage-of-the-snowman" / "private.txt"

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")


def load_secrets():
    words = []
    if PRIVATE_WORDS.exists():
        words = [w.strip() for w in PRIVATE_WORDS.read_text(encoding="utf-8").splitlines()]
    words.append(os.environ.get("NIRO_TOKEN", ""))
    return sorted({w for w in words if w}, key=len, reverse=True)


def redact(value, secrets):
    """Redact decoded strings, so JSON escapes such as \\n stay intact."""
    if isinstance(value, str):
        for secret in secrets:
            value = value.replace(secret, "[private]")
        return EMAIL.sub("[email]", value)
    if isinstance(value, list):
        return [redact(v, secrets) for v in value]
    if isinstance(value, dict):
        return {redact(k, secrets): redact(v, secrets) for k, v in value.items()}
    return value


def has_private(value, secrets):
    if isinstance(value, str):
        return bool(EMAIL.search(value)) or any(s in value for s in secrets)
    if isinstance(value, list):
        return any(has_private(v, secrets) for v in value)
    if isinstance(value, dict):
        return any(has_private(x, secrets) for kv in value.items() for x in kv)
    return False


def clean_file(source, target, secrets):
    out = []
    for line in source.read_bytes().splitlines(keepends=True):
        if not line.endswith(b"\n"):
            break  # still being written; the next run picks it up
        if line.strip():
            data = redact(json.loads(line), secrets)
            # Check the decoded text: in raw JSON, "\\n@x.y" looks like an address.
            if has_private(json.loads(json.dumps(data)), secrets):
                sys.exit(f"STOP: private data left in {source.name}, nothing written for it")
            out.append(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    new = "".join(out).encode("utf-8", "surrogatepass")

    target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    old = target.read_bytes() if target.exists() else b""
    if new.startswith(old):  # append only: pylon remembers offsets per file
        with target.open("ab") as f:
            f.write(new[len(old):])
    else:
        print(f"note: {target.name} was rewritten (word list or history changed)")
        target.write_bytes(new)
    return len(out)


def main():
    if not SOURCE.is_dir():
        sys.exit(f"No sessions found in {SOURCE}")
    secrets = load_secrets()
    for source in sorted(SOURCE.rglob("*.jsonl")):
        relative = source.relative_to(SOURCE)
        lines = clean_file(source, TARGET_ROOT / SLUG / relative, secrets)
        print(f"{lines:6d} lines  {relative}")
    print(f"Clean copy: {TARGET_ROOT}")


if __name__ == "__main__":
    main()
