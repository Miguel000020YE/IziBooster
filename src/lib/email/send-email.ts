import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer";
import type Mail from "nodemailer/lib/mailer";

export interface SendEmailInput {
  to: string;
  recipientName?: string | null;
  subject: string;
  message: string;
}

export type SendEmailResult =
  | { ok: true; provider: "resend" | "smtp"; savedToSentFolder: boolean }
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

export function getAdminContactInboxEmail(): string {
  const contactEnv = process.env.ADMIN_CONTACT_EMAIL?.trim();
  if (contactEnv) return contactEnv;
  const smtpUser = process.env.SMTP_USER?.trim();
  if (smtpUser && smtpUser.includes("@")) {
    return smtpUser;
  }
  return DEFAULT_ADMIN_SENDER_EMAIL;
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

function resolveImapConfig() {
  if (process.env.IMAP_SAVE_SENT?.trim().toLowerCase() === "false") {
    return null;
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const imapHost =
    process.env.IMAP_HOST?.trim() ||
    (smtpHost && /^smtp\./i.test(smtpHost)
      ? smtpHost.replace(/^smtp\./i, "imap.")
      : "");
  const imapUser =
    process.env.IMAP_USER?.trim() || process.env.SMTP_USER?.trim() || "";
  const imapPass =
    process.env.IMAP_PASS?.trim() || process.env.SMTP_PASS?.trim() || "";

  if (!imapHost || !imapUser || !imapPass) {
    return null;
  }

  const imapPort = Number.parseInt(process.env.IMAP_PORT || "993", 10) || 993;
  const imapSecure =
    process.env.IMAP_SECURE?.trim().toLowerCase() !== "false";

  return {
    host: imapHost,
    port: imapPort,
    secure: imapSecure,
    user: imapUser,
    pass: imapPass,
  };
}

async function appendCopyToImapSentFolder(
  mailOptions: Mail.Options
): Promise<boolean> {
  const cfg = resolveImapConfig();
  if (!cfg) return false;

  let client: ImapFlow | null = null;
  try {
    const rawBuffer = await new MailComposer(mailOptions).compile().build();

    client = new ImapFlow({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      logger: false,
    });

    await client.connect();
    const mailboxes = await client.list();
    const sentBox =
      mailboxes.find(
        (m) => m.specialUse === "\\Sent" || m.flags?.has("\\Sent")
      ) ??
      mailboxes.find((m) =>
        /(^|[./])(sent|envoy[eé]s?)$/i.test(m.path.trim())
      );

    const candidatePaths = Array.from(
      new Set([sentBox?.path, "INBOX.Sent", "Sent"].filter(Boolean) as string[])
    );

    for (const targetPath of candidatePaths) {
      try {
        await client.append(targetPath, rawBuffer, ["\\Seen"], new Date());
        return true;
      } catch {
        // Essaie le chemin de dossier suivant si le serveur utilise un autre nom
      }
    }

    return false;
  } catch {
    return false;
  } finally {
    if (client) {
      try {
        await client.logout();
      } catch {
        client.close();
      }
    }
  }
}

export async function sendAdminEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = getAdminSenderEmail();
  const html = buildHtmlBody(input.recipientName, input.message);
  const now = new Date();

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
        id?: string;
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

      const savedToSentFolder = await appendCopyToImapSentFolder({
        from: fromAddress,
        to: input.to,
        subject: input.subject,
        text: input.message,
        html,
        date: now,
        messageId: data.id ? `<${data.id}@izibooster.site>` : undefined,
      });

      return { ok: true, provider: "resend", savedToSentFolder };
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

      const mailOptions: Mail.Options = {
        from: fromAddress,
        to: input.to,
        subject: input.subject,
        text: input.message,
        html,
        date: now,
      };

      const info = await transporter.sendMail(mailOptions);
      const savedToSentFolder = await appendCopyToImapSentFolder({
        ...mailOptions,
        messageId: info.messageId,
      });

      return { ok: true, provider: "smtp", savedToSentFolder };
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

export interface InboundContactInput {
  senderName?: string | null;
  senderEmail: string;
  subject: string;
  message: string;
  orderIds?: string | null;
  userId?: string | null;
  source?: string;
}

function buildInboundContactHtml(input: InboundContactInput): string {
  const rows = [
    ["Expéditeur", input.senderName?.trim() || "Visiteur / Client"],
    ["E-mail de réponse", input.senderEmail],
    input.orderIds?.trim()
      ? ["Commande(s)", input.orderIds.trim()]
      : null,
    input.userId ? ["ID compte", input.userId] : null,
    input.source ? ["Origine", input.source] : null,
  ].filter(Boolean) as Array<[string, string]>;

  const metaHtml = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 8px 4px 0;font-weight:600;color:#625b7a;white-space:nowrap;">${escapeHtml(
          k
        )} :</td><td style="padding:4px 0;color:#120d26;">${escapeHtml(v)}</td></tr>`
    )
    .join("");

  const paragraphs = input.message
    .split(/\r?\n/)
    .map((line) =>
      line.trim()
        ? `<p style="margin:0 0 10px;">${escapeHtml(line)}</p>`
        : "<br />"
    )
    .join("");

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f7f4ff;padding:24px;color:#120d26;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e9d5ff;border-radius:16px;padding:24px;">
        <div style="font-weight:800;font-size:18px;margin-bottom:12px;color:#120d26;">
          Izi<span style="color:#7c3aed;">Booster</span> — Nouveau message utilisateur
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;background:#faf8ff;border-radius:10px;padding:10px;">
          ${metaHtml}
        </table>
        <p style="margin:0 0 8px;font-weight:700;font-size:14px;color:#120d26;">
          Sujet : ${escapeHtml(input.subject)}
        </p>
        <div style="font-size:14px;line-height:1.6;color:#332b4d;border-top:1px solid #ede9fe;padding-top:12px;">
          ${paragraphs}
        </div>
        <hr style="border:none;border-top:1px solid #ede9fe;margin:20px 0;" />
        <p style="margin:0;font-size:12px;color:#625b7a;">
          Cliquez simplement sur « Répondre » pour écrire directement à ${escapeHtml(input.senderEmail)}.
        </p>
      </div>
    </div>
  `.trim();
}

export async function sendInboundContactEmail(
  input: InboundContactInput
): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = getAdminSenderEmail();
  const adminInbox = getAdminContactInboxEmail();
  const mailSubject = `[Contact IziBooster] ${input.subject}`;
  const textBody = [
    `Nouveau message reçu sur IziBooster`,
    `Expéditeur : ${input.senderName?.trim() || "Visiteur / Client"} <${input.senderEmail}>`,
    input.orderIds?.trim() ? `Commande(s) : ${input.orderIds.trim()}` : null,
    input.userId ? `ID compte : ${input.userId}` : null,
    `Sujet : ${input.subject}`,
    "",
    input.message,
  ]
    .filter((v) => v !== null)
    .join("\n");
  const html = buildInboundContactHtml(input);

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
          to: [adminInbox],
          reply_to: input.senderEmail,
          subject: mailSubject,
          text: textBody,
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
            data.message || data.error || `Échec Resend (${res.status}).`,
        };
      }

      return { ok: true, provider: "resend", savedToSentFolder: false };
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
        to: adminInbox,
        replyTo: input.senderName?.trim()
          ? `"${input.senderName.trim().replace(/"/g, "")}" <${input.senderEmail}>`
          : input.senderEmail,
        subject: mailSubject,
        text: textBody,
        html,
      });

      return { ok: true, provider: "smtp", savedToSentFolder: false };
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
