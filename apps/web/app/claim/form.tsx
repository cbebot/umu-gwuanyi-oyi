'use client';

import { useActionState, useState } from 'react';
import {
  searchForYourself,
  beginClaim,
  submitAnswers,
  type Candidate,
  type SearchResult,
  type BeginResult,
  type SubmitResult,
} from './actions';

/**
 * Finding yourself in the record.
 *
 * Four steps on one screen: search, choose which of the several people with
 * your name you are, answer what the family would know, and wait.
 *
 * The tone throughout assumes the person is who they say they are, because
 * almost always they will be. Nothing here accuses anybody of anything, and
 * the last screen says plainly that a wrong answer is not a refusal — an old
 * member who cannot remember their mother's co-wife should not walk away
 * believing the family has turned them down.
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

const label: React.CSSProperties = {
  fontSize: 'var(--fontSize-caption)',
  letterSpacing: 'var(--letterSpacing-label)',
  textTransform: 'uppercase',
  color: 'var(--ink-muted)',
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

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

export function ClaimForm() {
  const [chosen, setChosen] = useState<Candidate | null>(null);
  const [search, searchAction, searching] = useActionState<SearchResult | null, FormData>(
    searchForYourself,
    null,
  );
  const [begin, beginAction, beginning] = useActionState<BeginResult | null, FormData>(
    beginClaim,
    null,
  );
  const [submitted, submitAction, submitting] = useActionState<SubmitResult | null, FormData>(
    submitAnswers,
    null,
  );

  // ---- Step 4: sent to the family -----------------------------------------
  if (submitted && 'score' in submitted) {
    return (
      <section style={{ display: 'grid', gap: 'var(--space-5)', maxWidth: 'var(--container-prose)' }}>
        <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Your claim is with the family</h2>
        <p style={{ color: 'var(--ink-secondary)' }}>
          You answered {submitted.score} of {submitted.total}. That number goes to the elders along
          with your claim — <strong>it is not a pass mark</strong>. Nobody is refused for
          forgetting a name, and nobody is admitted for remembering one. The head of your branch
          and an elder decide, because they are the ones who can actually know.
        </p>
        <p style={{ color: 'var(--ink-secondary)' }}>
          When both have confirmed you, the living members of the family become visible to you and
          your name is joined to your place in the line. Until then you see what a stranger sees.
        </p>
      </section>
    );
  }

  // ---- Step 3a: nothing could be asked -------------------------------------
  //
  // The challenge is built from whatever the record holds around this person —
  // their mother's house, their brothers and sisters. For someone at the edge
  // of the document, added late with no house recorded, there may be nothing to
  // ask at all. That must not be a dead end: the claim still goes to the elders,
  // who were always the ones deciding. Falling through to the previous step
  // instead would show the member the same button twice and look broken.
  if (begin && 'claimId' in begin && begin.questions.length === 0) {
    return (
      <form action={submitAction} style={{ display: 'grid', gap: 'var(--space-5)', maxWidth: 'var(--container-prose)' }}>
        <input type="hidden" name="claim_id" value={begin.claimId} />
        <input type="hidden" name="count" value={0} />
        <h2 style={{ fontSize: 'var(--fontSize-title)' }}>There is nothing to ask you</h2>
        <p style={{ color: 'var(--ink-secondary)' }}>
          The record does not yet hold enough around your name — no mother&rsquo;s house, no
          brothers or sisters written down — to ask you anything only the family would know. That
          is a gap in the record rather than anything about you.
        </p>
        <p style={{ color: 'var(--ink-secondary)' }}>
          Your claim goes straight to the head of your branch and to an elder, which is where it
          was always going to be decided.
        </p>
        {submitted && 'error' in submitted && <Problem>{submitted.error}</Problem>}
        <div>
          <button type="submit" disabled={submitting} style={button}>
            {submitting ? 'Sending…' : 'Send my claim to the family'}
          </button>
        </div>
      </form>
    );
  }

  // ---- Step 3b: the questions ----------------------------------------------
  //
  // The questions arrive from beginClaim rather than being fetched here. They
  // are generated per claim, from the graph around the person being claimed, so
  // there is nothing to prefetch and nothing that could be cached and reused.
  if (begin && 'claimId' in begin && begin.questions.length > 0) {
    const questions = begin.questions;
    return (
      <form action={submitAction} style={{ display: 'grid', gap: 'var(--space-6)', maxWidth: 'var(--container-prose)' }}>
        <input type="hidden" name="claim_id" value={begin.claimId} />
        <input type="hidden" name="count" value={questions.length} />

        <div>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>What your family would know</h2>
          <p style={{ marginBlockStart: 'var(--space-3)', color: 'var(--ink-secondary)' }}>
            These are not a test of memory, and getting one wrong will not turn you away. They
            simply give the elders something to weigh besides a name typed into a box.
          </p>
        </div>

        {submitted && 'error' in submitted && <Problem>{submitted.error}</Problem>}

        {questions.map((q) => (
          <fieldset key={q.question_number} style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend
              style={{
                fontFamily: 'var(--fontFamily-display)',
                fontSize: 'var(--fontSize-title-sm)',
                lineHeight: 'var(--lineHeight-name)',
                marginBlockEnd: 'var(--space-3)',
              }}
            >
              {q.prompt}
            </legend>
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              {q.options.map((option, i) => (
                <label
                  key={option}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    minHeight: 'var(--touch-target-elder)',
                    padding: 'var(--space-2) var(--space-4)',
                    background: 'var(--surface-raised)',
                    border: 'var(--borderWidth-hairline) solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name={`q${q.question_number}`}
                    value={i + 1}
                    style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--accent-default)' }}
                  />
                  <span style={{ fontSize: 'var(--fontSize-body-lg)' }}>{option}</span>
                </label>
              ))}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  minHeight: 'var(--touch-target-min)',
                  paddingInline: 'var(--space-4)',
                  color: 'var(--ink-muted)',
                  cursor: 'pointer',
                }}
              >
                {/* Offered deliberately. Forcing a guess would put noise into the
                    evidence the elders read, and "I do not know" is a truthful
                    answer that an honest member may need to give. */}
                <input
                  type="radio"
                  name={`q${q.question_number}`}
                  value={0}
                  defaultChecked
                  style={{ width: '1.25rem', height: '1.25rem' }}
                />
                <span>I do not know</span>
              </label>
            </div>
          </fieldset>
        ))}

        <div>
          <button type="submit" disabled={submitting} style={button}>
            {submitting ? 'Sending…' : 'Send my claim to the family'}
          </button>
        </div>
      </form>
    );
  }

  // ---- Step 2: say who you are, in your own words --------------------------
  if (chosen) {
    return (
      <form action={beginAction} style={{ display: 'grid', gap: 'var(--space-5)', maxWidth: 'var(--container-prose)' }}>
        <input type="hidden" name="person_id" value={chosen.person_id} />

        <div>
          <p style={label}>You are saying you are</p>
          <p
            style={{
              fontFamily: 'var(--fontFamily-display)',
              fontSize: 'var(--fontSize-title)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            {chosen.display_name}
          </p>
          {chosen.father_name && (
            <p style={{ color: 'var(--ink-secondary)' }}>child of {chosen.father_name}</p>
          )}
        </div>

        {begin && 'error' in begin && <Problem>{begin.error}</Problem>}

        <label style={{ display: 'grid', gap: 'var(--space-2)' }}>
          <span style={label}>Anything you want the elders to know</span>
          <textarea
            name="stated"
            rows={3}
            placeholder="I am the son of Ezugwuja. I live in Lagos now."
            style={{ ...field, minHeight: 'auto' }}
          />
          <span style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
            Whoever reviews this knows the family. A sentence in your own words is often worth more
            than everything else on the page.
          </span>
        </label>

        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <button type="submit" disabled={beginning} style={button}>
            {beginning ? 'One moment…' : 'This is me — continue'}
          </button>
          <button
            type="button"
            onClick={() => setChosen(null)}
            style={{
              minHeight: 'var(--touch-target-elder)',
              paddingInline: 'var(--space-6)',
              background: 'transparent',
              color: 'var(--ink-secondary)',
              border: 'var(--borderWidth-hairline) solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            Not me — go back
          </button>
        </div>
      </form>
    );
  }

  // ---- Step 1: search, and disambiguate ------------------------------------
  const found = search && 'found' in search ? search.found : null;

  return (
    <div style={{ display: 'grid', gap: 'var(--space-6)', maxWidth: 'var(--container-prose)' }}>
      <form action={searchAction} style={{ display: 'grid', gap: 'var(--space-4)' }}>
        {search && 'error' in search && <Problem>{search.error}</Problem>}

        <label style={{ display: 'grid', gap: 'var(--space-2)' }}>
          <span style={label}>Your name, as the family writes it</span>
          <input
            name="q"
            autoFocus
            placeholder="Chukwuemeka"
            autoComplete="off"
            style={field}
          />
          <span style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
            Your given name is enough. Diacritics do not matter — typing “ugwu” finds “Ụgwụ”.
          </span>
        </label>

        <div>
          <button type="submit" disabled={searching} style={button}>
            {searching ? 'Looking…' : 'Find me'}
          </button>
        </div>
      </form>

      {found && found.length === 0 && (
        <div style={{ color: 'var(--ink-secondary)' }}>
          <p>
            Nobody by that name was found in the record — or the person of that name has already
            been confirmed to somebody.
          </p>
          <p style={{ marginBlockStart: 'var(--space-3)' }}>
            Try the name the family uses rather than the one on your papers; many members are
            written down under a name they have not used since childhood. If you are genuinely not
            in the record — most people born after 2015 are not — an elder can add you.
          </p>
        </div>
      )}

      {found && found.length > 0 && (
        <section style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <div>
            <h2 style={{ fontSize: 'var(--fontSize-title-sm)' }}>
              {found.length === 1 ? 'One person by that name' : `${found.length} people by that name`}
            </h2>
            {found.length > 1 && (
              <p style={{ marginBlockStart: 'var(--space-2)', color: 'var(--ink-secondary)' }}>
                Names repeat in every family. Your father&rsquo;s name is what tells them apart.
              </p>
            )}
          </div>

          {found.map((c) => (
            <button
              key={c.person_id}
              type="button"
              onClick={() => setChosen(c)}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'start',
                padding: 'var(--space-4) var(--space-5)',
                minHeight: 'var(--touch-target-elder)',
                background: 'var(--surface-raised)',
                border: 'var(--borderWidth-hairline) solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                color: 'inherit',
              }}
            >
              <span
                style={{
                  display: 'block',
                  fontFamily: 'var(--fontFamily-display)',
                  fontSize: 'var(--fontSize-title-sm)',
                  lineHeight: 'var(--lineHeight-name)',
                }}
              >
                {c.display_name}
              </span>
              <span
                style={{
                  display: 'block',
                  marginBlockStart: 'var(--space-1)',
                  color: 'var(--ink-secondary)',
                  fontSize: 'var(--fontSize-small)',
                }}
              >
                {c.father_name ? `child of ${c.father_name}` : 'father not recorded'}
                {c.generation
                  ? ` · ${ORDINALS[c.generation] ?? `${c.generation}th`} generation from Areji Amoke`
                  : ''}
              </span>
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
