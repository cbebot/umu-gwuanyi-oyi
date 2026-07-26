'use client';

import { useActionState } from 'react';
import { reviewClaim, type ReviewResult } from '../../claim/actions';

/**
 * One reviewer's decision on one claim.
 *
 * Two buttons in the same form, distinguished by the value they submit, so a
 * refusal cannot be reached by accident from a stray Enter keypress — the
 * confirm button is the form's default and the refusal must be pressed.
 */
export function ReviewButtons({
  claimId,
  canBranch,
  canElder,
  branchDone,
  elderDone,
}: {
  claimId: string;
  canBranch: boolean;
  canElder: boolean;
  branchDone: boolean;
  elderDone: boolean;
}) {
  const [result, action, pending] = useActionState<ReviewResult | null, FormData>(
    reviewClaim,
    null,
  );

  // Which hat this reviewer is wearing. An elder who is also the head of a
  // branch gives the branch confirmation first if it is still outstanding,
  // because the elder confirmation is the one anybody senior can give.
  const as = canBranch && !branchDone ? 'branch' : canElder && !elderDone ? 'elder' : null;

  if (result && 'status' in result) {
    return (
      <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--fontSize-small)' }}>
        Recorded — this claim is now <strong>{result.status.replace(/_/g, ' ')}</strong>.
      </p>
    );
  }

  if (!as) {
    return (
      <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--fontSize-small)' }}>
        You have already given your confirmation. It needs the other one.
      </p>
    );
  }

  return (
    <form action={action} style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <input type="hidden" name="claim_id" value={claimId} />
      <input type="hidden" name="as" value={as} />

      {result && 'error' in result && (
        <p role="alert" style={{ color: 'var(--state-danger)', fontSize: 'var(--fontSize-small)' }}>
          {result.error}
        </p>
      )}

      <label style={{ display: 'grid', gap: 'var(--space-2)' }}>
        <span style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
          A note, if you want one on the record
        </span>
        <input
          name="note"
          placeholder="Known to me — he is Ezugwuja's son."
          style={{
            width: '100%',
            minHeight: 'var(--touch-target-min)',
            padding: 'var(--space-2) var(--space-3)',
            font: 'inherit',
            color: 'var(--ink-primary)',
            background: 'var(--surface-base)',
            border: 'var(--borderWidth-hairline) solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
          }}
        />
      </label>

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <button
          type="submit"
          name="approve"
          value="yes"
          disabled={pending}
          style={{
            minHeight: 'var(--touch-target-min)',
            paddingInline: 'var(--space-6)',
            background: 'var(--accent-default)',
            color: 'var(--ink-on-accent)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
          }}
        >
          {pending ? 'Recording…' : `Confirm as ${as === 'branch' ? 'head of the branch' : 'elder'}`}
        </button>
        <button
          type="submit"
          name="approve"
          value="no"
          disabled={pending}
          style={{
            minHeight: 'var(--touch-target-min)',
            paddingInline: 'var(--space-6)',
            background: 'transparent',
            color: 'var(--state-danger)',
            border: 'var(--borderWidth-hairline) solid var(--state-danger)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          This is not who they say
        </button>
      </div>
    </form>
  );
}
