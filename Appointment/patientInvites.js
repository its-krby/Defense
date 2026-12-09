const crypto = require('node:crypto');
const express = require('express');
const nodemailer = require('nodemailer');

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

const hashToken = token => crypto.createHash('sha256').update(String(token)).digest('hex');

// Sends real email when SMTP_* is set in .env. Otherwise it prints the link in the
// terminal so you can still test the whole flow on your own computer.
function createMailer(env = process.env) {
  const configured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  const port = Number(env.SMTP_PORT) || 465;
  const transport = configured
    ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }
    })
    : null;

  return {
    configured,
    async send({ to, subject, text, html, devLink }) {
      if (!transport) {
        console.log(`[DEV ONLY] Email is not configured, so nothing was sent to ${to}.`);
        console.log(`[DEV ONLY] Confirmation link: ${devLink}`);
        return { status: 'not-configured' };
      }
      await transport.sendMail({ from: env.MAIL_FROM || env.SMTP_USER, to, subject, text, html });
      return { status: 'sent' };
    }
  };
}

function page(title, bodyHtml) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  body{font-family:system-ui,Segoe UI,Arial,sans-serif;background:#f7faf8;color:#17302a;margin:0;display:grid;min-height:100vh;place-items:center;padding:24px}
  main{background:#fff;border:1px solid #d9e4df;border-radius:14px;max-width:460px;padding:32px;box-shadow:0 6px 24px rgba(0,0,0,.06)}
  h1{font-size:1.35rem;margin:0 0 12px} p{line-height:1.55;margin:0 0 16px}
  button,a.button{background:#1f7a5c;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:1rem;cursor:pointer;text-decoration:none;display:inline-block}
  .muted{color:#5b6f68;font-size:.92rem}
</style></head><body><main>${bodyHtml}</main></body></html>`;
}

function createPatientInvites({ invites, users, mailer, appUrl, clinicName, patientEmailMatches }) {
  const baseUrl = String(appUrl).replace(/\/+$/, '');
  const router = express.Router();

  router.use((request, response, next) => {
    response.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'"
    });
    next();
  });

  const failurePage = (response, status, message) => response.status(status).send(page(
    'Link not valid',
    `<h1>This link can't be used</h1><p>${escapeHtml(message)}</p><p class="muted">Please contact ${escapeHtml(clinicName)} and ask them to send a new confirmation email.</p>`
  ));

  async function findOpenInvite(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
    const invite = await invites.findOne({ tokenHash: hashToken(token) });
    if (!invite || invite.usedAt || invite.expiresAt <= new Date()) return null;
    return invite;
  }

  // Opening the link only shows a button. Nothing changes until the patient presses it,
  // so email scanners that pre-open links cannot approve an account by accident.
  router.get('/confirm', async (request, response, next) => {
    try {
      const token = request.query.token;
      const invite = await findOpenInvite(token);
      if (!invite) return failurePage(response, 400, 'This confirmation link is invalid, has expired, or was already used.');
      response.send(page('Confirm portal access', `
        <h1>Confirm your patient portal access</h1>
        <p>${escapeHtml(clinicName)} created a patient portal account for <strong>${escapeHtml(invite.email)}</strong>.</p>
        <p>Only continue if this is your email address and you are expecting this.</p>
        <form method="post" action="/auth/invite/confirm">
          <input type="hidden" name="token" value="${escapeHtml(token)}">
          <button type="submit">Yes, this is me</button>
        </form>
        <p class="muted" style="margin-top:16px">If you did not expect this, close this page. No access will be granted.</p>`));
    } catch (error) { next(error); }
  });

  router.post('/confirm', express.urlencoded({ extended: false, limit: '2kb' }), async (request, response, next) => {
    try {
      const token = request.body?.token;
      const open = await findOpenInvite(token);
      if (!open) return failurePage(response, 400, 'This confirmation link is invalid, has expired, or was already used.');

      // The patient record must still carry the same email the invitation was sent to.
      if (!patientEmailMatches(open.patientId, open.email)) {
        return failurePage(response, 400, "The email on this patient's record has changed since this message was sent.");
      }

      const existing = await users.findOne({ email: open.email });
      if (existing && existing.role !== 'patient') {
        return failurePage(response, 409, 'This email address is already used for a different type of account.');
      }
      if (existing && existing.patientId && existing.patientId !== open.patientId && existing.active === true) {
        return failurePage(response, 409, 'This email address is already linked to another patient record.');
      }

      // Use the link only once, even if two requests arrive together.
      const claimed = await invites.findOneAndUpdate(
        { tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } },
        { $set: { usedAt: new Date() } }
      );
      if (!claimed) return failurePage(response, 400, 'This confirmation link was already used.');

      const now = new Date();
      await users.updateOne(
        { email: open.email },
        {
          $set: { email: open.email, role: 'patient', patientId: open.patientId, active: true, approvedAt: now },
          $setOnInsert: { createdAt: now }
        },
        { upsert: true }
      );

      response.send(page('Access confirmed', `
        <h1>Thank you, you're confirmed</h1>
        <p>Your patient portal access is ready. Sign in with Google using <strong>${escapeHtml(open.email)}</strong>.</p>
        <p><a class="button" href="/Log%20in/login.html?role=patient">Go to sign in</a></p>`));
    } catch (error) { next(error); }
  });

  async function sendInvite({ patientId, email, name }) {
    const normalizedEmail = String(email).trim().toLowerCase();

    const recent = await invites.findOne({
      patientId,
      createdAt: { $gt: new Date(Date.now() - RESEND_COOLDOWN_MS) }
    });
    if (recent) return { status: 'cooldown' };

    // Only the newest link works. Older unused ones are removed.
    await invites.deleteMany({ patientId, usedAt: null });

    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    await invites.insertOne({
      tokenHash: hashToken(token),
      patientId,
      email: normalizedEmail,
      createdAt: now,
      expiresAt: new Date(now.getTime() + INVITE_TTL_MS),
      usedAt: null
    });

    const link = `${baseUrl}/auth/invite/confirm?token=${token}`;
    const firstName = String(name || '').trim().split(/\s+/)[0] || 'there';
    const text = [
      `Hello ${firstName},`,
      '',
      `${clinicName} created a patient portal account for this email address.`,
      'If this is you, confirm it using the link below (valid for 48 hours):',
      '',
      link,
      '',
      'After confirming, sign in with Google using this same email address.',
      'If you were not expecting this message, you can ignore it. No access will be granted.'
    ].join('\n');
    const html = `<p>Hello ${escapeHtml(firstName)},</p>
<p>${escapeHtml(clinicName)} created a patient portal account for this email address. If this is you, confirm it below (valid for 48 hours).</p>
<p><a href="${escapeHtml(link)}" style="background:#1f7a5c;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Review and confirm</a></p>
<p>After confirming, sign in with Google using this same email address.</p>
<p style="color:#5b6f68">If you were not expecting this message, you can ignore it. No access will be granted.</p>`;

    try {
      const result = await mailer.send({
        to: normalizedEmail,
        subject: `Confirm your ${clinicName} patient portal access`,
        text,
        html,
        devLink: link
      });
      return result;
    } catch (error) {
      console.error('Could not send the patient confirmation email:', error.message);
      await invites.deleteMany({ patientId, usedAt: null });
      return { status: 'failed' };
    }
  }

  // Used when a patient's email changes: the old address must lose access immediately.
  async function revokeAccess(patientId) {
    await users.updateMany({ patientId, role: 'patient' }, { $set: { active: false } });
    await invites.deleteMany({ patientId });
  }

  async function ensureIndexes() {
    await invites.createIndex({ tokenHash: 1 }, { unique: true });
    await invites.createIndex({ patientId: 1 });
    await invites.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }

  return { router, sendInvite, revokeAccess, ensureIndexes };
}

module.exports = { createMailer, createPatientInvites };
