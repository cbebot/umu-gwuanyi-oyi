"""
Build Oyi Display.

    python design/type/oyi-display/build.py

Produces, in packages/tokens/src/fonts/:
    OyiDisplay-Regular.otf     the face itself
    OyiDisplay-Regular.woff2   what the browser loads

Design note on the Igbo characters, which is the whole reason this face exists:

ị Ọ ụ ṅ and the stacked forms ọ́ ọ̀ ụ̀ are COMPOSED — the letter and the mark are
drawn once each, and every accented glyph places the same mark at a computed
position. That is why the dot below sits at the same depth under ị, ọ and ụ, and
why a tone mark above a vowel that already carries a dot below never collides
with it. Fonts that draw each accented letter by hand are exactly where that
consistency breaks down.
"""

from __future__ import annotations
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))

from fontTools.fontBuilder import FontBuilder  # noqa: E402
from fontTools.pens.t2CharStringPen import T2CharStringPen  # noqa: E402

import glyphs as G  # noqa: E402
from geometry import (  # noqa: E402
    UPM,
    CAP,
    X_HEIGHT,
    ASCENDER,
    DESCENDER,
    draw,
)

OUT_DIR = Path("packages/tokens/src/fonts")
FAMILY = "Oyi Display"
VERSION = "0.1"
PS_NAME = "OyiDisplay-Regular"

# ---------------------------------------------------------------------------
# The glyph roster: name -> (unicode or None, contours, advance width)
# ---------------------------------------------------------------------------

CAPS = {
    "A": (G.cap_A(), 540),
    "B": (G.cap_B(), 500),
    "C": (G.cap_C(), G.FULL),
    "D": (G.cap_D(), 540),
    "E": (G.cap_E(), 440),
    "F": (G.cap_F(), 420),
    "G": (G.cap_G(), G.FULL),
    "H": (G.cap_H(), 500),
    "I": (G.cap_I(), 200),
    "J": (G.cap_J(), 420),
    "K": (G.cap_K(), 540),
    "L": (G.cap_L(), 440),
    "M": (G.cap_M(), 620),
    "N": (G.cap_N(), 520),
    "O": (G.cap_O(), G.FULL),
    "P": (G.cap_P(), 480),
    "Q": (G.cap_Q(), G.FULL),
    "R": (G.cap_R(), 520),
    "S": (G.cap_S(), 460),
    "T": (G.cap_T(), 480),
    "U": (G.cap_U(), 520),
    "V": (G.cap_V(), 540),
    "W": (G.cap_W(), 760),
    "X": (G.cap_X(), 540),
    "Y": (G.cap_Y(), 540),
    "Z": (G.cap_Z(), 500),
}

LOWER = {
    "a": (G.lc_a(), 540),
    "b": (G.lc_b(), 470),
    "c": (G.lc_c(), G.LC_FULL),
    "d": (G.lc_d(), G.LC_BOWL_RIGHT_W),
    "e": (G.lc_e(), G.LC_FULL),
    "f": (G.lc_f(), 300),
    "g": (G.lc_g(), G.LC_BOWL_RIGHT_W),
    "h": (G.lc_h(), 470),
    "i": (G.lc_i(), 200),
    "j": (G.lc_j(), 300),
    "k": (G.lc_k(), 450),
    "l": (G.lc_l(), 200),
    "m": (G.lc_m(), 700),
    "n": (G.lc_n(), 470),
    "o": (G.lc_o(), G.LC_FULL),
    "p": (G.lc_p(), 470),
    "q": (G.lc_q(), G.LC_BOWL_RIGHT_W),
    "r": (G.lc_r(), 340),
    "s": (G.lc_s(), 380),
    "t": (G.lc_t(), 300),
    "u": (G.lc_u(), 470),
    "v": (G.lc_v(), 440),
    "w": (G.lc_w(), 640),
    "x": (G.lc_x(), 440),
    "y": (G.lc_y(), 440),
    "z": (G.lc_z(), 420),
}

FIGURES = {
    "zero": (G.fig_zero(), G.FIG_W),
    "one": (G.fig_one(), G.FIG_W),
    "two": (G.fig_two(), G.FIG_W),
    "three": (G.fig_three(), G.FIG_W),
    "four": (G.fig_four(), G.FIG_W),
    "five": (G.fig_five(), G.FIG_W),
    "six": (G.fig_six(), G.FIG_W),
    "seven": (G.fig_seven(), G.FIG_W),
    "eight": (G.fig_eight(), G.FIG_W),
    "nine": (G.fig_nine(), G.FIG_W),
}

PUNCT = {
    "period": (G.period(), 240),
    "comma": (G.comma(), 240),
    "colon": (G.colon(), 240),
    "semicolon": (G.semicolon(), 240),
    "exclam": (G.exclam(), 240),
    "question": (G.question(), 420),
    "hyphen": (G.hyphen(), 300),
    "endash": (G.endash(), 500),
    "emdash": (G.emdash(), 800),
    "quotesingle": (G.apostrophe(), 200),
    "quotedbl": (G.quotedbl(), 320),
    "parenleft": (G.parenleft(), 280),
    "parenright": (G.parenright(), 280),
    "slash": (G.slash(), 380),
    "periodcentered": (G.middot(), 260),
    "ampersand": (G.ampersand(), 620),
    "dotlessi": (G.lc_dotless_i(), 200),
}

FIG_CODES = {
    "zero": 0x30, "one": 0x31, "two": 0x32, "three": 0x33, "four": 0x34,
    "five": 0x35, "six": 0x36, "seven": 0x37, "eight": 0x38, "nine": 0x39,
}
PUNCT_CODES = {
    "period": 0x2E, "comma": 0x2C, "colon": 0x3A, "semicolon": 0x3B,
    "exclam": 0x21, "question": 0x3F, "hyphen": 0x2D, "endash": 0x2013,
    "emdash": 0x2014, "quotesingle": 0x27, "quotedbl": 0x22,
    "parenleft": 0x28, "parenright": 0x29, "slash": 0x2F,
    "periodcentered": 0x00B7, "ampersand": 0x26, "dotlessi": 0x0131,
}

# ---------------------------------------------------------------------------
# The Igbo set. Each entry: glyph name, codepoint, base letter, marks.
#
# `below` is the dot that makes ị ọ ụ; `above` is a tone mark. A letter may
# carry BOTH, which is the stacked case — ọ́, ị̀, ụ̀ — and the reason the marks
# are positioned by computation rather than by eye.
# ---------------------------------------------------------------------------

IGBO = [
    # name, codepoint, base glyph, dot-below?, above-mark
    ("Idotbelow", 0x1ECA, "I", True, None),
    ("idotbelow", 0x1ECB, "dotlessi", True, None),
    ("Odotbelow", 0x1ECC, "O", True, None),
    ("odotbelow", 0x1ECD, "o", True, None),
    ("Udotbelow", 0x1EE4, "U", True, None),
    ("udotbelow", 0x1EE5, "u", True, None),
    ("Ndotabove", 0x1E44, "N", False, "dot"),
    ("ndotabove", 0x1E45, "n", False, "dot"),
    ("Nacute", 0x0143, "N", False, "acute"),
    ("nacute", 0x0144, "n", False, "acute"),
    # Stacked: dot below AND a tone mark above. These are the cases that clip
    # or collide in most builds.
    ("odotbelowacute", None, "o", True, "acute"),
    ("odotbelowgrave", None, "o", True, "grave"),
    ("idotbelowacute", None, "dotlessi", True, "acute"),
    ("idotbelowgrave", None, "dotlessi", True, "grave"),
    ("udotbelowacute", None, "u", True, "acute"),
    ("udotbelowgrave", None, "u", True, "grave"),
    ("aacute", 0x00E1, "a", False, "acute"),
    ("agrave", 0x00E0, "a", False, "grave"),
    ("eacute", 0x00E9, "e", False, "acute"),
    ("egrave", 0x00E8, "e", False, "grave"),
    ("iacute", 0x00ED, "dotlessi", False, "acute"),
    ("igrave", 0x00EC, "dotlessi", False, "grave"),
    ("oacute", 0x00F3, "o", False, "acute"),
    ("ograve", 0x00F2, "o", False, "grave"),
    ("uacute", 0x00FA, "u", False, "acute"),
    ("ugrave", 0x00F9, "u", False, "grave"),
]

# Combining marks, so decomposed text still renders even though we normalise to
# NFC everywhere. A reader pasting from elsewhere should never see a blank box.
COMBINING = [
    ("dotbelowcomb", 0x0323, None, True, None),
    ("acutecomb", 0x0301, None, False, "acute"),
    ("gravecomb", 0x0300, None, False, "grave"),
    ("dotabovecomb", 0x0307, None, False, "dot"),
]


def shift(contours, dx: float, dy: float):
    """Translate contours. Used to place marks over or under a letter."""
    out = []
    for contour in contours:
        moved = []
        for op, args in contour:
            if op == "closePath":
                moved.append((op, args))
            elif op == "curveTo":
                moved.append((op, tuple((p[0] + dx, p[1] + dy) for p in args)))
            else:
                moved.append((op, (args[0] + dx, args[1] + dy)))
        out.append(moved)
    return out


def bounds(contours):
    xs, ys = [], []
    for contour in contours:
        for op, args in contour:
            if op == "closePath":
                continue
            pts = args if op == "curveTo" else (args,)
            for x, y in pts:
                xs.append(x)
                ys.append(y)
    if not xs:
        return 0, 0, 0, 0
    return min(xs), min(ys), max(xs), max(ys)


def main() -> int:
    shapes: dict[str, list] = {}
    widths: dict[str, int] = {}
    cmap: dict[int, str] = {}

    def add(name: str, contours, width: float, code: int | None):
        shapes[name] = contours
        widths[name] = int(round(width))
        if code is not None:
            cmap[code] = name

    add(".notdef", [], 400, None)
    add("space", [], 260, 0x20)

    for name, (contours, width) in CAPS.items():
        add(name, contours, width, ord(name))
    for name, (contours, width) in LOWER.items():
        add(name, contours, width, ord(name))
    for name, (contours, width) in FIGURES.items():
        add(name, contours, width, FIG_CODES[name])
    for name, (contours, width) in PUNCT.items():
        add(name, contours, width, PUNCT_CODES[name])

    # --- Composed Igbo and accented forms -------------------------------
    for name, code, base, below, above in IGBO + COMBINING:
        parts = []
        if base is None:
            # A combining mark on its own: zero width, drawn at the origin so it
            # falls on the preceding letter.
            width = 0.0
            cx = 0.0
            top = X_HEIGHT
        else:
            parts = list(shapes[base])
            width = widths[base]
            x0, _y0, x1, y1 = bounds(parts)
            cx = (x0 + x1) / 2
            top = y1

        if below:
            parts = parts + shift(G.mark_dot_below(), cx, 0)

        if above == "acute":
            parts = parts + shift(G.mark_acute(0), cx, top + 95)
        elif above == "grave":
            parts = parts + shift(G.mark_grave(0), cx, top + 95)
        elif above == "dot":
            parts = parts + shift(G.mark_dot_above(0), cx, top + 150)

        add(name, parts, width, code)

    # --- Build ----------------------------------------------------------
    order = [".notdef", "space"] + [n for n in shapes if n not in (".notdef", "space")]

    fb = FontBuilder(UPM, isTTF=False)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)

    charstrings = {}
    for name in order:
        pen = T2CharStringPen(widths[name], None)
        draw(pen, shapes[name])
        charstrings[name] = pen.getCharString()

    # The CFF font name is a PostScript name: no spaces, restricted characters.
    # Passing "Oyi Display Regular" here produces a font that every table check
    # passes and that browsers then refuse to load, with no useful error.
    fb.setupCFF(
        PS_NAME,
        {
            "FullName": f"{FAMILY} Regular",
            "FamilyName": FAMILY,
            "Weight": "Regular",
            "Notice": "Drawn for Umu Gwuanyi Oyi. Uli-informed monolinear display face.",
        },
        charstrings,
        {},
    )
    fb.setupHorizontalMetrics({n: (widths[n], 0) for n in order})
    fb.setupHorizontalHeader(ascent=ASCENDER + 120, descent=DESCENDER - 40, lineGap=0)
    fb.setupNameTable(
        {
            "familyName": FAMILY,
            "styleName": "Regular",
            "uniqueFontIdentifier": f"{FAMILY} Regular {VERSION}",
            "fullName": f"{FAMILY} Regular",
            "version": f"Version {VERSION}",
            "psName": "OyiDisplay-Regular",
            "designer": "Henry Onyx Studio",
            "description": (
                "A monolinear display face drawn for the Umu Gwuanyi Oyi kindred, "
                "informed by uli — the linear art of Igbo women. Full Igbo diacritic "
                "coverage including stacked tone marks."
            ),
        }
    )
    fb.setupOS2(
        sTypoAscender=ASCENDER + 120,
        sTypoDescender=DESCENDER - 40,
        sTypoLineGap=0,
        usWinAscent=ASCENDER + 160,
        usWinDescent=abs(DESCENDER) + 80,
        sCapHeight=CAP,
        sxHeight=X_HEIGHT,
    )
    fb.setupPost(isFixedPitch=0, underlinePosition=-140, underlineThickness=70)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    otf = OUT_DIR / "OyiDisplay-Regular.otf"
    fb.save(str(otf))

    fb.font.flavor = "woff2"
    woff2 = OUT_DIR / "OyiDisplay-Regular.woff2"
    fb.save(str(woff2))

    # The package holds the canonical face; the app serves a copy from its own
    # public directory. Self-hosted, never a third-party CDN — the kindred's
    # pages should not depend on anyone else's uptime, and no request for a font
    # should tell an outside service who is reading this record.
    served = Path("apps/web/public/fonts")
    served.mkdir(parents=True, exist_ok=True)
    (served / "OyiDisplay-Regular.woff2").write_bytes(woff2.read_bytes())

    print(f"glyphs      {len(order)}")
    print(f"mapped      {len(cmap)} codepoints")
    print(f"{otf}  {otf.stat().st_size / 1024:.1f} KB")
    print(f"{woff2}  {woff2.stat().st_size / 1024:.1f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
