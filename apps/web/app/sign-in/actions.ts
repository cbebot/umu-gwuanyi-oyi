'use server';

import { redirect } from 'next/navigation';
import { supabase } from '../supabase';
import { normalisePhone } from './phone';

/**
 * Sign-in, by one-time code.
 *
 * No passwords anywhere. A password is one more thing for a member to lose, and
 * for an elder in the village it is one more barrier between them and their own
 * family's record. A code sent to a phone or an email is enough to prove the
 * same thing — control of that phone or that email — and nothing here pretends
 * it proves more than that.
 *
 * Errors come back as a message rather than an exception: someone mistyping
 * their number should be told plainly, not shown a crash.
 */

export type AuthResult = { error: string } | { sent: 'phone' | 'email'; to: string };

export async function requestCode(_prev: AuthResult | null, form: FormData): Promise<AuthResult> {
  const method = String(form.get('method') ?? 'email');
  const raw = String(form.get('contact') ?? '').trim();
  if (!raw) return { error: 'Enter your phone number or your email address.' };

  const db = await supabase();

  if (method === 'phone') {
    const phone = normalisePhone(raw);
    if (!phone) {
      return {
        error:
          'That does not look like a phone number. Enter it as 0803 000 0000, or with the country code as +234 803 000 0000.',
      };
    }
    const { error } = await db.auth.signInWithOtp({ phone });
    if (error) {
      // The commonest cause by far is that no SMS provider is configured yet.
      return {
        error:
          error.message.toLowerCase().includes('provider') || error.status === 422
            ? 'Codes by text message are not switched on yet. Use your email address for now.'
            : error.message,
      };
    }
    return { sent: 'phone', to: phone };
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw)) {
    return { error: 'That does not look like an email address.' };
  }
  const { error } = await db.auth.signInWithOtp({
    email: raw,
    options: { shouldCreateUser: true },
  });
  if (error) return { error: error.message };
  return { sent: 'email', to: raw };
}

export async function verifyCode(_prev: AuthResult | null, form: FormData): Promise<AuthResult> {
  const to = String(form.get('to') ?? '').trim();
  const kind = String(form.get('kind') ?? 'email') as 'phone' | 'email';
  const token = String(form.get('code') ?? '').replace(/\s/g, '');
  if (!token) return { error: 'Enter the code you were sent.' };

  const db = await supabase();
  const { error } = await db.auth.verifyOtp(
    kind === 'phone'
      ? { phone: to, token, type: 'sms' }
      : { email: to, token, type: 'email' },
  );
  if (error) {
    return {
      error:
        error.message.toLowerCase().includes('expired')
          ? 'That code has expired. Ask for a new one.'
          : 'That code was not right. Check it and try again.',
    };
  }
  redirect('/you');
}

export async function signOut(): Promise<void> {
  const db = await supabase();
  await db.auth.signOut();
  redirect('/');
}
