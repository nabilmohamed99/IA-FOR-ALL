"""Apply a block-by-block French review from files kept in the private directory."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from runpy import run_path

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / ".private"
MARKER = re.compile(r"\[\[(\d+)(?::([^\]]+))?\]\]")
FORMATTED = {"math", "code", "link"}
dump = run_path(str(ROOT / "scripts/import-content.py"))["dump"]


def load_review(files):
    entries = {}
    for path in files:
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            if not line.strip():
                continue
            key, value = line.split("|", 1)
            if key in entries or not value.strip():
                raise ValueError(f"Duplicate or empty reviewed entry: {key}")
            entries[key] = value
    return entries


def translate_parts(parts, text):
    protected = [part for part in parts if part.get("kind") in FORMATTED]
    used = []
    translated = []
    offset = 0
    for mark in MARKER.finditer(text):
        index = int(mark[1]) - 1
        if index < 0 or index >= len(protected):
            raise ValueError(f"Unknown protected inline segment {mark[0]}")
        if offset < mark.start():
            translated.append({"text": text[offset:mark.start()]})
        part = dict(protected[index])
        if mark[2] is not None:
            if part["kind"] != "link":
                raise ValueError("Only link labels can be translated inside placeholders")
            part["text"] = mark[2]
        translated.append(part)
        used.append(index)
        offset = mark.end()
    if sorted(used) != list(range(len(protected))):
        raise ValueError(f"Unmatched source element in {text}")
    if offset < len(text):
        translated.append({"text": text[offset:]})
    return translated


def apply_review(source, review):
    def convert(block, key):
        kind = block["kind"]
        if kind in ("paragraph", "quote"):
            return {**block, "parts": translate_parts(block["parts"], review.pop(key))}
        if kind in ("heading", "embed"):
            return {**block, "title": review.pop(key)}
        if kind == "image":
            return {**block, "alt": review.pop(key)}
        if kind == "table":
            return {**block, "rows": [[translate_parts(cell, review.pop(f"{key}.{i}.{j}"))
                                        for j, cell in enumerate(row)] for i, row in enumerate(block["rows"])]}
        if kind == "list":
            return {**block, "items": [[convert(child, f"{key}.{i}.{j}") for j, child in enumerate(item)]
                                         for i, item in enumerate(block["items"])]}
        return block
    return [convert(block, str(i)) for i, block in enumerate(source["blocks"])]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("id")
    cli.add_argument("title")
    cli.add_argument("reviews", type=Path, nargs="+")
    args = cli.parse_args()
    if not re.fullmatch(r"[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+", args.id):
        cli.error("Identifiant de page invalide")
    filename = args.id + ".json"
    raw = (PRIVATE / "pages" / filename).read_bytes()
    source = json.loads(raw)
    review = load_review(args.reviews)
    blocks = apply_review(source, review)
    if review:
        raise ValueError("Unused entries: " + ", ".join(review))
    target = PRIVATE / "translations/fr" / filename
    temporary = target.with_suffix(".pending")
    dump(temporary, {**source, "title":args.title, "blocks":blocks,
                     "sourceDigest":sha256(raw).hexdigest(), "translation":"reviewed"})
    temporary.replace(target)
    print(f"{args.id}: {len(blocks)} blocs revises")

