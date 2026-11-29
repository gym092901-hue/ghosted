#!/usr/bin/env python3
"""GHOSTED — tests for the haunt engine.

The app has no build step and no dependencies, but the level maths still needs
to be testable. This harness evaluates the real assets/js/haunts.js in a
QuickJS sandbox (pip install quickjs) and asserts its behaviour, including a
couple of generated properties so a future refactor cannot quietly make the
house less haunted.

Usage:  python3 tests/test-haunts.py
"""

from __future__ import annotations

import random
import re
import sys
from pathlib import Path

try:
    import quickjs
except ImportError:  # pragma: no cover
    print("! quickjs is not installed — run: pip install quickjs")
    sys.exit(2)

ROOT = Path(__file__).resolve().parent.parent
SOURCE = (ROOT / "assets/js/haunts.js").read_text(encoding="utf-8")

# haunts.js is a plain ES module with no dependencies: strip the module syntax
# so it can run in a bare JavaScript context.
BODY = re.sub(r"^export\s+(const|function|let)\s", r"\1 ", SOURCE, flags=re.MULTILINE)

CONTEXT = quickjs.Context()
CONTEXT.eval(BODY)
CONTEXT.eval("globalThis.__night = 24*60*60*1000;")

failures: list[str] = []
checks = 0


def call(expr: str):
    return CONTEXT.eval(expr)


def expect(label: str, actual, expected) -> None:
    global checks
    checks += 1
    if actual != expected:
        failures.append(f"{label}: expected {expected!r}, got {actual!r}")


# ── the contract itself ──────────────────────────────────────────────────

expect("level count", call("LEVELS.length"), 5)
expect("level ids", call("JSON.stringify(LEVELS.map(l => l.id))"), "[0,1,2,3,4]")
expect("level keys", call("JSON.stringify(LEVELS.map(l => l.key))"), '["dormant","restless","stirring","possessed","vengeful"]')
expect("first level starts at zero", call("LEVELS[0].minNights"), 0)
expect(
    "minNights strictly increase",
    call("LEVELS.every((l, i) => i === 0 || l.minNights > LEVELS[i-1].minNights)"),
    True,
)
expect(
    "every level but dormant has a whisper",
    call("LEVELS.slice(1).every(l => l.whispers.length > 0)"),
    True,
)

# ── nights → level ───────────────────────────────────────────────────────

for nights, expected_level in [(0, 0), (1, 1), (2, 1), (3, 2), (5, 2), (6, 3), (9, 3), (10, 4), (365, 4), (-4, 0)]:
    expect(f"levelIdForNights({nights})", call(f"levelIdForNights({nights})"), expected_level)

expect("max level", call("MAX_LEVEL"), 4)

# ── task ageing ──────────────────────────────────────────────────────────

now = 1_800_000_000_000
expect("fresh task is dormant", call(f"nightsOf({{lastTouchedAt: {now}}}, {now})"), 0)
expect("three days old", call(f"nightsOf({{lastTouchedAt: {now - 3 * 86400000}}}, {now})"), 3)
expect(
    "forced nights add up",
    call(f"nightsOf({{lastTouchedAt: {now - 3 * 86400000}, winds: 2}}, {now})"),
    5,
)
expect(
    "a task from the future does not haunt you yet",
    call(f"nightsOf({{lastTouchedAt: {now + 10 * 86400000}}}, {now})"),
    0,
)
expect(
    "a corrupt winds value is ignored",
    call(f"nightsOf({{lastTouchedAt: {now}, winds: -9}}, {now})"),
    0,
)

# ── house level and copy ─────────────────────────────────────────────────

expect("empty house is dormant", call(f"houseLevel([], {now})"), 0)
expect(
    "house takes the worst task",
    call(
        f"houseLevel(["
        f"{{lastTouchedAt: {now}}},"
        f"{{lastTouchedAt: {now - 4 * 86400000}}},"
        f"{{lastTouchedAt: {now - 12 * 86400000}}}"
        f"], {now})"
    ),
    4,
)
expect("formatNights(0)", call("formatNights(0)"), "tonight")
expect("formatNights(1)", call("formatNights(1)"), "1 night")
expect("formatNights(7)", call("formatNights(7)"), "7 nights")

expect(
    "night counter counts winds",
    call(f"nightCount({{startedAt: {now}, winds: 3}}, {now})"),
    4,
)
expect(
    "house lines cover every level",
    call("JSON.stringify(Object.keys(HOUSE_LINES).sort())"),
    '["0","1","2","3","4","empty"]',
)

# ── generated properties ─────────────────────────────────────────────────

rng = random.Random(20261031)

monotonic = True
for _ in range(400):
    a = rng.randint(0, 200)
    b = rng.randint(0, 200)
    if a <= b and call(f"levelIdForNights({a})") > call(f"levelIdForNights({b})"):
        monotonic = False
expect("levels never go backwards as nights pile up", monotonic, True)

winds_additive = True
for _ in range(200):
    age = rng.randint(0, 40)
    extra = rng.randint(0, 20)
    plain = call(f"nightsOf({{lastTouchedAt: {now - age * 86400000}}}, {now})")
    forced = call(f"nightsOf({{lastTouchedAt: {now - age * 86400000}, winds: {extra}}}, {now})")
    if forced != plain + extra:
        winds_additive = False
expect("winding the clock always adds exactly one night per wind", winds_additive, True)

levels_are_bounded = all(0 <= call(f"levelIdForNights({n})") <= 4 for n in range(0, 300, 7))
expect("every night count maps into 0..4", levels_are_bounded, True)

# ── report ───────────────────────────────────────────────────────────────

if failures:
    print(f"✗ {len(failures)} of {checks} checks failed")
    for failure in failures:
        print(f"  - {failure}")
    sys.exit(1)

print(f"✓ haunt engine: {checks} checks passed (including 3 generated properties)")
