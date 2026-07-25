import Link from 'next/link';
import { UliDivider } from './design/uli';
import { SiteFooter } from './site-footer';
import { describe } from './lineage-stats';
import { placeLine } from './place';

export default function Home() {
  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-default)',
          margin: '0 auto',
          padding: 'var(--space-16) var(--space-5) var(--space-8)',
        }}
      >
        <p
          style={{
            fontSize: 'var(--fontSize-caption)',
            letterSpacing: 'var(--letterSpacing-label)',
            textTransform: 'uppercase',
            color: 'var(--ink-muted)',
          }}
        >
          {placeLine}
        </p>
        <h1
          style={{
            fontSize: 'var(--fontSize-name)',
            lineHeight: 'var(--lineHeight-name)',
            letterSpacing: 'var(--letterSpacing-name)',
            marginBlockStart: 'var(--space-3)',
          }}
        >
          Umu Gwuanyi Oyi
        </h1>
        <UliDivider />
        <p
          style={{
            marginBlockStart: 'var(--space-6)',
            fontSize: 'var(--fontSize-body-lg)',
            color: 'var(--ink-secondary)',
            maxWidth: 'var(--container-prose)',
          }}
        >
          The record of the kindred, from Areji Amoke to the children being born today.
        </p>
        <p
          style={{
            marginBlockStart: 'var(--space-4)',
            color: 'var(--ink-muted)',
            maxWidth: 'var(--container-prose)',
          }}
        >
          {describe()} — set down from the 2015 family record.{' '}
          <strong style={{ color: 'var(--ink-secondary)' }}>The record is not complete.</strong>{' '}
          Households are still to be entered and living members still to be added, and that number
          should rise every time one is.
        </p>
        <p
          style={{
            marginBlockStart: 'var(--space-8)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-5)',
          }}
        >
          <Link href="/tree" style={{ color: 'var(--ink-accent)' }}>
            The family
          </Link>
          <Link href="/relate" style={{ color: 'var(--ink-accent)' }}>
            How are we related?
          </Link>
          <Link href="/going-home" style={{ color: 'var(--ink-accent)' }}>
            Going home
          </Link>
          <Link href="/about" style={{ color: 'var(--ink-accent)' }}>
            About this platform
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
