"""Extract visible diagram states for the local reader without replaying archive scripts."""
import argparse
from collections import Counter
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
from runpy import run_path
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / ".private"
parser = run_path(str(ROOT / "scripts/import-content.py"))
Tree, Node = (parser[name] for name in ("Tree", "Node"))
reference, mhtml_parts, dump = (parser[name] for name in ("reference", "mhtml_parts", "dump"))

TAGS = set("svg g defs line rect circle ellipse polygon polyline path text tspan clippath marker lineargradient radialgradient stop title desc".split())
CASE = {"clippath": "clipPath", "lineargradient": "linearGradient", "radialgradient": "radialGradient"}
ATTRIBUTES = {name.lower(): name for name in """
    id width height viewBox preserveAspectRatio transform d x y x1 y1 x2 y2 cx cy rx ry r points
    opacity fill fill-opacity fill-rule stroke stroke-linecap stroke-linejoin stroke-width
    stroke-dasharray stroke-dashoffset stroke-opacity text-anchor dominant-baseline
    font-size font-weight font-family marker-start marker-end clip-path markerUnits
    refX refY markerWidth markerHeight orient gradientUnits gradientTransform offset
    stop-color stop-opacity
""".split()}
LOCAL_PAINT = re.compile(r"url\(#[a-zA-Z0-9_.:-]+\)")


def svg_text(node):
    if not isinstance(node, Node):
        return escape(node) if node.strip() else ""
    if node.tag not in TAGS:
        return ""
    name = CASE.get(node.tag, node.tag)
    props = []
    for key, value in node.attrs.items():
        if key not in ATTRIBUTES:
            continue
        if "url(" in value.lower() and not LOCAL_PAINT.fullmatch(value):
            continue
        if key in {"fill", "stroke", "stop-color"} and ("var(" in value or value == "currentColor"):
            value = "#dceae3" if node.tag == "text" else "#669a85"
        props.append(f' {ATTRIBUTES[key]}="{escape(value, quote=True)}"')
    if node.tag == "svg":
        props.append(' xmlns="http://www.w3.org/2000/svg"')
    if node.tag == "text" and "fill" not in node.attrs:
        props.append(' fill="#dceae3"')
    return "<" + name + "".join(props) + ">" + "".join(svg_text(child) for child in node.children) + "</" + name + ">"


def normalize(text):
    return re.sub(r"\s+", " ", text).strip()


def visible_lines(root):
    if root.tag in {"script", "style", "svg", "head", "title", "input"} or "hidden" in root.attrs:
        return []
    lines = []
    for child in root.children:
        if isinstance(child, Node):
            lines.extend(visible_lines(child))
        elif (value := normalize(child)) and value.lower() not in {"play", "next", "previous"}:
            lines.append(value)
    return lines


def state(part):
    raw = part.get_payload(decode=True)
    try:
        html = raw.decode("utf-8-sig")
    except UnicodeError:
        html = raw.decode(part.get_content_charset() or "utf-8", errors="replace")
    tree = Tree(html).root
    body = next(tree.nodes("body"), tree)
    graphics = []
    for chart in body.nodes("svg"):
        if not any(node.tag in {"text", "rect", "line", "circle", "polygon", "polyline"} for node in chart.nodes()):
            continue
        value = svg_text(chart).encode("utf8")
        if len(value) < 250:
            continue
        asset = sha256(value).hexdigest() + ".svg"
        (PRIVATE / "media" / asset).write_bytes(value)
        graphics.append(asset)
    return {
        "graphics": graphics,
        "lines": [line for line in visible_lines(body) if len(line) <= 450][:60],
        "controls": [normalize(button.text()) for button in body.nodes("button") if normalize(button.text())][:30],
    }


def youtube_id(address):
    url = urlsplit(address)
    match = re.fullmatch(r"/embed/([\w-]{11})", url.path, re.ASCII)
    if url.scheme == "https" and url.hostname in {"www.youtube.com", "www.youtube-nocookie.com"} and match:
        return match[1]
    return None


def captured_video(address, folder, parts):
    original = youtube_id(address)
    copy = None
    if not original and folder and not urlsplit(address).scheme:
        candidate = (folder / unquote(urlsplit(address).path)).resolve()
        if candidate.is_relative_to(folder) and candidate.is_file():
            copy = candidate.read_bytes()
    if not original and copy is None:
        return None
    for part in parts:
        identifier = youtube_id(str(part.get("Content-Location", "")))
        if not identifier or part.get_content_type() != "text/html":
            continue
        raw = part.get_payload(decode=True)
        if identifier != original and raw != copy:
            continue
        title = ""
        for link in Tree(raw.decode("utf-8-sig", errors="replace")).root.nodes("a"):
            url = urlsplit(link.attrs.get("href", ""))
            if url.hostname == "www.youtube.com" and parse_qs(url.query).get("v") == [identifier]:
                title = normalize(link.text())
                if title:
                    break
        video = {"id": identifier, "title": title}
        for thumbnail in parts:
            url = urlsplit(str(thumbnail.get("Content-Location", "")))
            if url.hostname != "i.ytimg.com" or url.path != f"/vi/{identifier}/default.jpg":
                continue
            picture = thumbnail.get_payload(decode=True)
            if parser["valid_picture"](picture, ".jpg"):
                asset = sha256(picture).hexdigest() + ".jpg"
                (PRIVATE / "media" / asset).write_bytes(picture)
                video["poster"] = asset
                break
        return video
    return None


def matrix(tex):
    rows = re.search(r"\\begin{bmatrix}(.*?)\\end{bmatrix}", tex, re.S)
    if not rows:
        raise ValueError("Missing example matrix")
    return [[float(cell.strip()) for cell in row.split("&")] for row in rows[1].split(r"\\")]


def attention_example():
    path = PRIVATE / "pages/llm-fundamentals/architecture/attention.json"
    blocks = json.loads(path.read_text(encoding="utf8"))["blocks"]
    formulas = [block["value"] for block in blocks if block["kind"] == "math"]
    vectors = re.findall(r"\[([\d.,\s-]+)\]", formulas[0])
    token, position, combined = [[float(n) for n in vec.split(",")] for vec in vectors]
    matrices = {}
    for name, variable in (("query","q"),("key","k"),("value","v"),("output","O")):
        matrices[name] = matrix(next(tex for tex in formulas if tex.startswith(f"W_{variable}=")))
    # The first two rows come from the archived input figure.
    return {"token":token,"position":position,"input":[[.5,.1,.2,.2],[.4,.3,.1,.2],combined], **matrices}


def run(source):
    details = json.loads((PRIVATE / "details.json").read_text(encoding="utf8"))
    counts = Counter()
    for entry in details["pages"]:
        if not entry["embeds"]:
            continue
        course, chapter, _ = entry["id"].split("/")
        folder = next((path for path in (source / course).glob("*/*") if path.name == entry["folder"]
                       and parser["slug"](path.parent.name) == chapter), None)
        mhtml = next(folder.glob("*.mhtml"), None) if folder else None
        parts = mhtml_parts(mhtml)
        figures = []
        for embed in entry["embeds"]:
            address = embed["source"]
            key = reference(address)
            record = next((part for part in parts if part.get_content_type() == "text/html"
                           and reference(str(part.get("Content-Location", ""))) == key), None)
            identifier = Path(urlsplit(address).path).stem
            if identifier == "index" and embed["title"].startswith("Interactive: "):
                identifier = parser["slug"](embed["title"].removeprefix("Interactive: "))
            snapshot = {"id": identifier, "captured": record is not None}
            video = captured_video(address, folder, parts) if embed["title"] == "YouTube video" else None
            if video:
                snapshot.update(captured=True, video=video)
                counts["videos"] += 1
            elif record:
                snapshot.update(state(record))
                counts["captured"] += 1
            else:
                counts["unavailable"] += 1
            figures.append(snapshot)
        dump(PRIVATE / "figures" / (entry["id"] + ".json"), figures)
    attention = PRIVATE / "pages/llm-fundamentals/architecture/attention.json"
    if attention.is_file():
        dump(PRIVATE / "figures/attention-example.json", attention_example())
    print(json.dumps(dict(counts)))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source", type=Path, default=ROOT.parent)
    run(cli.parse_args().source.resolve())

