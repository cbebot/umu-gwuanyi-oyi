"""
Drawing primitives for Oyi Display.

Uli is drawn with a single stylus: one weight of line, held confidently, with
spare geometry and generous space inside the forms. A face built in that logic
is therefore MONOLINEAR and GEOMETRIC — every stroke the same width, every bowl
a true arc, every stem a true vertical.

So the letters here are not drawn as freehand outlines. They are assembled from
three primitives, the way the tradition assembles a figure from strokes:

    stem      a straight line of the one weight, at any angle
    arc       a segment of a ring, of the one weight
    dot       a filled circle

The result is that the weight cannot drift between glyphs, which is the failure
that makes an amateur typeface look amateur.

Coordinates are in font units, 1000 to the em.
"""

from __future__ import annotations
import math
from typing import Iterable

# Circle approximated by cubic béziers.
KAPPA = 0.5522847498307936

# ---------------------------------------------------------------------------
# Vertical metrics. Chosen for names set large: a tall cap, a generous x-height
# so lowercase holds its own beside it, and deep enough room below the baseline
# that a dot-below never collides with the next line.
# ---------------------------------------------------------------------------
UPM = 1000
CAP = 700
X_HEIGHT = 500
ASCENDER = 750
DESCENDER = -210
OVERSHOOT = 9  # round forms exceed flat ones, or they read as smaller

# The one weight.
STROKE = 74
# Marks are drawn slightly lighter than letters so a stack of them does not
# out-shout the letter it belongs to.
MARK_STROKE = 66

Contour = list[tuple[str, tuple[float, ...]]]


def _pt(x: float, y: float) -> tuple[float, float]:
    return (round(x, 1), round(y, 1))


def _signed_area(contour: Contour) -> float:
    """Shoelace over the on-curve points. Sign gives the winding direction."""
    pts: list[tuple[float, float]] = []
    for op, args in contour:
        if op == "closePath":
            continue
        pts.append(args[-1] if op == "curveTo" else args)
    total = 0.0
    for i, (x0, y0) in enumerate(pts):
        x1, y1 = pts[(i + 1) % len(pts)]
        total += x0 * y1 - x1 * y0
    return total / 2


def _reverse(contour: Contour) -> Contour:
    """Reverse a contour, keeping curve handles in the right order."""
    pts: list[tuple[str, tuple]] = [c for c in contour if c[0] != "closePath"]
    on = [(c[1][-1] if c[0] == "curveTo" else c[1]) for c in pts]
    out: Contour = [("moveTo", on[-1])]
    for i in range(len(pts) - 1, -1, -1):
        op, args = pts[i]
        prev = on[i - 1] if i > 0 else on[-1]
        if op == "curveTo":
            c0, c1, _p = args
            out.append(("curveTo", (c1, c0, prev)))
        else:
            out.append(("lineTo", prev))
    out.append(("closePath", ()))
    return out


def wind(contour: Contour, positive: bool = True) -> Contour:
    """
    Force a contour's winding direction.

    Overlapping contours fill by the non-zero rule, so two strokes wound the
    opposite way cancel where they cross and punch a hole through the letter.
    Every filled stroke must therefore wind the same way, regardless of the
    direction it happened to be drawn in — a stem drawn right-to-left is the
    same mark as one drawn left-to-right.
    """
    if not contour:
        return contour
    area = _signed_area(contour)
    if (area < 0) if positive else (area > 0):
        return _reverse(contour)
    return contour


def polygon(points: Iterable[tuple[float, float]]) -> Contour:
    """A closed straight-sided contour, wound consistently."""
    pts = list(points)
    out: Contour = [("moveTo", _pt(*pts[0]))]
    for p in pts[1:]:
        out.append(("lineTo", _pt(*p)))
    out.append(("closePath", ()))
    return wind(out)


def stem(x1: float, y1: float, x2: float, y2: float, w: float = STROKE) -> Contour:
    """A straight stroke of width `w` from one point to another, square-ended."""
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy)
    if length == 0:
        return []
    # Normal to the line, scaled to half the stroke width.
    nx, ny = -dy / length * w / 2, dx / length * w / 2
    return polygon(
        [
            (x1 + nx, y1 + ny),
            (x2 + nx, y2 + ny),
            (x2 - nx, y2 - ny),
            (x1 - nx, y1 - ny),
        ]
    )


def _arc_points(cx: float, cy: float, r: float, a0: float, a1: float) -> list:
    """Cubic segments along a circular arc, ≤90° each for accuracy."""
    segments = max(1, math.ceil(abs(a1 - a0) / (math.pi / 2)))
    step = (a1 - a0) / segments
    k = KAPPA * math.tan(step / 4) * 4 / 3  # handle length for this sweep
    out = []
    for i in range(segments):
        t0 = a0 + step * i
        t1 = t0 + step
        p0 = (cx + r * math.cos(t0), cy + r * math.sin(t0))
        p1 = (cx + r * math.cos(t1), cy + r * math.sin(t1))
        c0 = (p0[0] - k * r * math.sin(t0), p0[1] + k * r * math.cos(t0))
        c1 = (p1[0] + k * r * math.sin(t1), p1[1] - k * r * math.cos(t1))
        out.append((p0, c0, c1, p1))
    return out


def arc(
    cx: float,
    cy: float,
    r: float,
    a0_deg: float,
    a1_deg: float,
    w: float = STROKE,
) -> Contour:
    """
    A segment of a ring: the outer edge swept one way, the inner edge back.

    This is how a bowl, a shoulder or a full O is made — always a true circle,
    never a hand-drawn approximation, because the tradition's confidence comes
    from the regularity of the stroke.
    """
    a0, a1 = math.radians(a0_deg), math.radians(a1_deg)
    ro, ri = r + w / 2, r - w / 2

    outer = _arc_points(cx, cy, ro, a0, a1)
    inner = _arc_points(cx, cy, ri, a1, a0)

    out: Contour = [("moveTo", _pt(*outer[0][0]))]
    for _p0, c0, c1, p1 in outer:
        out.append(("curveTo", (_pt(*c0), _pt(*c1), _pt(*p1))))
    out.append(("lineTo", _pt(*inner[0][0])))
    for _p0, c0, c1, p1 in inner:
        out.append(("curveTo", (_pt(*c0), _pt(*c1), _pt(*p1))))
    out.append(("closePath", ()))
    # Same rule as every other filled stroke: one winding direction, so an arc
    # crossing a stem adds to it rather than cutting a hole through it.
    return wind(out)


def ring(cx: float, cy: float, r: float, w: float = STROKE) -> list[Contour]:
    """A closed O: an outer circle and an inner circle wound the other way."""
    ro, ri = r + w / 2, r - w / 2

    def circle(radius: float) -> Contour:
        segs = _arc_points(cx, cy, radius, 0, 2 * math.pi)
        c: Contour = [("moveTo", _pt(*segs[0][0]))]
        for _p0, h0, h1, p1 in segs:
            c.append(("curveTo", (_pt(*h0), _pt(*h1), _pt(*p1))))
        c.append(("closePath", ()))
        return c

    # The one place opposite winding is wanted: the inner circle must subtract
    # from the outer, because that hole is the counter of the O.
    return [wind(circle(ro), positive=True), wind(circle(ri), positive=False)]


def dot(cx: float, cy: float, r: float) -> Contour:
    """A filled circle — the commonest figure in uli, and the Igbo dot below."""
    segs = _arc_points(cx, cy, r, 0, 2 * math.pi)
    out: Contour = [("moveTo", _pt(*segs[0][0]))]
    for _p0, c0, c1, p1 in segs:
        out.append(("curveTo", (_pt(*c0), _pt(*c1), _pt(*p1))))
    out.append(("closePath", ()))
    return wind(out)


def draw(pen, contours: Iterable[Contour]) -> None:
    """Play a list of contours into a fontTools pen."""
    for contour in contours:
        if not contour:
            continue
        for op, args in contour:
            if op == "moveTo":
                pen.moveTo(args)
            elif op == "lineTo":
                pen.lineTo(args)
            elif op == "curveTo":
                pen.curveTo(*args)
            elif op == "closePath":
                pen.closePath()
