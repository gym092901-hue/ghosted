#!/usr/bin/env python3
"""GHOSTED — the haunt contract checker.

The five haunt levels are the spine of this project: haunts.js decides the
level, haunts.css dresses it, ui.js labels it, audio.js scores it. This script
fails (exit 1) if any of those layers drifts out of sync, so a Kiro hook can
run it on every save.

Usage:  python3 tools/check-haunt-parity.py
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEVEL_COUNT = 5
failures: list[str] = []
notes: list[str] = []


def read(rel: str) -> str:
    path = ROOT / rel
    if not path.exists():
        failures.append(f"missing file: {rel}")
        return ""
    return path.read_text(encoding="utf-8")


def check_levels_js() -> None:
    source = read("assets/js/haunts.js")
    if not source:
        return

    block = source.split("export const LEVELS", 1)
    if len(block) < 2:
        failures.append("haunts.js: LEVELS export not found")
        return
    levels_source = block[1].split("]);", 1)[0]

    ids = [int(n) for n in re.findall(r"^\s*id: (\d+),", levels_source, re.MULTILINE)]
    if ids != list(range(LEVEL_COUNT)):
        failures.append(f"haunts.js: LEVELS ids are {ids}, expected {list(range(LEVEL_COUNT))}")

    minimums = [int(n) for n in re.findall(r"minNights: (\d+),", levels_source)]
    if len(minimums) != LEVEL_COUNT:
        failures.append(f"haunts.js: found {len(minimums)} minNights, expected {LEVEL_COUNT}")
    elif minimums != sorted(minimums) or len(set(minimums)) != len(minimums):
        failures.append(f"haunts.js: minNights must strictly increase, got {minimums}")
    elif minimums[0] != 0:
        failures.append(f"haunts.js: the first level must start at 0 nights, got {minimums[0]}")

    for field in ("name", "key", "blurb", "color", "segA", "segB", "glow", "whispers"):
        count = len(re.findall(rf"^\s*{field}: ", levels_source, re.MULTILINE))
        if count != LEVEL_COUNT:
            failures.append(f"haunts.js: {count} levels define '{field}', expected {LEVEL_COUNT}")

    if "whispers: []" not in levels_source:
        notes.append("haunts.js: level 0 has no empty whispers array (cosmetic)")

    for key in range(LEVEL_COUNT):
        if f"{key}: " not in source.split("HOUSE_LINES", 1)[-1]:
            failures.append(f"haunts.js: HOUSE_LINES is missing the caption for level {key}")


def check_levels_css() -> None:
    source = read("assets/css/haunts.css")
    if not source:
        return
    for level in range(LEVEL_COUNT):
        if f'.task[data-haunt="{level}"]' not in source:
            failures.append(f'haunts.css: no .task[data-haunt="{level}"] rule')
    for level in range(1, LEVEL_COUNT):
        if f'body[data-haunt="{level}"]' not in source:
            failures.append(f'haunts.css: the house never reacts at level {level} (body[data-haunt])')


def check_audio() -> None:
    source = read("assets/js/audio.js")
    if not source:
        return
    if "Math.min(4," not in source:
        failures.append("audio.js: setLevel does not clamp to 4 layers")
    for layer in ("wind", "presence", "dissonance", "shimmer"):
        if f"this.layers.{layer}" not in source:
            failures.append(f"audio.js: ambient layer '{layer}' is not wired")


def check_ui() -> None:
    source = read("assets/js/ui.js")
    if not source:
        return
    if "task__whisper" not in source:
        failures.append("ui.js: cards never render a whisper line")
    if "dataset.haunt" not in source and "data-haunt" not in source:
        failures.append("ui.js: cards are never stamped with their haunt level")


def main() -> int:
    check_levels_js()
    check_levels_css()
    check_audio()
    check_ui()

    if failures:
        print("✗ haunt contract broken:")
        for failure in failures:
            print(f"  - {failure}")
        return 1

    for note in notes:
        print(f"! {note}")
    print(f"✓ haunt contract intact — {LEVEL_COUNT} levels agree across js, css, ui and audio")
    return 0


if __name__ == "__main__":
    sys.exit(main())
