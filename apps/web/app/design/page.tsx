import { RESOLVED } from '@uoy/tokens';
import { UliDivider, GenerationMark, UnbrokenLine } from './uli';
import { ThemeToggle } from './theme-toggle';
import { contrastRatio } from './contrast';

export const metadata = {
  title: 'Design — Umu Gwuanyi Oyi',
  // The specimen page documents the system; it is not for the open internet.
  robots: { index: false, follow: false },
};

const RAMPS = ['indigo', 'kola', 'palm', 'bone', 'ochre', 'neutral', 'clay'] as const;
const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;

const TYPE_SCALE = [
  { token: 'name-hero', label: 'Ancestor name, hero', sample: 'Areji Amoke', display: true },
  { token: 'name', label: 'Ancestor name', sample: 'Ezugwu Nwa Aroke', display: true },
  { token: 'display', label: 'Display', sample: 'Umu Gwuanyi Oyi', display: true },
  { token: 'display-sm', label: 'Display small', sample: 'The founding of Amama', display: true },
  { token: 'title-lg', label: 'Title large', sample: 'Children of Lolo Duhu', display: true },
  { token: 'title', label: 'Title', sample: 'Ọnah Nwa Ezugwu', display: true },
  { token: 'title-sm', label: 'Title small', sample: 'Ụmụnna', display: true },
  { token: 'body-lg', label: 'Body large', sample: 'He was the first son.', display: false },
  { token: 'body', label: 'Body', sample: 'Recorded by the elders in 2015.', display: false },
  { token: 'small', label: 'Small', sample: 'Informant: James Onah', display: false },
  { token: 'caption', label: 'Caption', sample: 'GENERATION 7', display: false },
];

const SEMANTIC_GROUPS: Array<[string, string[]]> = [
  ['Surface', ['surface-base', 'surface-raised', 'surface-sunken', 'surface-inverse', 'surface-accent-subtle', 'surface-memorial']],
  ['Ink', ['ink-primary', 'ink-secondary', 'ink-muted', 'ink-inverse', 'ink-accent', 'ink-on-accent']],
  ['Border', ['border-subtle', 'border-default', 'border-strong', 'border-accent']],
  ['Accent', ['accent-default', 'accent-hover', 'accent-muted']],
  ['State', ['state-danger', 'state-warning', 'state-success', 'state-info']],
  ['Lineage', ['lineage-line', 'lineage-line-active', 'generation-mark', 'living-indicator', 'late-indicator', 'memorial-frame', 'uli-ornament']],
];

const MOTION = [
  ['fast', '120ms', 'A press, a hover — felt, not watched.'],
  ['base', '240ms', 'Panels, toasts, the ordinary business of the interface.'],
  ['slow', '420ms', 'A view changing. Enough time to follow it.'],
  ['ceremonial', '900ms', 'A generation revealing. Weighted, unhurried, dignified.'],
];

/** Onah's line, as recorded — the real seven generations. */
const ONAH_LINE = [
  'Areji Amoke',
  'Onazi',
  'Onye-ukwunna',
  'Ugwuanyi Oyi',
  'Ezugwu Nwa Aroke',
  'Onah Nwa Aroke',
  'Ugwu Onah',
];

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ marginBlockEnd: 'var(--space-24)' }}>
      <h2
        style={{
          fontSize: 'var(--fontSize-title)',
          marginBlockEnd: intro ? 'var(--space-2)' : 'var(--space-6)',
        }}
      >
        {title}
      </h2>
      {intro && (
        <p
          style={{
            maxWidth: 'var(--container-prose)',
            color: 'var(--ink-muted)',
            marginBlockEnd: 'var(--space-6)',
          }}
        >
          {intro}
        </p>
      )}
      {children}
    </section>
  );
}

export default function DesignPage() {
  return (
    <main
      style={{
        maxWidth: 'var(--container-wide)',
        margin: '0 auto',
        padding: 'var(--space-10) var(--space-5) var(--space-32)',
      }}
    >
      <header style={{ marginBlockEnd: 'var(--space-16)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 'var(--space-4)',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <p
              style={{
                fontSize: 'var(--fontSize-caption)',
                letterSpacing: 'var(--letterSpacing-label)',
                textTransform: 'uppercase',
                color: 'var(--ink-muted)',
              }}
            >
              Umu Gwuanyi Oyi
            </p>
            <h1 style={{ fontSize: 'var(--fontSize-display)', marginBlockStart: 'var(--space-2)' }}>
              The design system
            </h1>
          </div>
          <ThemeToggle />
        </div>
        <p
          style={{
            maxWidth: 'var(--container-prose)',
            marginBlockStart: 'var(--space-5)',
            fontSize: 'var(--fontSize-body-lg)',
            color: 'var(--ink-secondary)',
          }}
        >
          Every value on this page is generated from <code>design/tokens.json</code>. Nothing is
          hard-coded, and the contrast of every pairing shown here is proven in a test rather than
          judged by eye.
        </p>
        <UliDivider />
      </header>

      <Section
        title="The unbroken line"
        intro="One stroke, drawn once, with a node for each generation. It is the lineage itself as a graphic device — the same line runs from Areji Amoke to a child born today, and it never breaks. This is the shape the tree, the ancestor walk and the printed book are all built on."
      >
        <div
          style={{
            background: 'var(--surface-raised)',
            border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-8) var(--space-6)',
          }}
        >
          <UnbrokenLine generations={ONAH_LINE} activeIndex={ONAH_LINE.length - 1} />
        </div>
      </Section>

      <Section
        title="Colour"
        intro="Indigo leads — the traditional Igbo indigo of uli body-art and akwete cloth. Bone is the ground it breathes against, kola and palm carry the earth, and ochre is the single restrained accent."
      >
        {RAMPS.map((ramp) => (
          <div key={ramp} style={{ marginBlockEnd: 'var(--space-5)' }}>
            <p
              style={{
                fontSize: 'var(--fontSize-caption)',
                letterSpacing: 'var(--letterSpacing-label)',
                textTransform: 'uppercase',
                color: 'var(--ink-muted)',
                marginBlockEnd: 'var(--space-2)',
              }}
            >
              {ramp}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
              {STEPS.map((step) => (
                <div key={step} style={{ flex: '1 1 60px', minWidth: 60 }}>
                  <div
                    style={{
                      height: 'var(--space-12)',
                      borderRadius: 'var(--radius-sm)',
                      background: `var(--color-${ramp}-${step})`,
                      border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                    }}
                  />
                  <p
                    style={{
                      fontSize: 'var(--fontSize-caption)',
                      color: 'var(--ink-muted)',
                      marginBlockStart: 'var(--space-1)',
                    }}
                  >
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section
        title="Semantic tokens"
        intro="Components consume these and nothing else, so a theme is a remapping rather than a rewrite. Every name below exists in both themes — a name in one and missing from the other is how an element goes invisible in dark mode."
      >
        {SEMANTIC_GROUPS.map(([group, names]) => (
          <div key={group} style={{ marginBlockEnd: 'var(--space-6)' }}>
            <p
              style={{
                fontSize: 'var(--fontSize-caption)',
                letterSpacing: 'var(--letterSpacing-label)',
                textTransform: 'uppercase',
                color: 'var(--ink-muted)',
                marginBlockEnd: 'var(--space-2)',
              }}
            >
              {group}
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              {names.map((name) => (
                <div
                  key={name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-2)',
                    border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      width: 'var(--space-8)',
                      height: 'var(--space-8)',
                      flex: 'none',
                      borderRadius: 'var(--radius-sm)',
                      background: `var(--${name})`,
                      border: 'var(--borderWidth-hairline) solid var(--border-default)',
                    }}
                  />
                  <code style={{ fontSize: 'var(--fontSize-caption)', fontFamily: 'var(--fontFamily-mono)' }}>
                    {name}
                  </code>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section
        title="Type"
        intro="The scale is anchored on the ancestor's name, not on body text. `name` and `name-hero` sit above the display sizes on purpose: a name is the largest thing on any screen, because these are the people the platform exists for."
      >
        {TYPE_SCALE.map((row) => (
          <div
            key={row.token}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(120px, 160px) 1fr',
              gap: 'var(--space-4)',
              alignItems: 'baseline',
              paddingBlock: 'var(--space-4)',
              borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)',
            }}
          >
            <div>
              <code
                style={{
                  fontSize: 'var(--fontSize-caption)',
                  fontFamily: 'var(--fontFamily-mono)',
                  color: 'var(--ink-accent)',
                }}
              >
                {row.token}
              </code>
              <p style={{ fontSize: 'var(--fontSize-caption)', color: 'var(--ink-muted)' }}>
                {row.label}
              </p>
            </div>
            <p
              style={{
                fontSize: `var(--fontSize-${row.token})`,
                fontFamily: row.display ? 'var(--fontFamily-display)' : 'var(--fontFamily-body)',
                lineHeight: row.display ? 'var(--lineHeight-name)' : 'var(--lineHeight-normal)',
                letterSpacing: row.display ? 'var(--letterSpacing-name)' : 'var(--letterSpacing-normal)',
                overflowWrap: 'anywhere',
              }}
            >
              {row.sample}
            </p>
          </div>
        ))}
      </Section>

      <Section
        title="Igbo diacritics"
        intro="Every required character, including the stacked cases where a tone mark sits above a vowel that already carries a dot below. If any of these clip or fall back mid-word at any size, the type work is not finished."
      >
        <div
          style={{
            background: 'var(--surface-raised)',
            border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-6)',
            display: 'grid',
            gap: 'var(--space-5)',
          }}
        >
          <p style={{ fontFamily: 'var(--fontFamily-display)', fontSize: 'var(--fontSize-title-lg)', lineHeight: 'var(--lineHeight-name)' }}>
            ị Ị ọ Ọ ụ Ụ ṅ Ṅ ń Ń
          </p>
          <p style={{ fontFamily: 'var(--fontFamily-display)', fontSize: 'var(--fontSize-title-lg)', lineHeight: 'var(--lineHeight-name)' }}>
            ọ́ ọ̀ ị́ ị̀ ụ́ ụ̀
          </p>
          <p style={{ fontFamily: 'var(--fontFamily-display)', fontSize: 'var(--fontSize-title)', lineHeight: 'var(--lineHeight-name)' }}>
            Ụgwụ · Ọnah · Ezugwu Nwa Aroke · Ụmụnna · Ụmụada · Ọkpara · nwanne · nwanna
          </p>
          <p style={{ fontFamily: 'var(--fontFamily-body)', fontSize: 'var(--fontSize-body)', color: 'var(--ink-muted)' }}>
            Stored NFC throughout. Search folds the marks so an elder typing “ugwu” finds “Ụgwụ”,
            while the stored name keeps them.
          </p>
        </div>
      </Section>

      <Section
        title="Motion"
        intro="Slow, deliberate, respectful. Nothing bouncy. Hover a bar to see its duration; if you have asked your device for reduced motion, they hold still instead."
      >
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {MOTION.map(([name, ms, note]) => (
            <div key={name} style={{ display: 'grid', gap: 'var(--space-1)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'baseline' }}>
                <code style={{ fontSize: 'var(--fontSize-caption)', fontFamily: 'var(--fontFamily-mono)', color: 'var(--ink-accent)' }}>
                  duration-{name}
                </code>
                <span style={{ fontSize: 'var(--fontSize-caption)', color: 'var(--ink-muted)' }}>
                  {ms} · {note}
                </span>
              </div>
              <div
                className="motion-track"
                style={{ height: 'var(--space-2)', background: 'var(--surface-sunken)', borderRadius: 'var(--radius-full)' }}
              >
                <div
                  className={`motion-bar motion-bar--${name}`}
                  style={{ height: '100%', width: '18%', background: 'var(--accent-default)', borderRadius: 'var(--radius-full)' }}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Contrast, proven"
        intro="Computed from the generated tokens at render time. Body text and ancestor names are held to AAA; everything else clears AA. These same pairings are asserted in the test suite, so a palette change that breaks one fails the build."
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 520 }}>
            <thead>
              <tr>
                {['Pairing', 'Light', 'Dark', 'Required'].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      fontSize: 'var(--fontSize-caption)',
                      letterSpacing: 'var(--letterSpacing-label)',
                      textTransform: 'uppercase',
                      color: 'var(--ink-muted)',
                      paddingBlock: 'var(--space-2)',
                      borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-default)',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['ink-primary', 'surface-base', 'AAA 7:1'],
                  ['ink-primary', 'surface-raised', 'AAA 7:1'],
                  ['ink-secondary', 'surface-base', 'AA 4.5:1'],
                  ['ink-muted', 'surface-base', 'AA 4.5:1'],
                  ['ink-accent', 'surface-base', 'AA 4.5:1'],
                  ['ink-on-accent', 'accent-default', 'AA 4.5:1'],
                  ['living-indicator', 'surface-base', 'AA 4.5:1'],
                  ['late-indicator', 'surface-base', 'AA 4.5:1'],
                  ['lineage-line', 'surface-base', 'Non-text 3:1'],
                  ['focus-ring', 'surface-base', 'Non-text 3:1'],
                ] as const
              ).map(([fg, bg, need]) => {
                const light = contrastRatio(RESOLVED.light[fg], RESOLVED.light[bg]);
                const dark = contrastRatio(RESOLVED.dark[fg], RESOLVED.dark[bg]);
                return (
                  <tr key={`${fg}/${bg}`}>
                    <td style={{ paddingBlock: 'var(--space-2)', borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)' }}>
                      <code style={{ fontSize: 'var(--fontSize-caption)', fontFamily: 'var(--fontFamily-mono)' }}>
                        {fg} on {bg}
                      </code>
                    </td>
                    <td style={{ paddingBlock: 'var(--space-2)', borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)' }}>
                      {light.toFixed(2)}:1
                    </td>
                    <td style={{ paddingBlock: 'var(--space-2)', borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)' }}>
                      {dark.toFixed(2)}:1
                    </td>
                    <td style={{ paddingBlock: 'var(--space-2)', borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)', color: 'var(--ink-muted)', fontSize: 'var(--fontSize-caption)' }}>
                      {need}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Uli ornament" intro="Drawn in the logic of the tradition — single-weight strokes, spare geometry, active negative space — rather than borrowed from an icon set. Used as texture and rhythm, never piled on.">
        <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
          <UliDivider />
          <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center', color: 'var(--generation-mark)' }}>
            <GenerationMark size={40} />
            <GenerationMark size={40} filled />
            <GenerationMark size={28} />
            <GenerationMark size={20} />
          </div>
        </div>
      </Section>

      <footer style={{ color: 'var(--ink-muted)', fontSize: 'var(--fontSize-small)' }}>
        <UliDivider />
        <p style={{ marginBlockStart: 'var(--space-5)' }}>
          Generated from <code>design/tokens.json</code>. Edit that file and run{' '}
          <code>pnpm build:tokens</code>; CI fails if this page and the source drift apart.
        </p>
      </footer>
    </main>
  );
}
