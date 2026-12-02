const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

export const buildEmailVerificationEmail = ({
    recipientName,
    verifyUrl,
    expiresInHours = 24,
}) => {
    const safeName = recipientName ? String(recipientName).trim() : "Guest";
    const escapedName = escapeHtml(safeName);
    const escapedUrl = escapeHtml(verifyUrl);

    const subject = "Verify Your Forno & Foglia Account";

    const text = [
        "Forno & Foglia — Email Verification",
        "",
        `Hello ${safeName},`,
        "",
        "Thank you for creating an account with Forno & Foglia.",
        "Please verify your email address by opening the link below:",
        "",
        verifyUrl,
        "",
        `This verification link expires in ${expiresInHours} hours and can only be used once.`,
        "",
        "If you did not create this account, you can safely ignore this email.",
    ].join("\n");

    const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#F7F2E9;color:#24221F;font-family:'DM Sans',Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#FFFCF7;border:1px solid #DFD6C5;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background-color:#2D2621;padding:24px 28px;color:#FFFCF7;">
          <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#E2B65D;font-weight:600;">Forno &amp; Foglia</p>
          <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:24px;font-weight:600;color:#FFFCF7;">Verify Your Email</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello ${escapedName},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#5C574F;">
            Welcome to Forno &amp; Foglia. Please confirm your email address so you can sign in and place wood-fired pizza orders:
          </p>
          <p style="margin:0 0 24px;">
            <a href="${escapedUrl}" style="display:inline-block;background-color:#355847;color:#FFFCF7;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">
              Verify Email Address
            </a>
          </p>
          <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#5C574F;">
            This verification link expires in <strong>${escapeHtml(expiresInHours)} hours</strong> and can only be used once.
          </p>
          <p style="margin:0 0 20px;font-size:12px;line-height:1.5;color:#879078;word-break:break-all;">
            If the button does not work, copy and paste this link into your browser:<br />
            ${escapedUrl}
          </p>
          <div style="border-top:1px solid #DFD6C5;padding-top:16px;font-size:12px;line-height:1.5;color:#5C574F;">
            <strong>Didn&apos;t sign up?</strong> If you did not create a Forno &amp; Foglia account, you can safely ignore this email.
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

    return { subject, text, html };
};
