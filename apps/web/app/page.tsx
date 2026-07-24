import Link from 'next/link';
import { UliDivider } from './design/uli';
import { SiteFooter } from './site-footer';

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
          Amama · Oyi · Enugu State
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
          The data foundation is in place — 264 people across ten generations, seeded from the 2015
          family record. The tree, the ancestor walk and the member spaces are being built.
        </p>
        <p style={{ marginBlockStart: 'var(--space-8)' }}>
          <Link href="/about" style={{ color: 'var(--ink-accent)' }}>
            About this platform
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
