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

function buildBrandedHtml(brand: "ITF" | "ISW", subject: string, bodyText: string, senderName: string) {
  const accent = "#2495D3";
  const navy = "#0B2A4A";
  const bg = brand === "ISW" ? "#F4F2EE" : "#F3F6F9";
  const subline = brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const escapedBody = bodyText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");

  return `
  <div style="background:${bg};padding:24px;font-family:Poppins,Arial,sans-serif;color:${navy};">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border-top:4px solid ${accent};padding:28px;">
      <div style="font-size:18px;font-weight:700;color:#1A6FA3;margin-bottom:4px;">Ina <span style="font-weight:300;">TechFM</span></div>
      <div style="font-size:12px;color:#4F6275;margin-bottom:20px;">${subline}</div>
      <h2 style="margin:0 0 14px;font-size:20px;font-weight:600;color:${navy};">${subject.replace(/</g, "&lt;")}</h2>
      <div style="font-size:14px;line-height:1.65;color:#3E5266;">${escapedBody}</div>
      <hr style="border:0;border-top:1px solid #E6ECF2;margin:24px 0 14px;" />
      <div style="font-size:12px;color:#4F6275;">
        Sent by <b>${senderName}</b> · ${COMPANY.legalName} · ${COMPANY.web}
      </div>
    </div>
  </div>`;
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const { brand, to, cc, subject, body, attachment } = parsed.data;
  const html = buildBrandedHtml(brand, subject, body, s.user.name || s.user.email);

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
        ...(attachment
          ? {
              attachments: [
                {
                  "@odata.type": "#microsoft.graph.fileAttachment",
                  name: attachment.name,
                  contentType: attachment.contentType,
                  contentBytes: attachment.contentBase64
                }
              ]
            }
          : {})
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

