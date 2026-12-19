#!/usr/bin/env node
/* The McKenna Gazette — Weekly Edition.
 * Decrypts the latest encrypted backup of The Key, runs the app's own engine (js/core.js) over it,
 * and renders an email-safe one-page edition (HTML + plain text).
 *
 * Usage:  BACKUP_PASSPHRASE=… node weekly/report.js <backup.json> [--out dir] [--now ISO]
 * Nothing is logged except counts; the decrypted data never leaves memory. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

/* ── decrypt (same scheme as the app: PBKDF2-SHA256 → AES-256-GCM, tag appended) ── */
function decrypt(box, pass) {
  if (!box || box.app !== 'thekey-backup') throw new Error('Not a The Key backup');
  const key = crypto.pbkdf2Sync(pass.trim(), Buffer.from(box.salt, 'base64'), box.iter || 600000, 32, 'sha256');
  const raw = Buffer.from(box.ct, 'base64'), tag = raw.subarray(raw.length - 16), ct = raw.subarray(0, raw.length - 16);
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(box.iv, 'base64'));
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString('utf8'));
}

/* ── run the app's engine in a sandbox with this state ── */
function engine(state, nowISO) {
  const NOW = nowISO ? Date.parse(nowISO) : Date.now();
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
  const store = { 'thekey:v1': JSON.stringify(state) };
  const sandbox = {
    console, Intl, Math, JSON, Date: FixedDate, setTimeout, clearTimeout,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { onLine: false }, alert() {}, atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    TextEncoder, TextDecoder, crypto: crypto.webcrypto, fetch: async () => ({ ok: false }), indexedDB: undefined,
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['js/gazette.js', 'js/data.js', 'js/core.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  const T = sandbox.TK;
  T.load();
  T.__courses = sandbox.TK_COURSES || [];
  return T;
}

/* ── compute the week ── */
const RING = { workout: 'Training', diet: 'Diet', reading: 'Reading', guitar: 'Guitar' };
const INK = { workout: '#b8392e', diet: '#1f6fb5', reading: '#2f7d4f', guitar: '#6b46b0' };
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
const gbp = (n) => (n == null ? '—' : (n < 0 ? '−£' : '£') + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 }));
const hm = (min) => { min = Math.round(min || 0); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sum = (l, f) => l.reduce((a, x) => a + (f ? f(x) : x), 0);

function compute(T, backupAt) {
  const S = T.S, today = T.today();
  const ws = T.startOfWeek(today), days = T.range(ws, T.addDays(ws, 6)).filter((d) => d <= today);
  const prevDays = T.range(T.addDays(ws, -7), T.addDays(ws, -1));
  const R = {};
  R.today = today; R.ws = ws; R.days = days; R.backupAt = backupAt;
  R.rings = days.map((d) => ({ d, r: T.rings(d), plan: T.planFor(d), type: T.dayType(d) }));
  R.av = T.ringAverages(days); R.pv = T.ringAverages(prevDays);
  R.allClosed = R.rings.filter((x) => T.RING_KEYS.every((k) => x.r[k].state === 'rest' || x.r[k].pct >= 1)).length;
  // time spent
  const inWeek = (d) => d >= ws && d <= today, inPrev = (d) => d >= prevDays[0] && d <= prevDays[6];
  const sess = S.sessions.filter((s) => inWeek(s.date)), runs = S.runs.filter((r) => inWeek(r.date));
  const gLog = ((S.guitar && S.guitar.log) || []);
  const t = (pred) => ({
    train: sum(S.sessions.filter((s) => pred(s.date)), (s) => T.sessionMinutes(s)) + sum(S.runs.filter((r) => pred(r.date)), (r) => +r.min || 0),
    study: sum(S.study.log.filter((x) => pred(x.date)), (x) => +x.min || 0),
    guitar: sum(gLog.filter((x) => pred(x.date)), (x) => +x.min || 0),
  });
  R.time = t(inWeek); R.prevTime = t(inPrev);
  R.time.total = R.time.train + R.time.study + R.time.guitar; R.prevTime.total = R.prevTime.train + R.prevTime.study + R.prevTime.guitar;
  R.rhythmMin = sum(gLog.filter((x) => inWeek(x.date) && x.src === 'rhythm'), (x) => +x.min || 0);
  R.studyByCourse = {};
  S.study.log.filter((x) => inWeek(x.date)).forEach((x) => { const c = x.course || 'other'; R.studyByCourse[c] = (R.studyByCourse[c] || 0) + (+x.min || 0); });
  R.perDay = days.map((d) => ({ d, train: sum(S.sessions.filter((s) => s.date === d), (s) => T.sessionMinutes(s)) + sum(S.runs.filter((r) => r.date === d), (r) => +r.min || 0), study: T.studyMinutes(d), guitar: T.guitarMinutes(d) }));
  // training
  R.gymPlanned = R.rings.filter((x) => x.plan.type === 'gym').length;
  // a planned gym day counts as done if its workout was logged that day or moved to another day that week
  const gymOk = (d) => T.sessionsOn(d).some((ss) => T.workSets(ss).length) || !!T.movedFor(d);
  R.gymDone = R.rings.filter((x) => x.plan.type === 'gym' && gymOk(x.d)).length;
  R.missedGym = R.rings.filter((x) => x.plan.type === 'gym' && !gymOk(x.d) && x.d < today).map((x) => x.d);
  R.free = !!(T.freeMode && T.freeMode());
  R.restDays = R.rings.filter((x) => x.r.workout.rest).length;
  R.blankTrain = R.rings.filter((x) => x.d < today && x.r.workout.state === 'unlogged').length;
  R.movedGym = R.rings.filter((x) => x.plan.type === 'gym' && T.movedFor(x.d)).map((x) => ({ planned: x.d, done: T.movedFor(x.d).date, name: T.movedFor(x.d).name }));
  R.sessions = sess.filter((ss) => T.workSets(ss).length).length;
  R.sets = sum(sess, (s) => T.workSets(s).length);
  R.runs = runs.length; R.km = Math.round(sum(runs, (r) => +r.km || 0) * 10) / 10; R.runMin = sum(runs, (r) => +r.min || 0); R.gymMin = sum(sess, (s) => T.sessionMinutes(s));
  R.prs = [];
  const seen = new Set();
  sess.forEach((s) => s.exercises.forEach((e) => {
    const k = e.name.trim().toLowerCase(); if (seen.has(k)) return; seen.add(k);
    const h = T.exerciseHistory(e.name), wk = h.filter((x) => inWeek(x.date)), before = h.filter((x) => x.date < ws);
    if (wk.length && before.length) { const b1 = Math.max(...wk.map((x) => x.best)), b0 = Math.max(...before.map((x) => x.best)); if (b0 > 0 && b1 > b0 + 0.01) R.prs.push({ n: e.name, from: Math.round(b0 * 10) / 10, to: Math.round(b1 * 10) / 10, top: Math.max(...wk.map((x) => x.top)) }); }
  }));
  // nutrition
  // Diet = adherence: an unticked planned meal means something off-plan was eaten (not that a meal was skipped).
  // Today only counts meals whose time has passed.
  const nowHM = T.londonNow().time; // the engine's clock (respects --now in tests)
  let planned = 0, onPlan = 0, perfect = 0, dayCount = 0;
  const slots = {};
  days.forEach((d) => {
    const items = T.mealsPlanned(d).filter((m) => d < today || (m.time || '00:00') <= nowHM);
    if (!items.length) return;
    dayCount++;
    const logs = T.mealLogs(d);
    let got = 0;
    items.forEach((m) => {
      const l = logs.find((x) => x.planned && (x.time === m.time || x.mealId === m.mealId));
      const v = l ? Math.min(l.portion ?? 1, 1) : 0;
      got += v;
      const k = (m.meal && m.meal.name) || m.mealId;
      (slots[k] = slots[k] || { name: k, time: m.time, n: 0, miss: 0 }).n++;
      if (v < 1) slots[k].miss++;
    });
    planned += items.length; onPlan += got;
    if (got >= items.length) perfect++;
  });
  const missed = Object.values(slots).filter((x) => x.miss).sort((a, b) => b.miss / b.n - a.miss / a.n || b.miss - a.miss);
  R.nut = { planned, onPlan: Math.round(onPlan * 10) / 10, adherence: planned ? onPlan / planned : null, perfect, dayCount, offPlanMeals: Math.round((planned - onPlan) * 10) / 10, extras: sum(days, (d) => T.mealLogs(d).filter((l) => !l.planned).length), worst: missed[0] || null, tg: S.nutrition.targets };
  const pd = prevDays.filter((d) => T.mealsPlanned(d).length);
  const pp = sum(pd, (d) => T.mealsPlanned(d).length), po = sum(pd, (d) => T.dietRing(d).onPlan || 0);
  R.nut.prevAdherence = pp ? po / pp : null;
  // money
  const sts = T.safeToSpend(today);
  const bank = (S.finance.bank || []).filter((r) => inWeek(r.date));
  const matched = new Set(Object.values(S.finance.overrides || {}).map((o) => o.bankId).filter(Boolean));
  R.money = {
    sts, hasAnchor: !!T.latestAnchor(today),
    spent: Math.round(-sum(bank.filter((r) => r.amount < 0), (r) => r.amount)), unplanned: Math.round(-sum(bank.filter((r) => r.amount < 0 && !matched.has(r.id)), (r) => r.amount)), bankRows: bank.length,
    lastImport: (S.finance.bank || []).reduce((a, r) => (r.date > a ? r.date : a), ''),
    next: T.occurrences(T.addDays(today, 1), T.addDays(today, 7)).filter((o) => o.amount < 0 && o.status !== 'paid'),
    nextIn: T.occurrences(T.addDays(today, 1), T.addDays(today, 7)).filter((o) => o.amount > 0),
  };
  R.money.nextTotal = Math.round(-sum(R.money.next, (o) => o.amount));
  // academy
  // reading time by book (what you pick in the log), plus course modules only where you've actually started the course
  const titleOf = (id) => { const c = (T.__courses || []).find((x) => x.id === id); return c ? c.title : id === 'other' || !id ? 'Other reading' : id; };
  R.books = Object.entries(R.studyByCourse).map(([id, min]) => ({ id, title: titleOf(id), min })).sort((a, b) => b.min - a.min);
  R.courses = (T.__courses || []).map((c) => ({ id: c.id, title: c.title, p: T.courseProgress(c.id), n: c.weeks.length })).filter((c) => c.p.read || c.p.lect || c.p.ans);
  // guitar & rhythm
  const RH = S.guitar && S.guitar.rhythm;
  R.guitarGoal = (S.guitar && S.guitar.goal) || 30;
  R.guitarDays = days.filter((d) => T.guitarMinutes(d) >= R.guitarGoal).length;
  if (RH) {
    const res = (RH.results || []).filter((r) => inWeek(r.date));
    const sc = (r) => (r.mic && r.mic.n ? r.mic.acc : r.self);
    const scored = res.map(sc).filter((x) => x != null);
    const by = {}; (RH.results || []).slice(-60).forEach((r) => { const s = sc(r); if (s == null) return; (r.cats || []).forEach((c) => (by[c] = by[c] || []).push(s)); });
    const weak = Object.entries(by).filter(([, l]) => l.length >= 2).map(([c, l]) => [c, sum(l) / l.length]).sort((a, b) => a[1] - b[1])[0];
    R.rhythm = { level: RH.level || 1, exercises: res.length, avg: scored.length ? sum(scored) / scored.length : null, daily: Object.keys(RH.daily || {}).filter((d) => inWeek(d) && RH.daily[d].done).length, weak: weak ? { cat: weak[0], score: weak[1] } : null, comfort: RH.comfort && RH.comfort[RH.level || 1] };
  }
  // lock-in, focus, quote
  R.cycle = T.cycleInfo(today);
  R.focusThis = (S.weekly || {})[ws] || null;
  R.focusNext = (S.weekly || {})[T.addDays(ws, 7)] || null;
  const wkNo = Math.floor(Date.parse(ws + 'T12:00:00Z') / (7 * 864e5));
  // the closing quote alternates week by week between these two
  R.quote = [{ text: 'Achievements are expressions of your Character rather than evidence of your worth.' }, { text: 'Abundance favors the persistent, not the deserving.' }][wkNo % 2];
  R.issue = wkNo - Math.floor(Date.parse((S.settings.trackingSince || ws) + 'T12:00:00Z') / (7 * 864e5)) + 1;
  // week ahead
  R.ahead = T.range(T.addDays(today, 1), T.addDays(today, 7)).map((d) => {
    const p = T.planFor(d);
    const tpl = p.templateId ? T.tpl(p.templateId) : null;
    if (T.freeMode && T.freeMode()) return { d, train: '', diet: (T.S.nutrition.plans[T.dayType(d)].label || '').replace(/ day$/i, ''), bills: R.money.next.filter((o) => o.date === d).concat(R.money.nextIn.filter((o) => o.date === d)) };
    return { d, train: p.type === 'gym' ? (tpl ? tpl.name : 'Gym') : p.type === 'run' ? `Run${p.target ? ` ${p.target} min` : ''}${p.optional ? ' (optional)' : ''}` : 'Rest', diet: (T.S.nutrition.plans[T.dayType(d)].label || '').replace(/ day$/i, ''), bills: R.money.next.filter((o) => o.date === d).concat(R.money.nextIn.filter((o) => o.date === d)) };
  });
  R.improve = improvements(T, R);
  R.wins = wins(T, R);
  R.headline = headline(R);
  return R;
}

function improvements(T, R) {
  const S = T.S, out = [];
  const dl = (k) => (R.av[k] != null && R.pv[k] != null ? R.av[k] - R.pv[k] : 0);
  const order = T.RING_KEYS.filter((k) => R.av[k] != null).sort((a, b) => R.av[a] - R.av[b]);
  for (const k of order) {
    if (R.av[k] >= 0.85) continue;
    const closed = R.av[k + 'Closed'], n = R.av[k + 'Days'];
    if (k === 'workout' && R.free) { if (R.blankTrain) out.push({ k, h: 'Log every day, even rest', b: `${R.blankTrain} day${R.blankTrain > 1 ? 's were' : ' was'} left blank this week. If it was a rest day, tap Rest on the Today tab: it closes the ring and keeps the record honest. If it wasn’t, a short session or a 30-minute run still fills it.`, score: R.av[k] }); else out.push({ k, h: 'Finish the sessions you start', b: `Training averaged ${pct(R.av[k])}: some sessions had sets left unticked. Tick each set as you finish it, or trim the template to what you really do.`, score: R.av[k] }); }
    else if (k === 'workout' && R.gymDone >= R.gymPlanned) out.push({ k, h: 'Finish every planned set', b: `All ${R.gymPlanned} gym sessions done${R.movedGym.length ? ` (${R.movedGym.map((m) => `${m.name} moved to ${DOW[T.weekday(m.done) === 0 ? 6 : T.weekday(m.done) - 1]}`).join(', ')})` : ''}, but the training ring averaged ${pct(R.av[k])}: some planned working sets weren't ticked. Tick each set as you finish it, or trim the template to what you really do.`, score: R.av[k] });
    else if (k === 'workout') out.push({ k, h: 'Show up for the planned sessions', b: `${R.gymDone}/${R.gymPlanned} gym days done${R.missedGym.length ? ` (missed ${R.missedGym.map((d) => DOW[T.weekday(d) === 0 ? 6 : T.weekday(d) - 1]).join(', ')})` : ''}. Pack the bag the night before and treat the session time as an appointment. On a bad day, do the first two exercises only — a partial ring beats an empty one.`, score: R.av[k] });
    if (k === 'diet') out.push({ k, h: 'Stick to the plan', b: `You stuck to the plan for ${pct(R.nut.adherence)} of meals this week (${R.nut.offPlanMeals} off-plan).${R.nut.worst ? ` The one that slips most is ${R.nut.worst.time ? R.nut.worst.time + ' ' : ''}${R.nut.worst.name} (${R.nut.worst.miss} of ${R.nut.worst.n}). Prepare it in advance or have it ready before you get hungry, so the plan is the easy option.` : ''}`, score: R.av[k] });
    if (k === 'reading') { const avg = Math.round(R.time.study / Math.max(1, R.days.length)); out.push({ k, h: 'Protect the reading half-hour', b: `Reading averaged ${avg} min a day against a ${S.settings.readingGoalMin || 30}-minute goal (${closed}/${n} days closed). Anchor it to something fixed — straight after dinner at 18:30 — and start with ten minutes; it usually becomes thirty.`, score: R.av[k] }); }
    if (k === 'guitar') out.push({ k, h: 'Little and often on the guitar', b: `${R.guitarDays}/${R.days.length} days at the ${R.guitarGoal}-minute goal (${hm(R.time.guitar)} in total). Leave the guitar out of its case and open the Rhythm Trainer’s daily challenge — it is seven minutes, start to finish.`, score: R.av[k] });
  }
  if (R.money.sts && R.money.sts.perDay < 10) out.push({ k: 'money', h: 'Money is tight until payday', b: `Safe to spend is ${gbp(R.money.sts.safe)} (${gbp(R.money.sts.perDay)} a day) until ${fmtD(R.money.sts.payday)}. Lowest projected point ${gbp(R.money.sts.lowest)} on ${fmtD(R.money.sts.lowestDate)}.`, score: 0.3 });
  if (R.rhythm && R.rhythm.weak && R.rhythm.weak.score < 0.65) out.push({ k: 'guitar', h: `Rhythm: work on ${R.rhythm.weak.cat}`, b: `Your weakest rhythm area scores ${pct(R.rhythm.weak.score)}. The trainer is already serving it more often; slow it to ${Math.max(50, (R.rhythm.comfort || 70) - 10)} BPM and count out loud.`, score: R.rhythm.weak.score + 0.3 });
  return out.sort((a, b) => a.score - b.score).slice(0, 3);
}
function wins(T, R) {
  const w = [];
  if (R.allClosed) w.push(`All rings closed on ${R.allClosed} day${R.allClosed > 1 ? 's' : ''}`);
  T.RING_KEYS.forEach((k) => { if (R.av[k] != null && R.pv[k] != null && R.av[k] - R.pv[k] >= 0.1) w.push(`${RING[k]} up ${Math.round((R.av[k] - R.pv[k]) * 100)} points on last week`); });
  R.prs.slice(0, 3).forEach((p) => w.push(`New best: ${p.n} (est. 1RM ${p.from} → ${p.to} kg)`));
  if (R.nut.perfect) w.push(`On plan all day on ${R.nut.perfect} day${R.nut.perfect > 1 ? 's' : ''}`);
  if (R.nut.adherence != null && R.nut.prevAdherence != null && R.nut.adherence - R.nut.prevAdherence >= 0.1) w.push(`Diet adherence up ${Math.round((R.nut.adherence - R.nut.prevAdherence) * 100)} points`);
  if (R.km) w.push(`${R.km} km run`);
  if (R.time.total > R.prevTime.total && R.prevTime.total) w.push(`${hm(R.time.total - R.prevTime.total)} more practice than last week`);
  if (R.rhythm && R.rhythm.daily) w.push(`${R.rhythm.daily} daily rhythm challenge${R.rhythm.daily > 1 ? 's' : ''}`);
  return w.slice(0, 5);
}
function headline(R) {
  const best = Object.entries(R.av).filter(([k, v]) => RING[k] && v != null).sort((a, b) => b[1] - a[1]);
  if (R.allClosed >= 5) return { h: `ALL FOUR RINGS CLOSED ON ${R.allClosed} DAYS`, s: 'A week of quiet discipline — the compound interest of small things done daily.' };
  if (R.prs.length >= 2 && (R.av.workout || 0) >= 0.6) return { h: `${R.prs.length} NEW PERSONAL BESTS IN THE GYM`, s: `Strength climbs as ${R.prs.slice(0, 2).map((p) => p.n).join(' and ')} move up.` };
  if (!best.length) return { h: 'A QUIET WEEK ON THE RECORD', s: 'Little was logged. Next week, write it down as it happens.' };
  const [bk, bv] = best[0], [wk, wv] = best[best.length - 1];
  if (bv - wv > 0.3) return { h: `${RING[bk].toUpperCase()} LEADS, ${RING[wk].toUpperCase()} LAGS`, s: `${RING[bk]} averaged ${pct(bv)}; ${RING[wk].toLowerCase()} managed ${pct(wv)}. The gap is the story of the week.` };
  const avg = best.reduce((a, [, v]) => a + v, 0) / best.length;
  return avg >= 0.8 ? { h: 'A STEADY, STRONG WEEK', s: `The four rings averaged ${pct(avg)}. Keep the rhythm; raise one bar.` } : { h: 'ROOM TO RISE', s: `The four rings averaged ${pct(avg)}. One better habit, repeated, changes the paper.` };
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtD = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return `${dd} ${MONTHS[m - 1].slice(0, 3)}`; };
const longD = (d) => { const [y, m, dd] = d.split('-').map(Number); const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; return `${wd} ${dd} ${MONTHS[m - 1]} ${y}`; };

/* ── render: email-safe HTML (tables, inline styles, system serif) ── */
function render(R) {
  const serif = "Georgia,'Times New Roman',Times,serif", sans = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const paper = '#f6f1e4', ink = '#1b1a17', rule = '#1b1a17', faint = '#6d675a';
  const H = (t, extra) => `<div style="font-family:${serif};font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${ink};border-bottom:1px solid ${rule};padding-bottom:3px;margin:16px 0 8px;${extra || ''}">${t}</div>`;
  const P = (t, extra) => `<p style="font-family:${serif};font-size:14px;line-height:1.5;color:${ink};margin:0 0 8px;${extra || ''}">${t}</p>`;
  const small = (t) => `<div style="font-family:${sans};font-size:11.5px;color:${faint};line-height:1.45">${t}</div>`;
  const bar = (v, col) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr><td style="height:7px;background:${col};width:${Math.max(2, Math.round((v || 0) * 100))}%"></td><td style="height:7px;background:#e3dccb"></td></tr></table>`;
  const dot = (r, col) => {
    if (r.rest) return `<span style="color:#2f9e5b;font-size:16px">●</span>`;
    if (r.state === 'rest') return `<span style="color:${faint};font-size:15px">–</span>`;
    if (r.state === 'future') return `<span style="color:#c9c1ad">·</span>`;
    const p = r.pct || 0, g = p >= 1 ? '●' : p >= 0.66 ? '◕' : p >= 0.33 ? '◑' : p > 0 ? '◔' : '○';
    return `<span style="color:${p > 0 ? col : '#b5ad98'};font-size:16px">${g}</span>`;
  };
  const delta = (k) => { if (R.av[k] == null || R.pv[k] == null) return ''; const d = Math.round((R.av[k] - R.pv[k]) * 100); return `<span style="font-family:${sans};font-size:11px;color:${d > 0 ? '#2f7d4f' : d < 0 ? '#b8392e' : faint}">${d > 0 ? '▲' : d < 0 ? '▼' : '='}${Math.abs(d) || ''}</span>`; };
  const stale = R.backupAt && (Date.parse(R.today + 'T18:00:00Z') - Date.parse(R.backupAt)) > 30 * 3600e3;

  const ringsTable = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-family:${sans}">
    <tr><td></td>${R.days.map((d, i) => `<td align="center" style="font-size:10.5px;color:${faint};padding:2px 0">${DOW[i]}</td>`).join('')}<td align="right" style="font-size:10.5px;color:${faint}">Avg</td></tr>
    ${['workout', 'diet', 'reading', 'guitar'].map((k) => `<tr style="border-top:1px solid #e3dccb"><td style="font-family:${serif};font-size:13px;color:${ink};padding:5px 0">${RING[k]}</td>${R.rings.map((x) => `<td align="center">${dot(x.r[k], INK[k])}</td>`).join('')}<td align="right" style="font-family:${serif};font-size:14px;font-weight:700;color:${INK[k]};white-space:nowrap">${pct(R.av[k])} ${delta(k)}</td></tr>`).join('')}
  </table>`;

  const timeRows = [['Training', R.time.train, R.prevTime.train, INK.workout], ['Study &amp; reading', R.time.study, R.prevTime.study, INK.reading], ['Guitar', R.time.guitar, R.prevTime.guitar, INK.guitar]];
  const maxT = Math.max(60, ...timeRows.map((r) => r[1]));
  const timeBlock = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${timeRows.map(([n, v, pv, col]) => `<tr><td style="font-family:${serif};font-size:13px;color:${ink};padding:4px 0;width:38%">${n}</td><td style="padding:4px 8px">${bar(v / maxT, col)}</td><td align="right" style="font-family:${sans};font-size:12.5px;color:${ink};white-space:nowrap;width:70px"><b>${hm(v)}</b></td></tr>`).join('')}
    <tr><td colspan="3" style="border-top:1px solid ${rule};padding-top:5px;font-family:${serif};font-size:13px;color:${ink}"><b>${hm(R.time.total)}</b> of deliberate practice${R.prevTime.total ? ` <span style="font-family:${sans};font-size:11.5px;color:${faint}">(last week ${hm(R.prevTime.total)})</span>` : ''}</td></tr></table>`;

  const kv = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows.filter(Boolean).map(([k, v]) => `<tr><td style="font-family:${serif};font-size:13px;color:${ink};padding:3px 0">${k}</td><td align="right" style="font-family:${sans};font-size:12.5px;color:${ink};padding:3px 0"><b>${v}</b></td></tr>`).join('')}</table>`;

  const training = kv([
    R.free ? ['Gym sessions', `${R.sessions} · ${hm(R.gymMin)}`] : ['Gym sessions', `${R.gymDone} / ${R.gymPlanned} · ${hm(R.gymMin)}`],
    ['Working sets', R.sets],
    R.runs ? ['Runs', `${R.runs} · ${hm(R.runMin)}${R.km ? ` · ${R.km} km` : ''}`] : ['Runs', '0'],
    ['Total training', hm(R.gymMin + R.runMin)],
    R.free ? ['Rest days', R.restDays] : null,
    R.free && R.blankTrain ? ['Days left blank', R.blankTrain] : null,
  ]) + (R.prs.length ? small('New bests: ' + R.prs.slice(0, 4).map((p) => `${esc(p.n)} ${p.top} kg`).join(' · ')) : '');
  const n = R.nut;
  const diet = n.planned ? kv([
    ['Stuck to the plan', `${pct(n.adherence)}${n.prevAdherence != null ? ` <span style="font-weight:400;color:${faint}">(last wk ${pct(n.prevAdherence)})</span>` : ''}`],
    ['Meals on plan', `${n.onPlan} / ${n.planned}`],
    ['Fully on-plan days', `${n.perfect} / ${n.dayCount}`],
  ]) + (n.worst ? small(`Slips most: ${esc(n.worst.time ? n.worst.time + ' · ' : '')}${esc(n.worst.name)} (${n.worst.miss}/${n.worst.n}).`) : small('Every planned meal eaten as written.')) : P('No meal plan this week.', `color:${faint}`);
  const m = R.money;
  const money = (m.hasAnchor && m.sts ? kv([
    ['Safe to spend', `${gbp(m.sts.safe)}`],
    ['Per day to payday', `${gbp(m.sts.perDay)} · ${m.sts.days} days`],
    ['Lowest point', `${gbp(m.sts.lowest)} · ${fmtD(m.sts.lowestDate)}`],
    m.bankRows ? ['Card spend (imported)', gbp(m.spent)] : null,
  ]) : P('Add a current bank balance in Finance to see safe-to-spend.', `color:${faint}`))
    + (m.next.length ? small(`Due next 7 days: ${m.next.slice(0, 6).map((o) => `${esc(o.name)} ${gbp(-o.amount)} (${fmtD(o.date)})`).join(' · ')}${m.next.length > 6 ? ` · +${m.next.length - 6} more` : ''} — <b>${gbp(m.nextTotal)}</b> in total.`) : small('No bills due in the next 7 days.'))
    + (m.bankRows === 0 && m.lastImport ? small(`Last bank import: ${fmtD(m.lastImport)}.`) : '');
  const academy = (R.books.length ? kv(R.books.map((b) => [`<i>${esc(b.title)}</i>`, hm(b.min)])) : P('No reading logged this week.', `color:${faint}`))
    + (R.courses.length ? small('Courses: ' + R.courses.map((c) => `${esc(c.title)} ${c.p.done}/${c.n} modules`).join(' · ')) : '');
  const guitar = kv([
    ['Days at goal', `${R.guitarDays} / ${R.days.length}`],
    R.rhythmMin ? ['Rhythm Trainer', hm(R.rhythmMin)] : null,
    R.rhythm ? ['Rhythm level', `${R.rhythm.level}${R.rhythm.avg != null ? ` · ${pct(R.rhythm.avg)} avg` : ''}`] : null,
    R.rhythm && R.rhythm.daily ? ['Daily challenges', R.rhythm.daily] : null,
  ]);

  const improve = R.improve.length ? R.improve.map((x, i) => `<tr><td valign="top" style="font-family:${serif};font-size:26px;line-height:1;color:${INK[x.k] || ink};padding:2px 10px 0 0;font-weight:700">${i + 1}</td><td style="padding-bottom:10px"><div style="font-family:${serif};font-size:15px;font-weight:700;color:${ink};margin-bottom:2px">${esc(x.h)}</div><div style="font-family:${serif};font-size:13.5px;line-height:1.5;color:${ink}">${esc(x.b)}</div></td></tr>`).join('') : `<tr><td>${P('Nothing flagged — every ring averaged 85% or better. Raise one target next week.')}</td></tr>`;
  const ahead = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-family:${sans};font-size:12px;color:${ink}">${R.ahead.map((a) => `<tr style="border-top:1px solid #e3dccb"><td style="padding:4px 0;width:58px;color:${faint}">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(a.d + 'T12:00:00Z').getUTCDay()]} ${+a.d.slice(8)}</td>${a.train ? `<td style="padding:4px 4px"><b>${esc(a.train)}</b></td>` : ''}<td style="padding:4px 4px;color:${faint}">${a.diet} diet day</td><td align="right" style="padding:4px 0">${a.bills.map((o) => `${esc(o.name)} <b>${gbp(Math.abs(o.amount))}</b>`).join('<br>')}</td></tr>`).join('')}</table>`;

  const col = (inner, padL, padR) => `<td class="col" valign="top" width="50%" style="width:50%;padding:0 ${padR || 0}px 0 ${padL || 0}px">${inner}</td>`;
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>The McKenna Gazette — Weekly Edition</title>
<style>@media (max-width:600px){.col{display:block!important;width:100%!important;padding:0!important}.mast{font-size:34px!important}.pad{padding:16px!important}}</style></head>
<body style="margin:0;padding:0;background:#e9e2d0">
<div style="display:none;max-height:0;overflow:hidden">${esc(R.headline.h)} · ${hm(R.time.total)} of practice · ${R.improve[0] ? esc(R.improve[0].h) : 'All rings strong'}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9e2d0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:${paper};border:1px solid #cfc6b0"><tr><td class="pad" style="padding:22px 26px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-family:${sans};font-size:10.5px;color:${faint};letter-spacing:1px;text-transform:uppercase">Weekly Edition · No. ${R.issue}</td><td align="right" style="font-family:${sans};font-size:10.5px;color:${faint};letter-spacing:1px;text-transform:uppercase">${R.cycle ? `${esc(R.cycle.name)} · Day ${R.cycle.day} of ${R.cycle.total}` : ''}</td></tr></table>
  <div class="mast" style="font-family:${serif};font-size:44px;line-height:1.05;font-weight:700;text-align:center;color:${ink};margin:8px 0 6px;letter-spacing:-0.5px">The McKenna Gazette</div>
  <div style="border-top:3px double ${rule};border-bottom:1px solid ${rule};padding:4px 0;text-align:center;font-family:${serif};font-size:12px;font-style:italic;color:${ink}">${longD(R.today)} · The week of ${fmtD(R.ws)} – ${fmtD(R.today)} · “All the news that fits in a week”</div>
  ${stale ? `<div style="background:#fbe9c6;border:1px solid #d9b36a;font-family:${sans};font-size:12px;color:#5c4210;padding:7px 10px;margin-top:10px">Figures are from your last backup on ${fmtD(R.backupAt.slice(0, 10))} — open The Key before 6pm on Sunday for a complete edition.</div>` : ''}
  <div style="font-family:${serif};font-size:27px;line-height:1.15;font-weight:700;color:${ink};text-align:center;margin:16px 0 6px">${esc(R.headline.h)}</div>
  ${P(esc(R.headline.s), 'text-align:center;font-style:italic;font-size:14.5px')}
  ${H('The Week in Rings')}${ringsTable}
  ${small('● closed · <span style="color:#2f9e5b">●</span> rest day logged · ◕◑◔ partial · ○ nothing logged · – unwell. Arrows compare with last week.')}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${col(H('Time Spent') + timeBlock, 0, 12)}${col(H('Wins of the Week') + (R.wins.length ? `<ul style="margin:0;padding-left:18px">${R.wins.map((w) => `<li style="font-family:${serif};font-size:13.5px;line-height:1.45;color:${ink};margin-bottom:3px">${esc(w)}</li>`).join('')}</ul>` : P('Log the week and the wins will be printed here.', `color:${faint}`)), 12, 0)}</tr></table>
  ${H('Where to Improve', 'border-bottom:2px solid ' + rule)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${improve}</table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${col(H('Training') + training, 0, 12)}${col(H('Diet') + diet, 12, 0)}</tr></table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${col(H('The Exchequer') + money, 0, 12)}${col(H('The Reading Room') + academy + H('Guitar') + guitar, 12, 0)}</tr></table>
  ${H('The Week Ahead')}${ahead}
  ${R.focusNext || R.focusThis ? `${H('Your Focus')}${R.focusThis ? P(`This week you said: <i>“${esc(R.focusThis)}”</i>`) : ''}${R.focusNext ? P(`Next week: <b>“${esc(R.focusNext)}”</b>`) : P('Set next week’s focus in Close the day → Week in review.', `color:${faint}`)}` : ''}
  ${R.quote ? `<div style="border-top:1px solid ${rule};border-bottom:1px solid ${rule};margin-top:16px;padding:12px 6px;text-align:center"><div style="font-family:${serif};font-size:16px;font-style:italic;line-height:1.45;color:${ink}">“${esc(R.quote.text || R.quote.q || '')}”</div>${R.quote.by || R.quote.a ? `<div style="font-family:${sans};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${faint};margin-top:6px">— ${esc(R.quote.by || R.quote.a)}</div>` : ''}</div>` : ''}
  <div style="font-family:${sans};font-size:10.5px;color:${faint};text-align:center;margin-top:12px;line-height:1.5">Printed from your encrypted backup of ${R.backupAt ? fmtD(R.backupAt.slice(0, 10)) + ' at ' + new Date(R.backupAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) : 'this week'} · The Key</div>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    `THE McKENNA GAZETTE — Weekly Edition No. ${R.issue}`, longD(R.today), '', R.headline.h, R.headline.s, '',
    'THE WEEK IN RINGS', ...['workout', 'diet', 'reading', 'guitar'].map((k) => `  ${RING[k].padEnd(9)} ${pct(R.av[k]).padStart(4)}  (${R.av[k + 'Closed'] || 0}/${R.av[k + 'Days'] || 0} closed)`), '',
    `TIME SPENT: ${hm(R.time.total)} — training ${hm(R.time.train)}, study ${hm(R.time.study)}, guitar ${hm(R.time.guitar)}`, '',
    'WHERE TO IMPROVE', ...R.improve.map((x, i) => `  ${i + 1}. ${x.h} — ${x.b}`), '',
    'WINS', ...R.wins.map((w) => '  • ' + w), '',
    'THE WEEK AHEAD', ...R.ahead.map((a) => `  ${a.d}  ${a.train} · ${a.diet}${a.bills.length ? ' · ' + a.bills.map((o) => `${o.name} ${gbp(Math.abs(o.amount))}`).join(', ') : ''}`),
  ].join('\n');
  return { html, text, subject: `The McKenna Gazette · Weekly Edition · ${fmtD(R.today)} — ${R.headline.h.charAt(0) + R.headline.h.slice(1).toLowerCase()}` };
}

/* ── main ── */
if (require.main === module) {
  const file = args.find((a) => !a.startsWith('--') && !(args[args.indexOf(a) - 1] || '').startsWith('--'));
  const pass = process.env.BACKUP_PASSPHRASE;
  if (!file || !pass) { console.error('Usage: BACKUP_PASSPHRASE=… node weekly/report.js <backup.json> [--out dir] [--now ISO]'); process.exit(2); }
  const box = JSON.parse(fs.readFileSync(file, 'utf8'));
  const state = decrypt(box, pass);
  const T = engine(state, opt('--now'));
  const out = buildReport(T, box.at);
  const dir = opt('--out') || '.';
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'gazette.html'), out.html);
  fs.writeFileSync(path.join(dir, 'gazette.txt'), out.text);
  fs.writeFileSync(path.join(dir, 'subject.txt'), out.subject);
  console.log('Edition written:', out.html.length, 'bytes of HTML');
}
function buildReport(T, backupAt) { const R = compute(T, backupAt); return render(R); }
module.exports = { decrypt, engine, compute, render, buildReport };
