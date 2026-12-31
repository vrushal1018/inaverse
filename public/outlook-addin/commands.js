/* Headless Outlook event-based handler: auto-applies Ina letterhead on New Mail compose. */
const INA_BASE = "https://inaverse.vercel.app";

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAutoLetterhead(name, email) {
  const logo = `${INA_BASE}/ina-techfm-logo.png`;
  const wm = `${INA_BASE}/ina-i-watermark.png`;
  const web = "inatechfm.com";
  const poppins = "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;padding:20px 10px;font-family:${poppins};">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#FFFFFF;border:1px solid #E1E6EC;font-family:${poppins};">
        <tr><td style="padding:22px 30px 14px;font-family:${poppins};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td valign="middle"><img src="${logo}" alt="Ina TechFM" height="36" style="height:36px;width:auto;display:block;border:0;" /></td>
              <td align="right" valign="middle" style="font-size:11px;line-height:1.55;color:#4D4D4D;font-family:${poppins};">
                ${email ? `<a href="mailto:${escHtml(email)}" style="color:#1A6FA3;text-decoration:none;">${escHtml(email)}</a><br/>` : ""}
                <a href="https://${web}" style="color:#4D4D4D;text-decoration:none;">${web}</a>
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 30px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="width:56px;height:3px;background:#2495D3;font-size:1px;line-height:1px;">&nbsp;</td>
              <td style="height:1px;border-bottom:1px solid #D5D5D5;font-size:1px;line-height:1px;">&nbsp;</td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:24px 30px 18px;font-size:13.5px;line-height:1.75;color:#1A1A1A;font-family:${poppins};">
          <p style="margin:0;">&nbsp;</p>
        </td></tr>
        <tr><td style="padding:8px 30px 24px;font-family:${poppins};">
          <table role="presentation" cellpadding="0" cellspacing="0" style="border-left:3px solid #2495D3;">
            <tr><td style="padding-left:14px;font-family:${poppins};">
              <div style="font-size:12px;color:#4D4D4D;margin-bottom:4px;">Warm regards,</div>
              <div style="font-size:15px;font-weight:700;color:#0B2A4A;line-height:1.3;">${escHtml(name || "Team Ina")}</div>
              <div style="font-size:11.5px;color:#4D4D4D;line-height:1.65;margin-top:6px;">
                ${email ? `<a href="mailto:${escHtml(email)}" style="color:#4D4D4D;text-decoration:none;">${escHtml(email)}</a><br/>` : ""}
                <b style="color:#1A1A1A;">Ina TechFM Global Solution Pvt. Ltd.</b><br/>
                1st Floor, C-Wing, MBC Park, G.B. Road, Kasarvadavli, Thane West 400 615<br/>
                <a href="https://${web}" style="color:#1A6FA3;text-decoration:none;">${web}</a>
              </div>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 0 0 30px;font-family:${poppins};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td valign="bottom" style="padding:0 16px 18px 0;">
                <div style="border-top:1px solid #D5D5D5;padding-top:10px;font-size:10.5px;color:#6B6B6B;letter-spacing:0.06em;">
                  design <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                  build <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                  manage <b style="color:#1A1A1A;">works</b> &nbsp;&nbsp;&nbsp;
                  care <b style="color:#1A1A1A;">works</b>
                </div>
              </td>
              <td align="right" valign="bottom" style="width:76px;padding:0;">
                <img src="${wm}" alt="" width="72" style="width:72px;height:auto;display:block;border:0;" />
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </td></tr>
  </table>`;
}

function onNewMessageCompose(event) {
  try {
    const profile = Office.context.mailbox?.userProfile || {};
    const html = buildAutoLetterhead(profile.displayName || "", profile.emailAddress || "");
    Office.context.mailbox.item.body.setAsync(
      html,
      { coercionType: Office.CoercionType.Html },
      () => event.completed()
    );
  } catch (_) {
    event.completed();
  }
}

Office.initialize = function () {};
Office.onReady(() => {
  Office.actions.associate("onNewMessageCompose", onNewMessageCompose);
});
