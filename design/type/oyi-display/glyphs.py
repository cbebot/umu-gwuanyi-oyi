"""
The letterforms of Oyi Display.

Every glyph is assembled from the three primitives in geometry.py, so the stroke
weight is identical everywhere by construction rather than by care.

Proportions follow the uli logic: round forms are true circles, the geometry is
spare, and the counters are left generous. Nothing is condensed — these are set
large, for the names of people, and they are meant to have room.
"""

from __future__ import annotations
import math
from geometry import (
    CAP,
    X_HEIGHT,
    ASCENDER,
    DESCENDER,
    OVERSHOOT,
    STROKE,
    MARK_STROKE,
    arc,
    dot,
    ring,
    stem,
)

S = STROKE
H = S / 2

# Widths chosen so the round forms and the straight forms sit evenly on a line.
ROUND_R = 250  # radius of O, C, G, Q
SIDE = 90  # space either side of a full-width form
FULL = ROUND_R * 2 + S + SIDE * 2


def _w(width: float) -> float:
    return round(width)


# ---------------------------------------------------------------------------
# Capitals. Cap height 700, sitting on the baseline.
# ---------------------------------------------------------------------------

def cap_O(cx: float = FULL / 2) -> list:
    return ring(cx, CAP / 2, ROUND_R)


def cap_C(cx: float = FULL / 2) -> list:
    # Open at the right, cut at a slight angle so it does not look like a broken O.
    return [arc(cx, CAP / 2, ROUND_R, 35, 325)]


def cap_G(cx: float = FULL / 2) -> list:
    """
    G, built as a C whose lower terminal turns up and then in.

    The bar has to MEET the arc. Floating it in the middle of the opening — as
    it was — leaves the letter reading as a plain C, which in this record turns
    "Generation" into "Ceneration".
    """
    r = ROUND_R
    cy = CAP / 2
    # The C, opening a narrow gap on the right.
    a_end = math.radians(340)
    tx = cx + r * math.cos(a_end)
    ty = cy + r * math.sin(a_end)
    return [
        arc(cx, cy, r, 40, 340),
        # Up from the terminal to the middle...
        stem(tx, ty, tx, cy),
        # ...then in, to close the G.
        stem(cx + r * 0.30, cy, tx, cy),
    ]


def cap_Q(cx: float = FULL / 2) -> list:
    r = ROUND_R
    return ring(cx, CAP / 2, r) + [
        stem(cx + r * 0.35, CAP / 2 - r * 0.45, cx + r * 0.95, CAP / 2 - r * 1.05)
    ]


def cap_I(cx: float = 60) -> list:
    return [stem(cx, 0, cx, CAP)]


def cap_L(x: float = 60, width: float = 400) -> list:
    return [stem(x, 0, x, CAP), stem(x - H, H, width, H)]


def cap_T(width: float = 480) -> list:
    cx = width / 2
    return [stem(cx, 0, cx, CAP - H), stem(60, CAP - H, width - 60, CAP - H)]


def cap_H(width: float = 500) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(width - 70, 0, width - 70, CAP),
        stem(70, CAP / 2, width - 70, CAP / 2),
    ]


def cap_E(width: float = 440) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(70 - H, CAP - H, width - 60, CAP - H),
        stem(70 - H, CAP / 2, width - 110, CAP / 2),
        stem(70 - H, H, width - 60, H),
    ]


def cap_F(width: float = 420) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(70 - H, CAP - H, width - 60, CAP - H),
        stem(70 - H, CAP / 2, width - 110, CAP / 2),
    ]


def cap_N(width: float = 520) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(width - 70, 0, width - 70, CAP),
        stem(70, CAP, width - 70, 0),
    ]


def cap_M(width: float = 620) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(width - 70, 0, width - 70, CAP),
        stem(70, CAP, width / 2, CAP * 0.12),
        stem(width - 70, CAP, width / 2, CAP * 0.12),
    ]


def cap_A(width: float = 540) -> list:
    apex = width / 2
    return [
        stem(60, 0, apex, CAP),
        stem(width - 60, 0, apex, CAP),
        stem(150, CAP * 0.30, width - 150, CAP * 0.30),
    ]


def cap_V(width: float = 540) -> list:
    return [stem(60, CAP, width / 2, 0), stem(width - 60, CAP, width / 2, 0)]


def cap_W(width: float = 760) -> list:
    return [
        stem(60, CAP, width * 0.28, 0),
        stem(width * 0.28, 0, width / 2, CAP * 0.62),
        stem(width - 60, CAP, width * 0.72, 0),
        stem(width * 0.72, 0, width / 2, CAP * 0.62),
    ]


def cap_X(width: float = 540) -> list:
    return [stem(60, 0, width - 60, CAP), stem(width - 60, 0, 60, CAP)]


def cap_Y(width: float = 540) -> list:
    return [
        stem(60, CAP, width / 2, CAP * 0.44),
        stem(width - 60, CAP, width / 2, CAP * 0.44),
        stem(width / 2, CAP * 0.44, width / 2, 0),
    ]


def cap_K(width: float = 540) -> list:
    return [
        stem(70, 0, 70, CAP),
        stem(70, CAP * 0.38, width - 70, CAP),
        stem(70 + 60, CAP * 0.52, width - 60, 0),
    ]


def cap_Z(width: float = 500) -> list:
    return [
        stem(60, CAP - H, width - 60, CAP - H),
        stem(width - 60, CAP - H, 60, H),
        stem(60, H, width - 60, H),
    ]


def cap_P(width: float = 480) -> list:
    r = (CAP / 2 - 20) / 2 + 60
    return [
        stem(70, 0, 70, CAP),
        arc(70, CAP - r, r, -90, 90),
    ]


def cap_R(width: float = 520) -> list:
    r = (CAP / 2 - 20) / 2 + 60
    return [
        stem(70, 0, 70, CAP),
        arc(70, CAP - r, r, -90, 90),
        stem(70 + r * 0.5, CAP - r * 2 + H, width - 60, 0),
    ]


def cap_B(width: float = 500) -> list:
    r1 = CAP * 0.27
    r2 = CAP * 0.30
    return [
        stem(70, 0, 70, CAP),
        arc(70, CAP - r1, r1, -90, 90),
        arc(70, r2, r2, -90, 90),
    ]


def cap_D(width: float = 540) -> list:
    r = CAP / 2
    return [stem(70, 0, 70, CAP), arc(70, CAP / 2, r, -90, 90)]


def cap_U(width: float = 520) -> list:
    r = (width - 140) / 2
    cx = width / 2
    return [
        stem(70, CAP, 70, r + 10),
        stem(width - 70, CAP, width - 70, r + 10),
        arc(cx, r + 10, r, 180, 360),
    ]


def cap_J(width: float = 420) -> list:
    r = 130
    return [stem(width - 90, CAP, width - 90, r + 20), arc(width - 90 - r, r + 20, r, 180, 360)]


def _s_form(height: float, width: float) -> list:
    """
    The S, built so the two bowls actually meet.

    Two circles stacked, centres at (cx, height-r) and (cx, r), are tangent only
    when height = 4r. Any other radius leaves the arcs a few units short of one
    another, which at display size reads as a broken letter. So the radius is
    derived, never chosen.

    The upper bowl sweeps anticlockwise from the right, over the top and down
    the left to the tangent point; the lower bowl reverses there and sweeps
    clockwise round to the left, which is what gives the S its turn.
    """
    r = height / 4
    cx = width / 2
    return [
        arc(cx, height - r, r, -25, 270),
        arc(cx, r, r, 90, -155),
    ]


def cap_S(width: float = 460) -> list:
    return _s_form(CAP, width)


# ---------------------------------------------------------------------------
# Lowercase. x-height 500, ascenders to 750, descenders to -210.
# ---------------------------------------------------------------------------

LC_R = 195
LC_FULL = LC_R * 2 + S + 150

# A bowl on the RIGHT (d, q, g) needs room: its centre sits at width-265 with a
# half-width of 232, so anything narrower than ~557 pushes the bowl left of the
# origin and into the previous letter. These widths are derived, not chosen.
LC_BOWL_RIGHT_W = 580


def lc_o(cx: float = LC_FULL / 2) -> list:
    return ring(cx, X_HEIGHT / 2, LC_R)


def lc_c(cx: float = LC_FULL / 2) -> list:
    return [arc(cx, X_HEIGHT / 2, LC_R, 40, 320)]


def lc_e() -> list:
    # The bar spans the bowl and stops at its own edge. Running it past the
    # curve, as it did, made the letter read as a struck-through o.
    cy = X_HEIGHT / 2
    return [
        arc(0, cy, LC_R, -18, 300),
        stem(-LC_R, cy, LC_R, cy),
    ]


def lc_n(width: float = 470) -> list:
    r = (width - 140) / 2
    return [
        stem(70, 0, 70, X_HEIGHT),
        arc(70 + r, X_HEIGHT - r - 10, r, 0, 180),
        stem(width - 70, 0, width - 70, X_HEIGHT - r - 10),
    ]


def lc_m(width: float = 700) -> list:
    r = (width - 210) / 4
    return [
        stem(70, 0, 70, X_HEIGHT),
        arc(70 + r, X_HEIGHT - r - 10, r, 0, 180),
        stem(70 + r * 2, 0, 70 + r * 2, X_HEIGHT - r - 10),
        arc(70 + r * 3, X_HEIGHT - r - 10, r, 0, 180),
        stem(70 + r * 4, 0, 70 + r * 4, X_HEIGHT - r - 10),
    ]


def lc_u(width: float = 470) -> list:
    r = (width - 140) / 2
    return [
        stem(70, X_HEIGHT, 70, r + 10),
        arc(70 + r, r + 10, r, 180, 360),
        stem(width - 70, X_HEIGHT, width - 70, 0),
    ]


def lc_h(width: float = 470) -> list:
    r = (width - 140) / 2
    return [
        stem(70, 0, 70, ASCENDER),
        arc(70 + r, X_HEIGHT - r - 10, r, 0, 180),
        stem(width - 70, 0, width - 70, X_HEIGHT - r - 10),
    ]


def lc_b(width: float = 470) -> list:
    return [stem(70, 0, 70, ASCENDER), *ring(70 + LC_R, X_HEIGHT / 2, LC_R)]


def lc_d(width: float = LC_BOWL_RIGHT_W) -> list:
    cx = width - 70 - LC_R
    return [stem(width - 70, 0, width - 70, ASCENDER), *ring(cx, X_HEIGHT / 2, LC_R)]


def lc_p(width: float = 470) -> list:
    return [stem(70, DESCENDER, 70, X_HEIGHT), *ring(70 + LC_R, X_HEIGHT / 2, LC_R)]


def lc_q(width: float = LC_BOWL_RIGHT_W) -> list:
    cx = width - 70 - LC_R
    return [stem(width - 70, DESCENDER, width - 70, X_HEIGHT), *ring(cx, X_HEIGHT / 2, LC_R)]


def lc_g(width: float = LC_BOWL_RIGHT_W) -> list:
    """
    g, with a tail that actually hooks.

    A q has a straight descender; a g turns. The previous tail swept too little
    and read as a q, which made "Ezugwu" render as "Ezuqwu" — a name misread is
    the one failure this face cannot have. The hook now sweeps well past the
    horizontal and rises slightly at its end, the way a drawn stroke finishes.
    """
    cx = width - 70 - LC_R
    right = cx + LC_R
    tail_r = 150
    tail_top = DESCENDER + tail_r
    return [
        *ring(cx, X_HEIGHT / 2, LC_R),
        stem(right, X_HEIGHT / 2, right, tail_top),
        # Start at 0 degrees — the point on the tail circle where the stem
        # ends — and sweep clockwise past the bottom and up to the left. Any
        # other start angle detaches the hook from the stem, which is what made
        # this read as a q.
        arc(right - tail_r, tail_top, tail_r, 0, -150),
    ]


def lc_a() -> list:
    # Single-storey a: a full bowl with a straight stem down its right side,
    # running the whole x-height. Drawing the bowl as a ring BEHIND a half-height
    # stem left a visible seam where the two met; the stem now spans the full
    # height so bowl and stem share one edge.
    cx = 0.0
    return [
        *ring(cx, X_HEIGHT / 2, LC_R),
        stem(cx + LC_R, X_HEIGHT, cx + LC_R, 0),
    ]


def lc_i(width: float = 200) -> list:
    return [stem(width / 2, 0, width / 2, X_HEIGHT), dot(width / 2, X_HEIGHT + 130, S * 0.56)]


def lc_dotless_i(width: float = 200) -> list:
    return [stem(width / 2, 0, width / 2, X_HEIGHT)]


def lc_j(width: float = 300) -> list:
    # The hook radius must leave the stroke inside the sidebearing: the arc
    # centre sits at x - r, so r is bounded by how much room is left of the stem.
    x = width * 0.60
    r = 70
    return [
        stem(x, X_HEIGHT, x, DESCENDER + r),
        arc(x - r, DESCENDER + r, r, 180, 350),
        dot(x, X_HEIGHT + 130, S * 0.56),
    ]


def lc_l(width: float = 200) -> list:
    return [stem(width / 2, 0, width / 2, ASCENDER)]


def lc_t(width: float = 340) -> list:
    x = width * 0.40
    r = 85
    return [
        stem(x, X_HEIGHT + 165, x, r),
        arc(x + r, r, r, 180, 305),
        stem(x - 95, X_HEIGHT - H, x + 120, X_HEIGHT - H),
    ]


def lc_f(width: float = 360) -> list:
    # A larger hook, swept further, so the f does not read as a t.
    x = width * 0.62
    r = 130
    return [
        stem(x, 0, x, ASCENDER - r),
        # The f leans RIGHT at the top, so the centre of the hook sits to the
        # right of the stem: the arc begins at 180 degrees (the stem top) and
        # sweeps clockwise up and over. Centring it on the left, as it was,
        # curled the hook backwards and left the letter reading as a t.
        arc(x + r, ASCENDER - r, r, 180, 90),
        stem(x - 120, X_HEIGHT - H, x + 120, X_HEIGHT - H),
    ]


def lc_r(width: float = 340) -> list:
    r = 150
    return [
        stem(70, 0, 70, X_HEIGHT),
        arc(70 + r, X_HEIGHT - r - 10, r, 20, 180),
    ]


def lc_s(width: float = 380) -> list:
    return _s_form(X_HEIGHT, width)


def lc_v(width: float = 440) -> list:
    return [stem(60, X_HEIGHT, width / 2, 0), stem(width - 60, X_HEIGHT, width / 2, 0)]


def lc_w(width: float = 640) -> list:
    return [
        stem(60, X_HEIGHT, width * 0.28, 0),
        stem(width * 0.28, 0, width / 2, X_HEIGHT * 0.60),
        stem(width - 60, X_HEIGHT, width * 0.72, 0),
        stem(width * 0.72, 0, width / 2, X_HEIGHT * 0.60),
    ]


def lc_x(width: float = 440) -> list:
    return [stem(60, 0, width - 60, X_HEIGHT), stem(width - 60, 0, 60, X_HEIGHT)]


def lc_y(width: float = 440) -> list:
    # The two arms meet at a junction ABOVE the baseline, and a single tail
    # continues from that junction down through the descender. Previously the
    # right arm ran the whole way alone, which read as a broken v.
    jx, jy = width / 2, X_HEIGHT * 0.34
    return [
        stem(60, X_HEIGHT, jx, jy),
        stem(width - 60, X_HEIGHT, jx, jy),
        stem(jx, jy, width * 0.24, DESCENDER),
    ]


def lc_z(width: float = 420) -> list:
    return [
        stem(60, X_HEIGHT - H, width - 60, X_HEIGHT - H),
        stem(width - 60, X_HEIGHT - H, 60, H),
        stem(60, H, width - 60, H),
    ]


def lc_k(width: float = 450) -> list:
    return [
        stem(70, 0, 70, ASCENDER),
        stem(70, X_HEIGHT * 0.42, width - 70, X_HEIGHT),
        stem(70 + 50, X_HEIGHT * 0.55, width - 60, 0),
    ]


# ---------------------------------------------------------------------------
# Figures.
# ---------------------------------------------------------------------------

FIG_W = 480


def fig_zero() -> list:
    return ring(FIG_W / 2, CAP / 2, 200)


def fig_one() -> list:
    x = FIG_W * 0.52
    return [stem(x, 0, x, CAP), stem(x - 140, CAP - 110, x, CAP)]


def fig_two() -> list:
    r = CAP * 0.27
    return [
        arc(FIG_W / 2, CAP - r, r, -30, 180),
        stem(FIG_W / 2 + r, CAP - r - 30, 90, H),
        stem(90, H, FIG_W - 80, H),
    ]


def fig_three() -> list:
    # Same tangency rule as the S: the two bowls only meet when CAP = 4r.
    r = CAP / 4
    cx = FIG_W / 2
    return [arc(cx, CAP - r, r, 160, -95), arc(cx, r, r, 90, -160)]


def fig_four() -> list:
    x = FIG_W * 0.66
    return [stem(x, 0, x, CAP), stem(x, CAP, 70, CAP * 0.27), stem(70, CAP * 0.27, FIG_W - 60, CAP * 0.27)]


def fig_five() -> list:
    r = CAP * 0.27
    return [
        stem(100, CAP - H, FIG_W - 80, CAP - H),
        stem(100, CAP, 100, CAP * 0.52),
        arc(FIG_W / 2, r, r, -170, 100),
    ]


def fig_six() -> list:
    r = CAP * 0.27
    return [*ring(FIG_W / 2, r, r), arc(FIG_W / 2 + 20, CAP - r - 30, r + 30, 95, 165)]


def fig_seven() -> list:
    return [stem(80, CAP - H, FIG_W - 80, CAP - H), stem(FIG_W - 80, CAP - H, FIG_W * 0.34, 0)]


def fig_eight() -> list:
    r1, r2 = CAP * 0.22, CAP * 0.27
    return [*ring(FIG_W / 2, CAP - r1, r1), *ring(FIG_W / 2, r2, r2)]


def fig_nine() -> list:
    r = CAP * 0.27
    return [*ring(FIG_W / 2, CAP - r, r), arc(FIG_W / 2, r + 40, r + 40, 270, 355)]


# ---------------------------------------------------------------------------
# Marks. Drawn once, composed onto every letter that needs them, so the dot
# below sits at exactly the same depth under ị, ọ and ụ — which is the thing
# most builds get wrong.
# ---------------------------------------------------------------------------

DOT_BELOW_Y = -140
DOT_R = S * 0.54


def mark_dot_below() -> list:
    return [dot(0, DOT_BELOW_Y, DOT_R)]


def mark_dot_above(y: float) -> list:
    return [dot(0, y, DOT_R)]


def mark_acute(y: float) -> list:
    return [stem(-60, y, 60, y + 110, MARK_STROKE)]


def mark_grave(y: float) -> list:
    return [stem(-60, y + 110, 60, y, MARK_STROKE)]


# ---------------------------------------------------------------------------
# Punctuation.
# ---------------------------------------------------------------------------

def period(width: float = 240) -> list:
    return [dot(width / 2, DOT_R, DOT_R)]


def comma(width: float = 240) -> list:
    cx = width / 2
    return [dot(cx, DOT_R, DOT_R), stem(cx, DOT_R, cx - 40, -140, MARK_STROKE)]


def colon(width: float = 240) -> list:
    return [dot(width / 2, DOT_R, DOT_R), dot(width / 2, X_HEIGHT - DOT_R, DOT_R)]


def semicolon(width: float = 240) -> list:
    cx = width / 2
    return [dot(cx, X_HEIGHT - DOT_R, DOT_R), dot(cx, DOT_R, DOT_R), stem(cx, DOT_R, cx - 40, -140, MARK_STROKE)]


def exclam(width: float = 240) -> list:
    cx = width / 2
    return [stem(cx, 190, cx, CAP), dot(cx, DOT_R + 10, DOT_R)]


def question(width: float = 420) -> list:
    cx = width / 2
    r = CAP * 0.22
    return [
        arc(cx, CAP - r, r, -30, 210),
        stem(cx + r * 0.2, CAP - r * 1.9, cx, 230),
        dot(cx, DOT_R + 10, DOT_R),
    ]


def hyphen(width: float = 300) -> list:
    return [stem(70, X_HEIGHT * 0.48, width - 70, X_HEIGHT * 0.48)]


def endash(width: float = 500) -> list:
    return [stem(50, X_HEIGHT * 0.48, width - 50, X_HEIGHT * 0.48)]


def emdash(width: float = 800) -> list:
    return [stem(30, X_HEIGHT * 0.48, width - 30, X_HEIGHT * 0.48)]


def apostrophe(width: float = 200) -> list:
    cx = width / 2
    return [stem(cx, CAP, cx, CAP - 170, MARK_STROKE)]


def quotedbl(width: float = 320) -> list:
    return [
        stem(width * 0.32, CAP, width * 0.32, CAP - 170, MARK_STROKE),
        stem(width * 0.68, CAP, width * 0.68, CAP - 170, MARK_STROKE),
    ]


def parenleft(width: float = 280) -> list:
    return [arc(763, CAP * 0.42, 680, 145, 215, MARK_STROKE)]


def parenright(width: float = 280) -> list:
    return [arc(width - 763, CAP * 0.42, 680, -35, 35, MARK_STROKE)]


def slash(width: float = 380) -> list:
    return [stem(50, -80, width - 50, CAP + 40)]


def middot(width: float = 260) -> list:
    return [dot(width / 2, X_HEIGHT * 0.48, DOT_R)]


def ampersand(width: float = 620) -> list:
    r = CAP * 0.19
    return [
        *ring(width * 0.40, CAP - r, r),
        arc(width * 0.42, CAP * 0.27, CAP * 0.27, -40, 200),
        stem(width * 0.30, CAP * 0.40, width - 70, 0),
    ]
