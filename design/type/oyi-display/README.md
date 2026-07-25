# Oyi Display

A typeface drawn for the Umu Gwuanyi Oyi kindred. It exists for one reason: to
set the names of their ancestors, with the Igbo diacritics correct.

## Building

```bash
python design/type/oyi-display/build.py
```

Requires `fonttools` and `brotli`. Writes the face to
`packages/tokens/src/fonts/` and copies the WOFF2 to `apps/web/public/fonts/`
for serving. `pnpm build:tokens` then fingerprints it into the `@font-face`
rule, so a redraw is never masked by a browser cache.

## How it is drawn

Uli is made with a single stylus: one weight of line, spare geometry, generous
space inside the forms. So this face is **monolinear and geometric**, and the
letters are not drawn as freehand outlines — they are assembled from three
primitives in `geometry.py`:

| primitive | what it is |
|---|---|
| `stem` | a straight stroke of the one weight, at any angle |
| `arc`  | a segment of a ring, of the one weight |
| `dot`  | a filled circle |

The weight therefore cannot drift between glyphs, which is the failure that
makes an amateur typeface look amateur.

### Two rules learned the hard way

**Winding direction.** Overlapping contours fill by the non-zero rule, so two
strokes wound opposite ways cancel where they cross and punch a hole through the
letter. Every filled stroke is forced to one direction; the only deliberate
exception is the inner circle of a `ring`, which must subtract because that hole
is the counter of an O.

**Tangency is derived, not chosen.** The two bowls of an S meet only when the
height is exactly four times the bowl radius. Picking a radius by eye leaves the
arcs short of one another, and at display size that gap reads as a broken
letter. The same rule governs the figure 3.

## The Igbo characters

This is the whole reason the face exists. `ị Ọ ụ ṅ` and the stacked forms
`ọ́ ọ̀ ị́ ị̀ ụ́ ụ̀` are **composed**: the letter and the mark are each drawn once,
and every accented glyph places the same mark at a computed position. That is
why the dot below sits at the same depth under ị, ọ and ụ, and why a tone mark
above a vowel that already carries a dot below never collides with it. Fonts
that draw each accented letter by hand are exactly where that consistency
breaks down.

Combining marks (U+0323, U+0301, U+0300, U+0307) are included as zero-width
glyphs so decomposed text still renders, even though everything stored is NFC.

## What is not done

- No italic, no second weight. The face is for names set large.
- No kerning pairs yet. The next pass should kern the combinations that actually
  occur in this lineage — `NWA`, `OYI`, `AROKE`, `Ụ` before a round form.
- No hinting. It is used at display sizes where hinting matters least.

`scripts/lib/font.test.ts` guards the built artefact: format, size budget,
self-hosting, and complete Igbo coverage read from the font's own cmap.

## Second pass — what was wrong the first time

The face shipped once and was not good enough. Four faults, all found by
rendering real names and looking at them rather than trusting the build log:

**Spacing was typed, not derived.** Every width and sidebearing was a number
picked by eye — 60 here, 70 there, 90 elsewhere — so every word had uneven
rhythm. Sidebearings now come from the SHAPE of each edge: a vertical stem
("flat") takes the most room, a curve ("round") optically recedes and takes
less, a diagonal or open counter ("open") takes least. `geometry.space()`
positions each glyph on those bearings and measures its advance from its real
ink. No advance width is typed anywhere, and figures are tabular so a column of
generation numbers lines up.

**`g` read as `q`.** Its tail arc began at −90°, the bottom of its circle, while
the stem ended at 0°, the circle's right — so the hook started at a point the
stem never reached and left a detached stub. "Ezugwu" rendered as "Ezuqwu". A
name misread is the one failure this face cannot have.

**`G` read as `C`.** The crossbar floated in the opening instead of meeting the
arc, turning "Generation" into "Ceneration". The bar now rises from the lower
terminal and turns in.

**`f` read as `t`.** Its hook was centred to the left of the stem, so it curled
backwards. The f leans right, so the centre of curvature belongs to the right.

The rule the three letter faults share: **an arc must begin where the stroke it
continues ends.** Any other start angle detaches the curve, and at display size
a detached curve is not a subtlety — it is a different letter.

Kerning was also added: 44 pairs, chosen from the combinations that actually
occur in this lineage — NWA, OYI, AROKE, and the dotted vowels before round
forms — rather than a generic list. Compiled into GPOS, so it applies in the
printed book as well as on screen.
