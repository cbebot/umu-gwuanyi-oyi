/**
 * Send SMS Hook — delivery by Infobip.
 *
 * Supabase Auth speaks natively to Twilio, MessageBird, Textlocal and Vonage.
 * Infobip is not on that list, so the way to use it is this hook: Auth generates
 * the code, hands it to us, and we carry it to the network. Auth still owns the
 * code — its generation, its expiry, and its verification. This file only
 * delivers. That division matters, because it means a bug in here can fail to
 * deliver a code but can never weaken one.
 *
 * Three things about this hook are not negotiable:
 *
 *   1. The signature is verified before the payload is read as anything but
 *      text. This endpoint is a public URL that spends the kindred's money on
 *      every call. Without verification, anyone who found it could empty the
 *      Infobip balance, or worse, use the family's sender name to send whatever
 *      they liked to whatever number they liked.
 *
 *   2. The code is never logged. Not on success, not in an error, not in a
 *      caught exception. Supabase function logs are readable by anyone with
 *      dashboard access, which is a wider circle than the person holding the
 *      phone.
 *
 *   3. It answers within the budget. Auth allows a hook five seconds and then
 *      abandons it — a member left staring at a spinner learns nothing, whereas
 *      a clean failure tells them to try email instead.
 */

import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const HOOK_SECRET = Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '';
const INFOBIP_API_KEY = Deno.env.get('INFOBIP_API_KEY') ?? '';
const INFOBIP_BASE_URL = Deno.env.get('INFOBIP_BASE_URL') ?? '';
const INFOBIP_SENDER = Deno.env.get('INFOBIP_SENDER') ?? 'InfoSMS';

/**
 * Auth abandons a hook after five seconds. Give Infobip four, so that a slow
 * network produces our error rather than Auth's timeout — ours can tell the
 * member to use email, Auth's cannot.
 */
const INFOBIP_TIMEOUT_MS = 4000;

/**
 * The message.
 *
 * Deliberately plain ASCII. An SMS carrying only GSM-7 characters fits 160
 * characters in one segment; a single accented letter switches the whole
 * message to UCS-2 and the limit collapses to 70, which turns one billed
 * segment into two. So this reads "Umu Gwuanyi Oyi" rather than "Ụmụ Gwuanyi
 * Oyi" — the one place in this project where the diacritics are dropped on
 * purpose, and the reason is the family's phone bill.
 *
 * The last sentence is not filler. Codes sent by SMS are phished by asking the
 * recipient to read them back, and a kindred platform is exactly the pretext
 * such a caller would use. Saying it inside the message puts the warning where
 * the member is already looking.
 */
function messageFor(otp: string): string {
  return `Umu Gwuanyi Oyi: your code is ${otp}. It expires in one hour. Nobody from the family will ever ask you for this code.`;
}

/** Infobip wants the number in E.164 without the leading plus. */
function toInfobipNumber(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

type HookPayload = {
  user: { phone?: string };
  sms: { otp: string };
};

/** The shape Auth understands as a failure it should surface to the caller. */
function failure(httpCode: number, message: string): Response {
  return new Response(JSON.stringify({ error: { http_code: httpCode, message } }), {
    status: httpCode,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  // Read the body as text. standardwebhooks signs the exact bytes, so parsing
  // before verifying would mean acting on a payload nobody has vouched for.
  const raw = await req.text();

  if (!HOOK_SECRET || !INFOBIP_API_KEY || !INFOBIP_BASE_URL) {
    // Refuse rather than half-work. A hook missing its secret would otherwise
    // accept unsigned calls, which is the one failure mode worth crashing over.
    console.error('send-sms is not configured: missing hook secret or Infobip credentials');
    return failure(500, 'The text-message service is not configured.');
  }

  let payload: HookPayload;
  try {
    const wh = new Webhook(HOOK_SECRET.replace('v1,whsec_', ''));
    payload = wh.verify(raw, Object.fromEntries(req.headers)) as HookPayload;
  } catch {
    // Nothing from the request is echoed back. An attacker probing this
    // endpoint learns only that it refused them.
    console.warn('send-sms rejected a request with an invalid signature');
    return failure(401, 'Unauthorised.');
  }

  const phone = payload.user?.phone;
  const otp = payload.sms?.otp;
  if (!phone || !otp) return failure(400, 'No phone number to send to.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INFOBIP_TIMEOUT_MS);

  try {
    const res = await fetch(`https://${INFOBIP_BASE_URL}/sms/2/text/advanced`, {
      method: 'POST',
      headers: {
        Authorization: `App ${INFOBIP_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            destinations: [{ to: toInfobipNumber(phone) }],
            from: INFOBIP_SENDER,
            text: messageFor(otp),
          },
        ],
      }),
      signal: controller.signal,
    });

    const body = await res.json().catch(() => null);

    if (!res.ok) {
      // Infobip nests its reason; fall back to the status when it does not.
      const detail =
        body?.requestError?.serviceException?.text ??
        body?.requestError?.serviceException?.messageId ??
        `HTTP ${res.status}`;
      console.error('Infobip refused the request:', detail);
      return failure(502, 'The text message could not be sent. Try your email address instead.');
    }

    /**
     * A 200 from Infobip means "accepted for processing", per message. Each one
     * carries its own status group, and REJECTED (5) is the one that matters
     * here: in Nigeria it most often means the sender name is not registered
     * with the NCC, which no amount of retrying will fix. Surfacing it as a
     * failure is what stops a member waiting for a message that will never come.
     */
    const status = body?.messages?.[0]?.status;
    const groupName: string | undefined = status?.groupName;
    if (groupName === 'REJECTED') {
      console.error('Infobip rejected the message:', status?.name, status?.description);
      return failure(502, 'The text message was rejected by the network. Use your email address for now.');
    }

    // Success is an empty object. Note what is absent from the logs: the code,
    // and the number it went to.
    console.info('OTP delivered to Infobip, status:', groupName ?? 'unknown');
    return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    console.error(aborted ? 'Infobip did not answer within the budget' : 'Infobip call failed');
    return failure(504, 'The text message service did not answer. Try your email address instead.');
  } finally {
    clearTimeout(timer);
  }
});
