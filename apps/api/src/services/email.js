// apps/api/src/services/email.js
import { Resend } from 'resend';
import { env } from '../config/env.js';

const resend = env.email.resendApiKey ? new Resend(env.email.resendApiKey) : null;

const escape = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Branded email layout (inline styles – email clients ignore <style>)
 * @param {{ heading: string, paragraphs: string[], button?: { label: string, url: string }, footnote?: string }} c
 */
export function layout({ heading, paragraphs, button, footnote }) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 14px;font-size:16px;line-height:24px;color:#2A3B52">${t}</p>`).join('');
  const btn = button
    ? `<p style="margin:24px 0"><a href="${escape(button.url)}" style="display:inline-block;background:#13233A;color:#F5F6F4;text-decoration:none;font-weight:600;font-size:16px;padding:14px 22px;border-radius:10px">${escape(button.label)}</a></p>`
    : '';
  const foot = footnote ? `<p style="margin:16px 0 0;font-size:13px;line-height:18px;color:#5B6675">${footnote}</p>` : '';
  return `<!doctype html><html><body style="margin:0;background:#F5F6F4;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6F4;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px;font-size:20px;font-weight:800;color:#13233A"><span style="display:inline-block;width:14px;height:10px;background:#F2C230;border-radius:0 3px 3px 0;margin-right:8px"></span>qup market</td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #DCE1DE;border-radius:12px;padding:28px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:30px;color:#13233A">${escape(heading)}</h1>${p}${btn}${foot}
</td></tr>
<tr><td style="padding:16px 4px;font-size:12px;color:#5B6675">Qup Market by Qup DA, Bergen. You get this email because you have an account on market.qupda.com.</td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * Send an email. Never throws – a failed email must not break an order or payment.
 * Without RESEND_API_KEY (local development) the email is printed to the console.
 */
export async function sendEmail({ to, subject, html, text }) {
  if (!to) return;
  // Demo users get no real email
  if (String(to).toLowerCase().endsWith('@demo.qupda.com')) return;
  if (!resend) {
    console.log(`📧 [dev email] to=${to} subject="${subject}"\n${text || ''}`);
    return;
  }
  try {
    const { error } = await resend.emails.send({
      from: env.email.from,
      to,
      subject,
      html,
      text,
      ...(env.email.replyTo ? { replyTo: env.email.replyTo } : {}),
    });
    if (error) console.error('Email failed:', error.message || error);
  } catch (err) {
    console.error('Email failed:', err.message);
  }
}

export { escape };
