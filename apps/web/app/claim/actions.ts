'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '../supabase';

/**
 * The claim flow's server actions.
 *
 * Every one of these calls a database function rather than touching a table.
 * That is not indirection for its own sake: `membership_claim` grants no write
 * to any API role, so the state machine has exactly one implementation and
 * cannot be stepped around by a hand-rolled request. The rules about who may
 * claim what live in Postgres, where they apply to every caller, and not here,
 * where they would apply only to callers who came through this file.
 *
 * These run under the VIEWER's session, so auth.uid() inside each function is
 * the person actually signed in. The service-role key appears nowhere.
 */

export type Candidate = {
  person_id: string;
  display_name: string;
  father_name: string | null;
  generation: number | null;
};

export type SearchResult = { error: string } | { query: string; found: Candidate[] };

export async function searchForYourself(
  _prev: SearchResult | null,
  form: FormData,
): Promise<SearchResult> {
  const q = String(form.get('q') ?? '').trim();
  if (q.length < 3) {
    return { error: 'Type at least three letters of the name as it is written in the record.' };
  }

  const db = await supabase();
  const { data, error } = await db.rpc('claim_search', { q });
  if (error) return { error: error.message };
  return { query: q, found: (data ?? []) as Candidate[] };
}

export type Question = { question_number: number; prompt: string; options: string[] };

export type BeginResult = { error: string } | { claimId: string; questions: Question[] };

export async function beginClaim(
  _prev: BeginResult | null,
  form: FormData,
): Promise<BeginResult> {
  const personId = String(form.get('person_id') ?? '');
  const stated = String(form.get('stated') ?? '').trim();
  if (!personId) return { error: 'Choose who you are in the record first.' };

  const db = await supabase();
  const { data: claimId, error } = await db.rpc('claim_begin', {
    p_person_id: personId,
    p_stated: stated || null,
  });
  // The database raises in plain English precisely so it can be shown as-is.
  if (error) return { error: error.message };

  // claim_questions returns question_number, prompt and options — and no
  // correct_index, because it is not in the function's return type. The answers
  // cannot reach the browser through this path even by mistake.
  const { data: questions, error: qErr } = await db.rpc('claim_questions', {
    p_claim_id: claimId,
  });
  if (qErr) return { error: qErr.message };

  return { claimId: claimId as string, questions: (questions ?? []) as Question[] };
}

export type SubmitResult = { error: string } | { score: number; total: number };

export async function submitAnswers(
  _prev: SubmitResult | null,
  form: FormData,
): Promise<SubmitResult> {
  const claimId = String(form.get('claim_id') ?? '');
  const count = Number(form.get('count') ?? 0);
  if (!claimId) return { error: 'That claim could not be found. Start again.' };

  // Unanswered questions become 0, which matches nothing. Refusing to submit
  // a partly-filled challenge would strand somebody who genuinely does not
  // know one of the answers — and not knowing is allowed here.
  const answers: number[] = [];
  for (let i = 1; i <= count; i += 1) {
    answers.push(Number(form.get(`q${i}`) ?? 0));
  }

  const db = await supabase();
  const { data, error } = await db.rpc('claim_submit', {
    p_claim_id: claimId,
    p_answers: answers,
  });
  if (error) return { error: error.message };

  const row = Array.isArray(data) ? data[0] : data;
  revalidatePath('/you');
  return { score: Number(row?.score ?? 0), total: Number(row?.total ?? 0) };
}

export type ReviewResult = { error: string } | { status: string };

/** An elder or branch head recording their confirmation, or their refusal. */
export async function reviewClaim(
  _prev: ReviewResult | null,
  form: FormData,
): Promise<ReviewResult> {
  const claimId = String(form.get('claim_id') ?? '');
  const as = String(form.get('as') ?? '');
  const approve = String(form.get('approve') ?? '') === 'yes';
  const note = String(form.get('note') ?? '').trim();

  const db = await supabase();
  const { data, error } = await db.rpc('claim_review', {
    p_claim_id: claimId,
    p_as: as,
    p_approve: approve,
    p_note: note || null,
  });
  if (error) return { error: error.message };

  revalidatePath('/admin/claims');
  return { status: String(data) };
}
