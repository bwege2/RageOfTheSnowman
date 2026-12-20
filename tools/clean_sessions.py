#!/usr/bin/env python3
"""Make a redacted copy of this project's Claude Code sessions for pylon.

The originals are only read, never changed. Every e-mail address, the value of
NIRO_TOKEN, and every line of the private word list are replaced. The word list
lives outside the repo so that it is never published itself. Pictures are taken
out, because nobody can search them for private things, and so is everything that
the user's own browser showed, because it was signed in to personal accounts.

Usage: python3 tools/clean_sessions.py [--check]
--check changes nothing: it reads the finished copies again and counts what
should not be in them. Run it before `pylon push`.
"""
import hashlib
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SLUG = re.sub(r"[^A-Za-z0-9]", "-", str(REPO))
SOURCE = Path.home() / ".claude" / "projects" / SLUG
TARGET_ROOT = Path.home() / ".local" / "state" / "rage-of-the-snowman" / "projects"
# what was already cleaned, so that the next run only looks at new lines
STATE_FILE = TARGET_ROOT.parent / "clean_state.json"
PRIVATE_WORDS = Path.home() / ".config" / "rage-of-the-snowman" / "private.txt"

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
# a link to a song leads to the account of the user
SONG = re.compile(r"suno\.(?:com|ai)/(?:song|s|playlist)/[\w-]+|suno\.(?:com|ai)/@[\w.-]+")
HOME_NETWORK = re.compile(r"\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b")
# addresses of network cards and of the internet connection, the name of the computer, names of its keys
NETWORK_ID = re.compile(r"(?i)\b(?:[0-9a-f]{1,4}:){4,7}[0-9a-f]{1,4}\b|\b(?:fe80|fd[0-9a-f]{2}|2[0-9a-f]{3}):[0-9a-f:]{5,}[0-9a-f]\b")
COMPUTER = re.compile(r"\b[\w-]+\.fritz\.box\b")
SSH_KEY = re.compile(r"\bid_(?:rsa|dsa|ecdsa|ed25519)[\w.-]*")
DATA_URL = re.compile(r"data:(?:image|audio|video)/[\w.+-]+;base64,[A-Za-z0-9+/=]{100,}")
BROWSER = "mcp__claude-in-chrome__"
BROWSER_ID = re.compile(rb'"id":"(toolu_[^"]+)","name":"mcp__claude-in-chrome__')
PICTURE = "[picture removed]"
PAGE = "[what the user's own browser showed is not published]"
# raise it when the rules change: then every copy is written again from the start
RULES = "4"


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
        for pattern, instead in ((DATA_URL, PICTURE), (SONG, "suno.com/[song]"), (HOME_NETWORK, "[home network]"), (NETWORK_ID, "[network address]"), (COMPUTER, "[computer]"), (SSH_KEY, "[ssh key]"), (EMAIL, "[email]")):
            value = pattern.sub(instead, value)
        return value
    if isinstance(value, list):
        return [redact(v, secrets) for v in value]
    if isinstance(value, dict):
        if value.get("type") == "image" and ("source" in value or "file" in value):
            return {"type": "text", "text": PICTURE}
        return {redact(k, secrets): PICTURE if k == "base64" else redact(v, secrets) for k, v in value.items()}
    return value


def hide_browser(entry, ids):
    """Takes out the answers of the browser tools; ids collects their calls."""
    message = entry.get("message")
    content = message.get("content") if isinstance(message, dict) else None
    hit = False
    for block in content if isinstance(content, list) else []:
        if not isinstance(block, dict):
            continue
        if block.get("type") == "tool_use" and str(block.get("name", "")).startswith(BROWSER):
            ids.add(block.get("id"))
        if block.get("type") == "tool_result" and block.get("tool_use_id") in ids:
            block["content"], hit = PAGE, True
    if hit and "toolUseResult" in entry:
        entry["toolUseResult"] = PAGE


def has_private(value, secrets):
    if isinstance(value, str):
        return bool(EMAIL.search(value)) or any(s in value for s in secrets)
    if isinstance(value, list):
        return any(has_private(v, secrets) for v in value)
    if isinstance(value, dict):
        return any(has_private(x, secrets) for kv in value.items() for x in kv)
    return False


def clean_lines(raw, name, secrets, ids):
    """Redacts complete lines; returns the new text, the bytes used and the number of lines."""
    out, used = [], 0
    for line in raw.splitlines(keepends=True):
        if not line.endswith(b"\n"):
            break  # still being written; the next run picks it up
        used += len(line)
        if line.strip():
            data = json.loads(line)
            if isinstance(data, dict):
                hide_browser(data, ids)
            data = redact(data, secrets)
            # Check the decoded text: in raw JSON, "\\n@x.y" looks like an address.
            if has_private(json.loads(json.dumps(data)), secrets):
                sys.exit(f"STOP: private data left in {name}, nothing written for it")
            out.append(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    return "".join(out).encode("utf-8", "surrogatepass"), used, len(out)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def clean_file(source, target, secrets, old, word_hash):
    raw = source.read_bytes()
    known = (
        old
        and old["words"] == word_hash
        and target.exists()
        and target.stat().st_size == old["size"]
        and len(raw) >= old["offset"]
        and sha(raw[: old["offset"]]) == old["sha"]
    )
    start = old["offset"] if known else 0
    ids = {i.decode() for i in BROWSER_ID.findall(raw[:start])}
    new, used, lines = clean_lines(raw[start:], source.name, secrets, ids)
    target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    if known:
        lines += old["lines"]
        with target.open("ab") as f:
            f.write(new)
    else:
        before = target.read_bytes() if target.exists() else b""
        if new.startswith(before):  # append only: pylon remembers offsets per file
            with target.open("ab") as f:
                f.write(new[len(before):])
        else:
            print(f"note: {target.name} was rewritten (word list or history changed)")
            target.write_bytes(new)
    end = start + used
    return {"offset": end, "sha": sha(raw[:end]), "size": target.stat().st_size, "lines": lines, "words": word_hash}


def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for v in value:
            yield from strings(v)
    elif isinstance(value, dict):
        for k, v in value.items():
            yield k
            yield from strings(v)


def check():
    """Reads every copy again and counts what should not be in it. Never prints what it found."""
    secrets = load_secrets()
    patterns = {"mail addresses": EMAIL, "addresses in the home network": HOME_NETWORK, "network addresses": NETWORK_ID, "names of the computer": COMPUTER, "names of keys": SSH_KEY, "links to songs": SONG, "pictures in text": DATA_URL}
    found = {k: 0 for k in [*patterns, "private words", "pictures", "answers of the browser"]}
    files = lines = size = 0
    for copy in sorted(TARGET_ROOT.rglob("*.jsonl")):
        files, ids = files + 1, set()
        size += copy.stat().st_size
        for raw in copy.open(encoding="utf-8", errors="surrogatepass"):
            lines += 1
            entry = json.loads(raw)
            for s in strings(entry):
                for k, p in patterns.items():
                    found[k] += len(p.findall(s))
                found["private words"] += sum(w in s for w in secrets)
            # no look-alikes: a picture is a block of this kind, not the words about it in a program text
            stack = [entry]
            while stack:
                v = stack.pop()
                if isinstance(v, dict):
                    found["pictures"] += v.get("type") == "image" and ("source" in v or "file" in v)
                    stack.extend(v.values())
                elif isinstance(v, list):
                    stack.extend(v)
            if isinstance(entry, dict):
                before = json.dumps(entry)
                hide_browser(entry, ids)
                found["answers of the browser"] += json.dumps(entry) != before
    print(f"{files} files, {lines} lines, {size / 1e6:.0f} MB, {len(secrets)} private words on the list")
    for k, n in found.items():
        print(f"{'ok  ' if not n else 'STOP'} {k}: {n}")
    return not any(found.values())


def main():
    if "--check" in sys.argv:
        sys.exit(0 if check() else 1)
    if not SOURCE.is_dir():
        sys.exit(f"No sessions found in {SOURCE}")
    secrets = load_secrets()
    word_hash = sha("\n".join([RULES, *secrets]).encode())
    state = json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {}
    for source in sorted(SOURCE.rglob("*.jsonl")):
        relative = str(source.relative_to(SOURCE))
        state[relative] = clean_file(source, TARGET_ROOT / SLUG / relative, secrets, state.get(relative), word_hash)
        print(f"{state[relative]['lines']:6d} lines  {relative}")
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    STATE_FILE.write_text(json.dumps(state))
    print(f"Clean copy: {TARGET_ROOT}")


if __name__ == "__main__":
    main()
