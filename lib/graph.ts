/**
 * Microsoft Graph sendMail with the client-credentials flow (app-only).
 * Requires an Entra app registration with the Mail.Send application permission.
 * All four env vars are optional; without them the send is simulated.
 */
export function graphConfigured(): boolean {
  const e = process.env;
  return Boolean(e.MS_TENANT_ID && e.MS_CLIENT_ID && e.MS_CLIENT_SECRET && e.MS_SENDER);
}

async function token(): Promise<string> {
  const { MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET } = process.env;
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(MS_TENANT_ID!)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: MS_CLIENT_ID!,
      client_secret: MS_CLIENT_SECRET!,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`token request failed (${res.status})`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error('token response had no access_token');
  return json.access_token;
}

/**
 * Staff emails in the seed are placeholders, so a configured test send goes to
 * the sender mailbox itself; the intended recipient is named in the subject.
 */
export async function sendViaGraph(subject: string, html: string, intendedTo: string): Promise<void> {
  const sender = process.env.MS_SENDER!;
  const access = await token();
  const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
    method: 'POST',
    headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      message: {
        subject: `[TEST for ${intendedTo}] ${subject}`,
        body: { contentType: 'HTML', content: html },
        toRecipients: [{ emailAddress: { address: sender } }],
      },
      saveToSentItems: true,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status !== 202) throw new Error(`sendMail returned ${res.status}`);
}
