"""Inventory personal archives and extract inert learning resources for localhost."""
import argparse
from collections import Counter
from dataclasses import dataclass, field
from email import policy
from email.parser import BytesParser
from hashlib import sha256
from html import escape
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import unicodedata
from urllib.parse import parse_qs, unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
MEDIA = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
         "image/gif": ".gif", "image/avif": ".avif", "image/svg+xml": ".svg"}
SVG_NS = "{http://www.w3.org/2000/svg}"
SVG_ELEMENTS = set("svg title desc defs g path rect line polyline polygon circle ellipse text tspan style filter feTurbulence feColorMatrix animate animateMotion animateTransform mpath set".split())
SVG_ANIMATED_ATTRIBUTES = set("cx cy opacity stroke-dasharray stroke-width transform".split())
SVG_REFERENCE = re.compile(r"#[\w.:-]+")
SVG_FONT = re.compile(r"data:font/woff2;base64,[A-Za-z0-9+/=]+")
IGNORED = {"script", "style", "template", "noscript", "svg", "button", "dialog"}
PAGE_FORMATS = {"_complete.html", "_html_seul.html", ".mhtml"}


def slug(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")


@dataclass
class Node:
    tag: str
    attrs: dict = field(default_factory=dict)
    children: list = field(default_factory=list)

    def nodes(self, tag=None):
        for child in self.children:
            if isinstance(child, Node):
                if tag is None or child.tag == tag:
                    yield child
                yield from child.nodes(tag)

    def text(self):
        return "".join(n.text() if isinstance(n, Node) else n for n in self.children)

    def has(self, token):
        return token in self.attrs.get("class", "").split()


class Tree(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Node("document")
        self.stack = [self.root]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.add(tag, attrs, tag not in VOID)

    def handle_startendtag(self, tag, attrs):
        self.add(tag, attrs, False)

    def add(self, tag, attrs, push):
        node = Node(tag, {key: value or "" for key, value in attrs})
        self.stack[-1].children.append(node)
        if push:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for idx in range(len(self.stack) - 1, 0, -1):
            if self.stack[idx].tag == tag:
                del self.stack[idx:]
                break

    def handle_data(self, value):
        self.stack[-1].children.append(value)


def mhtml_parts(path):
    if not path:
        return []
    doc = BytesParser(policy=policy.default).parsebytes(path.read_bytes())
    return [part for part in doc.walk() if not part.is_multipart()]


def reference(value):
    parsed = urlsplit(value)
    if parsed.scheme and parsed.scheme not in {"http", "https"}:
        return value
    requested_path = parse_qs(parsed.query).get("path")
    key = "/" + requested_path[0] if requested_path else parsed.path
    return unquote(key).rstrip("/")


def valid_svg(data):
    # Keep the vector geometry and declarative animations. Only local references and embedded fonts are allowed.
    if re.search(rb"<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)", data, re.I):
        return False
    try:
        root = ElementTree.fromstring(data.decode("utf-8-sig"))
    except (ElementTree.ParseError, UnicodeError):
        return False
    if root.tag != SVG_NS + "svg":
        return False
    for node in root.iter():
        if not node.tag.startswith(SVG_NS) or node.tag[len(SVG_NS):] not in SVG_ELEMENTS:
            return False
        for key, value in node.attrib.items():
            name = key.rsplit("}", 1)[-1]
            if name.lower().startswith("on") or name == "base":
                return False
            if name == "href" and not SVG_REFERENCE.fullmatch(value):
                return False
            if name == "attributeName" and value not in SVG_ANIMATED_ATTRIBUTES:
                return False
            if not local_svg_style(value):
                return False
        if node.tag == SVG_NS + "style" and not local_svg_style(node.text or ""):
            return False
    return True


def local_svg_style(value):
    if "\\" in value or re.search(r"@import\b", value, re.I):
        return False
    for target in re.findall(r"url\s*\(\s*([^)]*)\)", value, re.I):
        target = target.strip().strip("'\"")
        if not SVG_REFERENCE.fullmatch(target) and not SVG_FONT.fullmatch(target):
            return False
    return True


def valid_picture(data, suffix):
    if suffix == ".svg":
        return valid_svg(data)
    return {
        ".png": data.startswith(b"\x89PNG\r\n\x1a\n"),
        ".jpg": data.startswith(b"\xff\xd8\xff"),
        ".gif": data.startswith((b"GIF87a", b"GIF89a")),
        ".webp": data[:4] == b"RIFF" and data[8:12] == b"WEBP",
        ".avif": data[4:12] in (b"ftypavif", b"ftypavis") or b"avif" in data[:48],
    }.get(suffix, False)


class Extract:
    def __init__(self, html_path, parts, link_ids, media_dir):
        self.html_path = html_path
        self.link_ids = link_ids
        self.media_dir = media_dir
        self.resources = {}
        self.counts = Counter()
        self.headings = set()
        self.missing = []
        self.embeds = []
        self.assets = set()
        for part in parts:
            location = str(part.get("Content-Location", ""))
            cid = str(part.get("Content-ID", "")).strip("<>")
            if location:
                self.resources[reference(location)] = part
            if cid:
                self.resources["cid:" + cid] = part

    def math(self, node):
        annotation = next((n for n in node.nodes("annotation")
                           if n.attrs.get("encoding") == "application/x-tex"), None)
        if annotation:
            self.counts["formulas"] += 1
            return annotation.text().strip()
        return ""

    def inline(self, children, kind=None, href=None):
        result = []
        for child in children:
            if isinstance(child, str):
                text = re.sub(r"\s+", " ", child)
                if text:
                    item = {"text": text}
                    if kind:
                        item["kind"] = kind
                    if href:
                        item["href"] = href
                        if (lesson_id := self.link_ids.get(reference(href))):
                            item["lessonId"] = lesson_id
                    result.append(item)
                continue
            if child.tag in IGNORED or child.attrs.get("aria-hidden") == "true":
                continue
            if child.has("katex") or child.has("katex-display"):
                tex = self.math(child)
                if tex:
                    result.append({"kind": "math", "text": tex})
                continue
            if child.tag == "br":
                result.append({"text": "\n"})
                continue
            child_kind = {"code": "code", "strong": "strong", "b": "strong",
                          "em": "em", "i": "em", "a": "link"}.get(child.tag, kind)
            target = child.attrs.get("href", "") if child.tag == "a" else href
            if target and not target.startswith(("/", "https://", "http://", "#")):
                target = None
            result.extend(self.inline(child.children, child_kind, target))
        return result

    def image(self, node):
        raw = node.attrs.get("src") or node.attrs.get("data-src", "")
        alt = node.attrs.get("alt", "").strip()
        part = self.resources.get(reference(raw))
        data, suffix = None, None
        if part and part.get_content_type() in MEDIA:
            data, suffix = part.get_payload(decode=True), MEDIA[part.get_content_type()]
        if not data and self.html_path and raw and not urlsplit(raw).scheme:
            candidate = (self.html_path.parent / unquote(urlsplit(raw).path)).resolve()
            if candidate.is_relative_to(self.html_path.parent) and candidate.is_file():
                data, suffix = candidate.read_bytes(), candidate.suffix.lower()
        asset = None
        if data and valid_picture(data, suffix):
            asset = sha256(data).hexdigest() + suffix
            self.assets.add(asset)
            if self.media_dir:
                (self.media_dir / asset).write_bytes(data)
            self.counts["imagesRecovered"] += 1
        else:
            self.missing.append(alt or "Image")
        self.counts["images"] += 1
        image = {"kind": "image", "asset": asset, "alt": alt}
        if asset and suffix == ".svg" and re.search(rb"<animate(?:Motion|Transform)?\b", data):
            image["animated"] = True
        return image

    def blocks(self, children):
        result = []
        pending = []

        def flush():
            parts = self.inline(pending)
            if any(p["text"].strip() for p in parts):
                result.append({"kind": "paragraph", "parts": parts})
            pending.clear()

        for node in children:
            if isinstance(node, str):
                pending.append(node)
                continue
            if node.tag == "button" and node.has("zoomable-image-trigger"):
                flush()
                result.extend(self.image(image) for image in node.nodes("img"))
                continue
            if (node.tag in IGNORED or node.attrs.get("role") == "dialog"
                    or node.attrs.get("aria-hidden") == "true"
                    or any("modal" in token.lower() for token in node.attrs.get("class", "").split())):
                continue
            tag = node.tag
            if node.has("katex-display"):
                flush()
                tex = self.math(node)
                if tex:
                    result.append({"kind": "math", "value": tex})
            elif tag in {"div", "section", "article", "figure", "figcaption", "aside", "details", "summary"}:
                flush()
                result.extend(self.blocks(node.children))
            elif tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
                flush()
                title = re.sub(r"\s+", " ", node.text()).strip()
                if title:
                    base = slug(title) or "section"
                    key, i = base, 2
                    while key in self.headings:
                        key = f"{base}-{i}"
                        i += 1
                    self.headings.add(key)
                    result.append({"kind": "heading", "id": key, "level": int(tag[1]), "title": title})
            elif tag in {"p", "blockquote"}:
                flush()
                if any(True for _ in node.nodes("img")) or any(n.has("katex-display") for n in node.nodes()):
                    result.extend(self.blocks(node.children))
                else:
                    parts = self.inline(node.children)
                    if any(p["text"].strip() for p in parts):
                        result.append({"kind": "quote" if tag == "blockquote" else "paragraph", "parts": parts})
            elif tag == "pre":
                flush()
                code = next(node.nodes("code"), node)
                language = next((s[9:] for s in code.attrs.get("class", "").split()
                                 if s.startswith("language-")), "text")
                self.counts["code"] += 1
                result.append({"kind": "code", "value": code.text().rstrip(), "language": language})
            elif tag == "img":
                flush()
                result.append(self.image(node))
            elif tag in {"iframe", "video", "canvas", "object"}:
                flush()
                title = node.attrs.get("title") or tag
                result.append({"kind": "embed", "title": title, "index": len(self.embeds)})
                self.embeds.append({"title": title, "source": node.attrs.get("src", "")})
            elif tag in {"ul", "ol"}:
                flush()
                start = node.attrs.get("start", "1")
                result.append({"kind": "list", "ordered": tag == "ol",
                               "start": int(start) if re.fullmatch(r"-?\d+", start) else 1,
                               "items": [self.blocks(n.children) for n in node.children
                                         if isinstance(n, Node) and n.tag == "li"]})
            elif tag == "table":
                flush()
                rows = [[self.inline(cell.children) for cell in row.children
                         if isinstance(cell, Node) and cell.tag in {"th", "td"}]
                        for row in node.nodes("tr")]
                result.append({"kind": "table", "rows": rows,
                               "header": any(True for _ in node.nodes("th"))})
            else:
                pending.append(node)
        flush()
        return result


def mdx_inline(parts):
    return "".join("$" + part["text"] + "$" if part.get("kind") == "math"
                   else escape(part["text"], quote=False).replace("{", "&#123;").replace("}", "&#125;")
                   for part in parts)


def mdx_blocks(blocks):
    for block in blocks:
        kind = block["kind"]
        if kind == "heading":
            yield "#" * max(2, block["level"]) + " " + mdx_inline([{"text": block["title"]}])
        elif kind in {"paragraph", "quote"}:
            text = mdx_inline(block["parts"])
            # A sentence from the source cannot start an MDX import/export statement.
            yield "\n".join("  " + line if line.startswith(("import ", "export ")) else
                            ("> " + line if kind == "quote" else line)
                            for line in text.split("\n"))
        elif kind == "math":
            yield "$$\n" + block["value"] + "\n$$"
        elif kind == "code":
            fence = "~" * max(3, 1 + max(map(len, re.findall(r"~+", block["value"])), default=0))
            yield fence + slug(block.get("language", "text")) + "\n" + block["value"] + "\n" + fence
        elif kind == "list":
            for i, item in enumerate(block["items"], start=block["start"]):
                marker = f"{i}. " if block["ordered"] else "- "
                text = "\n\n".join(mdx_blocks(item))
                yield marker + text.replace("\n", "\n" + " " * len(marker))
        elif kind == "image":
            alt = mdx_inline([{"text": block["alt"]}]).replace("[", "&#91;").replace("]", "&#93;")
            asset = block.get("localizedAsset") or block["asset"]
            yield f"![{alt}](../../media/{asset})" if asset else f"Image indisponible — {alt}"
        elif kind == "embed":
            yield "Visualisation archivée — " + mdx_inline([{"text": block["title"]}])
        elif kind == "table":
            for row in block["rows"]:
                yield " • ".join(mdx_inline(cell) for cell in row)
        elif kind == "quiz":
            yield "## " + mdx_inline([{"text": block["prompt"]}])
            yield from ("- " + mdx_inline([{"text": choice}]) for choice in block["choices"])


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def find_files(source):
    found = []
    for directory, folders, names in os.walk(source):
        base = Path(directory)
        folders[:] = [f for f in folders if f != ".git" and base / f != ROOT]
        found.extend(base / name for name in names)
    return sorted(found)


def page_files(files, root):
    groups = {}
    for path in files:
        parts = path.relative_to(root).parts
        if len(parts) < 3 or any(p.endswith("_complete_files") for p in parts[:-1]):
            continue
        for suffix in PAGE_FORMATS:
            if path.name.endswith(suffix):
                base = path.name[:-len(suffix)]
                groups.setdefault((path.parent, base), {})[suffix] = path
                break
        else:
            if path.suffix.lower() in {".html", ".htm"}:
                groups.setdefault((path.parent, path.stem), {})["html"] = path
    return groups


def quiz_block(main):
    card = next((n for n in main.nodes() if any("questionCard" in t for t in
                 n.attrs.get("class", "").split())), None)
    if not card:
        return []
    heading = next(card.nodes("h1"), None)
    choices = [n.text().strip() for n in card.nodes()
               if n.attrs.get("role") in {"radio", "checkbox"}]
    expected = [n for n in main.nodes("button") if re.match(r"Question \d+,", n.attrs.get("aria-label", ""))]
    if not heading or not choices:
        return []
    return [{"kind": "quiz", "prompt": heading.text().strip(), "choices": choices,
             "expected": max(1, len(expected))}]


def run(source, out, publish_audit):
    files = find_files(source)
    inventory_path = source / "inventaire_lecons_v12.json"
    inventory = json.loads(inventory_path.read_text(encoding="utf-8-sig")) if inventory_path.is_file() else {}
    old_manifest_path = source / "manifest_v12.json"
    old_manifest = json.loads(old_manifest_path.read_text(encoding="utf-8-sig")) if old_manifest_path.is_file() else {}
    groups = page_files(files, source)
    candidates = []
    for row in inventory.get("lessons", []):
        chapter = slug(row["chapter"])
        quiz = row["title"].lower() == "chapter quiz"
        remote_slug = row["url"].rstrip("/").split("/")[-1]
        candidates.append((row["course"], chapter, "chapter-quiz" if quiz else remote_slug, row, quiz))
    used = set()
    plan = []
    for course, chapter, lesson, row, quiz in candidates:
        for key, variants in groups.items():
            folder, base = key
            relative = (folder / base).relative_to(source).parts
            if (len(relative) >= 3 and slug(relative[0]) == course and slug(relative[1]) == chapter
                    and slug(relative[2].split("__")[-1]) == row["url"].rstrip("/").split("/")[-1]
                    and base.startswith("Chapter_quiz") == quiz):
                plan.append((course, chapter, lesson, row, quiz, variants, folder.name))
                used.add(key)
                break
        else:
            plan.append((course, chapter, lesson, row, quiz, {}, ""))
    for (folder, base), variants in groups.items():
        if (folder, base) in used:
            continue
        relative = (folder / base).relative_to(source).parts
        course, chapter = slug(relative[0]), slug(relative[1])
        lesson = slug(folder.name.split("__")[-1] if "__" in folder.name else base)
        plan.append((course, chapter, lesson, {"title": base.replace("_", " ")},
                     base.startswith("Chapter_quiz"), variants, folder.name))

    media_dir = out / "media"
    media_dir.mkdir(parents=True, exist_ok=True)
    link_ids = {reference(row["url"]): "/".join((course, chapter, lesson))
                for course, chapter, lesson, row, _, _, _ in plan if "url" in row}
    catalog, private_report = [], []
    lesson_assets = set()
    for course, chapter, lesson, row, quiz, variants, folder in plan:
        page_id = "/".join((course, chapter, lesson))
        entry = {"id": page_id, "course": course, "chapter": chapter, "slug": lesson,
                 "title": row["title"], "kind": "quiz" if quiz else "lesson",
                 "formats": [name.removeprefix("_").removesuffix(".html") or "html"
                             for name in sorted(variants)],
                 "status": "missing", "missingFrench": False, "headings": 0, "formulas": 0,
                 "code": 0, "images": 0, "imagesRecovered": 0, "embeds": 0,
                 "questionsCaptured": 0, "questionsExpected": 0}
        detail = {"id": page_id, "folder": folder, "missingImages": [], "embeds": [], "headings": [],
                  "warnings": old_manifest.get("lessons", {}).get(row.get("url", ""), {}).get("warnings", [])}
        if variants:
            try:
                parts = mhtml_parts(variants.get(".mhtml"))
                html_path = variants.get("_complete.html") or variants.get("_html_seul.html") or variants.get("html")
                if html_path:
                    html = html_path.read_text(encoding="utf-8-sig", errors="replace")
                else:
                    html = next(part for part in parts if part.get_content_type() == "text/html").get_content()
                root = Tree(html).root
                main = next(root.nodes("main"), root)
                extractor = Extract(html_path, parts, link_ids, media_dir)
                if quiz:
                    blocks = quiz_block(main)
                    if blocks:
                        entry.update(questionsCaptured=1, questionsExpected=blocks[0]["expected"])
                else:
                    article = next(main.nodes("article"), main)
                    prose = next((n for n in article.nodes() if n.has("content-body")), article)
                    blocks = extractor.blocks(prose.children)
                if blocks:
                    lesson_assets.update(extractor.assets)
                    entry.update(extractor.counts)
                    entry.update(status=("partial" if quiz or extractor.missing or extractor.embeds else "imported"),
                                 missingFrench=True, embeds=len(extractor.embeds))
                    detail.update(missingImages=extractor.missing, embeds=extractor.embeds,
                                  headings=[b["title"] for b in blocks if b["kind"] == "heading"])
                    entry["headings"] = len(detail["headings"])
                    the_page = {"id": page_id, "title": entry["title"], "kind": entry["kind"], "blocks": blocks}
                    dump(out / "pages" / (page_id + ".json"), the_page)
                    mdx = out / "mdx" / "en" / (page_id.replace("/", "--") + ".mdx")
                    mdx.parent.mkdir(parents=True, exist_ok=True)
                    mdx.write_text("# " + mdx_inline([{"text": entry["title"]}]) + "\n\n" +
                                   "\n\n".join(mdx_blocks(blocks)) + "\n", encoding="utf-8")
                else:
                    entry["status"] = "unreadable"
            except (OSError, ValueError, StopIteration, RecursionError) as error:
                entry["status"] = "error"
                detail["error"] = str(error)
        catalog.append(entry)
        private_report.append(detail)

    chapters = [{**item, "id": slug(item["chapter"])} for item in inventory.get("chapters", [])]
    for entry in catalog:
        if not any(c["course"] == entry["course"] and c["id"] == entry["chapter"] for c in chapters):
            chapters.append({"course": entry["course"], "id": entry["chapter"],
                             "chapter": entry["chapter"], "expected": 0, "found": 0, "quiz": False})
    missing = []
    for chapter in chapters:
        matches = [a for a in catalog if a["course"] == chapter["course"] and a["chapter"] == chapter["id"]
                   and a["kind"] == "lesson" and a["status"] in {"imported", "partial"}]
        if len(matches) < chapter["expected"]:
            missing.append({"course": chapter["course"], "chapter": chapter["id"],
                            "expected": chapter["expected"], "available": len(matches)})
    translation_ids = [e["id"] for e in catalog if e["missingFrench"]]
    dump(out / "mdx" / "fr" / "missing.json", translation_ids)
    counts = Counter(path.suffix.lower() or "[no extension]" for path in files)
    report = {"files": len(files), "formats": dict(sorted(counts.items())), "chapters": chapters,
              "inventoryFinished": inventory.get("finished") is True, "missing": missing, "pages": catalog,
              "totals": {"courses": len({c["course"] for c in chapters}), "chapters": len(chapters),
                         "lessons": sum(e["kind"] == "lesson" for e in catalog),
                         "quizzes": sum(e["kind"] == "quiz" for e in catalog),
                         "imported": sum(e["kind"] == "lesson" and e["status"] in {"imported", "partial"} for e in catalog),
                         "incomplete": sum(e["status"] != "imported" for e in catalog),
                         "images": sum(e["imagesRecovered"] for e in catalog),
                         "uniqueImages": len(lesson_assets),
                         "embeds": sum(e["embeds"] for e in catalog),
                         "missingTranslations": len(translation_ids),
                         "errors": sum(e["status"] in {"error", "unreadable"} for e in catalog)}}
    dump(out / "manifest.json", report)
    dump(out / "details.json", {"inventoryErrors": inventory.get("errors", []), "pages": private_report,
         "files": [p.relative_to(source).as_posix() for p in files]})
    if publish_audit:
        dump(ROOT / "src/content/archive-audit.json", report)
    print(json.dumps({"totals": report["totals"], "missing": missing,
                      "inventoryFinished": report["inventoryFinished"]}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT.parent)
    parser.add_argument("--public-audit", action="store_true", help="Refresh tracked catalog metadata and counts")
    args = parser.parse_args()
    run(args.source.resolve(), ROOT / ".private", args.public_audit)

