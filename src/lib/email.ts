import nodemailer from "nodemailer";

interface SendOtpOptions {
  to: string;
  otp: string;
  shopName?: string;
}

interface SendEmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail({ to, subject, text, html }: SendEmailOptions): Promise<boolean> {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"DINOVA" <${user || "noreply@dinova.com"}>`;

  if (!user || !pass || user.includes("your_email") || pass.includes("your_16_character")) {
    console.log("=================================================");
    console.log(`[DEV MODE] Email to: ${to}`);
    console.log(`[DEV MODE] Subject: ${subject}`);
    console.log(`[DEV MODE] Text: ${text}`);
    console.log("=================================================");
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({ from, to, subject, text, html });
    return true;
  } catch (error) {
    console.error("Failed to send email via SMTP:", error);
    return false;
  }
}

export async function sendOtpEmail({ to, otp, shopName = "DINOVA" }: SendOtpOptions): Promise<boolean> {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"DINOVA Orders" <${user || "noreply@dinova.com"}>`;

  // Fallback: If no real SMTP credentials provided, log to console for dev testing
  if (!user || !pass || user.includes("your_email") || pass.includes("your_16_character")) {
    console.log("=================================================");
    console.log(`[DEV MODE] OTP Email to: ${to}`);
    console.log(`[DEV MODE] OTP Code: ${otp}`);
    console.log(`[DEV MODE] Restaurant: ${shopName}`);
    console.log("=================================================");
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Your Verification Code</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a;">
          <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 24px; padding: 32px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="display: inline-block; background: #6d28d9; color: #ffffff; width: 56px; height: 56px; line-height: 56px; border-radius: 16px; font-weight: 800; font-size: 24px; letter-spacing: -1px;">
                D
              </div>
              <h2 style="font-size: 20px; font-weight: 800; margin-top: 12px; margin-bottom: 4px; color: #0f172a;">${shopName}</h2>
              <p style="font-size: 13px; color: #64748b; margin: 0;">Order Email Verification</p>
            </div>

            <div style="background-color: #f1f5f9; border-radius: 16px; padding: 20px; text-align: center; margin-bottom: 24px;">
              <p style="font-size: 12px; font-weight: 600; text-transform: uppercase; tracking: 1px; color: #64748b; margin: 0 0 8px 0;">Your Verification Code</p>
              <div style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #6d28d9; margin: 8px 0;">
                ${otp}
              </div>
              <p style="font-size: 12px; color: #64748b; margin: 8px 0 0 0;">Valid for <strong>10 minutes</strong></p>
            </div>

            <p style="font-size: 13px; color: #475569; line-height: 1.6; margin-bottom: 20px;">
              Please enter this 6-digit verification code to confirm your order at <strong>${shopName}</strong>. If you did not request this email, please ignore this message.
            </p>

            <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center;">
              <p style="font-size: 11px; color: #94a3b8; margin: 0;">Powered by DINOVA Digital Menus</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await transporter.sendMail({
      from,
      to,
      subject: `${otp} is your verification code for ${shopName}`,
      html,
    });

    return true;
  } catch (error) {
    console.error("Failed to send OTP email via SMTP:", error);
    return false;
  }
}
