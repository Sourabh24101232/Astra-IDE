import crypto from "crypto"

export const generateOtp = () => {
  return String(crypto.randomInt(100000, 1000000))
}

export const hashOtp = (otp) => {
  return crypto.createHash("sha256").update(String(otp)).digest("hex")
}

export const buildOtpEmailHtml = ({ name = "Developer", otp }) => {
  return `
    <!doctype html>
    <html lang="en">
      <body style="margin:0;padding:0;background-color:#0a0a0c;font-family:Arial,Helvetica,sans-serif;color:#e4e4e7;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
          <tr>
            <td align="center">
              <table width="480" cellpadding="0" cellspacing="0" style="background-color:#111113;border:1px solid #27272a;border-radius:16px;padding:32px;">
                <tr>
                  <td>
                    <h2 style="margin:0 0 8px;font-size:22px;color:#ffffff;">Astra IDE</h2>
                    <p style="margin:0 0 24px;font-size:13px;color:#a1a1aa;">Password Reset Verification</p>
                    <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#e4e4e7;">
                      Hi ${name},
                    </p>
                    <p style="margin:0 0 24px;font-size:14px;line-height:1.5;color:#a1a1aa;">
                      Use the following 6-digit verification code to reset your Astra IDE password. This code expires in <strong style="color:#ffffff;">10 minutes</strong>.
                    </p>
                    <div style="text-align:center;margin:0 0 24px;">
                      <span style="display:inline-block;padding:14px 28px;background-color:#18181b;border:1px solid #3f3f46;border-radius:12px;font-size:28px;font-weight:700;letter-spacing:8px;color:#ffffff;">
                        ${otp}
                      </span>
                    </div>
                    <p style="margin:0;font-size:12px;line-height:1.5;color:#71717a;">
                      If you did not request a password reset, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `
}
