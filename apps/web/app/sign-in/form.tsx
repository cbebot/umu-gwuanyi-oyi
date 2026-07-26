'use client';

import { useActionState, useState } from 'react';
import { requestCode, verifyCode, type AuthResult } from './actions';

/**
 * The sign-in form.
 *
 * Two steps, one screen: ask for a code, then type it in. Large targets, plain
 * words, and no jargon — an elder should be able to do this without help, and a
 * member on a cheap phone should not have to wait for a script to make the page
 * usable.
 */

const field: React.CSSProperties = {
  width: '100%',
  minHeight: 'var(--touch-target-elder)',
  padding: 'var(--space-3) var(--space-4)',
  font: 'inherit',
  fontSize: 'var(--fontSize-body-lg)',
  color: 'var(--ink-primary)',
  background: 'var(--surface-raised)',
  border: 'var(--borderWidth-hairline) solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
};

const button: React.CSSProperties = {
  minHeight: 'var(--touch-target-elder)',
  paddingInline: 'var(--space-8)',
  background: 'var(--accent-default)',
  color: 'var(--ink-on-accent)',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--fontSize-body-lg)',
};

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      style={{
        padding: 'var(--space-3) var(--space-4)',
        background: 'var(--state-danger-subtle)',
        borderInlineStart: 'var(--borderWidth-thick) solid var(--state-danger)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--state-danger)',
      }}
    >
      {children}
    </p>
  );
}

export function SignInForm() {
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [request, requestAction, requesting] = useActionState<AuthResult | null, FormData>(
    requestCode,
    null,
  );
  const [verify, verifyAction, verifying] = useActionState<AuthResult | null, FormData>(
    verifyCode,
    null,
  );

  const sent = request && 'sent' in request ? request : null;

  if (sent) {
    return (
      <form action={verifyAction} style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <input type="hidden" name="to" value={sent.to} />
        <input type="hidden" name="kind" value={sent.sent} />

        <p style={{ color: 'var(--ink-secondary)', maxWidth: 'var(--container-prose)' }}>
          A code has been sent to <strong>{sent.to}</strong>. Type it below. It is good for a few
          minutes only.
        </p>

        {verify && 'error' in verify && <Problem>{verify.error}</Problem>}

        <label style={{ display: 'grid', gap: 'var(--space-2)' }}>
          <span
            style={{
              fontSize: 'var(--fontSize-caption)',
              letterSpacing: 'var(--letterSpacing-label)',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
            }}
          >
            The code
          </span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            placeholder="000000"
            style={{ ...field, letterSpacing: '0.4em', fontSize: 'var(--fontSize-title)' }}
          />
        </label>

        <div>
          <button type="submit" disabled={verifying} style={button}>
            {verifying ? 'Checking…' : 'Sign in'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={requestAction} style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <input type="hidden" name="method" value={method} />

      <div
        role="group"
        aria-label="How to receive your code"
        style={{
          display: 'inline-flex',
          border: 'var(--borderWidth-hairline) solid var(--border-default)',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
          width: 'fit-content',
        }}
      >
        {(['email', 'phone'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMethod(m)}
            aria-pressed={method === m}
            style={{
              minHeight: 'var(--touch-target-min)',
              paddingInline: 'var(--space-5)',
              border: 'none',
              background: method === m ? 'var(--accent-default)' : 'transparent',
              color: method === m ? 'var(--ink-on-accent)' : 'var(--ink-secondary)',
              fontSize: 'var(--fontSize-small)',
            }}
          >
            {m === 'email' ? 'By email' : 'By text message'}
          </button>
        ))}
      </div>

      {request && 'error' in request && <Problem>{request.error}</Problem>}

      <label style={{ display: 'grid', gap: 'var(--space-2)' }}>
        <span
          style={{
            fontSize: 'var(--fontSize-caption)',
            letterSpacing: 'var(--letterSpacing-label)',
            textTransform: 'uppercase',
            color: 'var(--ink-muted)',
          }}
        >
          {method === 'email' ? 'Your email address' : 'Your phone number'}
        </span>
        <input
          name="contact"
          type={method === 'email' ? 'email' : 'tel'}
          inputMode={method === 'email' ? 'email' : 'tel'}
          autoComplete={method === 'email' ? 'email' : 'tel'}
          placeholder={method === 'email' ? 'you@example.com' : '0803 000 0000'}
          style={field}
        />
      </label>

      <div>
        <button type="submit" disabled={requesting} style={button}>
          {requesting ? 'Sending…' : 'Send me a code'}
        </button>
      </div>
    </form>
  );
}
