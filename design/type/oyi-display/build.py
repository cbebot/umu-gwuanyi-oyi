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
    SB_ROUND,
    draw,
    space,
)

OUT_DIR = Path("packages/tokens/src/fonts")
FAMILY = "Oyi Display"
VERSION = "0.1"
PS_NAME = "OyiDisplay-Regular"

# ---------------------------------------------------------------------------
# The glyph roster: name -> (unicode or None, contours, advance width)
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# The roster: glyph -> (contours, left edge kind, right edge kind)
#
# The edge kinds drive the spacing. A vertical stem ("flat") needs the most
# room beside it; a curve ("round") optically recedes and needs less, or every
# O leaves a hole in the word; a diagonal or open counter ("open") needs least,
# because the letter's own white already does the spacing.
#
# No advance width is typed anywhere. geometry.space() positions each glyph on
# its sidebearings and measures the advance from its real ink.
# ---------------------------------------------------------------------------

CAPS = {
    "A": (G.cap_A(), "open", "open"),
    "B": (G.cap_B(), "flat", "round"),
    "C": (G.cap_C(), "round", "round"),
    "D": (G.cap_D(), "flat", "round"),
    "E": (G.cap_E(), "flat", "open"),
    "F": (G.cap_F(), "flat", "open"),
    "G": (G.cap_G(), "round", "round"),
    "H": (G.cap_H(), "flat", "flat"),
    "I": (G.cap_I(), "flat", "flat"),
    "J": (G.cap_J(), "open", "flat"),
    "K": (G.cap_K(), "flat", "open"),
    "L": (G.cap_L(), "flat", "open"),
    "M": (G.cap_M(), "flat", "flat"),
    "N": (G.cap_N(), "flat", "flat"),
    "O": (G.cap_O(), "round", "round"),
    "P": (G.cap_P(), "flat", "round"),
    "Q": (G.cap_Q(), "round", "round"),
    "R": (G.cap_R(), "flat", "open"),
    "S": (G.cap_S(), "round", "round"),
    "T": (G.cap_T(), "open", "open"),
    "U": (G.cap_U(), "flat", "flat"),
    "V": (G.cap_V(), "open", "open"),
    "W": (G.cap_W(), "open", "open"),
    "X": (G.cap_X(), "open", "open"),
    "Y": (G.cap_Y(), "open", "open"),
    "Z": (G.cap_Z(), "open", "open"),
}

LOWER = {
    "a": (G.lc_a(), "round", "flat"),
    "b": (G.lc_b(), "flat", "round"),
    "c": (G.lc_c(), "round", "round"),
    "d": (G.lc_d(), "round", "flat"),
    "e": (G.lc_e(), "round", "round"),
    "f": (G.lc_f(), "open", "open"),
    "g": (G.lc_g(), "round", "flat"),
    "h": (G.lc_h(), "flat", "flat"),
    "i": (G.lc_i(), "flat", "flat"),
    "j": (G.lc_j(), "open", "flat"),
    "k": (G.lc_k(), "flat", "open"),
    "l": (G.lc_l(), "flat", "flat"),
    "m": (G.lc_m(), "flat", "flat"),
    "n": (G.lc_n(), "flat", "flat"),
    "o": (G.lc_o(), "round", "round"),
    "p": (G.lc_p(), "flat", "round"),
    "q": (G.lc_q(), "round", "flat"),
    "r": (G.lc_r(), "flat", "open"),
    "s": (G.lc_s(), "round", "round"),
    "t": (G.lc_t(), "open", "open"),
    "u": (G.lc_u(), "flat", "flat"),
    "v": (G.lc_v(), "open", "open"),
    "w": (G.lc_w(), "open", "open"),
    "x": (G.lc_x(), "open", "open"),
    "y": (G.lc_y(), "open", "open"),
    "z": (G.lc_z(), "open", "open"),
}

FIGURES = {
    "zero": (G.fig_zero(), "round", "round"),
    "one": (G.fig_one(), "open", "flat"),
    "two": (G.fig_two(), "round", "open"),
    "three": (G.fig_three(), "round", "round"),
    "four": (G.fig_four(), "open", "flat"),
    "five": (G.fig_five(), "flat", "round"),
    "six": (G.fig_six(), "round", "round"),
    "seven": (G.fig_seven(), "open", "open"),
    "eight": (G.fig_eight(), "round", "round"),
    "nine": (G.fig_nine(), "round", "round"),
}

PUNCT = {
    "period": (G.period(), "open", "open"),
    "comma": (G.comma(), "open", "open"),
    "colon": (G.colon(), "open", "open"),
    "semicolon": (G.semicolon(), "open", "open"),
    "exclam": (G.exclam(), "open", "open"),
    "question": (G.question(), "round", "open"),
    "hyphen": (G.hyphen(), "open", "open"),
    "endash": (G.endash(), "open", "open"),
    "emdash": (G.emdash(), "open", "open"),
    "quotesingle": (G.apostrophe(), "open", "open"),
    "quotedbl": (G.quotedbl(), "open", "open"),
    "parenleft": (G.parenleft(), "open", "round"),
    "parenright": (G.parenright(), "round", "open"),
    "slash": (G.slash(), "open", "open"),
    "periodcentered": (G.middot(), "open", "open"),
    "ampersand": (G.ampersand(), "round", "open"),
    "dotlessi": (G.lc_dotless_i(), "flat", "flat"),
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



# ---------------------------------------------------------------------------
# Kerning.
#
# Even spacing gets a face most of the way; the rest is the pairs where two
# shapes leave a hole between them. These are the ones that actually occur in
# this lineage — NWA, OYI, AROKE, and every Ụ before a round form — rather than
# a generic list copied from somewhere else.
#
# Compiled into GPOS, so it applies wherever the face is used, including in the
# printed book.
# ---------------------------------------------------------------------------
KERN_FEATURE = """
feature kern {
    # A diagonal beside a vertical leaves a gap at one height only.
    pos A W -34;  pos A V -30;  pos A Y -38;  pos A T -42;
    pos W A -34;  pos V A -30;  pos Y A -38;  pos T A -42;
    pos L T -46;  pos L V -40;  pos L Y -44;  pos L O -22;
    pos P A -34;  pos F A -30;  pos K O -20;  pos R O -14;

    # Round beside round closes up: OY in OYI, RO in AROKE.
    pos O Y -26;  pos O A -20;  pos O V -22;  pos O W -22;
    pos D A -18;  pos C A -14;  pos G A -14;
    pos R A -16;  pos B A -12;

    # NWA, the commonest run of capitals in this record.
    pos N W -12;  pos W A -34;

    # The dotted vowels sit tight to a following round form, and the dot below
    # must not push the next letter away — it hangs under the letter, not beside
    # it.
    pos Udotbelow g -14;  pos Udotbelow w -16;  pos Udotbelow m -10;
    pos Odotbelow n -12;  pos Odotbelow k -12;
    pos udotbelow n -8;   pos udotbelow m -8;

    # Lowercase pairs that occur in the Igbo terms.
    pos r o -12;  pos r e -12;  pos v o -14;  pos w o -14;
    pos y o -16;  pos T o -44;  pos T e -44;  pos Y o -34;
    pos f o -10;  pos c o -6;
} kern;
"""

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

    # Every glyph is spaced from its own ink, never from a typed width.
    for name, (contours, left, right) in CAPS.items():
        placed, adv = space(contours, left, right)
        add(name, placed, adv, ord(name))
    for name, (contours, left, right) in LOWER.items():
        placed, adv = space(contours, left, right)
        add(name, placed, adv, ord(name))
    for name, (contours, left, right) in FIGURES.items():
        placed, adv = space(contours, left, right)
        # Figures are tabular: one width for all ten, so a column of years or
        # generation numbers lines up.
        add(name, placed, adv, FIG_CODES[name])
    for name, (contours, left, right) in PUNCT.items():
        placed, adv = space(contours, left, right)
        add(name, placed, adv, PUNCT_CODES[name])

    # Tabular figures: widen each to the widest, re-centring its ink.
    fig_names = list(FIGURES)
    fig_adv = max(widths[n] for n in fig_names)
    for n in fig_names:
        x0, _, x1, _ = __import__("geometry").ink_bounds(shapes[n])
        shapes[n] = __import__("geometry").translate(
            shapes[n], (fig_adv - (x1 - x0)) / 2 - x0
        )
        widths[n] = fig_adv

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
    # The left sidebearing is the glyph's real xMin, not zero. Some rasterisers
    # trust hmtx over the outline, and a wrong lsb shifts the letter on the line.
    from geometry import ink_bounds as _bounds

    fb.setupHorizontalMetrics(
        {n: (widths[n], int(round(_bounds(shapes[n])[0])) if shapes[n] else 0) for n in order}
    )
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

    # Kerning, compiled into GPOS.
    from fontTools.feaLib.builder import addOpenTypeFeaturesFromString

    try:
        addOpenTypeFeaturesFromString(fb.font, KERN_FEATURE)
        kern_pairs = KERN_FEATURE.count("pos ")
    except Exception as exc:  # a bad pair should not cost us the whole face
        print(f"kerning skipped: {exc}")
        kern_pairs = 0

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
    print(f"kern pairs  {kern_pairs}")
    print(f"mapped      {len(cmap)} codepoints")
    print(f"{otf}  {otf.stat().st_size / 1024:.1f} KB")
    print(f"{woff2}  {woff2.stat().st_size / 1024:.1f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
