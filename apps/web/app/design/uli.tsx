/**
 * Uli ornaments.
 *
 * Uli is the linear art Igbo women drew on skin and on compound walls:
 * confident single-weight strokes, spare geometry, generous negative space,
 * organic terminals. These are drawn in that logic rather than borrowed from an
 * icon library, and they carry the cultural signature more than any colour
 * choice does.
 *
 * All strokes inherit `currentColor` so a token decides the colour, never the
 * component.
 */

export function UliDivider({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 12"
      role="presentation"
      aria-hidden="true"
      fill="none"
      style={{ width: '100%', height: '12px', color: 'var(--uli-ornament)' }}
    >
      {/* A long stroke that swells and thins, the way a drawn line does. */}
      <path
        d="M0 6 H88"
        stroke="currentColor"
        strokeWidth="var(--borderWidth-uli)"
        strokeLinecap="round"
      />
      <circle cx="104" cy="6" r="2.5" fill="currentColor" />
      <path
        d="M112 6 q8 -5 16 0 q8 5 16 0"
        stroke="currentColor"
        strokeWidth="var(--borderWidth-uli)"
        strokeLinecap="round"
      />
      <circle cx="152" cy="6" r="2.5" fill="currentColor" />
      <path
        d="M168 6 H240"
        stroke="currentColor"
        strokeWidth="var(--borderWidth-uli)"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A generation mark — the node that sits on the unbroken line. Concentric
 * rings, the commonest uli figure, with the count reading as depth.
 */
export function GenerationMark({ size = 28, filled = false }: { size?: number; filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      role="presentation"
      aria-hidden="true"
      fill="none"
    >
      <circle
        cx="14"
        cy="14"
        r="12"
        stroke="currentColor"
        strokeWidth="var(--borderWidth-uli)"
        opacity="0.45"
      />
      <circle cx="14" cy="14" r="7" stroke="currentColor" strokeWidth="var(--borderWidth-uli)" />
      <circle cx="14" cy="14" r={filled ? 3.5 : 0} fill="currentColor" />
    </svg>
  );
}

/**
 * The signature: one unbroken stroke, drawn once, with a node for each
 * generation. It is the lineage itself as a graphic device — the same line runs
 * from the founder to a child born today, and it never breaks.
 */
export function UnbrokenLine({
  generations,
  activeIndex,
}: {
  generations: string[];
  activeIndex?: number;
}) {
  const gap = 76;
  const height = gap * (generations.length - 1) + 40;

  return (
    <div style={{ display: 'flex', gap: 'var(--space-5)' }}>
      <svg
        width="40"
        height={height}
        viewBox={`0 0 40 ${height}`}
        role="presentation"
        aria-hidden="true"
        fill="none"
        style={{ flex: 'none', overflow: 'visible' }}
      >
        {/* The single stroke. Slightly serpentine, because a drawn line is
            never a ruler line. */}
        <path
          d={generations
            .map((_, i) => {
              const y = 20 + i * gap;
              const x = 20 + (i % 2 === 0 ? -3 : 3);
              return i === 0 ? `M${x} ${y}` : `S ${x + 6} ${y - gap / 2}, ${x} ${y}`;
            })
            .join(' ')}
          stroke="var(--lineage-line)"
          strokeWidth="var(--borderWidth-uli)"
          strokeLinecap="round"
        />
        {generations.map((_, i) => (
          <g
            key={i}
            transform={`translate(${20 + (i % 2 === 0 ? -3 : 3) - 14}, ${20 + i * gap - 14})`}
            style={{
              color: i === activeIndex ? 'var(--lineage-line-active)' : 'var(--generation-mark)',
            }}
          >
            <GenerationMark filled={i === activeIndex} />
          </g>
        ))}
      </svg>

      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'grid',
          gridTemplateRows: `repeat(${generations.length}, ${gap}px)`,
          alignItems: 'start',
        }}
      >
        {generations.map((name, i) => (
          <li key={name} style={{ paddingTop: 'var(--space-1)' }}>
            <span
              style={{
                display: 'block',
                fontSize: 'var(--fontSize-caption)',
                letterSpacing: 'var(--letterSpacing-label)',
                textTransform: 'uppercase',
                color: 'var(--ink-muted)',
              }}
            >
              Generation {i + 1}
            </span>
            <span
              style={{
                fontFamily: 'var(--fontFamily-display)',
                fontSize: 'var(--fontSize-title-sm)',
                lineHeight: 'var(--lineHeight-name)',
                color: i === activeIndex ? 'var(--ink-accent)' : 'var(--ink-primary)',
              }}
            >
              {name}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
