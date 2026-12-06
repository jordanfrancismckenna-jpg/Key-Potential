#!/usr/bin/env node
/* Runs inside GitHub Actions: picks the right schedule for UK time, waits for 18:00, prints and emails the edition.
 * Never prints your data to the log — only counts and status lines. */
'use strict';
const fs = require('fs');
const { decrypt, engine, buildReport } = require('./report.js');

const env = process.env;
const london = (d = new Date()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { wd: p.weekday, h: +p.hour, m: +p.minute };
};
const offsetHours = () => { const now = new Date(); const l = london(now); let off = l.h - now.getUTCHours(); if (off < -12) off += 24; if (off > 12) off -= 24; return off; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function mailer() {
  const nodemailer = require('nodemailer');
  const host = env.SMTP_HOST || 'smtp.gmail.com', port = +(env.SMTP_PORT || 465);
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } });
}
async function send(subject, html, text) {
  if (!env.SMTP_USER || !env.SMTP_PASS) throw new Error('Missing SMTP_USER / SMTP_PASS secrets.');
  const t = await mailer();
  await t.sendMail({ from: `"The McKenna Gazette" <${env.SMTP_USER}>`, to: env.MAIL_TO || env.SMTP_USER, subject, html, text });
}

(async () => {
  const file = process.argv[2];
  if (env.TRIGGER === 'schedule') {
    // keep only the cron that is 17:40 in London right now (16:40 UTC in summer, 17:40 UTC in winter)
    const want = offsetHours() === 1 ? '40 16 * * 0' : '40 17 * * 0';
    if (env.SCHEDULE && env.SCHEDULE !== want) { console.log('Other clock-change slot — nothing to do.'); return; }
    const l = london();
    if (l.wd !== 'Sun') { console.log('Not Sunday in London — skipping.'); return; }
    const wait = ((18 - l.h) * 60 - l.m) * 60e3;
    if (wait > 0 && wait < 45 * 60e3) { console.log(`Waiting ${Math.round(wait / 60e3)} min for 18:00.`); await sleep(wait); }
  }
  let edition;
  try {
    if (!env.BACKUP_PASSPHRASE) throw new Error('Missing BACKUP_PASSPHRASE secret.');
    if (!fs.existsSync(file)) throw new Error('No backups/latest.json yet — open The Key once with cloud backup turned on.');
    const box = JSON.parse(fs.readFileSync(file, 'utf8'));
    let state;
    try { state = decrypt(box, env.BACKUP_PASSPHRASE); } catch (e) { throw new Error('The BACKUP_PASSPHRASE secret did not unlock your backup — it must be the passphrase you used when turning on backups.'); }
    const T = engine(state);
    edition = buildReport(T, box.at);
  } catch (e) {
    console.log('Could not print the edition:', e.message);
    await send('The McKenna Gazette — this week’s edition could not be printed', `<p style="font-family:Georgia,serif;font-size:15px">This week’s Gazette couldn’t be printed.</p><p style="font-family:Georgia,serif;font-size:15px"><b>Reason:</b> ${String(e.message).replace(/[<>&]/g, '')}</p><p style="font-family:Georgia,serif;font-size:13px;color:#666">Fix it in The Key → Settings → Weekly Gazette email, then use “Send a test edition”.</p>`, 'This week’s Gazette could not be printed: ' + e.message).catch((x) => console.log('Mail also failed:', x.message));
    process.exitCode = 1;
    return;
  }
  const subject = env.TRIGGER === 'workflow_dispatch' ? '[Test] ' + edition.subject : edition.subject;
  await send(subject, edition.html, edition.text);
  console.log('Edition sent.');
})().catch((e) => { console.log('Failed:', e.message); process.exitCode = 1; });
