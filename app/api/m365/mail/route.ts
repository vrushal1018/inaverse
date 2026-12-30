import { NextResponse } from "next/server";
import { readFileSync } from "fs";
import path from "path";
import { z } from "zod";
import { getSession, getGraphToken } from "@/lib/session";
import { audit } from "@/lib/store";
import { COMPANY, ISW_BRAND, MOCK } from "@/lib/config";

let cachedLogoBase64: string | null = null;
function getLogoBase64(): string | null {
  if (cachedLogoBase64 !== null) return cachedLogoBase64 || null;
  try {
    cachedLogoBase64 = readFileSync(path.join(process.cwd(), "public", "ina-techfm-logo.png")).toString("base64");
    return cachedLogoBase64;
  } catch {
    cachedLogoBase64 = "";
    return null;
  }
}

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

function buildBrandedHtml(
  brand: "ITF" | "ISW",
  subject: string,
  bodyText: string,
  senderName: string,
  senderEmail: string,
  useInlineLogo = false
) {
  const accent = "#2495D3";
  const blueText = "#1A6FA3";
  const navy = "#0B2A4A";
  const bg = brand === "ISW" ? "#F4F2EE" : "#F3F6F9";
  const subline = brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const escapedSubject = escHtml(subject);
  const escapedBody = escHtml(bodyText).replace(/\n/g, "<br/>");
  const logoSrc = useInlineLogo
    ? "cid:itf-logo"
    : `${process.env.NEXTAUTH_URL || "https://inaverse.vercel.app"}/ina-techfm-logo.png`;
  const dateLabel = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapedSubject}</title></head>
<body style="margin:0;padding:0;background:${bg};font-family:Poppins,Calibri,Arial,sans-serif;color:${navy};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${bg};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#FFFFFF;border:1px solid #DCE4EC;border-top:4px solid ${accent};">
          <!-- Header with official logo -->
          <tr>
            <td style="padding:18px 28px;border-bottom:1px solid #E6ECF2;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="${escHtml(logoSrc)}" alt="Ina TechFM" height="36" style="height:36px;width:auto;display:block;border:0;" />
                  </td>
                  <td align="right" style="font-size:12px;color:#4F6275;">
                    <a href="https://${escHtml(COMPANY.web)}" style="color:${blueText};text-decoration:none;">${escHtml(COMPANY.web)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Proposal-style hero band -->
          <tr>
            <td style="background:${bg};padding:24px 28px;border-bottom:1px solid #E6ECF2;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="top">
                    <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${blueText};font-weight:600;margin-bottom:6px;">
                      ${escHtml(subline)}
                    </div>
                    <h2 style="margin:0 0 8px;font-size:21px;font-weight:700;line-height:1.25;color:${navy};">${escapedSubject}</h2>
                    <div style="font-size:12px;color:#4F6275;">
                      From <b style="color:${navy};">${escHtml(senderName)}</b> &nbsp;·&nbsp; ${escHtml(dateLabel)}
                    </div>
                  </td>
                  <td valign="middle" align="right" style="width:165px;padding-left:12px;">
                    <div style="display:inline-block;background:${navy};color:#FFFFFF;font-size:9px;font-weight:600;padding:6px 10px;letter-spacing:0.04em;text-align:center;">
                      ${escHtml(COMPANY.badge)}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Email message body -->
          <tr>
            <td style="padding:28px;font-size:14px;line-height:1.7;color:#3E5266;">
              ${escapedBody}
              <div style="margin-top:24px;padding-top:14px;border-top:1px solid #E6ECF2;font-size:13px;color:${navy};">
                Warm regards,<br/>
                <b>${escHtml(senderName)}</b><br/>
                <span style="font-size:12px;color:#4F6275;">${escHtml(senderEmail)} · ${escHtml(COMPANY.legalName)}</span>
              </div>
            </td>
          </tr>

          <!-- Signature blue tagline band -->
          <tr>
            <td style="background:${blueText};color:#FFFFFF;padding:14px 28px;font-size:12px;text-align:center;">
              Empowering people, <b>enriching assets.</b>
            </td>
          </tr>

          <!-- Dark navy footer -->
          <tr>
            <td style="background:${navy};color:#D3DEE9;padding:16px 28px;font-size:11px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td><b style="color:#FFFFFF;">${escHtml(COMPANY.legalName)}</b></td>
                  <td align="right">${escHtml(COMPANY.web)}</td>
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
  const logoBase64 = getLogoBase64();
  const html = buildBrandedHtml(brand, subject, body, s.user.name || s.user.email, s.user.email, Boolean(logoBase64));

  const mailAttachments: Record<string, unknown>[] = [];
  if (logoBase64) {
    mailAttachments.push({
      "@odata.type": "#microsoft.graph.fileAttachment",
      name: "ina-techfm-logo.png",
      contentType: "image/png",
      contentBytes: logoBase64,
      isInline: true,
      contentId: "itf-logo"
    });
  }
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

  const token = await getGraphToken();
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

