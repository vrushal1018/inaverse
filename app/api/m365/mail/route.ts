import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getGraphToken } from "@/lib/session";
import { audit } from "@/lib/store";
import { COMPANY, ISW_BRAND, MOCK } from "@/lib/config";

const Body = z.object({
  brand: z.enum(["ITF", "ISW"]).default("ITF"),
  to: z.string().trim().email("Enter a valid recipient email."),
  cc: z.string().trim().email("Enter a valid CC email.").optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Enter a subject.").max(200),
  body: z.string().trim().min(2, "Enter a message.").max(8000),
  attachment: z
    .object({
      name: z.string().trim().min(1).max(120),
      contentType: z.string().trim().min(1).max(120),
      contentBase64: z.string().min(1).max(4_000_000)
    })
    .optional()
});

function escHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type SenderProfile = {
  name: string;
  email: string;
  jobTitle?: string;
  phone?: string;
};

async function resolveSenderProfile(token: string | null, fallbackName: string, fallbackEmail: string): Promise<SenderProfile> {
  if (!token) return { name: fallbackName, email: fallbackEmail };
  try {
    const res = await fetch(
      "https://graph.microsoft.com/v1.0/me?$select=displayName,jobTitle,mail,userPrincipalName,mobilePhone,businessPhones",
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return { name: fallbackName, email: fallbackEmail };
    const me = (await res.json()) as {
      displayName?: string;
      jobTitle?: string;
      mail?: string;
      userPrincipalName?: string;
      mobilePhone?: string;
      businessPhones?: string[];
    };
    return {
      name: me.displayName || fallbackName,
      email: me.mail || me.userPrincipalName || fallbackEmail,
      jobTitle: me.jobTitle || undefined,
      phone: me.mobilePhone || me.businessPhones?.[0] || undefined
    };
  } catch {
    return { name: fallbackName, email: fallbackEmail };
  }
}

function buildBrandedHtml(
  brand: "ITF" | "ISW",
  subject: string,
  bodyText: string,
  sender: SenderProfile
) {
  const accent = "#2495D3";
  const blueText = "#1A6FA3";
  const navy = "#0B2A4A";
  const baseUrl = (process.env.NEXTAUTH_URL || "https://inaverse.vercel.app").replace(/\/$/, "");
  const isIsw = brand === "ISW";
  const logoSrc = isIsw ? `${baseUrl}/ina-spaceworks-logo.png` : `${baseUrl}/ina-techfm-logo.png`;
  const watermarkSrc = `${baseUrl}/ina-i-watermark.png`;
  const web = isIsw ? "inaspaceworks.com" : COMPANY.web;
  const subline = isIsw ? ISW_BRAND.line : COMPANY.legalName;
  const escapedSubject = escHtml(subject);
  const escapedBody = escHtml(bodyText).replace(/\n/g, "<br/>");
  const poppins = "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapedSubject}</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap" rel="stylesheet">
<style>
  body, table, td, p, div, a { font-family: ${poppins} !important; }
</style>
</head>
<body style="margin:0;padding:0;background:#F5F7FA;font-family:${poppins};color:#1A1A1A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;padding:24px 12px;font-family:${poppins};">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#FFFFFF;border:1px solid #E1E6EC;font-family:${poppins};">
          <!-- Header: logo + website -->
          <tr>
            <td style="padding:24px 32px 16px;font-family:${poppins};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle">
                    <img src="${escHtml(logoSrc)}" alt="${isIsw ? "Ina SpaceWorks" : "Ina TechFM"}" height="38" style="height:38px;width:auto;display:block;border:0;" />
                  </td>
                  <td align="right" valign="middle" style="font-size:11px;line-height:1.6;color:#4D4D4D;font-family:${poppins};">
                    ${sender.phone ? `<b style="color:#1A1A1A;">${escHtml(sender.phone)}</b><br/>` : ""}
                    <a href="mailto:${escHtml(sender.email)}" style="color:${blueText};text-decoration:none;">${escHtml(sender.email)}</a><br/>
                    <a href="https://${escHtml(web)}" style="color:#4D4D4D;text-decoration:none;">${escHtml(web)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Signature short blue accent bar + thin divider -->
          <tr>
            <td style="padding:0 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:56px;height:3px;background:${accent};font-size:1px;line-height:1px;">&nbsp;</td>
                  <td style="height:1px;border-bottom:1px solid #D5D5D5;font-size:1px;line-height:1px;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Email message body (Poppins) -->
          <tr>
            <td style="padding:26px 32px 18px;font-size:13.5px;line-height:1.75;color:#1A1A1A;font-family:${poppins};">
              ${escapedBody}
            </td>
          </tr>

          <!-- Automatic personalized email signature (auto-filled from M365 login) -->
          <tr>
            <td style="padding:8px 32px 26px;font-family:${poppins};">
              <table role="presentation" cellpadding="0" cellspacing="0" style="border-left:3px solid ${accent};padding-left:14px;">
                <tr>
                  <td style="padding-left:14px;font-family:${poppins};">
                    <div style="font-size:12px;color:#4D4D4D;margin-bottom:4px;">Warm regards,</div>
                    <div style="font-size:15px;font-weight:700;color:${navy};line-height:1.3;">${escHtml(sender.name)}</div>
                    ${sender.jobTitle ? `<div style="font-size:12px;color:${blueText};font-weight:600;margin-top:2px;">${escHtml(sender.jobTitle)}</div>` : ""}
                    <div style="font-size:11.5px;color:#4D4D4D;line-height:1.65;margin-top:6px;">
                      <a href="mailto:${escHtml(sender.email)}" style="color:#4D4D4D;text-decoration:none;">${escHtml(sender.email)}</a>
                      ${sender.phone ? ` &nbsp;·&nbsp; ${escHtml(sender.phone)}` : ""}<br/>
                      <b style="color:#1A1A1A;">${escHtml(subline)}</b><br/>
                      1st Floor, C-Wing, MBC Park, G.B. Road, Kasarvadavli, Thane West 400 615<br/>
                      <a href="https://${escHtml(web)}" style="color:${blueText};text-decoration:none;">${escHtml(web)}</a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Minimal letterhead footer with real bottom-right watermark img -->
          <tr>
            <td style="padding:0 0 0 32px;font-family:${poppins};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="bottom" style="padding:0 16px 20px 0;">
                    <div style="border-top:1px solid #D5D5D5;padding-top:10px;font-size:10.5px;color:#6B6B6B;letter-spacing:0.06em;">
                      design <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                      build <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                      manage <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                      care <b style="color:#1A1A1A;">works</b>
                    </div>
                  </td>
                  <td align="right" valign="bottom" style="width:76px;padding:0;">
                    <img src="${escHtml(watermarkSrc)}" alt="" width="72" style="width:72px;height:auto;display:block;border:0;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body></html>`;
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const { brand, to, cc, subject, body, attachment } = parsed.data;
  const token = MOCK ? null : await getGraphToken();
  const sender = await resolveSenderProfile(token ?? null, s.user.name || s.user.email, s.user.email);
  const html = buildBrandedHtml(brand, subject, body, sender);

  const mailAttachments: Record<string, unknown>[] = [];
  if (attachment) {
    mailAttachments.push({
      "@odata.type": "#microsoft.graph.fileAttachment",
      name: attachment.name,
      contentType: attachment.contentType,
      contentBytes: attachment.contentBase64
    });
  }

  if (MOCK) {
    await audit(s.user.email, "m365.mail_drafted", to);
    return NextResponse.json({
      sent: false,
      mock: true,
      message: `Demo mode: branded email${attachment ? ` with ${attachment.name}` : ""} prepared (connect M365 Mail.Send to send live).`
    });
  }

  if (!token) {
    return NextResponse.json({ sent: false, message: "No Graph token found. Sign out and sign back in." }, { status: 401 });
  }

  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: "HTML", content: html },
        toRecipients: [{ emailAddress: { address: to } }],
        ...(cc ? { ccRecipients: [{ emailAddress: { address: cc } }] } : {}),
        ...(mailAttachments.length > 0 ? { attachments: mailAttachments } : {})
      },
      saveToSentItems: true
    })
  });

  if (res.ok) {
    await audit(s.user.email, "m365.mail_sent", to);
    return NextResponse.json({ sent: true, message: `Branded email sent to ${to} via your Outlook.` });
  }

  await audit(s.user.email, "m365.mail_drafted", to);
  return NextResponse.json({
    sent: false,
    needsConsent: res.status === 403,
    message:
      res.status === 403
        ? "Outlook Mail.Send permission is not consented yet (set ENABLE_M365_WRITE=true after admin consent). Your branded email is copied below."
        : `Graph returned ${res.status}. Email copied so you can send manually.`
  });
}

