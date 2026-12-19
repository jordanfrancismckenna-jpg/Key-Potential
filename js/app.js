/* The Key — UI layer. Vanilla JS, hash routing, event delegation. */
(function () {
  const T = window.TK;
  const FIRST_RUN = (() => { try { return !localStorage.getItem(T.KEY); } catch (e) { return true; } })();
  let S = T.load();
  const h = T.esc;
  const $app = document.getElementById('app');
  const $ov = document.getElementById('overlay');
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const RING = { workout: 'Workout', diet: 'Diet', reading: 'Reading', guitar: 'Guitar' };
  const RK = T.RING_KEYS;
  const ui = { calMonth: T.today().slice(0, 7), calView: 'month', trainTab: 'today', finTab: 'overview', nutTab: 'day', nutDate: null, progWeek: null, theme: 'justice', histEx: null, sheet: null };

  /* ---------------- small helpers ---------------- */
  const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
  const save = () => T.save();
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
  function setPath(obj, path, val) { const ks = path.split('.'); let o = obj; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
  function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
  let saveT; const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 400); };
  const greeting = () => { const hr = +T.londonNow().time.slice(0, 2); return hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; };
  const icon = {
    gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    lock: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    key: '<svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="#d4a64a" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="16" r="6"/><path d="M17 16h12M25 16v4M29 16v3"/></svg>',
  };
  const top = (title, { back, eyebrow, right = '' } = {}) => `<div class="topbar"><div class="grow">${back ? `<button class="back" data-a="back" data-to="${h(back)}">‹ Back</button>` : ''}${eyebrow ? `<div class="eyebrow">${h(eyebrow)}</div>` : ''}<h1>${title}</h1></div>${right}</div>`;

  /* ---------------- rings SVG ---------------- */
  function ringSVG(rg, size = 120, w = 11, anim = false) {
    const n = RK.length; w = n > 3 ? w * 0.8 : w;
    const gap = w > 7 ? 2.2 : 1.4;
    const radii = RK.map((_, i) => 50 - w / 2 - i * (w + gap));
    let s = `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">`;
    RK.forEach((k, i) => {
      const r = radii[i], C = 2 * Math.PI * r, x = rg[k], col = x.rest ? 'var(--rest)' : `var(--${k})`;
      if (x.state === 'rest') s += `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-opacity=".45" stroke-width="${w * 0.5}" stroke-dasharray="${C / 24} ${C / 24}"/>`;
      else s += `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-opacity="${x.state === 'future' ? 0.06 : 0.18}" stroke-width="${w}"/>`;
      if (x.pct > 0) s += `<circle class="${anim || size >= 100 ? 'arc' : ''}" style="--c:${C.toFixed(1)}" cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(x.pct, 0.02))}" transform="rotate(-90 50 50)"/>`;
    });
    return s + '</svg>';
  }
  // what the day's training was (free mode) or what the schedule says
  function trainLabel(d) {
    const plan = T.planFor(d);
    if (T.freeMode()) {
      const ss = T.sessionsOn(d).filter((x) => T.workSets(x).length), rs = T.runsOn(d);
      if (ss.length || rs.length) return [...ss.map((x) => x.name), ...rs.map((r) => `${r.type || 'Run'} ${r.min} min`)].join(' + ');
      return plan.status === 'rest' ? 'Rest day' : plan.status === 'ill' ? 'Unwell' : d > T.today() ? '—' : 'Not logged yet';
    }
    return plan.type === 'gym' ? (T.tpl(plan.templateId)?.name || 'Gym') : plan.type === 'run' ? (plan.label || 'Run') : (plan.label || 'Rest day');
  }
  function ringLegend(rg) {
    return RK.map((k) => {
      const x = rg[k];
      const v = x.rest ? 'Rest ✓' : x.state === 'rest' ? 'Rest' : x.state === 'future' ? '—' : pct(x.pct);
      return `<div class="item"><span class="dot" style="background:${x.rest ? 'var(--rest)' : `var(--${k})`}"></span><div class="grow"><div class="lbl">${RING[k]}</div><div class="small muted">${h(x.detail || (x.state === 'unlogged' ? 'Not logged yet' : ''))}</div></div><div class="v" style="color:var(--${k})">${v}</div></div>`;
    }).join('');
  }

  /* ---------------- charts (tiny, dependency-free) ---------------- */
  function lineChart(pts, { color = 'var(--gold)', h: H = 140, fmt = (v) => v, ref = null } = {}) {
    const P = pts.filter((p) => p.y != null);
    if (P.length < 2) return '<div class="empty small">Not enough data yet — log at least two entries.</div>';
    const W = 320, pad = 26;
    let ys = P.map((p) => p.y); if (ref != null) ys.push(ref);
    let lo = Math.min(...ys), hi = Math.max(...ys); if (lo === hi) { lo -= 1; hi += 1; }
    const X = (i) => pad + (i / (pts.length - 1)) * (W - pad - 6), Y = (v) => 8 + (1 - (v - lo) / (hi - lo)) * (H - 30);
    const d = pts.map((p, i) => (p.y == null ? null : [X(i), Y(p.y)])).filter(Boolean).map((xy, i) => (i ? 'L' : 'M') + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1)).join(' ');
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`;
    s += `<text x="2" y="${Y(hi) + 4}" fill="var(--faint)" font-size="9">${h(fmt(hi))}</text><text x="2" y="${Y(lo) + 4}" fill="var(--faint)" font-size="9">${h(fmt(lo))}</text>`;
    s += `<line x1="${pad}" x2="${W}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="var(--line)"/><line x1="${pad}" x2="${W}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="var(--line)" stroke-dasharray="2 3"/>`;
    if (ref != null) s += `<line x1="${pad}" x2="${W}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--bad)" stroke-dasharray="4 3"/><text x="${W - 4}" y="${Y(ref) - 3}" text-anchor="end" fill="var(--bad)" font-size="9">alert ${h(fmt(ref))}</text>`;
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const last = P[P.length - 1], li = pts.indexOf(last);
    s += `<circle cx="${X(li)}" cy="${Y(last.y)}" r="3.5" fill="${color}"/>`;
    s += `<text x="${pad}" y="${H - 4}" fill="var(--faint)" font-size="9">${h(pts[0].x)}</text><text x="${W - 2}" y="${H - 4}" text-anchor="end" fill="var(--faint)" font-size="9">${h(pts[pts.length - 1].x)}</text>`;
    return s + '</svg>';
  }

  /* ================= VIEWS ================= */

  /* ---------- HOME ---------- */
  /* ---------- TODAY ---------- */
  // Everything that could be "the next thing to do", in priority order for this moment.
  function todayTasks(d) {
    const now = T.londonNow().time, hr = +now.slice(0, 2), plan = T.planFor(d), out = [];
    const sess = T.sessionsOn(d), runs = T.runsOn(d), logs = T.mealLogs(d);
    if (G().running) out.push({ k: 'guitar-run', icon: '🎸', title: 'Guitar practice in progress', sub: 'Tap Finish when you put the guitar down', act: `<a class="btn primary" href="#/guitar">Open timer</a>`, pri: 100 });
    const open = sess.find((x) => x.exercises.some((e) => e.sets.some((st) => !st.done && !st.warmup)) && T.workSets(x).length);
    if (open) out.push({ k: 'sess', icon: '🏋️', title: `Continue ${h(open.name)}`, sub: `${T.workSets(open).length} sets done`, act: `<button class="btn primary" data-a="goSession" data-id="${open.id}">Continue</button>`, pri: 95 });
    if (hr >= 20 && !(S.closed || {})[d]) out.push({ k: 'close', icon: '🌙', title: 'Close your day', sub: 'One minute: meals, study, guitar, one line of reflection', act: `<button class="btn primary" data-a="closeDay" data-d="${d}">Start</button>`, pri: 90 });
    for (const m of T.mealsPlanned(d)) {
      if (logs.some((l) => l.planned && l.time === m.time)) continue;
      const due = m.time <= now, soon = !due && T.diffDays(d, d) === 0 && (+m.time.slice(0, 2) * 60 + +m.time.slice(3)) - (hr * 60 + +now.slice(3)) <= 90;
      out.push({ k: 'meal', icon: '🍽', title: h(m.meal?.name || 'Meal'), sub: `${m.time}${m.meal?.kcal ? ' · ' + Math.round(m.meal.kcal) + ' kcal · ' + Math.round(m.meal.p || 0) + 'g protein' : ''}${due ? ' · due' : ''}`, act: `<button class="btn primary" data-a="toggleMeal" data-d="${d}" data-mid="${m.mealId}" data-time="${m.time}">✓ Eaten</button>`, pri: due ? 80 : soon ? 70 : 30, time: m.time });
    }
    if (plan.type === 'gym' && !sess.length) { const t = T.tpl(plan.templateId); out.push({ k: 'gym', icon: '🏋️', title: `${h(t?.name || 'Gym')} day`, sub: t ? `${t.exercises.length} exercises · ${T.plannedSetCount(t)} sets` : '', act: `<button class="btn primary" data-a="startSession" data-id="${plan.templateId}">Start</button>`, pri: hr >= 6 && hr < 21 ? 60 : 20 }); }
    if (T.freeMode() && hr >= 18 && !S.dayStatus[d] && !runs.length && !sess.some((x) => T.workSets(x).length)) out.push({ k: 'train', icon: '🏋️', title: 'Log today’s training', sub: 'A workout, a run, or Rest. Blank days stay empty', act: `<a class="btn" href="#/training">Train</a> <button class="btn primary" data-a="restToggle" data-d="${d}">Rest</button>`, pri: 55 });
    if (plan.type === 'run' && !runs.length) out.push({ k: 'run', icon: '🏃', title: h(plan.label || 'Run'), sub: `${plan.target} min${plan.optional ? ' · optional' : ''}`, act: `<button class="btn primary" data-a="runSheet" data-d="${d}">Log run</button>`, pri: plan.optional ? 15 : 55 });
    const sm = T.studyMinutes(d), sg = S.settings.readingGoalMin, nm = nextModule();
    if (sm < sg) out.push({ k: 'study', icon: '📖', title: `${sg - sm} min of study left`, sub: nm ? `${h(nm.c.title)} · Wk ${nm.i + 1}: ${h(nm.w.t)}` : 'Reading', act: nm ? `<a class="btn primary" href="#/module/${nm.c.id}/${nm.i}">Continue</a>` : `<button class="btn primary" data-a="studySheet" data-d="${d}">Log</button>`, pri: hr >= 17 ? 50 : 25 });
    const gm = gMinutes(d);
    if (gm < G().goal && !G().running) out.push({ k: 'guitar', icon: '🎸', title: `${G().goal - gm} min of guitar left`, sub: 'CAGED to a metronome', act: `<button class="btn primary" data-a="gStartGo">Start timer</button>`, pri: hr >= 18 ? 45 : 22 });
    return out.sort((x, y) => y.pri - x.pri || (x.time || '').localeCompare(y.time || ''));
  }
  function vHome() {
    const d = T.today(), ci = T.cycleInfo(d), rg = T.rings(d), tasks = todayTasks(d);
    let out = `<div class="today-top"><div><div class="eyebrow">${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${ci && ci.active ? ` · Day ${ci.day}/${ci.total}` : ''}</div><h1>${greeting()}</h1></div><a class="icon-btn more-btn" href="#/more" aria-label="More">${TAB_DEFS.more.icon}</a></div>`;
    if (ui.update) out += `<div class="card tight upd" data-a="updateSheet"><div class="row between"><div><div class="eyebrow">Setup update available</div><div class="small">${h(ui.update.note || 'New data for your personal setup')}</div></div><span class="btn primary sm">Apply</span></div></div>`;
    out += backupNudge();
    // NOW card
    const t0 = tasks[0];
    if (t0) out += `<section class="now"><div class="now-label">Now</div><div class="row" style="align-items:flex-start;gap:14px"><div class="now-ico">${t0.icon}</div><div class="grow"><div class="now-title">${t0.title}</div><div class="now-sub">${t0.sub}</div></div></div><div class="now-act">${t0.act}</div>${tasks.length > 1 ? `<div class="now-next">${tasks.slice(1, 3).map((x) => `<div class="row between"><span>${x.icon} ${x.title}</span><span class="faint">${x.time || ''}</span></div>`).join('')}${tasks.length > 3 ? `<div class="faint tiny">+${tasks.length - 3} more today</div>` : ''}</div>` : ''}</section>`;
    else out += `<section class="now done"><div class="now-label">Now</div><div class="now-title">${(S.closed || {})[d] ? 'Day closed. Well done.' : 'Everything for today is done.'}</div><div class="now-sub">${(S.closed || {})[d] ? 'Rest well — tomorrow is planned.' : 'Close your day to lock it in.'}</div>${(S.closed || {})[d] ? '' : `<div class="now-act"><button class="btn primary" data-a="closeDay" data-d="${d}">Close the day</button></div>`}</section>`;
    // glance strip
    const nut = T.dayNutrition(d), sts = T.safeToSpend(d);
    out += `<div class="glance"><button class="g-rings" data-a="openDay" data-d="${d}" aria-label="Today's rings">${ringSVG(rg, 74, 11, true)}</button>
      <a class="g-tile" href="#/nutrition"><span class="g-v">${nut.p}<small>/${S.nutrition.targets.p}g</small></span><span class="g-l">Protein</span></a>
      <a class="g-tile" href="#/guitar"><span class="g-v">${gMinutes(d)}<small>/${G().goal}</small></span><span class="g-l">Guitar</span></a>
      <a class="g-tile" href="#/finance">${sts ? `<span class="g-v ${sts.safe < 0 ? 'bad' : ''}">${sts.safe < 0 ? '−' : ''}£${Math.abs(Math.round(sts.perDay))}</span><span class="g-l">Safe / day</span>` : `<span class="g-v">£—</span><span class="g-l">Set balance</span>`}</a></div>`;
    // Today's plan
    const plan = T.planFor(d), logs = T.mealLogs(d), mp = T.mealsPlanned(d), allEaten = mp.length && mp.every((m) => logs.some((l) => l.planned && l.time === m.time));
    out += `<section class="block"><div class="block-h"><h3>Today</h3><a href="#/calendar" class="link small">Rings ›</a></div><ul class="plain">`;
    out += `<li class="prow"><span class="pdot" style="background:${rg.workout.rest ? 'var(--rest)' : 'var(--workout)'}"></span><div class="grow"><b>${h(trainLabel(d))}</b><div class="tiny muted">${T.freeMode() ? (rg.workout.rest ? 'Ring closed: rest logged' : rg.workout.state === 'unlogged' ? 'Log a workout, run or Rest' : h(rg.workout.detail || '')) : h(rg.workout.detail || '')}</div></div><a class="link small" href="#/training">Train ›</a></li>`;
    for (const m of mp) { const lg = logs.find((l) => l.planned && l.time === m.time); out += `<li class="prow"><span class="ptime">${m.time}</span><div class="grow ${lg ? 'struck' : ''}">${h(lg && lg.mealId !== m.mealId ? (T.meal(lg.mealId)?.name || '') : m.meal?.name || 'Meal')}</div><button class="chk sm ${lg ? 'on' : ''}" data-a="toggleMeal" data-d="${d}" data-mid="${m.mealId}" data-time="${m.time}" aria-label="Eaten">${icon.check}</button></li>`; }
    if (mp.length && !allEaten) out += `<li class="prow"><span class="pdot" style="background:var(--diet)"></span><div class="grow small muted">${nut.kcal.toLocaleString()} / ${S.nutrition.targets.kcal.toLocaleString()} kcal</div><button class="btn sm" data-a="ateAsPlanned" data-d="${d}">Ate as planned</button></li>`;
    out += `<li class="prow"><span class="pdot" style="background:var(--reading)"></span><div class="grow"><b>${T.studyMinutes(d)} / ${S.settings.readingGoalMin} min study</b></div><button class="btn sm" data-a="studySheet" data-d="${d}">+ Log</button></li></ul></section>`;
    // Gazette teaser
    try { const E = edition(d), lead = gzById(E.lead), q = quoteOfDay(d); out += `<a class="gz-teaser" href="#/discover"><div class="gz-teaser-mast">The McKenna Gazette</div>${q ? `<div class="gz-teaser-q">“${h(q.text.length > 120 ? q.text.slice(0, 118) + '…' : q.text)}”</div>` : ''}${lead ? `<div class="gz-teaser-h">${h(lead.head)}</div>` : ''}<div class="gz-teaser-cta">Read today's edition ›</div></a>`; } catch (e) {}
    // Money
    out += homeMoney(d, sts);
    // cycle + lock-in
    if (ci) out += `<section class="block" data-a="cycleSheet" data-id="${ci.id}" style="cursor:pointer"><div class="block-h"><h3>${h(ci.name)}</h3><span class="small muted">${ci.active ? `${T.diffDays(d, ci.end)} days left` : ''}</span></div><div class="bar"><i style="width:${Math.round(ci.pct * 100)}%"></i></div></section>`;
    out += `<a class="block" href="#/lockin" style="display:block;text-decoration:none;color:inherit"><div class="block-h"><h3>Lock-in</h3><span class="link small">Reference ›</span></div><div class="row wrap" style="gap:6px">${((S.personal && S.personal.lockin) || []).filter((x) => !/gym|counsel/i.test(x.k)).map((x) => `<span class="pill">${h(x.k)} · ${h(x.d)}</span>`).join('') || '<span class="small muted">Unlock your personal setup to see your commitments.</span>'}</div></a>`;
    if (!(S.closed || {})[d] && T.londonNow().time >= '18:00' && t0 && t0.k !== 'close') out += `<button class="btn block ghost" style="margin-top:4px" data-a="closeDay" data-d="${d}">🌙 Close the day</button>`;
    setTimeout(() => maybeCelebrate(d), 400);
    return out;
  }
  function homeMoney(d, sts) {
    const up = T.occurrences(T.addDays(d, 0), T.addDays(d, 7)).filter((o) => o.status !== 'paid');
    let body;
    if (!sts) body = `<div class="small muted">Record today's bank balance (Finance → Balance) to see what's safe to spend until payday.</div>`;
    else body = `<div class="row between"><div><div class="serif ${sts.safe < 0 ? 'bad' : ''}" style="font-size:26px">${T.gbp(sts.safe)}</div><div class="tiny muted">safe to spend until payday ${T.fmtDate(sts.payday, { weekday: 'short', day: 'numeric', month: 'short' })} · ${T.gbp(sts.perDay)}/day for ${sts.days} days</div></div></div>${sts.safe < 0 ? `<div class="notice" style="margin-top:8px">Your balance is projected to fall below your ${T.gbp(sts.buffer)} buffer before payday (lowest ${T.gbp(sts.lowest)} on ${T.fmtDate(sts.lowestDate)}).</div>` : ''}`;
    if (up.length) body += `<ul class="plain" style="margin-top:8px">${up.slice(0, 4).map((o) => `<li class="prow"><span class="ptime">${T.fmtDate(o.date, { day: 'numeric', month: 'short' })}</span><div class="grow small">${h(o.name)}</div><span class="small ${o.amount > 0 ? 'good' : ''}" style="font-variant-numeric:tabular-nums">${o.amount > 0 ? '+' : ''}${T.gbp(o.amount)}</span></li>`).join('')}</ul>`;
    return `<a class="block" href="#/finance" style="display:block;text-decoration:none;color:inherit"><div class="block-h"><h3>Money</h3><span class="link small">Finance ›</span></div>${body}</a>`;
  }
  function nextModule() {
    let best = null;
    for (const c of window.TK_COURSES) {
      const i = c.weeks.findIndex((_, i) => { const p = S.study.progress[T.modKey(c.id, i)] || {}; return !(p.read && p.lecture); });
      if (i >= 0 && (!best || i < best.i)) best = { c, i, w: c.weeks[i] };
    }
    return best;
  }

  /* ---------- CALENDAR ---------- */
  function vCalendar() {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const first = `${ui.calMonth}-01`, dim = T.daysInMonth(y, m), last = `${ui.calMonth}-${String(dim).padStart(2, '0')}`;
    const label = T.toD(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const td = T.today(), ci = T.currentCycle(td);
    let out = top('The Key Rings', { eyebrow: 'Calendar' });
    out += `<div class="row between" style="margin-bottom:12px"><button class="icon-btn" data-a="calMove" data-n="-1" aria-label="Previous">‹</button><div class="serif" style="font-size:20px">${label}</div><button class="icon-btn" data-a="calMove" data-n="1" aria-label="Next">›</button></div>`;
    out += `<div class="seg" style="margin-bottom:12px"><button class="${ui.calView === 'month' ? 'on' : ''}" data-a="calView" data-v="month">Month</button><button class="${ui.calView === 'week' ? 'on' : ''}" data-a="calView" data-v="week">Week</button><button data-a="calToday">Today</button></div>`;
    if (ui.calView === 'month') {
      out += `<div class="card" style="padding:10px" data-swipe="calMove"><div class="cal-head">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<div>${x}</div>`).join('')}</div><div class="cal">`;
      const start = T.startOfWeek(first), end = T.addDays(T.startOfWeek(last), 6);
      for (const d of T.range(start, end)) {
        const out_ = d.slice(0, 7) !== ui.calMonth;
        const inc = ci && d >= ci.start && d <= ci.end;
        out += `<button class="cell ${d === td ? 'today' : ''} ${out_ ? 'out' : ''} ${inc ? 'incycle' : ''}" data-a="openDay" data-d="${d}" aria-label="${T.fmtDate(d)}"><span class="n">${+d.slice(8)}</span>${ringSVG(T.rings(d), 44, 9)}</button>`;
      }
      out += `</div></div>`;
    } else {
      const ws = T.startOfWeek(ui.weekStart || td);
      out += `<div class="row between" style="margin-bottom:8px"><button class="btn sm" data-a="weekMove" data-n="-7">‹ Prev</button><div class="small muted">Week of ${T.fmtDate(ws, { day: 'numeric', month: 'short' })}</div><button class="btn sm" data-a="weekMove" data-n="7">Next ›</button></div><div class="card" data-swipe="swipeWeek">`;
      for (const d of T.range(ws, T.addDays(ws, 6))) {
        const rg = T.rings(d);
        out += `<div class="weekrow" data-a="openDay" data-d="${d}">${ringSVG(rg, 54, 10)}<div class="grow"><div style="font-weight:600${d === td ? ';color:var(--gold2)' : ''}">${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}</div><div class="tiny muted">${RK.map((k) => `<span style="color:var(--${k})">●</span> ${rg[k].state === 'rest' ? 'rest' : rg[k].state === 'future' ? '—' : pct(rg[k].pct)}`).join(' &nbsp; ')}</div></div><span class="faint">›</span></div>`;
      }
      out += '</div>';
    }
    const days = T.range(first, last <= td ? last : td < first ? first : td).filter((d) => d <= td);
    const av = T.ringAverages(days);
    out += `<div class="card"><h3>${label.split(' ')[0]} so far</h3><div class="grid2" style="margin-top:10px">${RK.map((k) => `<div class="kpi"><div class="v" style="color:var(--${k})">${pct(av[k])}</div><div class="l">${RING[k]}</div><div class="tiny muted">${av[k + 'Closed']}/${av[k + 'Days']} closed</div></div>`).join('')}</div><p class="tiny muted" style="margin-bottom:0">Averages exclude rest days and future days. Dashed ring = rest day (never counted against you). Faint ring = nothing logged.</p></div>`;
    return out;
  }

  /* ---------- DAY SHEET ---------- */
  function sheetDay(d) {
    const rg = T.rings(d), plan = T.planFor(d), st = S.dayStatus[d];
    const sess = T.sessionsOn(d), runs = T.runsOn(d), logs = T.mealLogs(d), study = S.study.log.filter((x) => x.date === d);
    const occ = T.occurrences(d, d);
    let s = `<div data-swipe="daySwipe" data-d="${d}"><div class="row between"><button class="icon-btn" data-a="daySwipe" data-d="${d}" data-n="-1" aria-label="Previous day">‹</button><div style="text-align:center"><div class="eyebrow">${d === T.today() ? 'Today' : T.fmtDate(d, { weekday: 'long' })}</div><h2>${T.fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' })}</h2></div><div class="row" style="gap:6px">${d < T.today() ? `<button class="icon-btn" data-a="daySwipe" data-d="${d}" data-n="1" aria-label="Next day">›</button>` : '<span style="width:36px"></span>'}<button class="icon-btn" data-a="closeSheet">${icon.x}</button></div></div>`;
    s += `<div class="rings-hero" style="margin:14px 0">${ringSVG(rg, 110, 12)}<div class="ring-legend">${ringLegend(rg)}</div></div>`;
    s += `<div class="small muted">${T.freeMode() ? 'Training: ' + h(trainLabel(d)) : `Plan: ${plan.type === 'gym' ? h(T.tpl(plan.templateId)?.name || 'Gym') + ' session' : plan.type === 'run' ? h(plan.label || 'Run') + ` (${plan.target} min)` : h(plan.label || 'Rest')}`}</div>`;
    s += `<div class="seg" style="margin:10px 0 4px"><button class="${!st ? 'on' : ''}" data-a="dayStatus" data-d="${d}" data-v="">${T.freeMode() ? 'Not set' : 'As planned'}</button><button class="${st === 'rest' ? 'on' : ''}" data-a="dayStatus" data-d="${d}" data-v="rest">Rest day</button><button class="${st === 'ill' ? 'on' : ''}" data-a="dayStatus" data-d="${d}" data-v="ill">Unwell</button></div>`;
    // workout
    s += `<hr class="sep"><div class="row between"><h3 style="color:var(--workout)">Workout</h3><div class="row"><button class="btn sm" data-a="pickSession" data-d="${d}">+ Session</button><button class="btn sm" data-a="runSheet" data-d="${d}">+ Run</button></div></div>`;
    s += sess.length || runs.length ? `<ul class="list">${sess.map((x) => `<li class="row between"><a href="#/session/${x.id}" data-a="closeSheet" data-nav="#/session/${x.id}" class="grow" style="text-decoration:none;color:inherit"><div>${h(x.name)}</div><div class="tiny muted">${T.workSets(x).length} working sets${T.sessionMinutes(x) ? ` · ${T.sessionMinutes(x)} min` : ''}</div></a><span class="faint">›</span></li>`).join('')}${runs.map((r) => `<li class="row between"><div class="grow"><div>${h(r.type)} · ${r.min} min${r.km ? ` · ${r.km} km` : ''}</div><div class="tiny muted">${r.km && r.min ? paceStr(r.min, r.km) + ' /km' : ''}${r.hr ? ` · ${r.hr} bpm` : ''}${r.note ? ' · ' + h(r.note) : ''}</div></div><button class="icon-btn" data-a="runSheet" data-d="${d}" data-id="${r.id}">✎</button></li>`).join('')}</ul>` : '<div class="empty small">Nothing logged.</div>';
    // diet
    s += `<hr class="sep"><div class="row between"><h3 style="color:var(--diet)">Diet · ${S.nutrition.plans[T.dayType(d)].label}</h3><button class="btn sm" data-a="foodSheet" data-d="${d}">+ Food</button></div><ul class="list">`;
    for (const m of T.mealsPlanned(d)) {
      const lg = logs.find((l) => l.planned && l.time === m.time);
      s += `<li class="meal-row"><span class="meal-time">${m.time}</span><div class="grow">${h(lg && lg.mealId !== m.mealId ? T.meal(lg.mealId)?.name : m.meal?.name)}${lg && lg.portion !== 1 ? ` <span class="pill">×${lg.portion}</span>` : ''}</div><button class="chk ${lg ? 'on' : ''}" data-a="toggleMeal" data-d="${d}" data-mid="${m.mealId}" data-time="${m.time}">${icon.check}</button></li>`;
    }
    for (const l of logs.filter((l) => !l.planned)) s += `<li class="meal-row"><span class="meal-time">${h(l.time || '')}</span><div class="grow">${h(l.name)} <span class="tiny muted">${l.kcal != null ? l.kcal + ' kcal' : ''}</span></div><button class="icon-btn" data-a="delFood" data-d="${d}" data-id="${l.id}">${icon.x}</button></li>`;
    s += '</ul>';
    // study
    s += `<hr class="sep"><div class="row between"><h3 style="color:var(--reading)">Reading & study</h3><button class="btn sm" data-a="studySheet" data-d="${d}">+ Study</button></div>`;
    s += study.length ? `<ul class="list">${study.map((x) => `<li class="row between"><div class="grow"><div>${h(T.course(x.course)?.title || 'General reading')} · ${x.min} min</div><div class="tiny muted">${h(x.kind || 'reading')}${x.pages ? ` · ${x.pages} pages` : ''}${x.note ? ' · ' + h(x.note) : ''}</div></div><button class="icon-btn" data-a="delStudy" data-id="${x.id}">${icon.x}</button></li>`).join('')}</ul>` : '<div class="empty small">Nothing logged.</div>';
    if (occ.length) s += `<hr class="sep"><h3>💷 Money on this day</h3><ul class="list">${occ.map((o) => `<li class="row between"><span>${h(o.name)} <span class="tiny muted">${o.status}</span></span><span>${T.gbp(o.amount)}</span></li>`).join('')}</ul>`;
    s += '</div>';
    return s;
  }
  const paceStr = (min, km) => { const p = min / km; const mm = Math.floor(p), ss = Math.round((p - mm) * 60); return `${mm}:${String(ss).padStart(2, '0')}`; };

  function sheetPickSession(d) {
    return `<div class="row between"><h2>Log a session</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="muted small">${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="stack">${S.templates.map((t) => `<button class="btn block" data-a="startSession" data-id="${t.id}" data-d="${d}">${h(t.name)}</button>`).join('')}<button class="btn block ghost" data-a="startSession" data-id="" data-d="${d}">Empty session</button></div>`;
  }
  function sheetRun(d, id) {
    const r = id ? S.runs.find((x) => x.id === id) : { date: d, type: 'Zone 2', min: S.schedule[T.weekday(d)]?.target || 30 };
    return `<div class="row between"><h2>${id ? 'Edit' : 'Log'} run / activity</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="run" data-id="${id || ''}">
      <label class="f">Date</label><input type="date" name="date" value="${r.date}" required>
      <label class="f">Type</label><select name="type">${['Zone 2', 'parkrun', 'Tempo', 'Intervals', 'Long run', 'Walk', 'Active recovery', 'Other'].map((t) => `<option ${t === r.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div class="grid2"><div><label class="f">Duration (min)</label><input type="number" name="min" inputmode="decimal" value="${r.min ?? ''}" required></div><div><label class="f">Distance (km)</label><input type="number" step="0.01" name="km" inputmode="decimal" value="${r.km ?? ''}"></div></div>
      <div class="grid2"><div><label class="f">Avg heart rate</label><input type="number" name="hr" value="${r.hr ?? ''}"></div><div><label class="f">Zone</label><input type="text" name="zone" value="${h(r.zone || '')}" placeholder="e.g. Z2"></div></div>
      <label class="f">Notes</label><input type="text" name="note" value="${h(r.note || '')}">
      <div class="row" style="margin-top:14px">${id ? `<button type="button" class="btn danger" data-a="delRun" data-id="${id}">Delete</button>` : ''}<button class="btn primary grow">Save</button></div></form>`;
  }
  function sheetStudy(d, course) {
    return `<div class="row between"><h2>Log study</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="study">
      <label class="f">Date</label><input type="date" name="date" value="${d}" required>
      <label class="f">Course</label><select name="course"><option value="">General reading</option>${window.TK_COURSES.map((c) => `<option value="${c.id}" ${c.id === course ? 'selected' : ''}>${h(c.title)}</option>`).join('')}</select>
      <label class="f">Activity</label><select name="kind">${['reading', 'lecture', 'video', 'quiz', 'discussion', 'reflection / essay', 'revision'].map((k) => `<option>${k}</option>`).join('')}</select>
      <div class="grid2"><div><label class="f">Minutes</label><input type="number" name="min" value="30" required></div><div><label class="f">Pages (optional)</label><input type="number" name="pages"></div></div>
      <label class="f">Note</label><input type="text" name="note" placeholder="Chapter, idea…">
      <button class="btn primary block" style="margin-top:14px">Save</button></form>`;
  }
  function sheetFood(d) {
    return `<div class="row between"><h2>Add food</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="food" data-d="${d}">
      <label class="f">From your meals</label><select name="mealId"><option value="">— custom food —</option>${S.nutrition.meals.map((m) => `<option value="${m.id}">${h(m.name)}${m.kcal ? ` (${m.kcal} kcal)` : ''}</option>`).join('')}</select>
      <label class="f">Custom name</label><input type="text" name="name" placeholder="e.g. Protein shake">
      <div class="grid2"><div><label class="f">kcal</label><input type="number" name="kcal"></div><div><label class="f">Protein g</label><input type="number" name="p"></div></div>
      <div class="grid2"><div><label class="f">Carbs g</label><input type="number" name="c"></div><div><label class="f">Fat g</label><input type="number" name="f"></div></div>
      <div class="grid2"><div><label class="f">Portion</label><select name="portion">${[0.5, 0.75, 1, 1.25, 1.5, 2].map((p) => `<option ${p === 1 ? 'selected' : ''}>${p}</option>`).join('')}</select></div><div><label class="f">Time</label><input type="time" name="time" value="${T.londonNow().time}"></div></div>
      <button class="btn primary block" style="margin-top:14px">Add</button></form>`;
  }

  /* ---------- TRAINING ---------- */
  function vTraining() {
    let out = top('Training', { eyebrow: 'Strength · Running · Body' });
    const tabs = [['today', 'Today'], ['plan', 'Plan'], ['history', 'History'], ['runs', 'Runs'], ['body', 'Body']];
    out += `<div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button class="${ui.trainTab === k ? 'on' : ''}" data-a="trainTab" data-t="${k}">${l}</button>`).join('')}</div>`;
    return out + ({ today: tToday, plan: tPlan, history: tHistory, runs: tRuns, body: tBody }[ui.trainTab])();
  }
  function tToday() {
    const d = T.today(), plan = T.planFor(d);
    const recent = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created).slice(0, 5);
    const free = T.freeMode(), restOn = S.dayStatus[d] === 'rest', lbl = trainLabel(d);
    let out = `<div class="card"><div class="eyebrow">${WDL[T.weekday(d)]}</div><h2 style="margin:4px 0 12px">${free ? (lbl === 'Not logged yet' ? 'What are you doing today?' : h(lbl)) : plan.type === 'gym' ? h(T.tpl(plan.templateId)?.name || 'Gym') + ' day' : plan.type === 'run' ? h(plan.label || 'Run day') : 'Rest day'}</h2>`;
    out += `<div class="stack">${S.templates.map((t) => `<button class="btn block ${!free && plan.templateId === t.id ? 'primary' : ''}" data-a="startSession" data-id="${t.id}">Start ${h(t.name)}${t.exercises.length ? '' : ' (empty)'}</button>`).join('')}<button class="btn block ghost" data-a="runSheet" data-d="${d}">Log a run</button>${free ? `<button class="btn block ${restOn ? 'rest-on' : 'ghost'}" data-a="restToggle" data-d="${d}">${restOn ? '✓ Rest day: ring closed (tap to undo)' : '😌 Rest day'}</button>` : ''}</div>${free ? '<p class="tiny muted" style="margin:10px 0 0">No fixed days: whatever you log fills today’s training ring. Logging <b>Rest</b> closes it in green; leave it blank and it stays empty.</p>' : ''}</div>`;
    const legs = T.tpl('legs');
    if (legs && !legs.exercises.length) out += `<div class="notice">Your Legs + Core routine hasn't been entered yet. Add it under <a href="#" data-a="trainTab" data-t="plan">Plan</a> — legs and core are your stated priority this cycle.</div>`;
    out += `<div class="card"><h3>Recent sessions</h3>${recent.length ? `<ul class="list">${recent.map((s) => `<li><a href="#/session/${s.id}" class="row between" style="text-decoration:none;color:inherit"><div><div>${h(s.name)}</div><div class="tiny muted">${T.fmtDate(s.date)} · ${T.workSets(s).length} sets · ${Math.round(volume(s)).toLocaleString()} kg volume</div></div><span class="faint">›</span></a></li>`).join('')}</ul>` : '<div class="empty">No sessions yet. Start one above — your baseline weights are pre-filled.</div>'}</div>`;
    return out;
  }
  const volume = (s) => T.workSets(s).reduce((a, x) => a + (+x.w || 0) * (+x.r || 0), 0);

  function tPlan() {
    if (T.freeMode()) {
      let o = `<div class="card"><h3>Free training</h3><p class="small muted" style="margin-top:0">No fixed workout days. Whatever you log fills that day’s training ring; tap <b>Rest day</b> on the Today tab to close it in green. Days you leave blank stay empty.</p><button class="btn ghost block sm" data-a="toggleFree">Use a weekly schedule instead</button></div>`;
      return o + `<div class="card"><div class="card-head"><h3>Session templates</h3><button class="link" data-a="addTemplate">+ New</button></div><ul class="list">${S.templates.map((t) => `<li><a href="#/template/${t.id}" class="row between" style="text-decoration:none;color:inherit"><div><div>${h(t.name)}</div><div class="tiny muted">${t.exercises.length} exercises</div></div><span class="faint">›</span></a></li>`).join('')}</ul></div>`;
    }
    let out = `<div class="card"><h3>Weekly schedule</h3><p class="small muted" style="margin-top:0">Each day’s planned workout. <a href="#" class="link" data-a="toggleFree">Switch to free training</a></p><ul class="list">`;
    for (const w of [1, 2, 3, 4, 5, 6, 0]) {
      const p = S.schedule[w] || { type: 'rest' };
      out += `<li><div class="row between"><strong style="width:44px">${WD[w]}</strong><select class="grow" data-c="schedType" data-w="${w}"><option value="rest" ${p.type === 'rest' ? 'selected' : ''}>Rest</option>${S.templates.map((t) => `<option value="gym:${t.id}" ${p.type === 'gym' && p.templateId === t.id ? 'selected' : ''}>Gym — ${h(t.name)}</option>`).join('')}<option value="run" ${p.type === 'run' && !p.optional ? 'selected' : ''}>Run</option><option value="run-opt" ${p.type === 'run' && p.optional ? 'selected' : ''}>Optional run</option></select>${p.type === 'run' ? `<input type="number" style="width:76px" value="${p.target}" data-c="schedTarget" data-w="${w}" aria-label="Minutes">` : ''}</div></li>`;
    }
    out += `</ul></div><div class="card"><div class="card-head"><h3>Session templates</h3><button class="link" data-a="addTemplate">+ New</button></div><ul class="list">${S.templates.map((t) => `<li><a href="#/template/${t.id}" class="row between" style="text-decoration:none;color:inherit"><div><div>${h(t.name)}</div><div class="tiny muted">${t.exercises.length ? t.exercises.map((e) => h(e.name)).join(' · ') : 'No exercises yet'}</div></div><span class="faint">›</span></a></li>`).join('')}</ul></div>`;
    return out;
  }
  function vTemplate(id) {
    const t = T.tpl(id); if (!t) return top('Not found', { back: '#/training' });
    let out = top(h(t.name), { back: '#/training', eyebrow: 'Template' });
    out += `<div class="card"><label class="f">Name</label><input type="text" value="${h(t.name)}" data-bind="templates.${S.templates.indexOf(t)}.name">${t.note ? `<p class="small warn">${h(t.note)}</p>` : ''}</div>`;
    t.exercises.forEach((e, i) => {
      out += `<div class="ex"><div class="row"><input type="text" class="grow" value="${h(e.name)}" data-bind="templates.${S.templates.indexOf(t)}.exercises.${i}.name"><button class="icon-btn" data-a="exMove" data-t="${id}" data-i="${i}" data-n="-1">${icon.up}</button><button class="icon-btn" data-a="exMove" data-t="${id}" data-i="${i}" data-n="1">${icon.down}</button><button class="icon-btn" data-a="exDel" data-t="${id}" data-i="${i}">${icon.x}</button></div>
        <div class="grid3" style="margin-top:8px"><div><label class="f">Rep low</label><input type="number" value="${e.repLow ?? ''}" data-bind="templates.${S.templates.indexOf(t)}.exercises.${i}.repLow" data-type="num"></div><div><label class="f">Rep high</label><input type="number" value="${e.repHigh ?? ''}" data-bind="templates.${S.templates.indexOf(t)}.exercises.${i}.repHigh" data-type="num"></div><div><label class="f">+kg step</label><input type="number" step="0.5" value="${e.inc ?? 2.5}" data-bind="templates.${S.templates.indexOf(t)}.exercises.${i}.inc" data-type="num"></div></div>
        <label class="f">Baseline sets (kg × reps)</label><div class="row wrap" style="gap:6px">${e.sets.map((s, si) => `<span class="pill">${s.w ?? '?'}×${s.r ?? '?'} <button class="link" data-a="tsetDel" data-t="${id}" data-i="${i}" data-s="${si}" style="color:var(--faint)">✕</button></span>`).join('')}<button class="btn sm" data-a="tsetAdd" data-t="${id}" data-i="${i}">+ set</button></div>
        <label class="f">Note</label><input type="text" value="${h(e.note || '')}" data-bind="templates.${S.templates.indexOf(t)}.exercises.${i}.note"></div>`;
    });
    out += `<div class="card"><h3>Add exercise</h3><div class="row"><select id="libPick" class="grow"><option value="">Choose from library…</option>${S.library.map((n) => `<option>${h(n)}</option>`).join('')}</select><button class="btn" data-a="exAdd" data-t="${id}">Add</button></div><label class="f">…or custom</label><div class="row"><input type="text" id="libCustom" class="grow" placeholder="Exercise name"><button class="btn" data-a="exAdd" data-t="${id}" data-custom="1">Add</button></div></div>`;
    if (!['push', 'pull', 'legs'].includes(id)) out += `<button class="btn danger block" data-a="delTemplate" data-t="${id}">Delete template</button>`;
    return out;
  }

  function vSession(id) {
    const s = S.sessions.find((x) => x.id === id); if (!s) return top('Session not found', { back: '#/training' });
    const si = S.sessions.indexOf(s);
    let out = top(h(s.name), { back: '#/training', eyebrow: T.fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'short' }) });
    const view = S.settings.sessionView || 'focus', rest = S.settings.restSec ?? 90;
    out += `<div class="seg" style="margin-bottom:10px"><button class="${view === 'focus' ? 'on' : ''}" data-a="sessView" data-v="focus">Focus</button><button class="${view === 'list' ? 'on' : ''}" data-a="sessView" data-v="list">All exercises</button></div>`;
    out += `<div class="row wrap" style="gap:6px;margin-bottom:10px"><span class="small muted">Auto rest:</span>${[0, 60, 90, 120, 180].map((x) => `<button class="btn sm ${rest === x ? 'primary' : ''}" data-a="restSet" data-v="${x}">${x ? (x < 120 ? x + 's' : x / 60 + 'm') : 'Off'}</button>`).join('')}</div>`;
    if (view === 'focus') return out + sessionFocus(s, si);
    out += `<div class="card tight"><div class="grid2"><div><label class="f" style="margin-top:0">Date</label><input type="date" value="${s.date}" data-bind="sessions.${si}.date" data-rerender></div><div><label class="f" style="margin-top:0">Duration (min)</label><input type="number" value="${s.min ?? ''}" placeholder="${S.settings.gymSessionMin || 60} (usual)" data-bind="sessions.${si}.min" data-type="num"></div></div></div>`;
    s.exercises.forEach((e, ei) => {
      const hist = T.exerciseHistory(e.name).filter((x) => x.date < s.date || x.date === s.date && false);
      const prev = hist[hist.length - 1];
      const tplEx = (T.tpl(s.templateId)?.exercises || []).find((x) => x.name === e.name) || e;
      const sug = T.suggestNext({ ...tplEx, name: e.name });
      out += `<div class="ex"><div class="row between"><strong class="grow">${h(e.name)}</strong><button class="icon-btn" data-a="sExDel" data-s="${id}" data-e="${ei}" aria-label="Remove">${icon.x}</button></div>${e.note ? `<div class="tiny muted">${h(e.note)}</div>` : ''}${prev ? `<div class="tiny muted">Last: ${T.fmtDate(prev.date)} — ${prev.sets.map((x) => `${x.w}×${x.r}`).join(', ')}</div>` : ''}
        <div class="sets"><div class="h">Set</div><div class="h">kg</div><div class="h">Reps</div><div class="h">RPE</div><div class="h"></div>
        ${e.sets.map((x, xi) => `<div class="setno ${x.warmup ? 'wu' : ''}" data-a="setWarm" data-s="${id}" data-e="${ei}" data-x="${xi}" title="Tap to toggle warm-up">${x.warmup ? 'W' : xi + 1 - e.sets.slice(0, xi).filter((q) => q.warmup).length}</div><input type="number" inputmode="decimal" step="0.5" value="${x.w ?? ''}" data-bind="sessions.${si}.exercises.${ei}.sets.${xi}.w" data-type="num"><input type="number" inputmode="numeric" value="${x.r ?? ''}" data-bind="sessions.${si}.exercises.${ei}.sets.${xi}.r" data-type="num"><input type="number" inputmode="decimal" step="0.5" min="1" max="10" value="${x.rpe ?? ''}" data-bind="sessions.${si}.exercises.${ei}.sets.${xi}.rpe" data-type="num"><button class="chk ${x.done ? 'on' : ''}" data-a="setDone" data-s="${id}" data-e="${ei}" data-x="${xi}">${icon.check}</button>`).join('')}</div>
        <div class="row" style="margin-top:8px"><button class="btn sm" data-a="setAdd" data-s="${id}" data-e="${ei}">+ Set</button>${e.sets.length ? `<button class="btn sm ghost" data-a="setDel" data-s="${id}" data-e="${ei}">− Last</button>` : ''}<input type="text" class="grow" placeholder="Notes" value="${h(e.notes || '')}" data-bind="sessions.${si}.exercises.${ei}.notes" style="min-height:34px;padding:6px 10px"></div>
        <div class="suggest ${sug.kind === 'up' ? '' : sug.kind}">💡 ${h(sug.text)} <span class="faint tiny">Advisory only.</span></div></div>`;
    });
    out += `<div class="card"><div class="row"><select id="libPick" class="grow"><option value="">Add exercise…</option>${S.library.map((n) => `<option>${h(n)}</option>`).join('')}</select><button class="btn" data-a="sExAdd" data-s="${id}">Add</button></div><div class="row" style="margin-top:8px"><input type="text" id="libCustom" class="grow" placeholder="Custom exercise"><button class="btn" data-a="sExAdd" data-s="${id}" data-custom="1">Add</button></div></div>`;
    out += `<div class="card"><label class="f" style="margin-top:0">Session notes</label><textarea data-bind="sessions.${si}.notes" placeholder="Energy, sleep, technique…">${h(s.notes || '')}</textarea></div>`;
    out += `<div class="row"><button class="btn danger" data-a="delSession" data-s="${id}">Delete</button><a class="btn primary grow" href="#/training">Done</a></div><p class="tiny muted">Only sets ticked ✓ count toward your Workout ring and history. Tap a set number to mark it as a warm-up.</p>`;
    return out;
  }
  function lastSets(e, s) { const hist = T.exerciseHistory(e.name).filter((x) => x.date < s.date); return hist.length ? hist[hist.length - 1] : null; }
  function focusIndex(s) {
    if (ui.focus && ui.focus.id === s.id && s.exercises[ui.focus.i]) return ui.focus.i;
    const i = s.exercises.findIndex((e) => e.sets.some((x) => !x.done));
    return i < 0 ? Math.max(0, s.exercises.length - 1) : i;
  }
  function sessionFocus(s, si) {
    if (!s.exercises.length) return `<div class="card empty">No exercises yet. Switch to <b>All exercises</b> to add some.</div>`;
    const i = focusIndex(s), e = s.exercises[i], prev = lastSets(e, s), id = s.id;
    const tplEx = (T.tpl(s.templateId)?.exercises || []).find((x) => x.name === e.name) || e;
    const sug = T.suggestNext({ ...tplEx, name: e.name }), inc = tplEx.inc || 2.5;
    const doneEx = (x) => x.sets.length && x.sets.every((q) => q.done);
    let o = `<div class="fx-dots">${s.exercises.map((x, k) => `<button class="fx-dot ${k === i ? 'cur' : ''} ${doneEx(x) ? 'done' : ''}" data-a="focusGo" data-s="${id}" data-i="${k}" aria-label="${h(x.name)}"></button>`).join('')}</div>`;
    o += `<div class="fx"><div class="tiny muted">Exercise ${i + 1} of ${s.exercises.length}</div><h2 class="fx-name">${h(e.name)}</h2>${e.note ? `<div class="small muted">${h(e.note)}</div>` : ''}
      ${prev ? `<div class="row between" style="margin-top:8px"><span class="small muted">Last time: ${prev.sets.map((x) => `${x.w}×${x.r}`).join(', ')}</span><button class="link small" data-a="useLast" data-s="${id}" data-e="${i}">Use last</button></div>` : ''}
      <div class="fx-sets">${e.sets.map((x, xi) => `<div class="fx-set ${x.done ? 'is-done' : ''} ${x.warmup ? 'is-wu' : ''}"><button class="fx-no" data-a="setWarm" data-s="${id}" data-e="${i}" data-x="${xi}" title="Tap to toggle warm-up">${x.warmup ? 'W' : xi + 1 - e.sets.slice(0, xi).filter((q) => q.warmup).length}</button>
        <div class="stp"><button data-a="stepVal" data-s="${id}" data-e="${i}" data-x="${xi}" data-k="w" data-d="${-inc}">−</button><div class="stp-v">${x.w ?? 0}<small>kg</small></div><button data-a="stepVal" data-s="${id}" data-e="${i}" data-x="${xi}" data-k="w" data-d="${inc}">+</button></div>
        <div class="stp"><button data-a="stepVal" data-s="${id}" data-e="${i}" data-x="${xi}" data-k="r" data-d="-1">−</button><div class="stp-v">${x.r ?? 0}<small>${e.unit === 'min' ? 'min' : e.unit === 'sec' ? 's' : 'reps'}</small></div><button data-a="stepVal" data-s="${id}" data-e="${i}" data-x="${xi}" data-k="r" data-d="1">+</button></div>
        <button class="chk fx-chk ${x.done ? 'on' : ''}" data-a="setDone" data-s="${id}" data-e="${i}" data-x="${xi}">${icon.check}</button></div>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-a="setAdd" data-s="${id}" data-e="${i}">+ Set</button>${e.sets.length ? `<button class="btn sm ghost" data-a="setDel" data-s="${id}" data-e="${i}">− Last set</button>` : ''}<span class="grow"></span><select class="rpe" data-c="rpeAll" data-s="${id}" data-e="${i}"><option value="">RPE</option>${[6, 7, 8, 9, 10].map((r) => `<option ${e.sets.some((q) => +q.rpe === r) ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="suggest ${sug.kind === 'up' ? '' : sug.kind}" style="margin-top:12px">💡 ${h(sug.text)}</div></div>`;
    const nx = s.exercises[i + 1];
    o += `<div class="row" style="gap:8px;margin-top:12px">${i > 0 ? `<button class="btn grow" data-a="focusGo" data-s="${id}" data-i="${i - 1}">‹ Back</button>` : ''}${nx ? `<button class="btn primary grow" data-a="focusGo" data-s="${id}" data-i="${i + 1}">Next: ${h(nx.name)} ›</button>` : `<a class="btn primary grow" href="#/training">Finish session</a>`}</div>`;
    o += `<p class="tiny muted" style="margin-top:10px">Tick ✓ when a set is done: the rest timer starts automatically, and when every set is ticked you move to the next exercise. Tap a set number to mark a warm-up.</p>`;
    return o;
  }
  function tHistory() {
    const names = [...new Set(S.sessions.flatMap((s) => s.exercises.map((e) => e.name)))].sort();
    if (!names.length) return '<div class="card empty">Your lift history appears here after you log sessions.</div>';
    const sel = ui.histEx && names.includes(ui.histEx) ? ui.histEx : names[0];
    const hist = T.exerciseHistory(sel);
    let out = `<div class="card"><label class="f" style="margin-top:0">Exercise</label><select data-c="histEx">${names.map((n) => `<option ${n === sel ? 'selected' : ''}>${h(n)}</option>`).join('')}</select>`;
    if (hist.length) {
      const best = hist.reduce((m, x) => (x.best > m.best ? x : m), hist[0]);
      out += `<div class="grid2" style="margin:12px 0"><div class="kpi"><div class="v">${Math.max(...hist.map((x) => x.top))} kg</div><div class="l">Heaviest set</div></div><div class="kpi"><div class="v">${best.best ? best.best.toFixed(1) : '—'}</div><div class="l">Best est. 1RM</div><div class="tiny muted">${T.fmtDate(best.date)}</div></div></div>`;
      out += `<div class="small muted">Estimated 1-rep max (Epley) over time</div>` + lineChart(hist.map((x) => ({ x: T.fmtDate(x.date, { day: 'numeric', month: 'short' }), y: x.best ? +x.best.toFixed(1) : null })), { fmt: (v) => v + ' kg' });
      out += `<ul class="list" style="margin-top:10px">${[...hist].reverse().map((x) => `<li class="row between"><span class="small">${T.fmtDate(x.date)}</span><span class="small muted">${x.sets.map((q) => `${q.w}×${q.r}`).join(', ')}</span></li>`).join('')}</ul>`;
    } else out += '<div class="empty small">No completed sets yet for this exercise.</div>';
    return out + '</div>';
  }
  function tRuns() {
    const runs = [...S.runs].sort((a, b) => b.date.localeCompare(a.date));
    const ws = T.startOfWeek(T.today()), wk = S.runs.filter((r) => r.date >= ws);
    let out = `<div class="grid3" style="margin-bottom:14px"><div class="kpi"><div class="v">${wk.length}</div><div class="l">Runs this wk</div></div><div class="kpi"><div class="v">${wk.reduce((a, r) => a + (+r.min || 0), 0)}</div><div class="l">Minutes</div></div><div class="kpi"><div class="v">${T.round2(wk.reduce((a, r) => a + (+r.km || 0), 0))}</div><div class="l">km</div></div></div>`;
    out += `<button class="btn primary block" data-a="runSheet" data-d="${T.today()}" style="margin-bottom:14px">+ Log run</button>`;
    out += `<div class="card">${runs.length ? `<ul class="list">${runs.map((r) => `<li class="row between" data-a="runSheet" data-d="${r.date}" data-id="${r.id}" style="cursor:pointer"><div><div>${h(r.type)} · ${r.min} min${r.km ? ` · ${r.km} km` : ''}</div><div class="tiny muted">${T.fmtDate(r.date)}${r.km && r.min ? ' · ' + paceStr(r.min, r.km) + ' /km' : ''}${r.hr ? ` · ${r.hr} bpm` : ''}</div></div><span class="faint">›</span></li>`).join('')}</ul>` : '<div class="empty">No runs logged yet.</div>'}</div>`;
    return out;
  }
  function tBody() {
    const b = [...S.body].sort((a, c) => a.date.localeCompare(c.date));
    let out = `<div class="card"><h3>Add measurement</h3><form data-f="body"><div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${T.today()}"></div><div><label class="f">Weight (kg)</label><input type="number" step="0.1" name="weight" inputmode="decimal"></div></div><div class="grid2"><div><label class="f">Waist (cm)</label><input type="number" step="0.1" name="waist"></div><div><label class="f">Body fat %</label><input type="number" step="0.1" name="bf"></div></div><label class="f">Body-fat method</label><select name="method"><option value="estimated">Estimated (scales, visual, calculator)</option><option value="measured">Measured (DEXA, calipers by pro)</option></select><button class="btn primary block" style="margin-top:12px">Save</button></form></div>`;
    out += `<div class="card"><h3>Weight trend</h3>${lineChart(b.filter((x) => x.weight).map((x) => ({ x: T.fmtDate(x.date, { day: 'numeric', month: 'short' }), y: x.weight })), { color: 'var(--diet)', fmt: (v) => v + ' kg' })}<p class="tiny muted">Body-fat aim from your diet plan: ${h(S.nutrition.targets.bodyFatAim)}. Trends over weeks matter more than single readings.</p></div>`;
    if (b.length) out += `<div class="card"><ul class="list">${[...b].reverse().map((x) => `<li class="row between"><div><div>${x.weight ? x.weight + ' kg' : ''}${x.waist ? ` · ${x.waist} cm waist` : ''}${x.bf ? ` · ${x.bf}% BF` : ''}</div><div class="tiny muted">${T.fmtDate(x.date)}${x.bf ? ` · BF ${x.method}` : ''}</div></div><button class="icon-btn" data-a="delBody" data-id="${x.id}">${icon.x}</button></li>`).join('')}</ul></div>`;
    return out;
  }

  /* ---------- NUTRITION ---------- */
  function vNutrition() {
    let out = top('Nutrition', { back: '#/more', eyebrow: 'Meal plan & log' });
    out += `<div class="seg" style="margin-bottom:14px">${[['day', 'Day'], ['meals', 'Meals'], ['plan', 'Plans'], ['shop', 'Shopping'], ['week', 'Week']].map(([k, l]) => `<button class="${ui.nutTab === k ? 'on' : ''}" data-a="nutTab" data-t="${k}">${l}</button>`).join('')}</div>`;
    return out + ({ day: nDay, meals: nMeals, plan: nPlan, shop: nShop, week: nWeek }[ui.nutTab])();
  }
  const handoffNote = () => !S.nutrition.meals.some((m) => m.kcal == null || m.src === 'handoff') ? '' : `<div class="notice">Figures marked from the handoff are the previous assistant's summary, not your workbook. Send me <b>Final Diet Dashboard 2027.xlsx</b> and I'll load exact recipes, weights and macros — or edit them under Meals.</div>`;
  function nDay() {
    const d = ui.nutDate || T.today(), dt = T.dayType(d), logs = T.mealLogs(d), n = T.dayNutrition(d), tg = S.nutrition.targets;
    let out = `<div class="row between" style="margin-bottom:10px" data-swipe="nutDay"><button class="icon-btn" data-a="nutDay" data-n="-1">‹</button><div style="text-align:center"><div class="serif" style="font-size:19px">${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}</div>${d === T.today() ? '<div class="tiny gold">Today</div>' : ''}</div><button class="icon-btn" data-a="nutDay" data-n="1">›</button></div>`;
    out += `<div class="seg" style="margin-bottom:12px">${Object.entries(S.nutrition.plans).map(([k, p]) => `<button class="${dt === k ? 'on' : ''}" data-a="dayType" data-d="${d}" data-v="${k}">${h(p.label)}</button>`).join('')}</div>`;
    out += `<div class="card"><div class="card-head"><h3>Planned meals</h3><span class="tiny muted">${(() => { const ms = T.mealsPlanned(d).map((x) => x.meal); if (!ms.length || ms.some((x) => !x || x.kcal == null)) return 'Plan total: add kcal to every meal'; const t = (k) => Math.round(ms.reduce((a, x) => a + (x[k] || 0), 0)); return `Plan: ${t('kcal').toLocaleString()} kcal · ${t('p')}P · ${t('c')}C · ${t('f')}F`; })()}</span></div><ul class="list">`;
    for (const m of T.mealsPlanned(d)) {
      const lg = logs.find((l) => l.planned && l.time === m.time);
      out += `<li><div class="meal-row"><span class="meal-time">${m.time}</span><div class="grow"><div>${h(lg ? T.meal(lg.mealId)?.name : m.meal?.name)}</div><div class="tiny muted">${(() => { const x = lg ? T.meal(lg.mealId) : m.meal; return x && x.kcal != null ? `${Math.round(x.kcal)} kcal · ${Math.round(x.p || 0)}g protein` : 'kcal not set'; })()}</div></div><button class="chk ${lg ? 'on' : ''}" data-a="toggleMeal" data-d="${d}" data-mid="${m.mealId}" data-time="${m.time}">${icon.check}</button></div>${lg ? `<div class="grid2" style="margin-top:8px"><select data-c="portion" data-d="${d}" data-id="${lg.id}">${[0.5, 0.75, 1, 1.25, 1.5].map((p) => `<option value="${p}" ${p === lg.portion ? 'selected' : ''}>Portion ×${p}</option>`).join('')}</select><select data-c="swap" data-d="${d}" data-id="${lg.id}">${S.nutrition.meals.map((x) => `<option value="${x.id}" ${x.id === lg.mealId ? 'selected' : ''}>${x.id === m.mealId ? 'As planned' : 'Swap: ' + h(x.name)}</option>`).join('')}</select></div>` : ''}</li>`;
    }
    for (const l of logs.filter((x) => !x.planned)) out += `<li class="meal-row"><span class="meal-time">${h(l.time || '')}</span><div class="grow">${h(l.name)}<div class="tiny muted">${l.kcal ?? '?'} kcal${l.portion !== 1 ? ' ×' + l.portion : ''}</div></div><button class="icon-btn" data-a="delFood" data-d="${d}" data-id="${l.id}">${icon.x}</button></li>`;
    out += `</ul><div class="row" style="gap:8px;margin-top:10px">${T.mealsPlanned(d).some((m) => !logs.some((l) => l.planned && l.time === m.time)) ? `<button class="btn grow" data-a="ateAsPlanned" data-d="${d}">✓ Ate as planned</button>` : ''}<button class="btn grow" data-a="foodSheet" data-d="${d}">+ Other food</button></div></div>`;
    const bar = (v, t, col) => `<div class="bar"><i style="width:${t ? Math.min(100, (v / t) * 100) : 0}%;background:${col}"></i></div>`;
    out += `<div class="card"><h3>Consumed vs target</h3>${n.unknown ? `<p class="small warn">${n.unknown} logged meal(s) have no nutrition data yet, so totals are incomplete.</p>` : ''}
      <div class="stack" style="margin-top:8px">${[['Calories', n.kcal, tg.kcal, 'kcal', 'var(--gold)'], ['Protein', n.p, tg.p, 'g', 'var(--workout)'], ['Carbs', n.c, tg.c, 'g', 'var(--diet)'], ['Fat', n.f, tg.f, 'g', 'var(--reading)']].map(([l, v, t, u, c]) => `<div><div class="row between small"><span>${l}</span><span class="muted">${v.toLocaleString()} / ${t.toLocaleString()} ${u}</span></div>${bar(v, t, c)}</div>`).join('')}</div>
      <div class="row" style="margin-top:14px"><label class="small muted grow">Steps (target ${tg.steps.toLocaleString()})</label><input type="number" style="width:120px" value="${S.nutrition.steps[d] ?? ''}" data-bind="nutrition.steps.${d}" data-type="num"></div>
      <p class="tiny muted" style="margin-bottom:0">The Diet ring shows how closely you stuck to the plan: each planned meal you tick counts. Off-plan food doesn’t fill it, and an unticked meal means you ate something else.</p></div>`;
    return handoffNote() + out;
  }
  function nMeals() {
    let out = '';
    S.nutrition.meals.forEach((m, i) => {
      out += `<details class="card"><summary class="row between"><span style="color:var(--text);font-weight:600">${h(m.name)}</span><span class="small muted">${m.kcal ?? '?'} kcal</span></summary>
        <label class="f">Name</label><input type="text" value="${h(m.name)}" data-bind="nutrition.meals.${i}.name">
        <div class="grid2"><div><label class="f">kcal</label><input type="number" value="${m.kcal ?? ''}" data-bind="nutrition.meals.${i}.kcal" data-type="num"></div><div><label class="f">Protein g</label><input type="number" value="${m.p ?? ''}" data-bind="nutrition.meals.${i}.p" data-type="num"></div><div><label class="f">Carbs g</label><input type="number" value="${m.c ?? ''}" data-bind="nutrition.meals.${i}.c" data-type="num"></div><div><label class="f">Fat g</label><input type="number" value="${m.f ?? ''}" data-bind="nutrition.meals.${i}.f" data-type="num"></div></div>
        <label class="f">Ingredients (one per line, e.g. "80 g oats")</label><textarea data-bind="nutrition.meals.${i}.ingText">${h(m.ingText || (m.ingredients || []).join('\n'))}</textarea>
        <p class="tiny muted">Source: ${m.src === 'handoff' ? 'handoff summary (verify against workbook)' : m.src === 'workbook' ? 'your Meal Library workbook' : 'you'}</p></details>`;
    });
    return handoffNote() + out + `<button class="btn block" data-a="addMeal">+ New meal</button>`;
  }
  function nPlan() {
    let out = `<div class="card"><h3>Office days</h3><div class="row wrap" style="gap:6px;margin-top:8px">${[1, 2, 3, 4, 5, 6, 0].map((w) => `<button class="btn sm ${S.nutrition.officeDays.includes(w) ? 'primary' : ''}" data-a="officeDay" data-w="${w}">${WD[w]}</button>`).join('')}</div><p class="tiny muted">Other days use the Home plan. You can override any single date from the Day tab.</p></div>`;
    const wps = Object.entries(S.nutrition.weekdayPlans || {}).filter(([, v]) => S.nutrition.plans[v.plan]);
    if (wps.length) out += `<div class="card"><p class="small" style="margin:0">${wps.map(([w, v]) => `<b>${WD[w]}s</b> use the <b>${h(S.nutrition.plans[v.plan].label)}</b> plan${v.from ? ` (from ${T.fmtDate(v.from, { day: 'numeric', month: 'short' })})` : ''}`).join(' · ')}. Change a single day from that day’s Diet tab.</p></div>`;
    for (const key of Object.keys(S.nutrition.plans)) {
      const p = S.nutrition.plans[key];
      out += `<div class="card"><h3>${h(p.label)} plan</h3><ul class="list">${p.items.map((it, i) => `<li class="row"><input type="time" style="width:110px" value="${it.time}" data-bind="nutrition.plans.${key}.items.${i}.time" data-rerender><select class="grow" data-bind="nutrition.plans.${key}.items.${i}.mealId">${S.nutrition.meals.map((m) => `<option value="${m.id}" ${m.id === it.mealId ? 'selected' : ''}>${h(m.name)}</option>`).join('')}</select><button class="icon-btn" data-a="planDel" data-k="${key}" data-i="${i}">${icon.x}</button></li>`).join('')}</ul><button class="btn sm" data-a="planAdd" data-k="${key}">+ Meal slot</button></div>`;
    }
    out += `<div class="card"><h3>Daily targets</h3><div class="grid2">${[['kcal', 'Calories'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g'], ['steps', 'Steps']].map(([k, l]) => `<div><label class="f">${l}</label><input type="number" value="${S.nutrition.targets[k]}" data-bind="nutrition.targets.${k}" data-type="num"></div>`).join('')}</div><p class="tiny muted">From the handoff: avg ~3,197 kcal, 214 g P, 373 g C, 97 g F; eating window ${h(S.nutrition.targets.window)}. The chat noted ~3,200 kcal is roughly your historic maintenance — targets are never auto-adjusted; change them only from real weight trends.</p></div>`;
    return out;
  }
  function nShop() {
    const start = T.today(), counts = {};
    for (let i = 0; i < 7; i++) for (const m of T.mealsPlanned(T.addDays(start, i))) counts[m.mealId] = (counts[m.mealId] || 0) + 1;
    let out = `<div class="card"><h3>Next 7 days</h3><p class="small muted" style="margin-top:0">${T.fmtDate(start)} – ${T.fmtDate(T.addDays(start, 6))}. Multiply each recipe's ingredients by the count.</p><ul class="list">`;
    for (const [id, n] of Object.entries(counts)) {
      const m = T.meal(id); const ing = (m?.ingText || '').split('\n').filter((x) => x.trim());
      out += `<li><div class="row between"><strong>${h(m?.name)}</strong><span class="pill gold">×${n}</span></div>${ing.length ? `<ul class="small muted" style="margin:6px 0 0 18px;padding:0">${ing.map((x) => `<li>${h(x)}</li>`).join('')}</ul>` : '<div class="tiny faint">Add ingredients under Meals to build the full list.</div>'}</li>`;
    }
    return out + '</ul></div>';
  }
  function nWeek() {
    const days = T.range(T.addDays(T.today(), -6), T.today());
    const av = T.ringAverages(days);
    let out = `<div class="card"><h3>Last 7 days</h3><div class="kpi" style="margin:10px 0"><div class="v" style="color:var(--diet)">${pct(av.diet)}</div><div class="l">Diet adherence</div></div><ul class="list">`;
    for (const d of days) { const n = T.dayNutrition(d), r = T.dietRing(d); out += `<li class="row between"><span>${T.fmtDate(d)}</span><span class="small muted">${n.count} meals · ${n.kcal ? n.kcal.toLocaleString() + ' kcal' : '—'}${n.unknown ? '+' : ''} · <b style="color:var(--diet)">${pct(r.pct)}</b></span></li>`; }
    return out + '</ul></div>';
  }

  /* ---------- FINANCE ---------- */
  function vFinance() {
    let out = top('Finance', { back: '#/more', eyebrow: 'Cash flow' });
    out += `<div class="seg" style="margin-bottom:14px">${[['overview', 'Overview'], ['upcoming', 'Upcoming'], ['bills', 'Bills & income'], ['bank', 'Bank import'], ['setup', 'Balance'], ['ramsey', 'Ramsey']].map(([k, l]) => `<button class="${ui.finTab === k ? 'on' : ''}" data-a="finTab" data-t="${k}">${l}</button>`).join('')}</div>`;
    return out + ({ overview: fOverview, upcoming: fUpcoming, bills: fBills, setup: fSetup, ramsey: fRamsey, bank: fBank }[ui.finTab])();
  }
  function fOverview() {
    const d = T.today(), p = T.projectedBalance(d), ms = T.monthlySummary(), und = T.undated();
    let out = '';
    const todo = [];
    if (!S.finance.anchors.length) todo.push('Record your current bank balance (Balance tab), or import a Barclays statement (Bank import tab).');
    if (und.length) todo.push(`Add payment dates for ${und.length} item(s): ${und.map((x) => h(x.name)).join(', ')}.`);
    if (todo.length) out += `<div class="notice"><b>Before forecasts are reliable:</b><br>${todo.map((x) => '• ' + x).join('<br>')}<br><span class="tiny">I won't guess payday or bill dates — they need to come from you or the workbook.</span></div>`;
    if (p) {
      const series = T.forecastSeries(d, 60);
      const low = series.filter((x) => x.bal != null).reduce((m, x) => (x.bal < m.bal ? x : m), { bal: Infinity });
      out += `<div class="card"><div class="grid2"><div class="kpi"><div class="l">Projected today</div><div class="v">${T.gbp(p.balance)}</div></div><div class="kpi"><div class="l">In 30 days</div><div class="v">${T.gbp(series[30].bal)}</div></div></div><div style="margin-top:12px">${lineChart(series.map((x) => ({ x: T.fmtDate(x.date, { day: 'numeric', month: 'short' }), y: x.bal })), { fmt: (v) => '£' + Math.round(v), ref: S.settings.lowBalance })}</div><p class="small ${low.bal < S.settings.lowBalance ? 'warn' : 'muted'}">Lowest point next 60 days: <b>${T.gbp(low.bal)}</b> on ${T.fmtDate(low.date)}.</p><p class="tiny muted" style="margin-bottom:0">Projection = your last recorded bank balance (${T.gbp(p.anchor.amount)} on ${T.fmtDate(p.anchor.date)}) + scheduled income − scheduled bills − manual items after that date. Estimates, not real transactions.</p></div>`;
    }
    out += `<div class="card tight row between" data-a="finTab" data-t="ramsey" style="cursor:pointer"><div><div class="eyebrow">Ramsey plan</div><div>${S.finance.babyStep ? 'Baby Step ' + S.finance.babyStep + ': ' + h(window.TK_GAZETTE.BABY_STEPS[S.finance.babyStep - 1]) : '10 rules for money · set your Baby Step'}</div></div><span class="link">Open ›</span></div>`;
    out += `<div class="card"><h3>Monthly picture</h3><ul class="list">
      <li class="row between"><span>Take-home income</span><b>${T.gbp(ms.income)}</b></li>
      <li class="row between"><span>Monthly commitments</span><span>−${T.gbp(ms.monthlyBills)}</span></li>
      <li class="row between"><span>Remaining after commitments</span><b>${T.gbp(ms.afterBills)}</b></li>
      <li class="row between"><span>Weekly items, averaged (×52÷12)</span><span>−${T.gbp(ms.weeklyAvg)}</span></li>
      <li class="row between"><span>After everything listed</span><b class="gold">${T.gbp(ms.afterAll)}</b></li></ul>
      <p class="tiny muted" style="margin-bottom:0">${S.finance.items.filter((i) => i.freq === 'weekly').map((i) => `${h(i.name)} at ${T.gbp(i.amount)}/week averages ${T.gbp(i.amount * 52 / 12)}/month, but real months have 4 or 5 (${T.gbp(i.amount * 4)} or ${T.gbp(i.amount * 5)}) — the date forecast uses the actual weekly dates. `).join('')}"After everything" isn't necessarily spare money: unbudgeted variable costs (food, fuel, etc.) aren't here unless you add them.</p></div>`;
    return out;
  }
  function fRamsey() {
    const G = window.TK_GAZETTE, cur = S.finance.babyStep;
    const card = S.finance.items.find((i) => i.type === 'expense' && /card/i.test(i.name));
    let o = `<div class="card"><div class="eyebrow">Dave Ramsey</div><h2 style="margin:4px 0 6px">10 Rules for Money</h2><p class="small muted" style="margin:0">Ramsey has no single official "10 rules" list. These are the ten principles he teaches most consistently, summarised in our own words and built around his 7 Baby Steps. UK notes are our adaptation of a US plan.</p></div>`;
    o += `<div class="card"><h3>Which Baby Step are you on?</h3><p class="tiny muted" style="margin-top:0">Steps 1–3 are done one at a time, in order. Steps 4, 5 and 6 run together.</p><ul class="list">${G.BABY_STEPS.map((t, i) => `<li class="row" data-a="babyStep" data-n="${i + 1}" style="cursor:pointer"><span class="mod-num ${cur && i + 1 < cur ? 'done' : ''}" style="${cur === i + 1 ? 'background:var(--gold);color:#1a1406' : ''}">${cur && i + 1 < cur ? '✓' : i + 1}</span><div class="grow"><div style="${cur === i + 1 ? 'color:var(--gold2);font-weight:700' : ''}">${h(t)}</div>${cur === i + 1 ? '<div class="tiny gold">You are here</div>' : ''}</div></li>`).join('')}</ul>${cur === 2 && card ? `<p class="small" style="margin-bottom:0">Snowball target in your budget: <b>${h(card.name)}</b> (${T.gbp(card.amount)}/month currently).</p>` : ''}${!cur ? '<p class="tiny muted" style="margin-bottom:0">Tap a step to mark where you are.</p>' : ''}</div>`;
    o += `<div class="card"><ul class="list">${G.RAMSEY.map((r, i) => `<li><div class="row" style="align-items:flex-start"><span class="serif gold" style="font-size:26px;width:34px;flex:none;line-height:1">${i + 1}</span><div class="grow"><div style="font-weight:700">${h(r.t)}</div><div class="small" style="margin-top:3px;color:#d9d2c0">${h(r.d)}</div>${r.uk ? `<div class="tiny muted" style="margin-top:4px">🇬🇧 ${h(r.uk)}</div>` : ''}</div></div></li>`).join('')}</ul></div>`;
    o += `<p class="tiny muted">Source for the Baby Steps: ramseysolutions.com/dave-ramsey-7-baby-steps. This is general education, not personal financial advice.</p>`;
    return o;
  }
  function fBank() {
    const F = S.finance, bank = F.bank || [], last = (F.imports || []).slice(-1)[0];
    const mStart = T.today().slice(0, 7) + '-01';
    const month = bank.filter((r) => r.date >= mStart);
    const matchedIds = new Set(Object.values(F.overrides).map((o) => o.bankId).filter(Boolean));
    const outs = month.filter((r) => r.amount < 0), unplanned = outs.filter((r) => !matchedIds.has(r.id));
    const byType = {}; unplanned.forEach((r) => { const k = r.type || 'Other'; byType[k] = (byType[k] || 0) + -r.amount; });
    const byPayee = {}; unplanned.forEach((r) => { const k = (r.desc.split(/\s{1,}/).slice(0, 3).join(' ') || 'Unknown').toUpperCase(); byPayee[k] = (byPayee[k] || 0) + -r.amount; });
    let o = `<div class="card"><h3>Import a Barclays statement</h3><p class="small muted" style="margin-top:0">Your file is read here on your phone. Nothing is uploaded anywhere.</p>
      <label class="btn primary block" style="cursor:pointer">Choose CSV file<input type="file" accept=".csv,text/csv,text/comma-separated-values,application/vnd.ms-excel" data-c="bankFile" style="display:none"></label>
      <details style="margin-top:12px"><summary>How to get the file from Barclays</summary><ol class="small" style="padding-left:18px;margin:8px 0 0;color:#d9d2c0">
        <li>The Barclays <b>app</b> can't export CSV. Use <b>Online Banking</b> at barclays.co.uk. On iPhone, open it in Safari and tap <b>ᴀA → Request Desktop Website</b>.</li>
        <li>Sign in, then on your current account tap <b>Show recent transactions</b> → <b>View all transactions</b>.</li>
        <li>Pick a date range (e.g. the last 2–3 months) and tap <b>Search</b>.</li>
        <li>At the bottom tap <b>Export All</b> → choose <b>CSV</b>. It saves to your Files app (Downloads).</li>
        <li>Come back here, tap <b>Choose CSV file</b>, and pick it from Downloads.</li></ol></details>
      ${last ? `<p class="tiny muted" style="margin-bottom:0">Last import ${T.fmtDate(last.on)}: ${last.rows} transactions (${T.fmtDate(last.from)} – ${T.fmtDate(last.to)}), ${last.added} new, ${last.matched} matched to bills.</p>` : ''}</div>`;
    if (!bank.length) return o + `<p class="tiny muted">Tip: import every week or two, then record your balance. Forecasts restart from real numbers, bills are ticked off automatically, and your bill dates are learned from your statement.</p>`;
    o += `<div class="card"><h3>This month from your statement</h3><div class="grid2" style="margin-top:8px"><div class="kpi"><div class="l">Money out</div><div class="v">${T.gbp(outs.reduce((a, r) => a - r.amount, 0))}</div></div><div class="kpi"><div class="l">Not in your plan</div><div class="v warn">${T.gbp(unplanned.reduce((a, r) => a - r.amount, 0))}</div></div></div>
      ${Object.keys(byType).length ? `<div class="small muted" style="margin-top:12px">Unplanned spending by type</div><ul class="list">${Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `<li class="row between"><span>${h(k)}</span><b>${T.gbp(v)}</b></li>`).join('')}</ul>` : ''}
      ${Object.keys(byPayee).length ? `<div class="small muted" style="margin-top:8px">Top payees</div><ul class="list">${Object.entries(byPayee).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<li class="row between"><span class="small">${h(k)}</span><span>${T.gbp(v)}</span></li>`).join('')}</ul>` : ''}
      <p class="tiny muted" style="margin-bottom:0">"Not in your plan" is anything that didn't match a bill in your Finance tab, such as food, fuel or shopping. Add regular ones as bills so forecasts include them.</p></div>`;
    o += `<div class="card"><h3>Recent transactions</h3><ul class="list">${[...bank].reverse().slice(0, 40).map((r) => `<li class="row between"><div class="grow" style="min-width:0"><div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h(r.desc || r.type)}</div><div class="tiny muted">${T.fmtDate(r.date)}${r.type ? ' · ' + h(r.type) : ''}${matchedIds.has(r.id) ? ' · <span class="good">✓ matched bill</span>' : ''}</div></div><div class="${r.amount > 0 ? 'good' : ''}" style="font-variant-numeric:tabular-nums">${r.amount > 0 ? '+' : ''}${T.gbp(r.amount)}</div></li>`).join('')}</ul>
      <button class="btn danger sm" style="margin-top:10px" data-a="clearBank">Remove imported transactions</button></div>`;
    return o;
  }
  function sheetImport() {
    const P = ui.importPreview; if (!P) return '';
    const { parsed, recon } = P;
    const ins = parsed.rows.filter((r) => r.amount > 0).reduce((a, r) => a + r.amount, 0), outs = parsed.rows.filter((r) => r.amount < 0).reduce((a, r) => a - r.amount, 0);
    return `<div class="row between"><h2>Review import</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div>
      <p class="small muted">${parsed.format} file · ${parsed.rows.length} transactions · ${T.fmtDate(parsed.from)} – ${T.fmtDate(parsed.to)}<br>In ${T.gbp(ins)} · Out ${T.gbp(outs)}</p>
      ${recon.suggestions.length ? `<h3 style="margin-top:14px">Learned from your statement</h3><p class="tiny muted" style="margin-top:0">These bills had no date set. Tick the ones that look right.</p><ul class="list">${recon.suggestions.map((g, i) => `<li><label class="row" style="align-items:flex-start"><input type="checkbox" checked data-sugg="${i}"><div><div><b>${h(g.name)}</b> → ${g.field === 'day' ? `monthly on the <b>${ordinal(g.value)}</b>` : `every <b>${WDL[g.value]}</b>`}</div><div class="tiny muted">${g.evidence.map(h).join('<br>')}</div></div></label></li>`).join('')}</ul>` : ''}
      <h3 style="margin-top:14px">Bills matched (${recon.matches.length})</h3>${recon.matches.length ? `<ul class="list">${recon.matches.map((m) => `<li class="row between"><span class="small">✓ ${h(m.name)} <span class="tiny muted">${T.fmtDate(m.date)}</span></span><span class="small">${T.gbp(m.amount)}${Math.abs(m.amount) !== Math.abs(m.expected) ? ` <span class="warn tiny">(expected ${T.gbp(Math.abs(m.expected))})</span>` : ''}</span></li>`).join('')}</ul>` : `<p class="tiny muted">${recon.suggestions.length ? 'More will match once the learned dates above are applied.' : 'None yet — set your bill dates (or accept the suggestions) and re-import.'}</p>`}
      <p class="small" style="margin-top:12px">${recon.unmatched.filter((r) => r.amount < 0).length} other payments (day-to-day spending) will be added to your Bank view.</p>
      <button class="btn primary block" data-a="confirmImport" style="margin-top:10px">Import</button>`;
  }
  const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const statusPill = (s) => `<span class="pill ${s === 'paid' ? 'good' : s === 'confirmed' ? 'gold' : ''}">${s}</span>`;
  function fUpcoming() {
    const d = T.today(), occ = T.occurrences(d, T.addDays(d, 45));
    if (!occ.length) return `<div class="card empty">Nothing scheduled in the next 45 days. Add payment dates under <b>Bills & income</b>.</div>`;
    let out = `<div class="card"><p class="small muted" style="margin-top:0">Tap to change status, amount or date for a single occurrence. Expected → Confirmed → Paid.</p><ul class="list">`;
    let month = '';
    for (const o of occ) {
      const mm = o.date.slice(0, 7);
      if (mm !== month) { month = mm; out += `<li class="eyebrow" style="padding-top:14px">${T.toD(o.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</li>`; }
      const bal = T.projectedBalance(o.date);
      out += `<li class="row between" data-a="occSheet" data-k="${h(o.key)}" data-d="${o.date}" style="cursor:pointer"><div class="grow"><div>${h(o.name)}</div><div class="tiny muted">${T.fmtDate(o.date)} ${statusPill(o.status)}${bal ? ` · bal after day ≈ ${T.gbp(bal.balance)}` : ''}</div></div><div class="${o.amount > 0 ? 'good' : ''}" style="font-variant-numeric:tabular-nums">${o.amount > 0 ? '+' : ''}${T.gbp(o.amount)}</div></li>`;
    }
    return out + `</ul></div><button class="btn block" data-a="txnSheet">+ One-off income or spending</button>`;
  }
  function fBills() {
    const items = S.finance.items, per = (it) => (it.freq === 'monthly' || it.freq === 'lastweekday' ? 'mo' : it.freq === 'weekly' ? 'wk' : it.freq === 'yearly' ? 'yr' : 'once');
    const needsReview = items.filter((i) => /review|provisional/i.test(i.conf || '')).length;
    const placeholder = items.some((i) => i.src === 'handoff' || i.src === 'derived');
    let out = placeholder ? `<div class="notice">Some amounts below come from the handoff summary. Send me your budget workbook to load the exact lines and dates.</div>` : '';
    if (needsReview) out += `<div class="notice">${needsReview} item(s) are marked <b>Review</b> or <b>Provisional</b> in your budget: their dates vary. A Barclays statement import will show when they actually leave your account.</div>`;
    const row = (it) => `<li class="row between" data-a="itemSheet" data-id="${it.id}" style="cursor:pointer"><div class="grow" style="min-width:0"><div>${h(it.name)}${it.variable ? ' <span class="pill">allowance</span>' : ''}</div><div class="tiny ${whenStr(it) ? 'muted' : 'warn'}">${whenStr(it) || 'No date set — tap to add'}${it.payee ? ' · ' + h(it.payee) : ''}${it.conf && /review|provisional/i.test(it.conf) ? ` · <span class="warn">${h(it.conf.split('·')[0].trim())}</span>` : ''}</div></div><b style="font-variant-numeric:tabular-nums">${T.gbp(it.amount)}<span class="tiny muted">/${per(it)}</span></b></li>`;
    const inc = items.filter((i) => i.type === 'income');
    out += `<div class="card"><h3>Income</h3><ul class="list">${inc.map(row).join('')}</ul></div>`;
    const exp = items.filter((i) => i.type === 'expense');
    const cats = {}; for (const it of exp) (cats[it.category || 'Other'] = cats[it.category || 'Other'] || []).push(it);
    const monthly = (it) => (it.freq === 'weekly' ? it.amount * 52 / 12 : it.freq === 'yearly' ? it.amount / 12 : it.freq === 'once' ? 0 : it.amount);
    const order = Object.entries(cats).sort((x, y) => y[1].reduce((a, i) => a + monthly(i), 0) - x[1].reduce((a, i) => a + monthly(i), 0));
    for (const [cat, list] of order) {
      list.sort((x, y) => (x.day || 99) - (y.day || 99));
      out += `<div class="card"><div class="card-head"><h3>${h(cat)}</h3><span class="small muted">${T.gbp(list.reduce((a, i) => a + monthly(i), 0))}/mo</span></div><ul class="list">${list.map(row).join('')}</ul></div>`;
    }
    return out + `<button class="btn block" data-a="itemSheet" data-id="">+ Add income or bill</button>`;
  }
  const ord = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const whenStr = (it) => it.freq === 'lastweekday' ? (it.weekday != null ? `Last ${WDL[it.weekday]} of each month` : '') : it.freq === 'monthly' ? (it.day ? `Monthly on the ${ord(it.day)}` : '') : it.freq === 'weekly' ? (it.weekday != null ? `Every ${WDL[it.weekday]}` : '') : it.date ? (it.freq === 'yearly' ? 'Yearly on ' : 'On ') + T.fmtDate(it.date, { day: 'numeric', month: 'short', year: it.freq === 'once' ? 'numeric' : undefined }) : '';
  function fSetup() {
    const a = [...S.finance.anchors].sort((x, y) => y.date.localeCompare(x.date));
    return `<div class="card"><h3>Record actual bank balance</h3><p class="small muted" style="margin-top:0">Enter what your banking app shows. Forecasts restart from your latest figure — this is how you reconcile. No bank connection is made.</p><form data-f="anchor"><div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${T.today()}"></div><div><label class="f">Balance (£)</label><input type="number" step="0.01" name="amount" inputmode="decimal" required></div></div><button class="btn primary block" style="margin-top:12px">Save balance</button></form><p class="tiny muted">Tip: after recording a balance, mark anything already taken from your account as <b>Paid</b> in Upcoming so it isn't counted twice.</p></div>
      ${a.length ? `<div class="card"><h3>Balance history</h3><ul class="list">${a.map((x) => `<li class="row between"><span>${T.fmtDate(x.date)}</span><span class="row"><b>${T.gbp(x.amount)}</b><button class="icon-btn" data-a="delAnchor" data-id="${x.id}">${icon.x}</button></span></li>`).join('')}</ul></div>` : ''}
      <div class="card"><h3>Low-balance alert</h3><div class="row"><span class="grow small muted">Warn me if a projection falls below</span><input type="number" style="width:110px" value="${S.settings.lowBalance}" data-bind="settings.lowBalance" data-type="num"></div></div>`;
  }
  function sheetItem(id) {
    const it = id ? S.finance.items.find((x) => x.id === id) : { name: '', type: 'expense', amount: '', freq: 'monthly' };
    return `<div class="row between"><h2>${id ? 'Edit' : 'New'} item</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="item" data-id="${id || ''}">
      <label class="f">Name</label><input type="text" name="name" value="${h(it.name)}" required>
      <div class="grid2"><div><label class="f">Type</label><select name="type"><option value="expense" ${it.type === 'expense' ? 'selected' : ''}>Outgoing</option><option value="income" ${it.type === 'income' ? 'selected' : ''}>Income</option></select></div><div><label class="f">Amount (£)</label><input type="number" step="0.01" name="amount" value="${it.amount}" required></div></div>
      <label class="f">Frequency</label><select name="freq">${[['monthly', 'Monthly (day of month)'], ['lastweekday', 'Monthly (last weekday, e.g. last Thursday)'], ['weekly', 'Weekly'], ['yearly', 'Yearly'], ['once', 'One-off']].map(([v, l]) => `<option value="${v}" ${it.freq === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="grid2"><div><label class="f">Day of month (monthly)</label><input type="number" min="1" max="31" name="day" value="${it.day ?? ''}"></div><div><label class="f">Weekday (weekly / last-weekday)</label><select name="weekday"><option value="">—</option>${WDL.map((w, i) => `<option value="${i}" ${+it.weekday === i && it.weekday != null ? 'selected' : ''}>${w}</option>`).join('')}</select></div></div>
      <label class="f">Date (yearly / one-off)</label><input type="date" name="date" value="${it.date || ''}">
      <label class="row" style="margin-top:12px"><input type="checkbox" name="variable" ${it.variable ? 'checked' : ''}> <span class="small">Variable amount</span></label>
      ${it.payee || it.category ? `<p class="tiny muted">${[it.payee && 'Payee: ' + h(it.payee), it.category && 'Category: ' + h(it.category), it.method && h(it.method)].filter(Boolean).join(' · ')}</p>` : ''}${it.conf ? `<p class="tiny ${/review|provisional/i.test(it.conf) ? 'warn' : 'muted'}">Date confidence: ${h(it.conf)}${it.seen ? ' — seen on ' + h(it.seen) : ''}</p>` : ''}${it.note ? `<p class="tiny warn">${h(it.note)}</p>` : ''}
      <p class="tiny muted">Months shorter than the chosen day use the last day of the month. Weekend/bank-holiday shifts aren't applied automatically — override a single occurrence in Upcoming.</p>
      <div class="row" style="margin-top:12px">${id ? `<button type="button" class="btn danger" data-a="delItem" data-id="${id}">Delete</button>` : ''}<button class="btn primary grow">Save</button></div></form>`;
  }
  function sheetOcc(key, date) {
    if (key.startsWith('txn|')) {
      const t = S.finance.txns.find((x) => x.id === key.slice(4));
      return sheetTxn(t);
    }
    const o = T.occurrences(T.addDays(date, -40), T.addDays(date, 40)).find((x) => x.key === key);
    if (!o) return '<div class="empty">Not found</div>';
    return `<div class="row between"><h2>${h(o.name)}</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="small muted">Scheduled ${T.fmtDate(key.split('|')[1])}. Changes apply to this occurrence only.</p><form data-f="occ" data-k="${h(key)}">
      <div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${o.date}"></div><div><label class="f">Amount (£)</label><input type="number" step="0.01" name="amount" value="${Math.abs(o.amount)}"></div></div>
      <label class="f">Status</label><div class="seg">${['expected', 'confirmed', 'paid'].map((s) => `<label style="flex:1"><input type="radio" name="status" value="${s}" ${o.status === s ? 'checked' : ''} style="display:none"><button type="button" class="${o.status === s ? 'on' : ''}" data-a="radioSeg" style="width:100%">${s[0].toUpperCase() + s.slice(1)}</button></label>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button type="button" class="btn ghost" data-a="occReset" data-k="${h(key)}">Reset</button><button class="btn primary grow">Save</button></div></form>`;
  }
  function sheetTxn(t) {
    t = t || { date: T.today(), desc: '', amount: '', status: 'expected' };
    const out = +t.amount < 0 || t.amount === '';
    return `<div class="row between"><h2>${t.id ? 'Edit' : 'New'} one-off</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="txn" data-id="${t.id || ''}">
      <label class="f">Description</label><input type="text" name="desc" value="${h(t.desc)}" required>
      <div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${t.date}"></div><div><label class="f">Amount (£)</label><input type="number" step="0.01" name="amount" value="${t.amount === '' ? '' : Math.abs(t.amount)}" required></div></div>
      <div class="grid2"><div><label class="f">Direction</label><select name="dir"><option value="out" ${out ? 'selected' : ''}>Money out</option><option value="in" ${!out ? 'selected' : ''}>Money in</option></select></div><div><label class="f">Status</label><select name="status">${['expected', 'confirmed', 'paid'].map((s) => `<option ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>
      <div class="row" style="margin-top:14px">${t.id ? `<button type="button" class="btn danger" data-a="delTxn" data-id="${t.id}">Delete</button>` : ''}<button class="btn primary grow">Save</button></div></form>`;
  }

  /* ---------- ACADEMY ---------- */
  function vAcademy() {
    let out = top('The Key Academy', { eyebrow: 'Five courses · twelve weeks each' });
    const wk = T.range(T.startOfWeek(T.today()), T.today()).reduce((a, d) => a + T.studyMinutes(d), 0);
    out += `<div class="grid2" style="margin-bottom:14px"><div class="kpi"><div class="v" style="color:var(--reading)">${wk}</div><div class="l">Minutes this week</div></div><a class="kpi" href="#/conversation" style="text-decoration:none;color:inherit"><div class="v gold serif">✦</div><div class="l">Great Conversation ›</div></a></div>`;
    for (const c of window.TK_COURSES) {
      const p = T.courseProgress(c.id);
      out += `<a class="card course-card" href="#/course/${c.id}"><span class="spine" style="background:${c.accent}"></span><div style="padding-left:6px"><div class="eyebrow" style="color:${c.accent}">${h(c.author)}</div><h2 style="margin:2px 0 6px">${h(c.title)}</h2><p class="small muted" style="margin:0 0 10px">${h(c.blurb)}</p><div class="bar"><i style="width:${Math.round(p.pct * 100)}%;background:${c.accent}"></i></div><div class="row between tiny muted" style="margin-top:6px"><span>${p.read}/12 readings · ${p.lect}/12 lectures</span><span>Mastery ${pct(p.mastery)}</span></div></div></a>`;
    }
    out += `<p class="tiny muted">Lectures are original study material written to accompany the books you own — not reproductions of the texts or of any other academy's lectures. Video links marked ✓ were checked to exist on ${'21 Nov 2026'}; others are YouTube searches you can replace with your own picks.</p>`;
    return out;
  }
  function vCourse(cid) {
    const c = T.course(cid); if (!c) return top('Not found', { back: '#/academy' });
    const p = T.courseProgress(cid);
    let out = top(h(c.title), { back: '#/academy', eyebrow: c.author });
    out += `<div class="card"><p class="small" style="margin-top:0">${h(c.blurb)}</p><div class="grid3"><div class="kpi"><div class="v">${p.read}</div><div class="l">Readings</div></div><div class="kpi"><div class="v">${p.lect}</div><div class="l">Lectures</div></div><div class="kpi"><div class="v">${pct(p.mastery)}</div><div class="l">Mastery</div></div></div>
      <label class="f">Your edition / translation</label><input type="text" placeholder="e.g. Penguin Classics, trans. Robin Buss" value="${h(S.study.editions[cid] || '')}" data-bind="study.editions.${cid}">
      <p class="tiny ${cid === 'bible' ? 'warn' : 'muted'}">${h(c.edition)}</p></div>`;
    out += `<div class="card"><h3>Modules</h3>${c.weeks.map((w, i) => {
      const pr = S.study.progress[T.modKey(cid, i)] || {}, ok = T.unlocked(cid, i);
      return `<a class="mod-row" href="#/module/${cid}/${i}"><span class="mod-num ${pr.read && pr.lecture ? 'done' : ''}">${pr.read && pr.lecture ? '✓' : i + 1}</span><div class="grow"><div style="font-weight:600">${ok ? h(w.t) : 'Week ' + (i + 1) + ' · locked'}</div><div class="tiny muted">${h(w.r)}${!ok ? ' · spoiler guard' : ''}</div></div><span class="faint">›</span></a>`;
    }).join('')}</div>`;
    return out;
  }
  function vModule(cid, i) {
    i = +i; const c = T.course(cid); const w = c?.weeks[i]; if (!w) return top('Not found', { back: '#/academy' });
    const k = T.modKey(cid, i), pr = S.study.progress[k] || {}, ok = T.unlocked(cid, i);
    let out = top(h(w.t), { back: '#/course/' + cid, eyebrow: `${c.title} · Week ${i + 1}` });
    out += `<div class="card"><div class="eyebrow">Reading assignment</div><div class="serif" style="font-size:20px;margin:4px 0">${h(w.r)}</div><div class="tiny muted">${S.study.editions[cid] ? 'Your edition: ' + h(S.study.editions[cid]) : 'Set your edition on the course page'}</div>
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn sm ${pr.read ? 'primary' : ''}" data-a="modFlag" data-k="${k}" data-f="read">${pr.read ? '✓ Read' : 'Mark read'}</button><button class="btn sm ${pr.lecture ? 'primary' : ''}" data-a="modFlag" data-k="${k}" data-f="lecture" ${ok ? '' : 'disabled'}>${pr.lecture ? '✓ Lecture done' : 'Lecture done'}</button><button class="btn sm" data-a="studySheet" data-d="${T.today()}" data-c="${cid}">+ Log time</button></div></div>`;
    if (!ok) {
      return out + `<div class="card locked"><div class="faint">${icon.lock}</div><h3 style="margin:8px 0">Spoiler guard</h3><p class="small muted">This lecture discusses events from ${h(w.r)}. Mark last week's reading as done to unlock it, or reveal it anyway.</p><button class="btn" data-a="modFlag" data-k="${k}" data-f="revealed">Reveal anyway</button></div>`;
    }
    out += `<div class="readbar"><i id="readBarFill"></i></div><div class="card"><div class="row between"><div class="eyebrow">Lecture</div><div class="row" style="gap:6px"><button class="btn sm" data-a="readSize" data-n="-1" aria-label="Smaller text">A−</button><button class="btn sm" data-a="readSize" data-n="1" aria-label="Larger text">A+</button></div></div><div class="lecture" style="margin-top:10px;font-size:${S.settings.readSize || 18}px">${w.l.split('\n\n').map((p) => `<p>${h(p)}</p>`).join('')}</div>${i > 0 && c.weeks[0].l.length > w.l.length * 2 ? '<p class="tiny faint">Phase-1 lecture: concise. Full-length lectures are authored progressively, once your edition is confirmed.</p>' : ''}<div class="row wrap" style="gap:6px">${(w.themes || []).map((t) => `<a class="pill gold" href="#/conversation" data-a="setTheme" data-t="${t}" style="text-decoration:none">✦ ${t}</a>`).join('')}</div></div>`;
    // videos
    const mine = S.study.videos[k] || [];
    out += `<div class="card"><div class="eyebrow">Watch</div><div style="margin-top:10px">${[...w.v, ...mine.map((m) => ({ ...m, mine: true }))].map((v, vi) => `<div class="video"><div class="row between" style="align-items:flex-start"><div class="grow"><div style="font-weight:600">${h(v.title)}</div><div class="tiny muted">${v.channel ? h(v.channel) + ' · ' : ''}${v.verified ? '<span class="good">✓ link checked</span>' : v.mine ? 'added by you' : '<span class="warn">search — not a vetted pick</span>'}</div></div>${v.mine ? `<button class="icon-btn" data-a="delVideo" data-k="${k}" data-i="${vi - w.v.length}">${icon.x}</button>` : ''}</div>${v.why ? `<div class="small" style="margin-top:6px">${h(v.why)}</div>` : ''}${v.ask ? `<div class="small gold" style="margin-top:4px">Viewing question: ${h(v.ask)}</div>` : ''}<a class="btn sm" style="margin-top:8px" href="${h(v.url)}" target="_blank" rel="noopener">Open ↗</a></div>`).join('')}</div>
      <details><summary>+ Add a video you found</summary><form data-f="video" data-k="${k}"><label class="f">Title</label><input type="text" name="title" required><label class="f">URL</label><input type="url" name="url" required placeholder="https://www.youtube.com/watch?v=…"><label class="f">Why it matters</label><input type="text" name="why"><button class="btn block" style="margin-top:10px">Save video</button></form></details></div>`;
    // discussion
    const ans = S.study.answers[k] || {};
    out += `<div class="card"><div class="eyebrow">Socratic discussion</div>${w.q.map((q, qi) => `<label class="f" style="color:var(--text);font-size:15px;margin-top:14px">${qi + 1}. ${h(q)}</label><textarea data-bind="study.answers.${k}.q${qi}" placeholder="Think it through in writing…">${h(ans['q' + qi] || '')}</textarea>`).join('')}
      <button class="btn block" style="margin-top:12px" data-a="tutorPrompt" data-c="${cid}" data-i="${i}">Copy AI tutor prompt</button><p class="tiny muted">Copies a spoiler-safe Socratic tutor prompt (including your answers) to paste into Claude. A built-in tutor needs a secure backend — see the README.</p></div>`;
    // quiz
    if (w.quiz) {
      const qs = S.study.quiz[k] || { picks: {} };
      out += `<div class="card"><div class="card-head"><div class="eyebrow">Check your understanding</div>${qs.total ? `<span class="pill gold">${qs.score}/${qs.total}</span>` : ''}</div>${w.quiz.map((q, qi) => {
        const pick = qs.picks?.[qi];
        return `<div style="margin-top:12px"><div style="font-weight:600">${qi + 1}. ${h(q.q)}</div>${q.o.map((o, oi) => `<button class="quiz-opt ${pick != null ? (oi === q.a ? 'right' : oi === pick ? 'wrong' : '') : ''}" data-a="quizPick" data-k="${k}" data-c="${cid}" data-i="${i}" data-q="${qi}" data-o="${oi}" ${pick != null ? 'disabled' : ''}>${h(o)}</button>`).join('')}${pick != null ? `<div class="small muted">${h(q.why)}</div>` : ''}</div>`;
      }).join('')}${qs.total ? `<button class="btn sm ghost" style="margin-top:10px" data-a="quizReset" data-k="${k}">Retake</button>` : ''}</div>`;
    }
    out += `<div class="card"><div class="eyebrow">Reflection & notes</div><textarea style="margin-top:10px;min-height:140px" data-bind="study.notes.${k}" placeholder="Key ideas, quotes (short), how this connects to your life and the other books…">${h(S.study.notes[k] || '')}</textarea></div>`;
    out += `<div class="row">${i > 0 ? `<a class="btn grow" href="#/module/${cid}/${i - 1}">‹ Week ${i}</a>` : ''}${i < 11 ? `<a class="btn grow" href="#/module/${cid}/${i + 1}">Week ${i + 2} ›</a>` : ''}</div>`;
    return out;
  }
  function vConversation() {
    let out = top('The Great Conversation', { back: '#/academy', eyebrow: 'Across your courses' });
    out += `<p class="small muted">Follow one idea through every book you're studying. Only modules you've unlocked appear, so fiction stays spoiler-free.</p><div class="row wrap" style="gap:6px;margin-bottom:14px">${window.TK_THEMES.map((t) => `<button class="btn sm ${ui.theme === t ? 'primary' : ''}" data-a="setTheme" data-t="${t}">${t}</button>`).join('')}</div>`;
    let any = false;
    for (const c of window.TK_COURSES) {
      const mods = c.weeks.map((w, i) => ({ w, i })).filter(({ w, i }) => (w.themes || []).includes(ui.theme) && T.unlocked(c.id, i));
      if (!mods.length) continue; any = true;
      out += `<div class="card"><div class="eyebrow" style="color:${c.accent}">${h(c.title)}</div><ul class="list">${mods.map(({ w, i }) => { const a = S.study.answers[T.modKey(c.id, i)] || {}; const first = Object.values(a).find((x) => x && x.trim()); return `<li><a href="#/module/${c.id}/${i}" style="text-decoration:none;color:inherit"><div style="font-weight:600">Wk ${i + 1} · ${h(w.t)}</div><div class="tiny muted">${h(w.r)}</div>${first ? `<div class="small" style="margin-top:4px;font-style:italic">"${h(first.slice(0, 140))}${first.length > 140 ? '…' : ''}"</div>` : ''}</a></li>`; }).join('')}</ul></div>`;
    }
    if (!any) out += '<div class="card empty">No unlocked modules on this theme yet.</div>';
    return out;
  }
  function tutorPrompt(cid, i) {
    const c = T.course(cid), w = c.weeks[i], k = T.modKey(cid, i), a = S.study.answers[k] || {};
    const readTo = c.weeks.map((_, j) => (S.study.progress[T.modKey(cid, j)] || {}).read ? j : -1).filter((j) => j >= 0).pop();
    return `You are a rigorous, warm Socratic tutor for a university-level course on "${c.title}" by ${c.author}.
Module: Week ${i + 1} — ${w.t}. Assigned reading: ${w.r}. Edition: ${S.study.editions[cid] || 'not specified'}.
${c.fiction ? `SPOILER BOUNDARY: I have read up to and including "${readTo != null ? c.weeks[readTo].r : 'nothing yet'}". Do not reveal or hint at anything after that point.` : ''}
Do not reproduce long passages of the text. Ask me one probing question at a time, challenge weak reasoning, offer serious counterarguments, and only explain once I've attempted an answer.
Discussion questions and my current answers:
${w.q.map((q, qi) => `${qi + 1}. ${q}\n   My answer: ${(a['q' + qi] || '(not answered yet)').trim()}`).join('\n')}
Start by asking about whichever of my answers is weakest.`;
  }

  /* ---------- LOCK-IN ---------- */
  function vLockin() {
    const ci = T.cycleInfo();
    let out = top('Lock-in', { back: '#/more', eyebrow: ci ? `${T.fmtDate(ci.start, { day: 'numeric', month: 'long' })} – ${T.fmtDate(ci.end, { day: 'numeric', month: 'long', year: 'numeric' })}` : '' });
    out += `<div class="card"><p class="serif" style="font-size:18px;margin-top:0">Twelve weeks, fully locked in.</p>${((S.personal && S.personal.lockin) || []).map((x) => `<div class="lock-item"><div class="row between"><h3 style="margin:0">${h(x.k)}</h3><span class="pill gold">${h(x.d)}</span></div><p class="small" style="margin:8px 0 0;color:#d9d2c0">${h(x.body)}</p></div>`).join('')}</div>`;
    if (!((S.personal && S.personal.lockin) || []).length) out += `<div class="notice">No commitments loaded. Unlock your personal setup in Settings to see your lock-in.</div>`;
    out += `<p class="tiny muted">This is your reference, not a checklist. Daily tracking happens through the three rings. Work and career goals are deliberately kept out of The Key.</p>`;
    return out;
  }

  /* ---------- PROGRESS ---------- */
  function vProgress() {
    const ws = ui.progWeek || T.startOfWeek(T.today()), we = T.addDays(ws, 6), days = T.range(ws, we);
    const prev = T.range(T.addDays(ws, -7), T.addDays(ws, -1));
    const av = T.ringAverages(days), pv = T.ringAverages(prev);
    let out = top('Progress', { back: '#/more', eyebrow: 'Weekly review' });
    out += `<div class="row between" style="margin-bottom:12px"><button class="icon-btn" data-a="progMove" data-n="-7">‹</button><div class="serif" style="font-size:18px">${T.fmtDate(ws, { day: 'numeric', month: 'short' })} – ${T.fmtDate(we, { day: 'numeric', month: 'short' })}</div><button class="icon-btn" data-a="progMove" data-n="7">›</button></div>`;
    out += `<div class="card"><h3>Rings</h3><div class="grid2" style="margin-top:10px">${RK.map((k) => { const dlt = av[k] != null && pv[k] != null ? Math.round((av[k] - pv[k]) * 100) : null; return `<div class="kpi"><div class="v" style="color:var(--${k})">${pct(av[k])}</div><div class="l">${RING[k]}</div><div class="tiny ${dlt > 0 ? 'good' : dlt < 0 ? 'warn' : 'muted'}">${dlt == null ? '' : (dlt > 0 ? '▲ ' : dlt < 0 ? '▼ ' : '') + Math.abs(dlt) + ' pts vs last wk'}</div></div>`; }).join('')}</div><div class="row" style="justify-content:space-between;margin-top:12px">${days.map((d) => `<div style="text-align:center" data-a="openDay" data-d="${d}">${ringSVG(T.rings(d), 38, 9)}<div class="tiny faint">${WD[T.weekday(d)][0]}</div></div>`).join('')}</div></div>`;
    const sess = S.sessions.filter((s) => s.date >= ws && s.date <= we), runs = S.runs.filter((r) => r.date >= ws && r.date <= we);
    out += `<div class="card"><h3>Training</h3><div class="grid3" style="margin-top:10px"><div class="kpi"><div class="v">${sess.length}</div><div class="l">Sessions</div></div><div class="kpi"><div class="v">${sess.reduce((a, s) => a + T.workSets(s).length, 0)}</div><div class="l">Work sets</div></div><div class="kpi"><div class="v">${Math.round(sess.reduce((a, s) => a + volume(s), 0) / 1000 * 10) / 10}t</div><div class="l">Volume</div></div><div class="kpi"><div class="v">${runs.length}</div><div class="l">Runs</div></div><div class="kpi"><div class="v">${runs.reduce((a, r) => a + (+r.min || 0), 0)}</div><div class="l">Run min</div></div><div class="kpi"><div class="v">${T.round2(runs.reduce((a, r) => a + (+r.km || 0), 0))}</div><div class="l">km</div></div></div>${legSets(sess)}</div>`;
    const meals = days.reduce((a, d) => a + T.mealLogs(d).length, 0), planned = days.filter((d) => d <= T.today()).reduce((a, d) => a + T.mealsPlanned(d).length, 0);
    const kc = days.map((d) => T.dayNutrition(d)).filter((n) => n.count && !n.unknown);
    out += `<div class="card"><h3>Nutrition</h3><div class="grid2" style="margin-top:10px"><div class="kpi"><div class="v">${meals}/${planned}</div><div class="l">Meals logged</div></div><div class="kpi"><div class="v">${kc.length ? Math.round(kc.reduce((a, n) => a + n.kcal, 0) / kc.length).toLocaleString() : '—'}</div><div class="l">Avg kcal (complete days)</div></div></div></div>`;
    const gm = days.reduce((a, d) => a + gMinutes(d), 0), gdays = days.filter((d) => gMinutes(d) >= G().goal).length;
    out += `<div class="card"><h3>🎸 Guitar</h3><div class="grid2" style="margin-top:10px"><div class="kpi"><div class="v">${gm}</div><div class="l">Minutes</div></div><div class="kpi"><div class="v">${gdays}/7</div><div class="l">Days at 30 min</div></div></div></div>`;
    const sm = days.reduce((a, d) => a + T.studyMinutes(d), 0);
    out += `<div class="card"><h3>Study</h3><div class="grid2" style="margin-top:10px"><div class="kpi"><div class="v">${sm}</div><div class="l">Minutes</div></div><div class="kpi"><div class="v">${Math.round(sm / 60 * 10) / 10}h</div><div class="l">Hours</div></div></div></div>`;
    const bw = [...S.body].filter((x) => x.weight).sort((a, b) => a.date.localeCompare(b.date));
    if (bw.length >= 2) out += `<div class="card"><h3>Bodyweight</h3>${lineChart(bw.map((x) => ({ x: T.fmtDate(x.date, { day: 'numeric', month: 'short' }), y: x.weight })), { color: 'var(--diet)', fmt: (v) => v + ' kg' })}</div>`;
    // cycle heat strip
    const ci = T.cycleInfo();
    if (ci) {
      const cd = T.range(ci.start, ci.end);
      out += `<div class="card"><h3>${h(ci.name)}</h3><p class="tiny muted" style="margin-top:0">Each square is one day. Brighter = more complete. Hatched = rest.</p>${RK.map((k) => `<div class="row" style="gap:2px;margin-top:6px;flex-wrap:wrap">${cd.map((d) => { const r = T.rings(d)[k]; const op = r.state === 'future' ? 0.05 : r.state === 'rest' ? 0.25 : 0.12 + 0.88 * r.pct; return `<span title="${d}" style="width:7px;height:12px;border-radius:2px;background:var(--${k});opacity:${op};${r.state === 'rest' ? 'background-image:repeating-linear-gradient(45deg,transparent 0 2px,#000 2px 3px)' : ''}"></span>`; }).join('')}</div>`).join('')}</div>`;
    }
    out += `<div class="card"><div class="card-head"><h3>The Key Cycles</h3><button class="link" data-a="cycleSheet">+ New cycle</button></div><ul class="list">${S.cycles.map((c) => `<li class="row between" data-a="cycleSheet" data-id="${c.id}" style="cursor:pointer"><span>${h(c.name)} <span class="tiny gold">Edit</span></span><span class="small muted">${T.fmtDate(c.start, { day: 'numeric', month: 'short', year: '2-digit' })} – ${T.fmtDate(c.end, { day: 'numeric', month: 'short', year: '2-digit' })}</span></li>`).join('')}</ul><p class="tiny muted">New cycles keep all history. Rings and trends here show patterns, not proof of cause and effect.</p></div>`;
    return out;
  }
  function legSets(sess) {
    const re = /squat|lunge|leg|calf|hip thrust|deadlift|step-up|split|good morning|swing|hamstring/i, core = /plank|crunch|ab |ab wheel|leg raise|pallof|dead bug|core|carry|hang/i;
    let l = 0, c = 0; for (const s of sess) for (const e of s.exercises) { const n = e.sets.filter((x) => x.done && !x.warmup).length; if (re.test(e.name)) l += n; if (core.test(e.name)) c += n; }
    return `<p class="small muted" style="margin-bottom:0">Priority focus this cycle — <b style="color:var(--text)">${l}</b> leg sets · <b style="color:var(--text)">${c}</b> core sets this week (matched by exercise name).</p>`;
  }

  /* ---------- DISCOVER: THE KEY GAZETTE ---------- */
  const DX = window.TK_DISCOVER, GZ = window.TK_GAZETTE;
  function srng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const allArticles = () => [...GZ.articles, ...((S.personal && S.personal.articles) || [])];
  const gzById = (id) => allArticles().find((a) => a.id === id);
  function quoteOfDay(date) {
    const qs = S.myQuotes || []; if (!qs.length) return null;
    // each quote gets a fixed pseudo-random slot, so adding one doesn't reshuffle the rest
    const keyed = qs.map((q) => ({ q, k: srng('q' + q.id)() })).sort((a, b) => a.k - b.k).map((x) => x.q);
    return keyed[Math.abs(T.diffDays('2026-01-01', date)) % keyed.length];
  }
  function themeAff() { const a = {}; for (const id of Object.keys(S.discover.likes)) { const it = gzById(id) || DX.byId(id); for (const t of it?.themes || []) a[t] = (a[t] || 0) + 1; } return a; }
  const artVisible = (a) => !a.req || a.req.every(([c, w]) => T.unlocked(c, w));
  function pickArticles(pool, n, r, aff, exclude = []) {
    const D = S.discover;
    return pool.filter((a) => artVisible(a) && !D.hidden[a.id] && !exclude.includes(a.id))
      .map((a) => ({ a, s: r() * 1.6 - (D.seen[a.id] || 0) * 2.2 + (a.themes || []).reduce((x, t) => x + (aff[t] || 0) * 0.3, 0) }))
      .sort((x, y) => y.s - x.s).slice(0, n).map((x) => x.a.id);
  }
  function edition(date) {
    const D = S.discover; D.editions = D.editions || {};
    if (D.editions[date]) return D.editions[date];
    const r = srng('ed' + date), aff = themeAff(), A = allArticles();
    const lead = pickArticles(A.filter((a) => a.sec === 'lead'), 1, r, aff)[0] || pickArticles(A.filter((a) => a.sec === 'scripture'), 1, r, aff)[0];
    const scripture = pickArticles(A.filter((a) => a.sec === 'scripture'), 1, r, aff, [lead])[0];
    const convo = pickArticles(A.filter((a) => a.sec === 'convo'), 1, r, aff)[0] || pickArticles(A.filter((a) => a.sec === 'lead'), 1, r, aff, [lead])[0];
    const craft = pickArticles(A.filter((a) => a.sec === 'craft'), 1, r, aff)[0];
    const deck = DX.dailyDeck(S, T, date).map(DX.byId).filter(Boolean);
    const vis = DX.cards.filter((k) => DX.visible(k, T) && !D.hidden[k.id]);
    const first = (f) => (deck.find(f) || vis.find(f))?.id || null;
    const briefs = [...deck.filter((k) => k.type === 'idea' || k.type === 'fact'), ...vis.filter((k) => k.type === 'idea' || k.type === 'fact')].map((k) => k.id).filter((id, i, arr) => arr.indexOf(id) === i).slice(0, 4);
    const E = { lead, scripture, convo, craft, briefs, word: first((k) => k.type === 'word'), margin: first((k) => k.type === 'quote' && k.c === 'bible') || first((k) => k.type === 'quote'), question: first((k) => k.type === 'question') };
    D.editions[date] = E;
    // count what was printed as "seen" so tomorrow's paper brings fresh pieces
    for (const id of [lead, scripture, convo, craft, ...briefs, E.word, E.margin, E.question].filter(Boolean)) D.seen[id] = (D.seen[id] || 0) + 1;
    // keep the archive small
    const keys = Object.keys(D.editions).sort(); while (keys.length > 120) delete D.editions[keys.shift()];
    save();
    return E;
  }
  const paras = (arr, drop) => arr.map((p, i) => `<p class="${drop && i === 0 ? 'dropcap' : ''}">${h(p)}</p>`).join('');
  function acts(id) {
    const D = S.discover;
    return `<div class="gz-acts"><button data-a="dLike" data-id="${id}" class="${D.likes[id] ? 'on' : ''}">${D.likes[id] ? '♥ Liked' : '♡ Like'}</button><button data-a="dSave" data-id="${id}" class="${D.saved[id] ? 'on' : ''}">✂ ${D.saved[id] ? 'Clipped' : 'Clip'}</button><button data-a="dHide" data-id="${id}">Less like this</button></div>`;
  }
  function articleHTML(a, { big = false, kicker = '' } = {}) {
    if (!a) return '';
    return `<article class="gz-art ${big ? 'lead' : ''}">${kicker ? `<div class="gz-kicker">${kicker}</div>` : ''}<h2 class="gz-head">${h(a.head)}</h2>${a.deck ? `<div class="gz-deck">${h(a.deck)}</div>` : ''}${big && a.art ? `<figure class="gz-fig">${DX.art(a.art, a.id)}<figcaption>Engraving for The McKenna Gazette</figcaption></figure>` : ''}<div class="gz-body">${paras(a.body, big)}</div>${a.refs ? `<div class="gz-refs">${h(a.refs)}</div>` : ''}${acts(a.id)}</article>`;
  }
  function vDiscover() {
    if (ui.dFilter === 'clips') return vClippings();
    const td = T.today(), date = ui.gDate && ui.gDate <= td ? ui.gDate : td, E = edition(date), ci = T.cycleInfo(date);
    const q = quoteOfDay(date), D = S.discover;
    const minDate = S.cycles[0].start;
    const dateLine = T.toD(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
    const no = Math.max(1, T.diffDays(minDate, date) + 1);
    const word = DX.byId(E.word), margin = DX.byId(E.margin), qn = DX.byId(E.question);
    let o = `<div class="paper">`;
    o += `<div class="gz-nav"><button data-a="gzDay" data-n="-1" ${date <= minDate ? 'disabled' : ''}>‹ Earlier</button><button data-a="dFilter" data-f="clips">✂ Clippings${Object.keys(D.saved).length ? ' (' + Object.keys(D.saved).length + ')' : ''}</button><button data-a="gzDay" data-n="1" ${date >= td ? 'disabled' : ''}>Later ›</button></div>`;
    o += `<div class="gz-top"><span>Vol. I · No. ${no}</span><span>London</span><span>Price: one hour of focus</span></div>`;
    o += `<h1 class="gz-mast">The McKenna Gazette</h1><div class="gz-motto">“Unlock Your Potential” · Printed for one reader</div>`;
    o += `<div class="gz-dateline"><span>${dateLine}</span>${ci && ci.active ? `<span>Cycle day ${ci.day} of ${ci.total}</span>` : ''}</div>`;
    if (date !== td) o += `<div class="gz-back">Back issue · <button class="link" data-a="gzToday">return to today's edition</button></div>`;
    if (q) o += `<section class="gz-qotd"><div class="gz-label">Quote of the Day</div><blockquote>${h(q.text)}</blockquote>${q.by ? `<cite>— ${h(q.by)}</cite>` : ''}<div class="gz-orn">❦</div></section>`;
    o += articleHTML(gzById(E.lead), { big: true, kicker: 'The Leading Article' });
    o += `<div class="gz-rule"></div><div class="gz-cols"><div>${articleHTML(gzById(E.scripture), { kicker: 'From the Scriptures' })}</div><div class="gz-side">`;
    if (word) o += `<section class="gz-box"><div class="gz-label">Word of the Day</div><div class="gz-word">${h(word.word)}</div><div class="gz-translit">${h(word.translit)} — <i>${h(word.title)}</i></div><p>${h(word.text)}</p></section>`;
    if (margin) o += `<section class="gz-box"><div class="gz-label">In the Margin</div><p class="gz-mq">“${h(margin.text)}”</p><div class="gz-refs">${h(margin.by)}</div></section>`;
    o += `</div></div><div class="gz-rule"></div>`;
    const cv = gzById(E.convo);
    o += articleHTML(cv, { kicker: cv && cv.sec === 'convo' ? 'The Great Conversation' : 'Further Reflection' });
    if (E.briefs.length) {
      o += `<div class="gz-rule"></div><div class="gz-kicker center">Dispatches from the Academy</div><div class="gz-briefs">${E.briefs.map(DX.byId).filter(Boolean).map((k) => `<div class="gz-brief"><h3>${h(k.title)}</h3><p>${h(k.text)}</p><a href="${k.c === 'life' ? '#/lockin' : `#/module/${k.c}/${k.w || 0}`}">— ${h(k.c === 'life' ? 'The Key' : T.course(k.c).title)}${k.c !== 'life' ? ', Wk ' + ((k.w || 0) + 1) : ''}</a></div>`).join('')}</div>`;
    }
    o += `<div class="gz-rule"></div>` + articleHTML(gzById(E.craft), { kicker: 'Discipline & Craft' });
    if (qn) o += `<section class="gz-box gz-q"><div class="gz-label">A Question for the Evening</div><h3>${h(qn.title)}</h3><p>${h(qn.text)}</p><textarea placeholder="Write your answer — kept privately" data-bind="discover.reflections.${qn.id}">${h(D.reflections[qn.id] || '')}</textarea></section>`;
    const nm = nextModule();
    o += `<div class="gz-end"><div class="gz-orn">✦ ✦ ✦</div><p>${date === td ? 'That is today\'s edition. Tomorrow\'s goes to press at midnight.' : 'End of this back issue.'}</p>${nm && date === td ? `<a class="gz-btn" href="#/module/${nm.c.id}/${nm.i}">Now, to the books: ${h(nm.c.title)}, week ${nm.i + 1} ›</a>` : ''}<button class="link gz-small" data-a="quotesSheet">Edit your quotes (${(S.myQuotes || []).length})</button></div>`;
    o += `</div>`;
    return o;
  }
  function vClippings() {
    const D = S.discover, ids = Object.keys(D.saved).sort((a, b) => (D.saved[b] || '').localeCompare(D.saved[a] || ''));
    let o = `<div class="paper"><div class="gz-nav"><button data-a="dFilter" data-f="paper">‹ Today's paper</button><span></span><span></span></div><h1 class="gz-mast small">Clippings</h1><div class="gz-motto">Pieces you cut out and kept</div><div class="gz-rule"></div>`;
    if (!ids.length) o += `<p class="gz-empty">Nothing clipped yet. Tap ✂ Clip on any article to keep it here.</p>`;
    for (const id of ids) {
      const a = gzById(id), k = DX.byId(id);
      if (a) o += `<div class="gz-clip">${articleHTML(a)}<div class="gz-refs">Clipped ${T.fmtDate(D.saved[id])}</div></div>`;
      else if (k) o += `<div class="gz-clip"><article class="gz-art">${k.title ? `<h2 class="gz-head">${h(k.title)}</h2>` : ''}<div class="gz-body"><p>${h(k.text)}</p></div>${k.by ? `<div class="gz-refs">${h(k.by)}</div>` : ''}${acts(id)}</article></div>`;
    }
    return o + '</div>';
  }
  function sheetQuotes() {
    const qs = S.myQuotes || [];
    return `<div class="row between"><h2>Your quotes</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="small muted">One appears each day as the Quote of the Day, rotating through all of them.</p>
      <ul class="list">${qs.map((q, i) => `<li><textarea style="min-height:70px" data-bind="myQuotes.${i}.text">${h(q.text)}</textarea><div class="row" style="margin-top:6px"><input type="text" placeholder="Attribution (optional)" value="${h(q.by || '')}" data-bind="myQuotes.${i}.by" class="grow"><button class="icon-btn" data-a="delQuote" data-id="${q.id}">${icon.x}</button></div></li>`).join('')}</ul>
      <form data-f="quote"><label class="f">Add a quote</label><textarea name="text" required></textarea><input type="text" name="by" placeholder="Attribution (optional)" style="margin-top:8px"><button class="btn primary block" style="margin-top:10px">Add quote</button></form>`;
  }

  function sheetCycle(id) {
    const c = id ? S.cycles.find((x) => x.id === id) : null;
    const last = S.cycles[S.cycles.length - 1];
    const start = c ? c.start : T.addDays(last.end, 1), end = c ? c.end : T.addDays(start, 83);
    const len = T.diffDays(start, end) + 1;
    return `<div class="row between"><h2>${c ? 'Edit cycle' : 'New cycle'}</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div>
      <form data-f="cycle" data-id="${c ? c.id : ''}"><label class="f">Name</label><input type="text" name="name" value="${h(c ? c.name : 'Cycle ' + (S.cycles.length + 1))}" required>
      <div class="grid2"><div><label class="f">Start date</label><input type="date" name="start" id="cyStart" value="${start}" required></div><div><label class="f">End date</label><input type="date" name="end" id="cyEnd" value="${end}" required></div></div>
      <label class="f">Quick length</label><div class="row wrap" style="gap:6px">${[4, 8, 12, 16].map((w) => `<button type="button" class="btn sm" data-a="cycleWeeks" data-w="${w}">${w} weeks</button>`).join('')}</div>
      <p class="small muted" id="cyInfo">${len} days${c && T.today() >= c.start && T.today() <= c.end ? ` · today is day ${T.diffDays(c.start, T.today()) + 1}` : ''}</p>
      <p class="tiny muted">Changing dates only changes how days are counted. Your logged workouts, meals and study stay exactly as they are.</p>
      <div class="row" style="margin-top:12px">${c ? `<button type="button" class="btn danger" data-a="delCycle" data-id="${c.id}">Delete</button>` : ''}<button class="btn primary grow">Save</button></div></form>`;
  }
  /* ---------- GUITAR (your CAGED Practice app, embedded unchanged) ---------- */
  const G = () => (S.guitar = S.guitar || { log: [], running: null, goal: 30 });
  const gElapsed = () => { const g = G(); if (!g.running) return 0; return (g.running.acc || 0) + (g.running.since ? Date.now() - g.running.since : 0); };
  const gMinutes = (d) => G().log.filter((x) => x.date === d).reduce((a, x) => a + x.min, 0);
  function gStreak() { let n = 0, d = T.today(); if (gMinutes(d) < G().goal) d = T.addDays(d, -1); while (gMinutes(d) >= G().goal) { n++; d = T.addDays(d, -1); } return n; }
  const mmss = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function vGuitar() {
    const g = G(), d = T.today(), today = gMinutes(d), ws = T.startOfWeek(d);
    const week = T.range(ws, T.addDays(ws, 6)).map((x) => ({ x, m: gMinutes(x) }));
    const run = g.running, paused = run && !run.since;
    let out = `<div class="guitar-head"><div class="row between"><div><div class="eyebrow">Guitar · CAGED</div><div class="serif" style="font-size:22px">${today} / ${g.goal} min today</div><div class="tiny muted">${gStreak() ? `🔥 ${gStreak()}-day streak` : 'Practise 30 minutes to start a streak'} · ${week.reduce((a, w) => a + w.m, 0)} min this week</div></div>
      <div style="text-align:right"><div id="gTimer" class="serif" style="font-size:26px;font-variant-numeric:tabular-nums;color:${run && !paused ? 'var(--reading)' : 'var(--muted)'}">${mmss(gElapsed())}</div>
      <div class="row" style="gap:6px;justify-content:flex-end;margin-top:4px">${!run ? `<button class="btn primary sm" data-a="gStart">▶ Start</button>` : `${paused ? `<button class="btn sm" data-a="gResume">▶</button>` : `<button class="btn sm" data-a="gPause">❚❚</button>`}<button class="btn primary sm" data-a="gFinish">Finish</button>`}</div></div></div>
      <div class="row" style="gap:4px;margin-top:10px">${week.map((w) => `<div style="flex:1;text-align:center"><div style="height:6px;border-radius:3px;background:${w.m >= g.goal ? 'var(--gold)' : w.m ? 'var(--goldDim)' : 'var(--line)'}"></div><div class="tiny faint" style="margin-top:2px">${WD[T.weekday(w.x)][0]}</div></div>`).join('')}</div>
      <div class="row between" style="margin-top:8px"><button class="link small" data-a="gManual">+ Log minutes manually</button><a class="link small" href="guitar/index.html" target="_blank" rel="noopener">Open full screen ↗</a></div></div>
      <iframe class="guitar-frame" src="guitar/index.html" title="CAGED Practice" allow="autoplay; microphone; screen-wake-lock; clipboard-write"></iframe>`;
    return out;
  }
  function gRefreshHead() { const head = document.querySelector('.guitar-head'); if (!head) return; const tmp = document.createElement('div'); tmp.innerHTML = vGuitar(); head.replaceWith(tmp.querySelector('.guitar-head')); gTimerLoop(); }
  let gTick = null;
  function gTimerLoop() { clearInterval(gTick); gTick = setInterval(() => { const el = document.getElementById('gTimer'); if (!el) return; el.textContent = mmss(gElapsed()); }, 1000); }
  function gLog(min, date) { if (min <= 0) return; G().log.push({ id: T.uid(), date: date || T.today(), min }); }

  /* ---------- celebration, close the day, weekly review ---------- */
  function maybeCelebrate(d) {
    const rg = T.rings(d), ks = RK;
    const closed = ks.every((k) => rg[k].state === 'rest' || rg[k].pct >= 1) && ks.some((k) => rg[k].pct >= 1);
    S.celebrated = S.celebrated || {};
    if (!closed || S.celebrated[d] || route().name !== 'home') return;
    S.celebrated[d] = true; save();
    const el = document.createElement('div'); el.className = 'celebrate';
    el.innerHTML = `<div class="cel-inner">${ringSVG(rg, 150, 12, true)}<div class="cel-t">All rings closed</div><div class="cel-s">${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>`;
    el.onclick = () => el.remove(); document.body.appendChild(el);
    if (navigator.vibrate) navigator.vibrate([30, 60, 30, 60, 80]);
    setTimeout(() => el.classList.add('out'), 2200); setTimeout(() => el.remove(), 2800);
  }
  function ateAsPlanned(d) {
    const logs = (S.nutrition.logs[d] = S.nutrition.logs[d] || []);
    for (const m of T.mealsPlanned(d)) if (!logs.some((l) => l.planned && l.time === m.time)) logs.push({ id: T.uid(), mealId: m.mealId, name: m.meal?.name, portion: 1, planned: true, time: m.time });
  }
  const chips = (act, d, vals, extra = '') => vals.map((v) => `<button class="btn sm" data-a="${act}" data-d="${d}" data-v="${v}" ${extra}>+${v}</button>`).join('');
  function sheetCloseDay(d) {
    const rg = T.rings(d), plan = T.planFor(d), logs = T.mealLogs(d), mp = T.mealsPlanned(d), nm = nextModule();
    const tm = T.addDays(d, 1), tplan = T.planFor(tm), tbills = T.occurrences(tm, tm).filter((o) => o.amount < 0);
    const isSun = T.weekday(d) === 0;
    let s = `<div class="row between"><div><div class="eyebrow">${isSun ? 'Close the day · weekly review' : 'Close the day'}</div><h2>${T.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div>`;
    s += `<div class="rings-hero" style="margin:12px 0">${ringSVG(rg, 96, 12, true)}<div class="ring-legend">${ringLegend(rg)}</div></div>`;
    s += `<div class="cd-step"><div class="cd-h">1 · Meals</div>${mp.map((m) => { const lg = logs.find((l) => l.planned && l.time === m.time); return `<div class="prow"><span class="ptime">${m.time}</span><div class="grow ${lg ? 'struck' : ''}">${h(m.meal?.name || 'Meal')}</div><button class="chk sm ${lg ? 'on' : ''}" data-a="toggleMeal" data-d="${d}" data-mid="${m.mealId}" data-time="${m.time}">${icon.check}</button></div>`; }).join('')}${mp.some((m) => !logs.some((l) => l.planned && l.time === m.time)) ? `<button class="btn sm block" data-a="ateAsPlanned" data-d="${d}" style="margin-top:6px">Ate everything as planned</button>` : ''}</div>`;
    s += `<div class="cd-step"><div class="cd-h">2 · Training</div><div class="small">${h(trainLabel(d))}${T.freeMode() ? '' : ` — <span class="muted">${h(rg.workout.detail || rg.workout.state)}</span>`}</div><div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-a="runSheet" data-d="${d}">+ Run / activity</button><button class="btn sm" data-a="restToggle" data-d="${d}">${S.dayStatus[d] === 'rest' ? 'Rest ✓' : 'Rest'}</button><button class="btn sm" data-a="dayStatus" data-d="${d}" data-v="ill">Unwell</button></div></div>`;
    s += `<div class="cd-step"><div class="cd-h">3 · Study <span class="muted">${T.studyMinutes(d)} / ${S.settings.readingGoalMin} min</span></div><div class="row wrap" style="gap:6px">${chips('quickStudy', d, [10, 20, 30], `data-c="${nm ? nm.c.id : ''}"`)}</div></div>`;
    s += `<div class="cd-step"><div class="cd-h">4 · Guitar <span class="muted">${gMinutes(d)} / ${G().goal} min</span></div><div class="row wrap" style="gap:6px">${chips('quickGuitar', d, [10, 20, 30])}</div></div>`;
    const J = (S.journal = S.journal || {});
    s += `<div class="cd-step"><div class="cd-h">5 · One line</div><textarea style="min-height:70px" placeholder="One thing I did well, one thing to do better tomorrow" data-bind="journal.${d}">${h(J[d] || '')}</textarea></div>`;
    if (isSun) s += weeklyReview(d);
    s += `<div class="cd-step"><div class="cd-h">Tomorrow · ${T.fmtDate(tm, { weekday: 'long' })}</div><div class="small">${T.freeMode() ? '' : (tplan.type === 'gym' ? '🏋️ ' + h(T.tpl(tplan.templateId)?.name || 'Gym') : tplan.type === 'run' ? '🏃 ' + h(tplan.label || 'Run') + ` (${tplan.target} min)` : '😌 Rest day') + ' · '}🍽 ${S.nutrition.plans[T.dayType(tm)].label}${tbills.length ? ` · 💳 ${tbills.length} payment(s), ${T.gbp(-tbills.reduce((a, o) => a + o.amount, 0))}` : ''}</div></div>`;
    s += `<button class="btn primary block" data-a="confirmClose" data-d="${d}" style="margin-top:14px">${(S.closed || {})[d] ? 'Update & close' : 'Close the day'}</button>`;
    return s;
  }
  function weeklyReview(d) {
    const ws = T.startOfWeek(d), days = T.range(ws, d), prev = T.range(T.addDays(ws, -7), T.addDays(ws, -1));
    const av = T.ringAverages(days), pv = T.ringAverages(prev);
    const sess = S.sessions.filter((x) => x.date >= ws && x.date <= d);
    const prs = [];
    for (const x of sess) for (const e of x.exercises) { const hist = T.exerciseHistory(e.name); const thisWk = hist.filter((hh) => hh.date >= ws && hh.date <= d), before = hist.filter((hh) => hh.date < ws); if (thisWk.length && before.length) { const b1 = Math.max(...thisWk.map((q) => q.best)), b0 = Math.max(...before.map((q) => q.best)); if (b1 > b0 && !prs.some((p) => p.n === e.name)) prs.push({ n: e.name, v: b1 }); } }
    const gdays = days.filter((x) => gMinutes(x) >= G().goal).length, study = days.reduce((a, x) => a + T.studyMinutes(x), 0);
    const bank = (S.finance.bank || []).filter((r) => r.date >= ws && r.date <= d && r.amount < 0), matched = new Set(Object.values(S.finance.overrides).map((o) => o.bankId).filter(Boolean));
    const unplanned = bank.filter((r) => !matched.has(r.id)).reduce((a, r) => a - r.amount, 0);
    const W = (S.weekly = S.weekly || {});
    const dl = (k) => (av[k] != null && pv[k] != null ? Math.round((av[k] - pv[k]) * 100) : null);
    return `<div class="cd-step wk"><div class="cd-h">Week in review</div><div class="grid2">${RK.map((k) => `<div class="kpi"><div class="v" style="color:var(--${k})">${pct(av[k])}</div><div class="l">${RING[k]}</div><div class="tiny ${dl(k) > 0 ? 'good' : dl(k) < 0 ? 'warn' : 'muted'}">${dl(k) == null ? '' : (dl(k) > 0 ? '▲' : dl(k) < 0 ? '▼' : '') + Math.abs(dl(k)) + ' pts'}</div></div>`).join('')}</div>
      <ul class="plain" style="margin-top:8px"><li class="prow"><span>🏋️</span><div class="grow small">${sess.length} sessions${prs.length ? ` · new bests: ${prs.map((p) => h(p.n)).join(', ')}` : ''}</div></li><li class="prow"><span>🎸</span><div class="grow small">${gdays}/7 days at ${G().goal} min guitar</div></li><li class="prow"><span>📖</span><div class="grow small">${study} min study</div></li>${bank.length ? `<li class="prow"><span>💷</span><div class="grow small">${T.gbp(unplanned)} spent outside your plan (from your statement)</div></li>` : ''}</ul>
      <label class="f">Focus for next week</label><textarea style="min-height:60px" placeholder="The one thing that would make next week a win" data-bind="weekly.${T.addDays(ws, 7)}">${h(W[T.addDays(ws, 7)] || '')}</textarea>${W[ws] ? `<p class="tiny muted">This week's focus was: “${h(W[ws])}”</p>` : ''}</div>`;
  }
  function lastBackupAt() { const c = T.syncCfg(); return Math.max(c && c.last || 0, S.settings.lastFileBackup || 0); }
  function backupNudge() {
    const c = T.syncCfg(), last = lastBackupAt(), days = last ? Math.floor((Date.now() - last) / 864e5) : null;
    if (c && c.enabled && !c.lastErr && days != null && days < 7) return '';
    if (!c && days != null && days < 7) return '';
    if (S.settings.nudgeSnooze && Date.now() - S.settings.nudgeSnooze < 3 * 864e5) return '';
    const msg = c && c.lastErr ? `Cloud backup failed: ${h(c.lastErr)}` : days == null ? 'Your logs live only on this phone. Turn on encrypted backups so nothing is ever lost.' : `Last backup ${days} days ago.`;
    return `<div class="card tight nudge"><div class="row between" style="gap:10px"><div class="small">🔒 ${msg}</div><div class="row" style="gap:6px"><a class="btn primary sm" href="#/settings">Fix</a><button class="btn ghost sm" data-a="snoozeNudge">Later</button></div></div></div>`;
  }
  function sheetBackupSetup() {
    return `<div class="row between"><h2>Encrypted cloud backup</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div>
      <p class="small muted">Your data is encrypted on this phone with your passphrase, then saved to a <b>private</b> GitHub repository. GitHub only ever sees scrambled data.</p>
      <details class="small" style="margin-bottom:10px"><summary>One-time setup (about 3 minutes)</summary><ol style="padding-left:18px;margin:8px 0 0;color:#d9d2c0">
        <li>On GitHub, create a new <b>Private</b> repository called <code>the-key-backups</code> (tick "Add a README").</li>
        <li>Go to <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</b>.</li>
        <li>Name it "The Key backups", set expiry to 1 year, choose <b>Only select repositories → the-key-backups</b>.</li>
        <li>Under <b>Repository permissions</b>, set <b>Contents</b> to <b>Read and write</b>. For the Sunday Gazette email, also set <b>Actions</b> to <b>Read and write</b>. Nothing else.</li>
        <li>Generate, copy the token, and paste it below.</li></ol></details>
      <form data-f="backupOn"><div class="grid2"><div><label class="f">GitHub username</label><input type="text" name="owner" autocapitalize="none" required></div><div><label class="f">Repository</label><input type="text" name="repo" value="the-key-backups" autocapitalize="none" required></div></div>
      <label class="f">Token</label><input type="password" name="token" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="github_pat_…" required>
      <label class="f">Passphrase (use your The Key passphrase)</label><input type="password" name="pass" autocapitalize="none" autocorrect="off" spellcheck="false" required>
      <div id="bkErr" class="small bad" style="min-height:18px;margin-top:8px"></div><button class="btn primary block">Turn on backups</button></form>
      <p class="tiny muted">The token is stored only on this phone and is never included in exports. It can only touch that one repository.</p>`;
  }
  function weeklyCard() {
    const c = T.syncCfg(), w = ui.weekly || {};
    if (!c || !c.enabled) return `<div class="card"><h3>📰 Weekly Gazette email</h3><p class="small muted" style="margin-top:0">Every Sunday at 6pm: a one-page edition of your week (rings, time spent, where to improve, money, the week ahead). Turn on cloud backup above first; the edition is printed from it.</p></div>`;
    if (!ui.weekly && navigator.onLine) { ui.weekly = { busy: true }; T.weeklyStatus().then((x) => { ui.weekly = { status: x }; if (route().name === 'settings' && !ui.sheet) render(); }).catch(() => { ui.weekly = {}; }); }
    const st = w.status, run = st && st.run;
    const secrets = `https://github.com/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/settings/secrets/actions`;
    return `<div class="card"><h3>📰 Weekly Gazette email</h3>
      <p class="small" style="margin-top:0">Sundays at 6pm. A one-page edition of your week, printed on GitHub from your encrypted backup and emailed to you.</p>
      ${st && st.installed ? `<p class="small">✅ Installed in <b>${h(c.repo)}</b>.${run ? ` Last run ${new Date(run.at).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${run.test ? ' (test)' : ''}: <b class="${run.conclusion === 'success' ? 'good' : run.conclusion ? 'bad' : ''}">${run.conclusion || run.status}</b>.` : ' No runs yet.'}</p>` : ''}
      <details class="small" ${st && st.installed ? '' : 'open'}><summary>Setup (once)</summary><ol style="padding-left:18px;margin:8px 0;color:#d9d2c0;line-height:1.55">
        <li>Your backup token needs <b>Contents</b> and <b>Actions</b> set to <b>Read and write</b>.</li>
        <li>If the card doesn’t say “Installed”, tap <b>Install</b> (this one also needs <b>Workflows: Read and write</b> on the token).</li>
        <li>Open <a href="${secrets}" target="_blank" rel="noopener">your repo’s Actions secrets</a> and add, as <b>New repository secret</b>:<br><code>BACKUP_PASSPHRASE</code> (your backup passphrase)<br><code>SMTP_USER</code> (your Gmail address)<br><code>SMTP_PASS</code> (a Gmail <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">app password</a>, not your normal password)<br><span class="muted">Optional: <code>MAIL_TO</code> to send elsewhere. Not Gmail? Add <code>SMTP_HOST</code> and <code>SMTP_PORT</code> too.</span></li>
        <li>Tap <b>Send a test edition</b>. It arrives in a minute or two.</li></ol></details>
      <div id="wkErr" class="small bad" style="min-height:4px"></div>
      <div class="row" style="gap:8px;margin-top:6px"><button class="btn grow ${st && st.installed ? 'ghost' : 'primary'}" data-a="weeklyInstall">${st && st.installed ? 'Reinstall' : 'Install'}</button><button class="btn grow ${st && st.installed ? 'primary' : 'ghost'}" data-a="weeklyTest">Send a test edition</button></div>
      <button class="btn ghost block sm" style="margin-top:8px" data-a="weeklyRefresh">${w.busy ? 'Checking…' : 'Check status'}</button>
      <p class="tiny muted">Your passphrase and email password are stored as encrypted GitHub secrets, never in the app or the code. The run log never prints your data.</p></div>`;
  }
  function sheetRestore() {
    return `<div class="row between"><h2>Restore from cloud backup</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="small muted">Use this on a new phone. It replaces the data on this device with your latest backup.</p>
      <form data-f="restoreCloud"><div class="grid2"><div><label class="f">GitHub username</label><input type="text" name="owner" autocapitalize="none" required></div><div><label class="f">Repository</label><input type="text" name="repo" value="the-key-backups" autocapitalize="none" required></div></div>
      <label class="f">Token</label><input type="password" name="token" autocapitalize="none" autocorrect="off" spellcheck="false" required><label class="f">Passphrase</label><input type="password" name="pass" autocapitalize="none" autocorrect="off" spellcheck="false" required>
      <div id="bkErr" class="small bad" style="min-height:18px;margin-top:8px"></div><button class="btn primary block">Restore</button></form>`;
  }
  function sheetFileBackup() {
    const c = T.syncCfg();
    return `<div class="row between"><h2>Save encrypted backup</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="small muted">Creates an encrypted file you can save to Files or iCloud Drive. You'll need your passphrase to restore it.</p><form data-f="fileBackup">${c ? '' : `<label class="f">Passphrase</label><input type="password" name="pass" autocapitalize="none" required>`}<div id="bkErr" class="small bad" style="min-height:18px;margin-top:8px"></div><button class="btn primary block">Create backup file</button></form>`;
  }

  /* ---------- MORE / SETTINGS ---------- */
  function vMore() {
    const tiles = [['#/nutrition', '🍽', 'Nutrition', 'Meal plan, log & shopping'], ['#/finance', '💷', 'Finance', 'Safe to spend, bills & bank import'], ['#/discover', '📰', 'The McKenna Gazette', 'Your daily paper'], ['#/guitar', '🎸', 'Guitar', 'CAGED practice & metronome'], ['#/progress', '📈', 'Progress', 'Weekly review & cycles'], ['#/lockin', '🗝', 'Lock-in', 'Your commitments'], ['#/conversation', '✦', 'Great Conversation', 'Themes across books'], ['#/settings', '⚙️', 'Settings', 'Backup, reminders, install']];
    const extra = [['#/academy', '🎓', 'The Key Academy', 'Five 12-week courses'], ['#/training', '🏋️', 'Training', 'Sessions, runs & body'], ['#/calendar', '◎', 'The Key Rings', 'Calendar of your rings']].filter(([href]) => !myTabs().some((k) => TAB_DEFS[k].href === href));
    tiles.splice(0, 0, ...tiles.splice(0).filter(([href]) => !myTabs().some((k) => TAB_DEFS[k].href === href)), ...extra);
    return top('More', { eyebrow: 'The Key', back: '#/home' }) + `<div class="grid2">${tiles.map(([href, e, t, s]) => `<a class="card" href="${href}" style="text-decoration:none;color:inherit;margin:0"><div style="font-size:26px">${e}</div><div style="font-weight:700;margin-top:6px">${t}</div><div class="tiny muted">${s}</div></a>`).join('')}</div>`;
  }
  function vSettings() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    return top('Settings', { back: '#/more', eyebrow: 'The Key' }) + `
      <div class="card"><h3>Tab bar</h3><p class="small muted" style="margin-top:0">Choose up to 6 tabs. Everything else is under the ⊞ More button at the top of Today.</p><div class="row wrap" style="gap:6px">${TAB_ORDER.map((k) => `<button class="btn sm ${myTabs().includes(k) ? 'primary' : ''}" data-a="toggleTab" data-k="${k}">${TAB_DEFS[k].label}</button>`).join('')}</div><button class="link small" style="margin-top:10px" data-a="resetTabs">Reset to default</button></div>
      <div class="card"><h3>Ring goals</h3><div class="grid2"><div><label class="f">Daily study (min)</label><input type="number" value="${S.settings.readingGoalMin}" data-bind="settings.readingGoalMin" data-type="num"></div><div><label class="f">Default run (min)</label><input type="number" value="${S.settings.runDefaultMin}" data-bind="settings.runDefaultMin" data-type="num"></div></div><label class="f">Usual gym session length (min)</label><input type="number" value="${S.settings.gymSessionMin || 60}" data-bind="settings.gymSessionMin" data-type="num"><label class="f">Rest-day bonus activity that fills the ring (min)</label><input type="number" value="${S.settings.restDayActivityMin}" data-bind="settings.restDayActivityMin" data-type="num"><p class="tiny muted">Workout ring (free training): any session you log fills it (ticked sets ÷ that template’s sets; runs ÷ default run length); logging Rest closes it in green; a blank day stays empty. Diet ring = how closely you stuck to the plan (planned meals ticked; off-plan food doesn’t count). Reading ring = study minutes ÷ goal. Guitar ring = minutes logged with the Guitar timer (or added manually) ÷ 30.</p></div>
      <div class="card"><h3>Reminders</h3><p class="small muted" style="margin-top:0"><b>Most reliable:</b> add The Key's schedule to your phone's calendar. Your calendar app then alerts you even when The Key is closed.</p><div class="stack"><button class="btn block" data-a="ics" data-w="all">Download calendar (.ics): bills, meals & training</button><div class="grid3"><button class="btn sm" data-a="ics" data-w="bills">Bills only</button><button class="btn sm" data-a="ics" data-w="meals">Meals only</button><button class="btn sm" data-a="ics" data-w="training">Training only</button></div></div>
        <hr class="sep"><div class="row between"><div class="grow"><div style="font-weight:600">In-app notifications</div><div class="tiny muted">Meal times & bills due tomorrow. Only fire while The Key is open or recently used (permission: ${perm}).</div></div><button class="btn sm" data-a="notif">${S.settings.notifications && perm === 'granted' ? 'On' : 'Enable'}</button></div><p class="tiny muted">iPhone: notifications need iOS 16.4+ and The Key added to your Home Screen. True background push needs a server — planned for a later version.</p></div>
      <div class="card"><h3>Install on your phone</h3>${standalone ? '<p class="good small">✓ Running as an installed app.</p>' : `<p class="small" style="margin-top:0"><b>iPhone (Safari):</b> Share button → <i>Add to Home Screen</i>.<br><b>Android (Chrome):</b> ⋮ menu → <i>Install app</i> / <i>Add to Home screen</i>.</p>`}<p class="tiny muted">Requires The Key to be served over HTTPS (see README for a free 2-minute deploy).</p></div>
      <div class="card"><h3>Personal setup</h3><p class="small muted" style="margin-top:0">${S.settings.unlocked ? `Unlocked on ${T.fmtDate(S.settings.unlocked)}. Your edits since then live only on this device — keep backups.` : 'Your routine, meal plan, bills, lock-in and quotes are stored encrypted on the site. Unlock them with your passphrase.'}</p><button class="btn block" data-a="startUnlock">${S.settings.unlocked ? 'Re-load setup from encrypted file' : 'Unlock personal setup'}</button></div>
      ${(() => { const c = T.syncCfg(); return `<div class="card"><h3>🔒 Encrypted backup</h3>${c && c.enabled ? `<p class="small" style="margin-top:0">Backing up to <b>${h(c.owner)}/${h(c.repo)}</b> (private). ${c.last ? `Last backup ${new Date(c.last).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.` : 'No backup yet.'}${c.lastErr ? `<br><span class="bad">Last attempt failed: ${h(c.lastErr)}</span>` : ''}</p><p class="tiny muted">Backs up automatically every 6 hours when something has changed, and keeps one dated copy per day.</p><div class="row" style="gap:8px"><button class="btn grow" data-a="backupNow">Back up now</button><button class="btn danger" data-a="backupOff">Turn off</button></div>` : `<p class="small muted" style="margin-top:0">Your logs currently live only on this phone. Turn on automatic encrypted backups to your private GitHub so you can restore everything on any device.</p><button class="btn primary block" data-a="backupSetup">Set up cloud backup</button>`}<div class="row" style="gap:8px;margin-top:10px"><button class="btn grow ghost" data-a="fileBackupSheet">Save encrypted file</button><button class="btn grow ghost" data-a="restoreSheet">Restore from cloud</button></div></div>`; })()}
      ${weeklyCard()}
      <div class="card"><h3>Your data</h3><p class="small muted" style="margin-top:0">Everything is stored privately on this device only — nothing is sent anywhere. Back up regularly, and use the backup file to move to a new phone.</p><div class="stack"><button class="btn block" data-a="exportData">Export backup (.json)</button><label class="btn block ghost" style="cursor:pointer">Import backup<input type="file" accept="application/json,.json" data-c="importData" style="display:none"></label><button class="btn danger block" data-a="wipe">Delete all data</button></div></div>
      <p class="tiny muted" style="text-align:center">The Key · v2.6 · local-first · ${h(S.settings.tagline)}</p>`;
  }

  /* ---------- UNLOCK ---------- */
  function vUnlock() {
    const replacing = !FIRST_RUN || (S.sessions.length + S.runs.length + S.study.log.length) > 0;
    return `<div class="unlock"><div class="unlock-key">${icon.key.replace('width="26" height="26"', 'width="84" height="84"')}</div><h1>The Key</h1><p class="muted">Unlock Your Potential</p>
      <form data-f="unlock" class="unlock-form" autocomplete="off"><label class="f" for="pp">Passphrase</label><input id="pp" name="pass" type="password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="five words, separated by spaces" required>
      <label class="row small muted" style="margin-top:8px"><input type="checkbox" data-a="togglePass"> Show passphrase</label>
      <div id="unlockErr" class="small bad" style="min-height:20px;margin-top:8px"></div>
      <button class="btn primary block">Unlock my setup</button></form>
      <p class="tiny muted" style="margin-top:14px">Your routine, meal plan, bills, lock-in and quotes are stored on this site encrypted. They are decrypted here, on this device, and saved privately on it. The passphrase never leaves your phone.${replacing ? ' <b>Unlocking replaces the data currently on this device</b> — export a backup first if needed.' : ''}</p>
      <button class="link" style="margin-top:6px" data-a="restoreSheet">New phone? Restore from your cloud backup</button><br>
      <button class="link" style="margin-top:6px" data-a="skipUnlock">${FIRST_RUN ? 'Start with a blank app instead' : 'Cancel'}</button></div>`;
  }

  /* ---------- customisable tab bar ---------- */
  const SVG = (inner, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${inner}</svg>`;
  const TAB_DEFS = {
    home: { label: 'Today', href: '#/home', icon: SVG('<circle cx="8" cy="12" r="4.5"/><path d="M12.5 12H21M18 12v3M21 12v2.5"/>') },
    calendar: { label: 'Rings', href: '#/calendar', icon: SVG('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.8"/><circle cx="12" cy="12" r="2.6"/>') },
    discover: { label: 'Gazette', href: '#/discover', icon: SVG('<path d="M4 5h13v14H6a2 2 0 0 1-2-2V5z"/><path d="M17 8h3v9a2 2 0 0 1-2 2"/><path d="M7 8h7M7 11.5h7M7 15h4"/>') },
    training: { label: 'Train', href: '#/training', icon: SVG('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>') },
    guitar: { label: 'Guitar', href: '#/guitar', icon: SVG('<path d="M19.5 3.5l1 1-5.2 5.2"/><path d="M14.3 9.7a3 3 0 0 0-4.1-.3l-.6.6a2.2 2.2 0 0 1-2.4.5 3.3 3.3 0 0 0-3.5.8 3.6 3.6 0 0 0 .2 5.3l2.9 2.9a3.6 3.6 0 0 0 5.3.2 3.3 3.3 0 0 0 .8-3.5 2.2 2.2 0 0 1 .5-2.4l.6-.6a3 3 0 0 0-.3-4.1"/><circle cx="9.5" cy="14.5" r="1.2"/>') },
    academy: { label: 'Learn', href: '#/academy', icon: SVG('<path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>') },
    nutrition: { label: 'Food', href: '#/nutrition', icon: SVG('<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5"/><path d="M17 3c-2 0-3 2.5-3 6s1 4 3 4v8"/>') },
    finance: { label: 'Money', href: '#/finance', icon: SVG('<path d="M16 6.5a4 4 0 0 0-7 2.6V13M6.5 13h7M7 19h10M9 13c0 3-1 4.5-2 6"/>') },
    progress: { label: 'Progress', href: '#/progress', icon: SVG('<path d="M4 19h16M6 16l4-5 3 3 5-7"/>') },
    more: { label: 'More', href: '#/more', icon: SVG('<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>') },
  };
  const TAB_ORDER = ['home', 'calendar', 'discover', 'training', 'guitar', 'academy', 'nutrition', 'finance', 'progress', 'more'];
  const DEFAULT_TABS = ['home', 'calendar', 'discover', 'training', 'guitar', 'academy'];
  const myTabs = () => { const t = (S.settings.tabs || DEFAULT_TABS).filter((k) => TAB_DEFS[k]); return t.length >= 3 ? t : DEFAULT_TABS; };
  const PARENT = { session: 'training', template: 'training', course: 'academy', module: 'academy', conversation: 'academy', settings: 'more', lockin: 'more' };
  function renderNav(routeName) {
    const tabs = myTabs(), el = document.getElementById('navInner'); if (!el) return;
    let active = tabs.includes(routeName) ? routeName : tabs.includes(PARENT[routeName]) ? PARENT[routeName] : null;
    el.style.setProperty('--n', tabs.length);
    el.innerHTML = tabs.map((k) => `<a href="${TAB_DEFS[k].href}" data-tab="${k}" class="${k === active ? 'on' : ''}" aria-label="${TAB_DEFS[k].label}">${TAB_DEFS[k].icon}<span class="lbl">${TAB_DEFS[k].label}</span></a>`).join('');
  }

  /* ================= ROUTER ================= */
  function route() { const p = (location.hash || '#/home').slice(2).split('/'); return { name: p[0] || 'home', args: p.slice(1) }; }
  function render() {
    S = T.S;
    const r = route();
    const map = { home: vHome, calendar: vCalendar, training: vTraining, academy: vAcademy, more: vMore, nutrition: vNutrition, finance: vFinance, lockin: vLockin, progress: vProgress, settings: vSettings, session: () => vSession(r.args[0]), template: () => vTemplate(r.args[0]), course: () => vCourse(r.args[0]), module: () => vModule(r.args[0], r.args[1]), conversation: vConversation, discover: vDiscover, guitar: vGuitar };
    const tabOf = { session: 'training', template: 'training', course: 'academy', module: 'academy', conversation: 'academy', nutrition: 'more', finance: 'more', lockin: 'more', progress: 'more', settings: 'more', guitar: 'more', discover: 'home' };
    document.body.classList.toggle('locked', !!ui.unlock);
    if (ui.unlock) { $app.innerHTML = vUnlock(); renderSheet(); return; }
    const y = window.scrollY, same = render.last === location.hash;
    $app.innerHTML = (map[r.name] || vHome)();
    render.last = location.hash;
    if (!same) { const saved = r.name === 'module' ? (S.study.scroll || {})[r.args.join(':')] : 0; window.scrollTo(0, 0); if (saved > 200) setTimeout(() => { window.scrollTo({ top: saved, behavior: 'smooth' }); toast('Picked up where you left off'); }, 60); } else window.scrollTo(0, y);
    renderNav(r.name);
    document.body.classList.toggle('on-guitar', r.name === 'guitar'); if (r.name === 'guitar') gTimerLoop(); else clearInterval(gTick);
    renderSheet();
  }
  function renderSheet() {
    if (!ui.sheet) { $ov.innerHTML = ''; return; }
    const sc = $ov.querySelector('.sheet')?.scrollTop || 0;
    $ov.innerHTML = `<div class="sheet-back" data-a="closeSheet"></div><div class="sheet" role="dialog"><div class="grab"></div>${ui.sheet()}</div>`;
    $ov.querySelector('.sheet').scrollTop = sc;
  }
  const openSheet = (fn) => { ui.sheet = fn; renderSheet(); };
  const closeSheet = () => { ui.sheet = null; renderSheet(); };
  const refresh = () => { save(); render(); };

  /* ================= ACTIONS ================= */
  function newSession(templateId, date) {
    const t = templateId ? T.tpl(templateId) : null;
    const s = { id: T.uid(), date: date || T.today(), templateId: templateId || null, name: t ? t.name : 'Session', created: Date.now(), min: null, notes: '',
      exercises: (t ? t.exercises : []).map((e) => {
        const hist = T.exerciseHistory(e.name); const last = hist[hist.length - 1];
        const base = last ? last.sets : e.sets;
        return { name: e.name, note: e.note || '', sets: base.map((x, i) => ({ w: x.w, r: x.r, rpe: null, done: false, warmup: !!(e.sets[i] && e.sets[i].warmup) })) };
      }) };
    S.sessions.push(s); save(); return s;
  }
  const A = {
    back: (el) => { if (history.length > 1) history.back(); else location.hash = el.dataset.to; },
    openDay: (el) => { const d = el.dataset.d; openSheet(() => sheetDay(d)); },
    closeSheet: (el) => { closeSheet(); if (el.dataset.nav) location.hash = el.dataset.nav; },
    calMove: (el) => { let [y, m] = ui.calMonth.split('-').map(Number); m += +el.dataset.n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ui.calMonth = `${y}-${String(m).padStart(2, '0')}`; ui.weekStart = `${ui.calMonth}-01`; render(); },
    calView: (el) => { ui.calView = el.dataset.v; render(); },
    calToday: () => { ui.calMonth = T.today().slice(0, 7); ui.weekStart = null; render(); },
    weekMove: (el) => { ui.weekStart = T.addDays(T.startOfWeek(ui.weekStart || T.today()), +el.dataset.n); ui.calMonth = ui.weekStart.slice(0, 7); render(); },
    restToggle: (el) => { const d = el.dataset.d; if (S.dayStatus[d] === 'rest') delete S.dayStatus[d]; else S.dayStatus[d] = 'rest'; refresh(); },
    toggleFree: (el, e) => { if (e) e.preventDefault(); S.settings.freeTraining = !T.freeMode(); save(); toast(T.freeMode() ? 'Free training on' : 'Weekly schedule on'); render(); },
    dayStatus: (el) => { const d = el.dataset.d; if (el.dataset.v) S.dayStatus[d] = el.dataset.v; else delete S.dayStatus[d]; refresh(); },
    toggleMeal: (el) => {
      const { d, mid, time } = el.dataset; const logs = (S.nutrition.logs[d] = S.nutrition.logs[d] || []);
      const i = logs.findIndex((l) => l.planned && l.time === time);
      if (i >= 0) logs.splice(i, 1); else logs.push({ id: T.uid(), mealId: mid, name: T.meal(mid)?.name, portion: 1, planned: true, time });
      refresh();
    },
    delFood: (el) => { const logs = S.nutrition.logs[el.dataset.d] || []; const i = logs.findIndex((l) => l.id === el.dataset.id); if (i >= 0) logs.splice(i, 1); refresh(); },
    foodSheet: (el) => { const d = el.dataset.d; openSheet(() => sheetFood(d)); },
    runSheet: (el) => { const { d, id } = el.dataset; openSheet(() => sheetRun(d, id)); },
    delRun: (el) => { if (!confirm('Delete this run?')) return; S.runs = S.runs.filter((r) => r.id !== el.dataset.id); closeSheet(); refresh(); },
    studySheet: (el) => { const { d, c } = el.dataset; openSheet(() => sheetStudy(d, c)); },
    delStudy: (el) => { S.study.log = S.study.log.filter((x) => x.id !== el.dataset.id); refresh(); },
    pickSession: (el) => { const d = el.dataset.d; openSheet(() => sheetPickSession(d)); },
    startSession: (el) => { const s = newSession(el.dataset.id, el.dataset.d); ui.sheet = null; location.hash = '#/session/' + s.id; },
    goSession: (el) => { location.hash = '#/session/' + el.dataset.id; },
    trainTab: (el) => { ui.trainTab = el.dataset.t; if (!location.hash.startsWith('#/training')) location.hash = '#/training'; else render(); },
    setDone: (el) => {
      const s = S.sessions.find((x) => x.id === el.dataset.s), ei = +el.dataset.e, e = s.exercises[ei], x = e.sets[el.dataset.x];
      x.done = !x.done; if (x.done && navigator.vibrate) navigator.vibrate(15);
      const rest = S.settings.restSec ?? 90;
      if (x.done && !x.warmup && rest) startTimer(rest);
      if (x.done && (S.settings.sessionView || 'focus') === 'focus' && e.sets.every((q) => q.done) && s.exercises[ei + 1]) ui.focus = { id: s.id, i: ei + 1 };
      refresh();
    },
    stepVal: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s), x = s.exercises[el.dataset.e].sets[el.dataset.x], k = el.dataset.k; x[k] = Math.max(0, T.round2((+x[k] || 0) + +el.dataset.d)); refresh(); },
    focusGo: (el) => { ui.focus = { id: el.dataset.s, i: +el.dataset.i }; render(); window.scrollTo(0, 0); },
    sessView: (el) => { S.settings.sessionView = el.dataset.v; refresh(); },
    restSet: (el) => { S.settings.restSec = +el.dataset.v; refresh(); },
    useLast: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s), e = s.exercises[el.dataset.e], p = lastSets(e, s); if (!p) return; e.sets = p.sets.map((q) => ({ w: q.w, r: q.r, rpe: null, done: false, warmup: false })); refresh(); toast('Copied last session'); },
    setWarm: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s); const x = s.exercises[el.dataset.e].sets[el.dataset.x]; x.warmup = !x.warmup; refresh(); },
    setAdd: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s); const e = s.exercises[el.dataset.e]; const l = e.sets[e.sets.length - 1] || {}; e.sets.push({ w: l.w ?? null, r: l.r ?? null, rpe: null, done: false, warmup: false }); refresh(); },
    setDel: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s); s.exercises[el.dataset.e].sets.pop(); refresh(); },
    sExDel: (el) => { if (!confirm('Remove this exercise from the session?')) return; const s = S.sessions.find((x) => x.id === el.dataset.s); s.exercises.splice(+el.dataset.e, 1); refresh(); },
    sExAdd: (el) => { const name = (el.dataset.custom ? document.getElementById('libCustom').value : document.getElementById('libPick').value).trim(); if (!name) return; addToLibrary(name); const s = S.sessions.find((x) => x.id === el.dataset.s); s.exercises.push({ name, sets: [{ w: null, r: null, done: false }] }); refresh(); },
    delSession: (el) => { if (!confirm('Delete this session?')) return; S.sessions = S.sessions.filter((x) => x.id !== el.dataset.s); save(); location.hash = '#/training'; },
    timer: (el) => startTimer(+el.dataset.s),
    addTemplate: () => { const name = prompt('Template name (e.g. Upper, Core finisher)'); if (!name) return; const id = T.uid(); S.templates.push({ id, name, exercises: [] }); save(); location.hash = '#/template/' + id; },
    delTemplate: (el) => { if (!confirm('Delete this template? Logged sessions are kept.')) return; S.templates = S.templates.filter((t) => t.id !== el.dataset.t); for (const w in S.schedule) if (S.schedule[w].templateId === el.dataset.t) S.schedule[w] = { type: 'rest' }; save(); location.hash = '#/training'; },
    exAdd: (el) => { const name = (el.dataset.custom ? document.getElementById('libCustom').value : document.getElementById('libPick').value).trim(); if (!name) return; addToLibrary(name); T.tpl(el.dataset.t).exercises.push({ id: T.uid(), name, repLow: 8, repHigh: 12, inc: 2.5, sets: [{ w: null, r: 10 }, { w: null, r: 10 }, { w: null, r: 10 }] }); refresh(); },
    exDel: (el) => { if (!confirm('Remove exercise from template?')) return; T.tpl(el.dataset.t).exercises.splice(+el.dataset.i, 1); refresh(); },
    exMove: (el) => { const ex = T.tpl(el.dataset.t).exercises, i = +el.dataset.i, j = i + +el.dataset.n; if (j < 0 || j >= ex.length) return; [ex[i], ex[j]] = [ex[j], ex[i]]; refresh(); },
    tsetAdd: (el) => { const v = prompt('Baseline set as kg×reps (e.g. 60x10)'); if (!v) return; const m = v.replace(/\s/g, '').match(/^(\d+(?:\.\d+)?)[x×*](\d+)$/i); if (!m) return toast('Use the format 60x10'); T.tpl(el.dataset.t).exercises[el.dataset.i].sets.push({ w: +m[1], r: +m[2] }); refresh(); },
    tsetDel: (el) => { T.tpl(el.dataset.t).exercises[el.dataset.i].sets.splice(+el.dataset.s, 1); refresh(); },
    delBody: (el) => { S.body = S.body.filter((x) => x.id !== el.dataset.id); refresh(); },
    nutTab: (el) => { ui.nutTab = el.dataset.t; render(); },
    nutDay: (el) => { ui.nutDate = T.addDays(ui.nutDate || T.today(), +el.dataset.n); render(); },
    dayType: (el) => { const d = el.dataset.d; const def = T.defaultDayType(d); if (el.dataset.v === def) delete S.nutrition.dayTypeOverride[d]; else S.nutrition.dayTypeOverride[d] = el.dataset.v; refresh(); },
    addMeal: () => { const name = prompt('Meal name'); if (!name) return; S.nutrition.meals.push({ id: T.uid(), name, kcal: null, p: null, c: null, f: null, ingText: '', src: 'you' }); refresh(); },
    officeDay: (el) => { const w = +el.dataset.w, o = S.nutrition.officeDays; const i = o.indexOf(w); if (i >= 0) o.splice(i, 1); else o.push(w); refresh(); },
    planAdd: (el) => { S.nutrition.plans[el.dataset.k].items.push({ mealId: S.nutrition.meals[0].id, time: '12:00' }); refresh(); },
    planDel: (el) => { S.nutrition.plans[el.dataset.k].items.splice(+el.dataset.i, 1); refresh(); },
    finTab: (el) => { ui.finTab = el.dataset.t; if (!location.hash.startsWith('#/finance')) location.hash = '#/finance'; else render(); },
    itemSheet: (el) => { const id = el.dataset.id; openSheet(() => sheetItem(id)); },
    delItem: (el) => { if (!confirm('Delete this item?')) return; S.finance.items = S.finance.items.filter((x) => x.id !== el.dataset.id); closeSheet(); refresh(); },
    occSheet: (el) => { const { k, d } = el.dataset; openSheet(() => sheetOcc(k, d)); },
    occReset: (el) => { delete S.finance.overrides[el.dataset.k]; closeSheet(); refresh(); },
    radioSeg: (el) => { const lab = el.closest('label'); lab.querySelector('input').checked = true; lab.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el)); },
    txnSheet: () => openSheet(() => sheetTxn(null)),
    delTxn: (el) => { S.finance.txns = S.finance.txns.filter((x) => x.id !== el.dataset.id); closeSheet(); refresh(); },
    delAnchor: (el) => { if (!confirm('Delete this balance record?')) return; S.finance.anchors = S.finance.anchors.filter((x) => x.id !== el.dataset.id); refresh(); },
    modFlag: (el) => { const k = el.dataset.k, f = el.dataset.f; const p = (S.study.progress[k] = S.study.progress[k] || {}); p[f] = !p[f]; if (p[f] && f !== 'revealed') p[f + 'On'] = T.today(); refresh(); },
    quizPick: (el) => { const k = el.dataset.k, w = T.course(el.dataset.c).weeks[+el.dataset.i]; const q = (S.study.quiz[k] = S.study.quiz[k] || { picks: {} }); q.picks[el.dataset.q] = +el.dataset.o; const picks = Object.entries(q.picks); if (picks.length === w.quiz.length) { q.total = w.quiz.length; q.score = picks.filter(([qi, o]) => w.quiz[qi].a === o).length; q.on = T.today(); } refresh(); },
    quizReset: (el) => { delete S.study.quiz[el.dataset.k]; refresh(); },
    delVideo: (el) => { S.study.videos[el.dataset.k].splice(+el.dataset.i, 1); refresh(); },
    setTheme: (el) => { ui.theme = el.dataset.t; if (location.hash !== '#/conversation') location.hash = '#/conversation'; else render(); },
    tutorPrompt: async (el) => { const txt = tutorPrompt(el.dataset.c, +el.dataset.i); try { await navigator.clipboard.writeText(txt); toast('Tutor prompt copied — paste it into Claude'); } catch (e) { openSheet(() => `<h2>Tutor prompt</h2><textarea style="min-height:300px">${h(txt)}</textarea><button class="btn block" data-a="closeSheet">Close</button>`); } },
    progMove: (el) => { ui.progWeek = T.addDays(ui.progWeek || T.startOfWeek(T.today()), +el.dataset.n); render(); },
    cycleSheet: (el) => { const id = el && el.dataset ? el.dataset.id : null; openSheet(() => sheetCycle(id)); },
    delCycle: (el) => { if (S.cycles.length < 2) return toast('You need at least one cycle'); if (!confirm('Delete this cycle? Your logged data is kept.')) return; S.cycles = S.cycles.filter((c) => c.id !== el.dataset.id); closeSheet(); refresh(); },
    ics: (el) => { const w = el.dataset.w; const o = w === 'all' ? {} : { bills: w === 'bills', meals: w === 'meals', training: w === 'training' }; T.download(`the-key-${w}.ics`, T.buildICS(o), 'text/calendar'); toast('Open the file to add it to your calendar'); },
    notif: async () => {
      if (!('Notification' in window)) return toast('Notifications aren\'t supported here. Use the calendar export.');
      const p = await Notification.requestPermission(); S.settings.notifications = p === 'granted'; refresh();
      toast(p === 'granted' ? 'In-app reminders on' : 'Permission not granted');
    },
    dFilter: (el) => { ui.dFilter = el.dataset.f; window.scrollTo(0, 0); render(); },
    gzDay: (el) => { const td = T.today(); let d = T.addDays(ui.gDate && ui.gDate <= td ? ui.gDate : td, +el.dataset.n); if (d > td) d = td; ui.gDate = d; render.last = null; render(); },
    gzToday: () => { ui.gDate = null; render.last = null; render(); },
    dLike: (el) => { const D = S.discover, id = el.dataset.id; if (D.likes[id]) delete D.likes[id]; else D.likes[id] = T.today(); refresh(); },
    dSave: (el) => { const D = S.discover, id = el.dataset.id; if (D.saved[id]) delete D.saved[id]; else D.saved[id] = T.today(); refresh(); toast(D.saved[id] ? 'Clipped — find it under ✂ Clippings' : 'Removed from Clippings'); },
    dHide: (el) => { const id = el.dataset.id; S.discover.hidden[id] = T.today(); delete S.discover.likes[id]; save(); toast("Noted — you'll see less like this in future editions"); },
    quotesSheet: () => openSheet(sheetQuotes),
    delQuote: (el) => { if (!confirm('Delete this quote?')) return; S.myQuotes = S.myQuotes.filter((q) => q.id !== el.dataset.id); refresh(); },
    babyStep: (el) => { S.finance.babyStep = +el.dataset.n === S.finance.babyStep ? null : +el.dataset.n; refresh(); },
    confirmImport: () => {
      const P = ui.importPreview; if (!P) return;
      const accepted = [...document.querySelectorAll('[data-sugg]')].filter((c) => c.checked).map((c) => P.recon.suggestions[+c.dataset.sugg]);
      const res = T.applyImport(P.parsed, P.recon, accepted); ui.importPreview = null;
      openSheet(() => `<div class="row between"><h2>Imported</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p>${res.added} new transactions added, ${res.matched} bills marked paid${accepted.length ? `, ${accepted.length} bill dates learned` : ''}.</p><h3>Now record today's balance</h3><p class="small muted" style="margin-top:0">Open the Barclays app and type in the balance it shows. Your forecast restarts from this real figure.</p><form data-f="anchor"><input type="hidden" name="date" value="${T.today()}"><input type="number" step="0.01" name="amount" inputmode="decimal" placeholder="Balance in £" required><button class="btn primary block" style="margin-top:10px">Save balance</button></form><button class="link" style="margin-top:12px" data-a="closeSheet">Skip for now</button>`);
      refresh();
    },
    clearBank: () => { if (!confirm('Remove all imported bank transactions from this device? Bills already marked paid stay paid.')) return; S.finance.bank = []; for (const k in S.finance.overrides) delete S.finance.overrides[k].bankId; refresh(); },
    cycleWeeks: (el) => { const st = document.getElementById('cyStart').value; if (!st) return; const en = T.addDays(st, +el.dataset.w * 7 - 1); document.getElementById('cyEnd').value = en; document.getElementById('cyInfo').textContent = (T.diffDays(st, en) + 1) + ' days'; },
    updateSheet: () => openSheet(() => `<div class="row between"><h2>Apply setup update</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><p class="small">${h(ui.update?.note || '')}</p><p class="small muted">This merges the new data into your app. Your logged workouts, meals, study, money and edits all stay.</p><form data-f="applyUpdate"><label class="f">Passphrase</label><input type="password" name="pass" id="pp" autocapitalize="none" autocorrect="off" spellcheck="false" required><div id="unlockErr" class="small bad" style="min-height:20px;margin-top:8px"></div><button class="btn primary block">Apply update</button></form>`),
    gStart: () => { G().running = { since: Date.now(), acc: 0, date: T.today() }; save(); gRefreshHead(); },
    gPause: () => { const r = G().running; if (!r) return; r.acc += Date.now() - r.since; r.since = null; save(); gRefreshHead(); },
    gResume: () => { const r = G().running; if (!r) return; r.since = Date.now(); save(); gRefreshHead(); },
    gFinish: () => { const r = G().running; if (!r) return; const min = Math.round(gElapsed() / 60000); gLog(min, r.date); G().running = null; save(); gRefreshHead(); toast(min ? `Logged ${min} min of guitar` : 'Under a minute — not logged'); },
    gManual: () => openSheet(() => `<div class="row between"><h2>Log guitar practice</h2><button class="icon-btn" data-a="closeSheet">${icon.x}</button></div><form data-f="guitar"><div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${T.today()}"></div><div><label class="f">Minutes</label><input type="number" name="min" value="30" min="1" required></div></div><button class="btn primary block" style="margin-top:12px">Log</button></form>`),
    closeDay: (el) => { const d = el.dataset.d || T.today(); openSheet(() => sheetCloseDay(d)); },
    confirmClose: (el) => { const d = el.dataset.d; (S.closed = S.closed || {})[d] = true; save(); closeSheet(); render(); toast('Day closed. Rest well.'); setTimeout(() => maybeCelebrate(d), 300); },
    ateAsPlanned: (el) => { ateAsPlanned(el.dataset.d); refresh(); toast('All planned meals logged'); },
    quickStudy: (el) => { S.study.log.push({ id: T.uid(), date: el.dataset.d, course: el.dataset.c || '', kind: 'reading', min: +el.dataset.v }); refresh(); toast(`+${el.dataset.v} min study`); },
    quickGuitar: (el) => { gLog(+el.dataset.v, el.dataset.d); refresh(); toast(`+${el.dataset.v} min guitar`); },
    gStartGo: () => { G().running = { since: Date.now(), acc: 0, date: T.today() }; save(); location.hash = '#/guitar'; },
    daySwipe: (el) => { const d2 = T.addDays(el.dataset.d, +el.dataset.n); if (d2 > T.today()) return; openSheet(() => sheetDay(d2)); },
    swipeWeek: (el) => A.weekMove({ dataset: { n: String(+el.dataset.n * 7) } }),
    readSize: (el) => { S.settings.readSize = Math.min(26, Math.max(15, (S.settings.readSize || 18) + +el.dataset.n)); save(); const l = document.querySelector('.lecture'); if (l) l.style.fontSize = S.settings.readSize + 'px'; },
    backupSetup: () => openSheet(sheetBackupSetup),
    restoreSheet: () => openSheet(sheetRestore),
    fileBackupSheet: () => openSheet(sheetFileBackup),
    snoozeNudge: () => { S.settings.nudgeSnooze = Date.now(); refresh(); },
    backupNow: async (el) => { el.disabled = true; el.textContent = 'Backing up…'; try { await T.backupNow(); toast('Encrypted backup saved'); } catch (e) { toast(e.message); } render(); },
    backupOff: async () => { if (!confirm('Turn off cloud backups on this phone? Existing backups on GitHub stay where they are.')) return; await T.disableBackup(); render(); toast('Cloud backup turned off'); },
    toggleTab: (el) => { const k = el.dataset.k; let t = myTabs().slice(); if (t.includes(k)) { if (t.length <= 3) return toast('Keep at least 3 tabs'); t = t.filter((x) => x !== k); } else { if (t.length >= 6) return toast('Up to 6 tabs — remove one first'); t.push(k); } S.settings.tabs = TAB_ORDER.filter((x) => t.includes(x)); refresh(); },
    resetTabs: () => { delete S.settings.tabs; refresh(); },
    togglePass: (el) => { const i = document.getElementById('pp'); if (i) i.type = i.type === 'password' ? 'text' : 'password'; },
    skipUnlock: () => { ui.unlock = false; S.settings.unlockSkipped = true; save(); render(); },
    startUnlock: () => { ui.unlock = true; render(); },
    weeklyInstall: async () => { const e = () => document.getElementById('wkErr'); try { e().textContent = 'Installing…'; await T.weeklyInstall(); ui.weekly = { status: await T.weeklyStatus() }; toast('Weekly Gazette installed'); render(); } catch (x) { if (e()) e().textContent = x.message; } },
    weeklyTest: async () => { const e = () => document.getElementById('wkErr'); try { e().textContent = 'Backing up and sending…'; await T.weeklyTest(); toast('Test edition on its way, about 2 minutes'); e().textContent = ''; setTimeout(async () => { ui.weekly = { status: await T.weeklyStatus() }; if (route().name === 'settings') render(); }, 8000); } catch (x) { if (e()) e().textContent = x.message; } },
    weeklyRefresh: async () => { ui.weekly = { ...(ui.weekly || {}), busy: true }; render(); try { ui.weekly = { status: await T.weeklyStatus() }; } catch (x) { ui.weekly = {}; } render(); },
    exportData: () => { T.download(`the-key-backup-${T.today()}.json`, JSON.stringify(S, null, 2)); toast('Backup downloaded'); },
    wipe: () => { const v = prompt('This permanently deletes all your data on this device. Type DELETE to confirm.'); if (v === 'DELETE') { T.resetAll(); S = T.S; location.hash = '#/home'; render(); toast('All data deleted'); } },
  };
  function addToLibrary(name) { if (!S.library.some((n) => n.toLowerCase() === name.toLowerCase())) S.library.push(name); }

  /* ---------- forms ---------- */
  const F = {
    run: (f, d) => { const r = { id: f.dataset.id || T.uid(), date: d.date, type: d.type, min: T.num(d.min), km: T.num(d.km), hr: T.num(d.hr), zone: d.zone, note: d.note }; const i = S.runs.findIndex((x) => x.id === r.id); if (i >= 0) S.runs[i] = r; else S.runs.push(r); closeSheet(); refresh(); toast('Run saved'); },
    study: (f, d) => { S.study.log.push({ id: T.uid(), date: d.date, course: d.course, kind: d.kind, min: T.num(d.min) || 0, pages: T.num(d.pages), note: d.note }); closeSheet(); refresh(); toast('Study logged'); },
    food: (f, d) => { const day = f.dataset.d; const m = d.mealId ? T.meal(d.mealId) : null; (S.nutrition.logs[day] = S.nutrition.logs[day] || []).push({ id: T.uid(), mealId: d.mealId || null, name: m ? m.name : d.name || 'Food', kcal: m ? null : T.num(d.kcal), p: m ? null : T.num(d.p), c: m ? null : T.num(d.c), f: m ? null : T.num(d.f), portion: +d.portion || 1, planned: false, time: d.time }); closeSheet(); refresh(); },
    body: (f, d) => { if (!d.weight && !d.waist && !d.bf) return toast('Enter at least one measurement'); S.body.push({ id: T.uid(), date: d.date, weight: T.num(d.weight), waist: T.num(d.waist), bf: T.num(d.bf), method: d.method }); refresh(); toast('Saved'); },
    anchor: (f, d) => { S.finance.anchors.push({ id: T.uid(), date: d.date, amount: T.round2(+d.amount) }); closeSheet(); refresh(); toast('Balance recorded — forecast updated'); },
    item: (f, d) => {
      const id = f.dataset.id || T.uid(); const old = S.finance.items.find((x) => x.id === id) || {};
      const it = { ...old, id, name: d.name, type: d.type, amount: T.round2(+d.amount), freq: d.freq, day: T.num(d.day), weekday: d.weekday === '' ? null : +d.weekday, date: d.date || null, variable: !!d.variable, src: old.src === 'handoff' && old.amount === T.round2(+d.amount) ? 'handoff' : 'you' };
      if (it.freq === 'monthly' && it.day && (it.day < 1 || it.day > 31)) return toast('Day must be 1–31');
      const i = S.finance.items.findIndex((x) => x.id === id); if (i >= 0) S.finance.items[i] = it; else S.finance.items.push(it); closeSheet(); refresh(); toast('Saved — forecast updated');
    },
    occ: (f, d) => { const k = f.dataset.k; const it = S.finance.items.find((x) => x.id === k.split('|')[0]); const prev = S.finance.overrides[k] || {}; S.finance.overrides[k] = { amount: T.round2(+d.amount), date: d.date, status: d.status || 'expected', paidOn: d.status === 'paid' ? (prev.paidOn || T.today()) : null }; if (it && T.round2(+d.amount) === it.amount) delete S.finance.overrides[k].amount; closeSheet(); refresh(); },
    txn: (f, d) => { const id = f.dataset.id || T.uid(); const prev = S.finance.txns.find((x) => x.id === id) || {}; const t = { id, desc: d.desc, date: d.date, amount: T.round2(Math.abs(+d.amount)) * (d.dir === 'in' ? 1 : -1), status: d.status, paidOn: d.status === 'paid' ? (prev.paidOn || T.today()) : null }; const i = S.finance.txns.findIndex((x) => x.id === id); if (i >= 0) S.finance.txns[i] = t; else S.finance.txns.push(t); closeSheet(); refresh(); },
    video: (f, d) => { if (!/^https:\/\//.test(d.url)) return toast('Use a full https:// link'); (S.study.videos[f.dataset.k] = S.study.videos[f.dataset.k] || []).push({ title: d.title, url: d.url, why: d.why }); refresh(); toast('Video added'); },
    unlock: async (f, d) => {
      const err = document.getElementById('unlockErr'), btn = f.querySelector('button.primary');
      btn.disabled = true; btn.textContent = 'Unlocking…'; err.textContent = '';
      try { await T.unlockPersonal(d.pass); S = T.S; ui.unlock = false; render.last = null; location.hash = '#/home'; render(); toast('Welcome back. Your setup is unlocked.'); }
      catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Unlock my setup'; }
    },
    applyUpdate: async (f, d) => {
      const err = document.getElementById('unlockErr'), btn = f.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Applying…';
      try { await T.unlockPersonal(d.pass, 'personal.enc.json', { merge: true }); S = T.S; ui.update = null; closeSheet(); refresh(); toast('Update applied'); }
      catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Apply update'; }
    },
    guitar: (f, d) => { gLog(Math.max(0, Math.round(+d.min || 0)), d.date); save(); closeSheet(); gRefreshHead(); toast('Practice logged'); },
    backupOn: async (f, d) => { const err = f.querySelector('#bkErr'), btn = f.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Encrypting & saving…'; err.textContent = ''; try { await T.enableBackup(d); closeSheet(); render(); toast('Encrypted backups are on'); } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Turn on backups'; } },
    restoreCloud: async (f, d) => { const err = f.querySelector('#bkErr'), btn = f.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Restoring…'; err.textContent = ''; try { const at = await T.restoreFromGitHub(d); S = T.S; ui.unlock = false; closeSheet(); render.last = null; location.hash = '#/home'; render(); toast('Restored backup from ' + new Date(at).toLocaleDateString('en-GB')); } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Restore'; } },
    fileBackup: async (f, d) => {
      const err = f.querySelector('#bkErr');
      try {
        const txt = await T.encryptedFile(d.pass), name = `the-key-encrypted-${T.today()}.json`;
        const file = new File([txt], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'The Key backup' }); else T.download(name, txt);
        S.settings.lastFileBackup = Date.now(); save(); closeSheet(); render(); toast('Encrypted backup created');
      } catch (e) { if (e.name !== 'AbortError') err.textContent = e.message; }
    },
    quote: (f, d) => { (S.myQuotes = S.myQuotes || []).push({ id: T.uid(), text: d.text.trim(), by: d.by.trim() }); refresh(); toast('Quote added'); },
    cycle: (f, d) => {
      if (!d.start || !d.end || d.end < d.start) return toast('End date must be on or after the start date');
      const id = f.dataset.id, c = id ? S.cycles.find((x) => x.id === id) : null;
      if (c) Object.assign(c, { name: d.name.trim() || c.name, start: d.start, end: d.end }); else S.cycles.push({ id: T.uid(), name: d.name.trim() || 'Cycle', start: d.start, end: d.end });
      S.cycles.sort((x, y) => x.start.localeCompare(y.start)); closeSheet(); refresh(); toast(c ? 'Cycle updated' : 'Cycle created');
    },
  };

  /* ---------- change handlers ---------- */
  const C = {
    schedType: (el) => { const w = el.dataset.w, v = el.value; S.schedule[w] = v === 'rest' ? { type: 'rest' } : v.startsWith('gym:') ? { type: 'gym', templateId: v.slice(4) } : { type: 'run', target: S.schedule[w]?.target || 30, optional: v === 'run-opt', label: v === 'run-opt' ? 'Optional run' : 'Run' }; refresh(); },
    schedTarget: (el) => { S.schedule[el.dataset.w].target = +el.value || 30; save(); },
    histEx: (el) => { ui.histEx = el.value; render(); },
    rpeAll: (el) => { const s = S.sessions.find((x) => x.id === el.dataset.s); for (const q of s.exercises[el.dataset.e].sets) if (q.done || !el.value) q.rpe = el.value ? +el.value : null; save(); },
    portion: (el) => { const l = (S.nutrition.logs[el.dataset.d] || []).find((x) => x.id === el.dataset.id); if (l) l.portion = +el.value; refresh(); },
    swap: (el) => { const l = (S.nutrition.logs[el.dataset.d] || []).find((x) => x.id === el.dataset.id); if (l) { l.mealId = el.value; l.name = T.meal(el.value)?.name; } refresh(); },
    bankFile: (el) => {
      const file = el.files[0]; if (!file) return;
      file.text().then((txt) => {
        try { const parsed = T.parseBankCSV(txt); const recon = T.reconcile(parsed.rows); ui.importPreview = { parsed, recon }; openSheet(sheetImport); }
        catch (e) { alert('Import failed: ' + e.message); }
        el.value = '';
      });
    },
    importData: (el) => { const file = el.files[0]; if (!file) return; file.text().then(async (txt) => { try { let obj = JSON.parse(txt); if (obj.app === 'thekey-backup') { const pass = prompt('This backup is encrypted. Enter your passphrase:'); if (!pass) return; obj = (await T.decryptBackup(obj, pass)).data; } if (!confirm('Replace all current data with this backup?')) return; T.importData(obj); S = T.S; render(); toast('Backup restored'); } catch (e) { alert('Import failed: ' + e.message); } el.value = ''; }); },
  };

  /* ---------- delegation ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    const fn = A[el.dataset.a]; if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href') && el.dataset.a !== 'closeSheet' && el.dataset.a !== 'setTheme') e.preventDefault();
    if (el.dataset.a === 'closeSheet' && el.dataset.nav) e.preventDefault();
    if (el.dataset.a === 'setTheme') e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries()); F[f.dataset.f](f, d);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.c && C[el.dataset.c]) return C[el.dataset.c](el, e);
    if (el.dataset.bind) { bindVal(el); save(); if (el.dataset.rerender !== undefined || el.tagName === 'SELECT') render(); }
  });
  document.addEventListener('input', (e) => { const el = e.target; if (el.dataset.bind && el.tagName !== 'SELECT' && el.type !== 'date' && el.type !== 'time') { bindVal(el); saveSoon(); } });
  function bindVal(el) { const v = el.type === 'checkbox' ? el.checked : el.dataset.type === 'num' ? T.num(el.value) : el.value; setPath(S, el.dataset.bind, v); }

  /* ---------- reading progress + resume ---------- */
  let rdT = null;
  window.addEventListener('scroll', () => {
    const fill = document.getElementById('readBarFill'); if (!fill) return;
    const max = document.documentElement.scrollHeight - innerHeight; fill.style.width = (max > 0 ? Math.min(100, (scrollY / max) * 100) : 0) + '%';
    clearTimeout(rdT); rdT = setTimeout(() => { const r = route(); if (r.name !== 'module') return; (S.study.scroll = S.study.scroll || {})[r.args.join(':')] = Math.round(scrollY); saveSoon(); }, 400);
  }, { passive: true });

  /* ---------- swipe gestures ---------- */
  let sw = null;
  document.addEventListener('touchstart', (e) => { const el = e.target.closest('[data-swipe]'); if (!el || e.touches.length > 1) { sw = null; return; } sw = { el, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    const el = sw.el, t0 = sw.t; sw = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 50 || Date.now() - t0 > 800) return;
    const fn = A[el.dataset.swipe]; if (!fn) return;
    if (navigator.vibrate) navigator.vibrate(8);
    fn({ dataset: { ...el.dataset, n: String(dx < 0 ? 1 : -1) } });
  }, { passive: true });

  /* ---------- rest timer ---------- */
  let timerEnd = 0, timerInt = null;
  function startTimer(sec) {
    timerEnd = Date.now() + sec * 1000; clearInterval(timerInt);
    let el = document.querySelector('.timer'); if (!el) { el = document.createElement('div'); el.className = 'timer'; el.title = 'Tap to cancel'; el.onclick = () => { clearInterval(timerInt); el.remove(); }; document.body.appendChild(el); }
    const tick = () => { const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000)); el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (!left) { clearInterval(timerInt); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); el.textContent = 'Rest done ✓'; notify('Rest done', 'Next set.'); setTimeout(() => el.remove(), 4000); } };
    tick(); timerInt = setInterval(tick, 500);
  }

  /* ---------- in-app reminders ---------- */
  const fired = new Set();
  async function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); else new Notification(title, { body }); } catch (e) {}
  }
  function checkReminders() {
    if (!S.settings.notifications) return;
    const { date, time } = T.londonNow();
    for (const m of T.mealsPlanned(date)) { const k = 'meal' + date + m.time; if (m.time === time && !fired.has(k)) { fired.add(k); notify('🍽 ' + (m.meal?.name || 'Meal time'), 'Planned for ' + m.time); } }
    if (time === '09:00') { const k = 'bills' + date; if (!fired.has(k)) { fired.add(k); const due = T.occurrences(T.addDays(date, 1), T.addDays(date, 1)).filter((o) => o.amount < 0); if (due.length) notify('💳 Due tomorrow', due.map((o) => `${o.name} ${T.gbp(-o.amount)}`).join(', ')); } }
  }
  setInterval(checkReminders, 30000);

  /* ---------- boot ---------- */
  window.addEventListener('hashchange', () => { ui.sheet = null; render(); });
  // Rhythm Trainer (inside the guitar iframe): progress lives in your encrypted data; practice time feeds the Guitar ring
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || !S) return;
    const m = e.data;
    if (m.type === 'tk-rhythm-load') { try { e.source.postMessage({ type: 'tk-rhythm-data', data: G().rhythm || null }, location.origin); } catch (x) {} }
    else if (m.type === 'tk-rhythm-save' && m.data && m.data.v) { G().rhythm = m.data; saveSoon(); }
    else if (m.type === 'tk-guitar-seconds' && m.sec > 0) {
      const g = G();
      if (g.running) return; // the timer is already counting this time
      g.rSec = (g.rSec || 0) + Math.min(m.sec, 3 * 3600);
      const min = Math.floor(g.rSec / 60);
      if (!min) { saveSoon(); return; }
      g.rSec -= min * 60;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? m.date : T.today();
      const ent = g.log.find((x) => x.date === date && x.src === 'rhythm');
      if (ent) ent.min += min; else g.log.push({ id: T.uid(), date, min, src: 'rhythm' });
      save(); if (route().name === 'guitar') gRefreshHead();
    }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && route().name !== 'guitar') render(); });
  if (FIRST_RUN) ui.unlock = true;
  async function checkUpdate() { if (!S.settings.unlocked || ui.unlock) return; const hd = await T.personalHeader(); if (hd && hd.rev > (S.settings.personalRev || 0)) { ui.update = hd; if (!ui.sheet) render(); } }
  setTimeout(checkUpdate, 1200);
  setTimeout(() => T.maybeAutoBackup(), 4000);
  // closing the app backs up any new logs (at most every 10 min), so Sunday's emailed Gazette is current
  document.addEventListener('visibilitychange', () => { if (document.hidden) T.maybeAutoBackup(10 * 60e3); });
  if (!location.hash) location.hash = '#/home';
  render();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  window.__TK_UI = { render, A }; // for testing
})();
