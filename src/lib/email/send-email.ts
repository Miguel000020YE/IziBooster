import nodemailer from "nodemailer";

export interface SendEmailInput {
  to: string;
  recipientName?: string | null;
  subject: string;
  message: string;
}

export type SendEmailResult =
  | { ok: true; provider: "resend" | "smtp" }
  | { ok: false; code: "not_configured" | "send_failed"; error: string };

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildHtmlBody(recipientName: string | null | undefined, message: string) {
  const greeting = recipientName?.trim()
    ? `Bonjour ${escapeHtml(recipientName.trim())},`
    : "Bonjour,";
  const paragraphs = message
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `<p style="margin:0 0 10px;">${escapeHtml(line)}</p>` : "<br />"))
    .join("");

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f7f4ff;padding:24px;color:#120d26;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e9d5ff;border-radius:16px;padding:24px;">
        <div style="font-weight:800;font-size:18px;margin-bottom:16px;color:#120d26;">
          Izi<span style="color:#7c3aed;">Booster</span>
        </div>
        <p style="margin:0 0 12px;font-weight:600;">${greeting}</p>
        <div style="font-size:14px;line-height:1.6;color:#332b4d;">
          ${paragraphs}
        </div>
        <hr style="border:none;border-top:1px solid #ede9fe;margin:20px 0;" />
        <p style="margin:0;font-size:12px;color:#625b7a;">
          L&apos;&eacute;quipe IziBooster &bull; <a href="https://www.izibooster.site" style="color:#7c3aed;text-decoration:none;">www.izibooster.site</a>
        </p>
      </div>
    </div>
  `.trim();
}

export const DEFAULT_ADMIN_SENDER_EMAIL = "roblonde@izibooster.site";

export function getAdminSenderEmail(): string {
  const fromEnv = process.env.EMAIL_FROM?.trim();
  if (fromEnv) return fromEnv;
  const smtpUser = process.env.SMTP_USER?.trim();
  if (smtpUser && smtpUser.includes("@")) {
    return `IziBooster <${smtpUser}>`;
  }
  return `IziBooster <${DEFAULT_ADMIN_SENDER_EMAIL}>`;
}

export function isServerEmailConfigured(): boolean {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
  return hasResend || hasSmtp;
}

export async function sendAdminEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = getAdminSenderEmail();
  const html = buildHtmlBody(input.recipientName, input.message);

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [input.to],
          subject: input.subject,
          text: input.message,
          html,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        return {
          ok: false,
          code: "send_failed",
          error:
            data.message ||
            data.error ||
            `Échec Resend (${res.status}).`,
        };
      }

      return { ok: true, provider: "resend" };
    } catch (err) {
      return {
        ok: false,
        code: "send_failed",
        error:
          err instanceof Error ? err.message : "Erreur réseau Resend.",
      };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number.parseInt(process.env.SMTP_PORT || "587", 10) || 587;
  const smtpSecure =
    process.env.SMTP_SECURE?.trim().toLowerCase() === "true" ||
    smtpPort === 465;

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: fromAddress,
        to: input.to,
        subject: input.subject,
        text: input.message,
        html,
      });

      return { ok: true, provider: "smtp" };
    } catch (err) {
      return {
        ok: false,
        code: "send_failed",
        error:
          err instanceof Error ? err.message : "Échec d'envoi SMTP.",
      };
    }
  }

  return {
    ok: false,
    code: "not_configured",
    error:
      "Aucun service d'envoi serveur (SMTP ou Resend) n'est encore configuré dans Vercel.",
  };
}
