"""Copy the authorized lesson blocks and their referenced media into the public edition."""
from hashlib import sha256
import json
from pathlib import Path
import re
from runpy import run_path
from shutil import copyfile
from urllib.parse import parse_qsl, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / ".private"
COURSE = ROOT / "course-data"
MEDIA = ROOT / "public/course-media"
IMPORTER = run_path(str(ROOT / "scripts/import-content.py"))
FIGURES = run_path(str(ROOT / "scripts/capture-figures.py"))
PAGE_ID = re.compile(r"[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+")
ASSET = re.compile(r"[a-f0-9]{64}\.(?:png|jpg|gif|avif|webp|svg)")
SECRET = re.compile(r"(?:ghp_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{45,}|sk-live-[a-zA-Z0-9]{20,}|sk_live_[a-zA-Z0-9]{20,})")
SVG_NS = IMPORTER["SVG_NS"]
SVG_ELEMENTS = IMPORTER["SVG_ELEMENTS"] | FIGURES["TAGS"] | {"clipPath", "linearGradient", "radialGradient"}


def read_json(path):
    data = path.read_bytes()
    if SECRET.search(data.decode("utf-8")):
        raise ValueError(f"Potential credential in {path.relative_to(PRIVATE)}")
    return data, json.loads(data)


def referenced_assets(value):
    if isinstance(value, list):
        for item in value:
            yield from referenced_assets(item)
    elif isinstance(value, dict):
        for key, item in value.items():
            if key in {"asset", "localizedAsset", "poster"} and item:
                yield item
            elif key == "graphics":
                yield from item
            elif key == "href" and isinstance(item, str):
                parameters = {name.lower() for name, _ in parse_qsl(urlsplit(item).query)}
                if parameters & {"token", "session_token", "access_token", "auth_token", "authorization", "signature"}:
                    raise ValueError("Potential authenticated link in course content")
            else:
                yield from referenced_assets(item)


def validate_asset(name):
    if not isinstance(name, str) or not ASSET.fullmatch(name):
        raise ValueError("Invalid course asset reference")
    source = PRIVATE / "media" / name
    data = source.read_bytes()
    suffix = source.suffix
    if sha256(data).hexdigest() + suffix != name:
        raise ValueError(f"Asset digest mismatch: {name}")
    if suffix != ".svg":
        if not IMPORTER["valid_picture"](data, suffix):
            raise ValueError(f"Invalid asset: {name}")
        return source
    if re.search(rb"<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)", data, re.I):
        raise ValueError(f"Unexpected SVG document declaration: {name}")
    root = ElementTree.fromstring(data.decode("utf-8-sig"))
    if root.tag != SVG_NS + "svg":
        raise ValueError(f"Invalid SVG root: {name}")
    for node in root.iter():
        if not node.tag.startswith(SVG_NS) or node.tag[len(SVG_NS):] not in SVG_ELEMENTS:
            raise ValueError(f"Unexpected SVG element in {name}")
        for key, value in node.attrib.items():
            attribute = key.rsplit("}", 1)[-1]
            if attribute.lower().startswith("on") or attribute == "base":
                raise ValueError(f"Unexpected SVG event or base attribute in {name}")
            if attribute == "href" and not IMPORTER["SVG_REFERENCE"].fullmatch(value):
                raise ValueError(f"External SVG reference in {name}")
            if attribute == "attributeName" and value not in IMPORTER["SVG_ANIMATED_ATTRIBUTES"]:
                raise ValueError(f"Unexpected animated attribute in {name}")
            if not IMPORTER["local_svg_style"](value):
                raise ValueError(f"Unsafe SVG style in {name}")
        if node.tag == SVG_NS + "style" and not IMPORTER["local_svg_style"](node.text or ""):
            raise ValueError(f"Unsafe SVG stylesheet in {name}")
    return source


def main():
    manifest_data, manifest = read_json(PRIVATE / "manifest.json")
    entries = [entry for entry in manifest["pages"] if entry["status"] in {"imported", "partial"}]
    if manifest["totals"]["missingTranslations"] or manifest["totals"]["errors"]:
        raise ValueError("Validate the full bilingual course before publication")
    files = {}
    assets = set()

    def add(relative):
        source = PRIVATE / relative
        data, value = read_json(source)
        files[COURSE / relative] = source
        assets.update(referenced_assets(value))
        return data, value

    for entry in entries:
        identifier = entry["id"]
        if not PAGE_ID.fullmatch(identifier):
            raise ValueError("Invalid lesson identifier")
        source, english = add(f"pages/{identifier}.json")
        _, french = add(f"translations/fr/{identifier}.json")
        if english["id"] != identifier or french["id"] != identifier or french["sourceDigest"] != sha256(source).hexdigest():
            raise ValueError(f"Missing or inconsistent translation: {identifier}")
        figure_file = f"figures/{identifier}.json"
        if (PRIVATE / figure_file).is_file():
            figures_source, _ = add(figure_file)
            translated_figure_file = f"figures/fr/{identifier}.json"
            if (PRIVATE / translated_figure_file).is_file():
                _, figures_fr = read_json(PRIVATE / translated_figure_file)
                if figures_fr["sourceDigest"] == sha256(figures_source).hexdigest():
                    add(translated_figure_file)

    add("translations/fr/index.json")
    add("figures/attention-example.json")
    for name in sorted(assets):
        files[MEDIA / name] = validate_asset(name)

    for target, source in files.items():
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(source, target)
    (COURSE / "manifest.json").write_bytes(manifest_data)
    (ROOT / "src/content/archive-audit.json").write_bytes(manifest_data)
    print(json.dumps({"pages": len(entries), "languageVersions": 2 * len(entries), "media": len(assets), "copiedFiles": len(files) + 1}))


if __name__ == "__main__":
    main()
