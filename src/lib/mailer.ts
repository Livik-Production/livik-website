// Sends mail through Microsoft Graph (app-only, client credentials), the same
// approach as livik-internal-tool/config/emailConfig.js. Server-side only.

// Values pasted into a hosting dashboard often keep the quotes or spaces they had
// in .env (e.g. "noreply@liviktech.com"), which Graph rejects. Strip them.
export const cleanEnv = (value: string | undefined) =>
  (value || "").trim().replace(/^(['"])(.*)\1$/, "$2").trim();

const TENANT_ID = cleanEnv(process.env.MS_TENANT_ID);
const CLIENT_ID = cleanEnv(process.env.MS_CLIENT_ID);
const CLIENT_SECRET = cleanEnv(process.env.MS_CLIENT_SECRET);
const SENDER_EMAIL = cleanEnv(process.env.MS_SENDER_EMAIL);

// Graph errors look like {"error":{"code":"...","message":"..."}}; flatten them
// so serverless logs show the reason instead of a collapsed "{ error: {…} }".
async function describeGraphError(res: Response) {
  const raw = await res.text();
  try {
    const { error } = JSON.parse(raw);
    if (error?.code || error?.message) return `${error.code}: ${error.message}`;
  } catch {
    // not JSON; fall through to the raw body
  }
  return raw.replace(/\s+/g, " ").slice(0, 500);
}

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  if (!TENANT_ID || !CLIENT_ID || !CLIENT_SECRET) {
    throw new Error(
      "MS_TENANT_ID, MS_CLIENT_ID or MS_CLIENT_SECRET is not set; cannot send email."
    );
  }

  const res = await fetch(
    `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Failed to get Microsoft Graph token: ${data.error_description || data.error}`
    );
  }

  cachedToken = data.access_token as string;
  tokenExpiresAt = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

export interface MailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string;
}

export async function sendMail({ to, subject, html = "", text = "", replyTo }: MailOptions) {
  if (!SENDER_EMAIL) {
    throw new Error("MS_SENDER_EMAIL is not set; cannot send email.");
  }

  const token = await getAccessToken();
  const recipients = (Array.isArray(to) ? to : [to])
    .filter(Boolean)
    .map((address) => ({ emailAddress: { address } }));

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(SENDER_EMAIL)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject,
          body: { contentType: html ? "HTML" : "Text", content: html || text },
          toRecipients: recipients,
          ...(replyTo ? { replyTo: [{ emailAddress: { address: replyTo } }] } : {}),
        },
        saveToSentItems: false,
      }),
    }
  );

  if (!res.ok) {
    const to = recipients.map((r) => r.emailAddress.address).join(", ");
    throw new Error(
      `Graph sendMail failed (${res.status}) from=${SENDER_EMAIL} to=${to}` +
        `${replyTo ? ` replyTo=${replyTo}` : ""}: ${await describeGraphError(res)}`
    );
  }
}
