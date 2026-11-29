#!/usr/bin/env python3
"""GHOSTED — accessibility and wiring guard.

A haunting interface is no excuse for an unusable one. This checks the things
that silently rot in a static app:

  * document language, viewport, title
  * one live region so screen readers hear what the house does
  * every button has an accessible name (its own text or aria-label)
  * every input has a label
  * no inline event handlers
  * every getElementById() in main.js actually exists in index.html
  * every module import and asset path resolves

Usage:  python3 tools/check-a11y.py
"""

from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
    "param", "source", "track", "wbr",
    # svg children we never need text from
    "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "stop", "use",
}

failures: list[str] = []
warnings: list[str] = []


class Node:
    __slots__ = ("tag", "attrs", "text", "children")

    def __init__(self, tag: str, attrs: dict[str, str]) -> None:
        self.tag = tag
        self.attrs = attrs
        self.text: list[str] = []
        self.children: list["Node"] = []

    def inner_text(self) -> str:
        parts = list(self.text)
        for child in self.children:
            parts.append(child.inner_text())
        return "".join(parts)


class Doc(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.nodes = [Node("#document", {})]
        self.stack = [self.nodes[0]]
        self.ids: set[str] = set()
        self.inline_handlers: list[str] = []

    def handle_starttag(self, tag, attrs):
        attr = {key: (value if value is not None else "") for key, value in attrs}
        node = Node(tag, attr)
        self.stack[-1].children.append(node)
        if "id" in attr:
            self.ids.add(attr["id"])
        for key in attr:
            if re.fullmatch(r"on[a-z]+", key):
                self.inline_handlers.append(f"<{tag} {key}>")
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID and self.stack[-1].tag == tag:
            self.stack.pop()

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for depth in range(len(self.stack) - 1, 0, -1):
            if self.stack[depth].tag == tag:
                del self.stack[depth:]
                return

    def handle_data(self, data):
        self.stack[-1].text.append(data)

    def all_nodes(self):
        queue = list(self.nodes)
        while queue:
            node = queue.pop(0)
            yield node
            queue.extend(node.children)


def read(rel: str) -> str:
    path = ROOT / rel
    if not path.exists():
        failures.append(f"missing file: {rel}")
        return ""
    return path.read_text(encoding="utf-8")


def check_document(html: str) -> Doc:
    doc = Doc()
    doc.feed(html)
    nodes = list(doc.all_nodes())

    html_node = next((n for n in nodes if n.tag == "html"), None)
    if not html_node or not html_node.attrs.get("lang"):
        failures.append("<html> has no lang attribute (screen readers guess the voice)")

    if not any(n.tag == "meta" and n.attrs.get("name") == "viewport" for n in nodes):
        failures.append("no viewport meta tag — the house will not fit on a phone")

    title = next((n for n in nodes if n.tag == "title"), None)
    if not title or not title.inner_text().strip():
        failures.append("empty <title>")

    if not any("aria-live" in n.attrs for n in nodes):
        failures.append("no aria-live region — silent changes are invisible to screen readers")

    if doc.inline_handlers:
        failures.append(f"inline event handlers found: {', '.join(sorted(set(doc.inline_handlers)))}")

    labels = {n.attrs.get("for") for n in nodes if n.tag == "label" and n.attrs.get("for")}
    for n in nodes:
        if n.tag == "input" and n.attrs.get("type") not in ("submit", "button", "hidden"):
            if n.attrs.get("id") not in labels and not n.attrs.get("aria-label") and not n.attrs.get("aria-labelledby"):
                failures.append(f"input #{n.attrs.get('id', '?')} has no label")
        if n.tag == "button":
            name = n.inner_text().strip() or n.attrs.get("aria-label", "") or n.attrs.get("title", "")
            if not name:
                failures.append(f"button '{n.attrs.get('id') or n.attrs.get('class') or '?'}' has no accessible name")
        if n.tag == "img" and "alt" not in n.attrs:
            failures.append(f"image without alt: {n.attrs.get('src', '?')}")

    return doc


def main() -> int:
    html = read("index.html")
    if not html:
        return finish()

    doc = check_document(html)

    main_js = read("assets/js/main.js")
    for ident in sorted(set(re.findall(r"getElementById\(\s*[\"']([^\"']+)[\"']\s*\)", main_js))):
        if ident not in doc.ids:
            failures.append(f"main.js expects #{ident} but index.html does not have it")

    for src in re.findall(r'<script[^>]+src="([^"]+)"', html):
        if not (ROOT / src).exists():
            failures.append(f"script not found: {src}")

    for href in re.findall(r'<link[^>]+href="([^"]+)"[^>]*>', html):
        if href.startswith("http") or not href.endswith(".css"):
            continue
        if not (ROOT / href).exists():
            failures.append(f"stylesheet not found: {href}")

    for js in sorted((ROOT / "assets" / "js").glob("*.js")):
        for target in re.findall(r'from\s+"(\./[^"]+)"', js.read_text(encoding="utf-8")):
            if not (js.parent / target).exists():
                failures.append(f"{js.name} imports a missing module: {target}")

    return finish()


def finish() -> int:
    for warning in warnings:
        print(f"! {warning}")
    if failures:
        print("✗ accessibility / wiring problems:")
        for failure in failures:
            print(f"  - {failure}")
        return 1
    print("✓ a11y and wiring look sane: labels, live region, ids, imports")
    return 0


if __name__ == "__main__":
    sys.exit(main())
