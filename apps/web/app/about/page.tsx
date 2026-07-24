import { UliDivider } from '../design/uli';
import { Colophon } from './colophon';

export const metadata = {
  title: 'About — Umu Gwuanyi Oyi',
  description: 'What this platform is for, who supplied the record, and who built it.',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBlockEnd: 'var(--space-16)' }}>
      <h2
        style={{
          fontSize: 'var(--fontSize-title)',
          marginBlockEnd: 'var(--space-4)',
        }}
      >
        {title}
      </h2>
      <div style={{ display: 'grid', gap: 'var(--space-4)', maxWidth: 'var(--container-prose)' }}>
        {children}
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <main
      style={{
        maxWidth: 'var(--container-default)',
        margin: '0 auto',
        padding: 'var(--space-10) var(--space-5) var(--space-32)',
      }}
    >
      <header style={{ marginBlockEnd: 'var(--space-16)' }}>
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
          About
        </h1>
        <UliDivider />
      </header>

      <Section title="What this is">
        <p style={{ fontSize: 'var(--fontSize-body-lg)', color: 'var(--ink-secondary)' }}>
          This is the record of Umu Gwuanyi Oyi — the kindred of Amama village, in Oyi, Enugu
          State. It holds the family line from Areji Amoke, who founded Amama, down to the children
          being born today.
        </p>
        <p>
          It is here so that the family can see itself: so a child can find their own name and walk
          upward to the founder, so any member can work out exactly how they are related to another,
          so newborns and elders can be entered into the line, and so those living far from the
          village are still part of it.
        </p>
        <p
          lang="ig"
          style={{
            fontFamily: 'var(--fontFamily-display)',
            fontSize: 'var(--fontSize-title-sm)',
            lineHeight: 'var(--lineHeight-snug)',
            color: 'var(--ink-primary)',
            paddingInlineStart: 'var(--space-4)',
            borderInlineStart: 'var(--borderWidth-uli) solid var(--uli-ornament)',
          }}
        >
          Ebe a bụ ndekọ Umu Gwuanyi Oyi, ụmụ Amama. Ọ dị ka ụmụ anyị mara ebe ha si, mara ndị ha bụ.
        </p>
        <p style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
          The Igbo on this page is to be read and corrected by the elders before it is settled.
        </p>
      </Section>

      <Section title="The 2015 record">
        <p>
          The family history was written down by hand in 2015, because the kindred were afraid of
          losing it. Everything in this platform begins from that document. It was already
          incomplete when it was written — names not yet received, entries left blank, twins
          recorded without their names.
        </p>
        <p>
          Those gaps have been kept exactly as they are. Nothing has been tidied away, guessed at,
          or quietly filled in. Where the record disagrees with itself, both versions are held and
          noted, for the elders to settle. A gap that is visible can be filled by the family; a gap
          that has been papered over is lost for good.
        </p>
      </Section>

      <Section title="Those who gave the record">
        <p>
          The knowledge in this platform is not the developer&rsquo;s. It belongs to the elders and
          family heads who carried it in memory and gave it to be written down. Their names belong
          beside their knowledge.
        </p>
        <p
          style={{
            padding: 'var(--space-4)',
            border: 'var(--borderWidth-hairline) dashed var(--border-default)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--ink-muted)',
          }}
        >
          The names of the elders and family heads who supplied the 2015 record, and of whoever
          compiled it, are to be entered here. They have deliberately not been guessed at.
        </p>
      </Section>

      <Section title="Whose record this is">
        <p>
          The record belongs to Umu Gwuanyi Oyi. It is the community&rsquo;s history, held in the
          community&rsquo;s hands, and it is portable — the kindred can export all of it at any
          time and is never hostage to any platform, including this one.
        </p>
        <p>
          Living members&rsquo; details are visible only to verified, logged-in kin. Children&rsquo;s
          records are never published, never indexed by search engines, and never carry contact
          details. The full tree is never exposed to strangers.
        </p>
        <p>
          Any member may ask for their own record to be corrected. Changes to the lineage itself are
          approved by the elders, never applied silently, and every change is written permanently to
          an audit log that no one — not even an administrator — can edit or delete.
        </p>
      </Section>

      <Section title="What is still missing">
        <p>
          This record is not finished, and it is not meant to be. Names are missing, dates are
          unknown, and for many people the record does not say whether they are living or late.
          Those gaps are listed openly inside the platform so the family can close them.
        </p>
        <p>
          If you know something that is not here — a name, a date, a mother&rsquo;s house, a story —
          bring it. That is how the record stays alive.
        </p>
      </Section>

      <Section title="The developer">
        <p>
          This platform was built by <strong>Onah Chukwuemeka Henry</strong>, a son of Umu Gwuanyi
          Oyi.
        </p>
        <p>
          He is a software engineer and the founder of Henry Onyx Limited, a multi-division company
          he built in-house — writing the code himself rather than commissioning it. That same hand
          built this platform.
        </p>
        <p>
          It was not a commission. The kindred asked for something to hold the family together, and
          he took it up as a duty owed to his own people. The family record had been written by hand
          in 2015 and had begun to fade at the edges — names not yet received, entries left blank,
          knowledge held only in the memory of elders. This platform exists so that what has been
          carried for six generations is not lost in the seventh.
        </p>
        <p>
          The record here belongs to Umu Gwuanyi Oyi. It is the community&rsquo;s history, held in
          the community&rsquo;s hands. He built the place to keep it.
        </p>
        <p
          style={{
            fontFamily: 'var(--fontFamily-display)',
            fontSize: 'var(--fontSize-title-sm)',
            fontStyle: 'italic',
            color: 'var(--ink-secondary)',
            paddingInlineStart: 'var(--space-4)',
            borderInlineStart: 'var(--borderWidth-uli) solid var(--border-accent)',
          }}
        >
          &ldquo;One standard, held across every engine we run.&rdquo;
        </p>
      </Section>

      <Colophon />
    </main>
  );
}
