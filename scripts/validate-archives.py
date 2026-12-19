"""Verify local translations and refresh the French MDX exports and index."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
from runpy import run_path

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / ".private"
archive = run_path(str(ROOT / "scripts/import-content.py"))


def exact_protected(parts):
    result = []
    for part in parts:
        kind = part.get("kind")
        if kind in {"math", "code"}:
            result.append((kind, part["text"]))
        elif kind == "link":
            href = part.get("href", "")
            reference = (kind, href, part.get("lessonId", ""))
            if not result or result[-1] != reference:
                result.append(reference)
    return Counter(result)


def translated_parts(source, target):
    assert exact_protected(source) == exact_protected(target), "changed math, code, or links"
    source_text = "".join(part["text"] for part in source)
    target_text = "".join(part["text"] for part in target)
    assert bool(target_text.strip()) or not source_text.strip(), "missing inline text"
    assert not re.search(r"\[\[\s*\d+\s*\]\]", target_text), "unused translation placeholder"


def compare(source, target):
    assert len(source) == len(target), "different number of blocks"
    for original, translated in zip(source, target, strict=True):
        kind = original["kind"]
        assert kind == translated["kind"], "block types differ"
        if kind in {"math", "code"}:
            assert original == translated, "changed source formula or code"
        elif kind in {"paragraph", "quote"}:
            translated_parts(original["parts"], translated["parts"])
        elif kind in {"heading", "embed"}:
            assert translated["title"].strip(), "missing title"
            assert original.get("id") == translated.get("id"), "changed heading anchor"
            assert original.get("index") == translated.get("index"), "changed visual index"
        elif kind == "table":
            assert len(original["rows"]) == len(translated["rows"]), "changed table shape"
            for row, translated_row in zip(original["rows"], translated["rows"], strict=True):
                for cell, translated_cell in zip(row, translated_row, strict=True):
                    translated_parts(cell, translated_cell)
        elif kind == "list":
            assert original["ordered"] == translated["ordered"], "changed list kind"
            assert original["start"] == translated["start"], "changed list numbering"
            for item, translated_item in zip(original["items"], translated["items"], strict=True):
                compare(item, translated_item)
        elif kind == "image":
            assert original["asset"] == translated["asset"], "changed image"
            assert original.get("animated") == translated.get("animated"), "changed image animation"
            if localized := translated.get("localizedAsset"):
                assert re.fullmatch(r"[a-f0-9]{64}\.svg", localized), "invalid localized image name"
                data = (PRIVATE / "media" / localized).read_bytes()
                assert archive["valid_svg"](data), "invalid localized SVG"
                assert localized == sha256(data).hexdigest() + ".svg", "localized image digest mismatch"
        elif kind == "quiz":
            assert original["expected"] == translated["expected"], "changed quiz counts"
            assert len(original["choices"]) == len(translated["choices"]), "changed quiz choices"
            assert translated["prompt"].strip() and all(option.strip() for option in translated["choices"])


def run(complete=False):
    directory = PRIVATE / "translations/fr"
    manifest_path = PRIVATE / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf8"))
    mdx_root = PRIVATE / "mdx/fr"
    index, missing, failures = {}, [], {}
    for entry in manifest["pages"]:
        if entry["status"] not in {"imported", "partial"}:
            continue
        key = entry["id"]
        filename = key + ".json"
        try:
            source = (PRIVATE / "pages" / filename).read_bytes()
            target = json.loads((directory / filename).read_text(encoding="utf8"))
            assert target["sourceDigest"] == sha256(source).hexdigest(), "source archive changed"
            original = json.loads(source)
            assert target["id"] == original["id"] and target["kind"] == original["kind"], "wrong page"
            assert target["title"].strip(), "missing page title"
            compare(original["blocks"], target["blocks"])
        except FileNotFoundError:
            missing.append(key)
            entry["missingFrench"] = True
            continue
        except (AssertionError, ValueError) as error:
            missing.append(key)
            entry["missingFrench"] = True
            failures[key] = str(error)
            continue
        entry["missingFrench"] = False
        index[key] = {"title": target["title"], "translation": target["translation"]}
        mdx = mdx_root / (key.replace("/", "--") + ".mdx")
        mdx.parent.mkdir(parents=True, exist_ok=True)
        mdx.write_text("# " + archive["mdx_inline"]([{"text": target["title"]}]) + "\n\n" +
                       "\n\n".join(archive["mdx_blocks"](target["blocks"])) + "\n", encoding="utf8")
    manifest["totals"]["missingTranslations"] = len(missing)
    archive["dump"](mdx_root / "missing.json", missing)
    archive["dump"](directory / "index.json", index)
    archive["dump"](directory / "validation.json", failures)
    archive["dump"](manifest_path, manifest)
    print(json.dumps({"verified": len(index), "missing": len(missing), "errors": failures}, ensure_ascii=False))
    return int(bool(failures or (complete and missing)))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--complete", action="store_true", help="Require every readable archive to have a valid translation")
    raise SystemExit(run(cli.parse_args().complete))

