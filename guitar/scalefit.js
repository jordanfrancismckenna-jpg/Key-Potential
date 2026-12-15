/* Scales that fit — Progression tab.
 * Checks every scale family in Morning Coffee and Cream & Sugar (Alex Rockwell), in all 12 keys,
 * against the chord tones of the current progression, and points to the page to practise. */
(function () {
  'use strict';
  // Proper spelling: each degree gets the next letter name (D melodic minor ends on C#, not Db).
  const LET = 'CDEFGAB', NAT = [0, 2, 4, 5, 7, 9, 11];
  const pcOfName = (n) => (NAT[LET.indexOf(n[0])] + (n.slice(1).split('').reduce((a, c) => a + (c === '#' ? 1 : c === 'b' ? -1 : 0), 0)) + 12) % 12;
  function spell(rootName, ivs, steps) {
    const L = LET.indexOf(rootName[0]), r = pcOfName(rootName);
    return ivs.map((iv, i) => { const letter = LET[(L + steps[i]) % 7]; const d = (((r + iv) % 12 - NAT[LET.indexOf(letter)] + 18) % 12) - 6; return letter + (d > 0 ? '#'.repeat(d) : 'b'.repeat(-d)); });
  }
  const STEPS = { 7: [0, 1, 2, 3, 4, 5, 6], majpent: [0, 1, 2, 4, 5], minpent: [0, 2, 3, 4, 6] };
  const scaleSpell = (f, r) => spell(f.names[r], f.iv, f.id === 'majpent' ? STEPS.majpent : f.id === 'minpent' ? STEPS.minpent : STEPS[7]);
  const rootNameOf = (c) => (c.quality === 'minor' ? ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'] : ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'])[c.keyIdx];
  const cName = (c) => rootNameOf(c) + QUALITIES[c.quality].suffix;
  const chordSpell = (c) => spell(rootNameOf(c), QUALITIES[c.quality].arpeggio, [0, 2, 4, 6]);
  const PCN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MAJ_NAME = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MIN_NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  // the order each book prints the keys in (4 keys per page)
  const MAJ_ORDER = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];   // C G D A | E B F# Db | Ab Eb Bb F
  const MIN_ORDER = [9, 4, 11, 6, 1, 8, 3, 10, 5, 0, 7, 2];   // A E B F# | C# G# D# Bb | F C G D
  const MC = 'Morning Coffee', CS = 'Cream & Sugar';
  const FAMILIES = [
    { id: 'major', name: 'major', iv: [0, 2, 4, 5, 7, 9, 11], book: MC, p0: 4, order: MAJ_ORDER, names: MAJ_NAME, w: 10, practice: { q: 'major', step: 3 } },
    { id: 'minor', name: 'natural minor', iv: [0, 2, 3, 5, 7, 8, 10], book: CS, p0: 3, order: MIN_ORDER, names: MIN_NAME, w: 10, practice: { q: 'minor', step: 3 } },
    { id: 'majpent', name: 'major pentatonic', iv: [0, 2, 4, 7, 9], book: MC, p0: 10, order: MAJ_ORDER, names: MAJ_NAME, w: 9, pent: true, practice: { q: 'major', step: 2 } },
    { id: 'minpent', name: 'minor pentatonic', iv: [0, 3, 5, 7, 10], book: MC, p0: 16, order: MIN_ORDER, names: MIN_NAME, w: 9, pent: true, practice: { q: 'minor', step: 2 } },
    { id: 'harmmin', name: 'harmonic minor', iv: [0, 2, 3, 5, 7, 8, 11], book: CS, p0: 6, order: MIN_ORDER, names: MIN_NAME, w: 7 },
    { id: 'melmin', name: 'melodic minor (ascending / jazz)', iv: [0, 2, 3, 5, 7, 9, 11], book: CS, p0: 12, order: MIN_ORDER, names: MIN_NAME, w: 6, note: 'The classical version (up melodic, down natural) is on pp. 9–11.' },
    { id: 'harmmaj', name: 'harmonic major', iv: [0, 2, 4, 5, 7, 8, 11], book: CS, p0: 15, order: MAJ_ORDER, names: MAJ_NAME, w: 5 },
    { id: 'dblharm', name: 'double harmonic major', iv: [0, 1, 4, 5, 7, 8, 11], book: CS, p0: 18, order: MAJ_ORDER, names: MAJ_NAME, w: 4 },
  ];
  const MODES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
  const pageOf = (f, root) => f.p0 + Math.floor(f.order.indexOf(root) / 4);
  const pcsOf = (root, iv) => iv.map((i) => (root + i) % 12);
  const chordTones = (c) => QUALITIES[c.quality].arpeggio.map((i) => (c.keyIdx + i) % 12);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const label = (f, r) => `${f.names[r]} ${f.name}`;
  const ref = (f, r) => `${f.book}, p.&nbsp;${pageOf(f, r)}`;

  function analyse(chords) {
    const need = new Set(chords.flatMap(chordTones));
    const first = chords[0], last = chords[chords.length - 1];
    const all = [];
    FAMILIES.forEach((f) => {
      for (let r = 0; r < 12; r++) {
        const set = new Set(pcsOf(r, f.iv));
        const missing = [...need].filter((n) => !set.has(n));
        all.push({ f, r, set, missing });
      }
    });
    const full7 = all.filter((x) => !x.f.pent && !x.missing.length);
    // a pentatonic is "safe" when every note of it belongs to a scale that fully fits (it can't clash)
    const safePent = all.filter((x) => x.f.pent && full7.some((s) => [...x.set].every((n) => s.set.has(n))));
    const score = (x) => {
      let s = x.f.w * 10;
      if (x.r === first.keyIdx) s += 25; if (x.r === last.keyIdx) s += 8;
      const minorish = ['minor', 'minpent', 'harmmin', 'melmin'].includes(x.f.id);
      if (x.r === first.keyIdx && (first.quality === 'minor') === minorish) s += 15;
      if (x.f.pent) s += [...x.set].filter((n) => need.has(n)).length * 3 + chords.filter((c) => x.set.has(c.keyIdx)).length * 4;
      return s;
    };
    // group identical note sets (D major = B natural minor, etc.)
    const groups = {};
    full7.concat(safePent).forEach((x) => { const k = [...x.set].sort((a, b) => a - b).join(','); (groups[k] = groups[k] || { members: [], set: x.set, pent: x.f.pent }).members.push(x); });
    const list = Object.values(groups).map((g) => ({ ...g, score: Math.max(...g.members.map(score)) })).sort((a, b) => b.score - a.score);
    list.forEach((g) => g.members.sort((a, b) => score(b) - score(a)));
    // nothing fits completely? show the closest 7-note scales and what to watch
    const near = full7.length ? [] : all.filter((x) => !x.f.pent && x.missing.length === 1).sort((a, b) => score(b) - score(a)).slice(0, 3);
    return { need, full: list.filter((g) => !g.pent), pents: list.filter((g) => g.pent), near, first };
  }

  function modeHints(g, first) {
    const maj = g.members.find((m) => m.f.id === 'major');
    if (!maj || !g.set.has(first.keyIdx) || first.keyIdx === maj.r) return '';
    const deg = maj.f.iv.indexOf((first.keyIdx - maj.r + 12) % 12);
    if (deg < 0) return '';
    return `If <b>${esc(MAJ_NAME[first.keyIdx])}</b> feels like home, you’re playing <b>${esc(MAJ_NAME[first.keyIdx])} ${MODES[deg]}</b>: the same ${esc(MAJ_NAME[maj.r])} major fingerings, just centred on ${esc(MAJ_NAME[first.keyIdx])}.`;
  }

  function render() {
    const host = document.getElementById('scaleFit');
    if (!host) return;
    if (!progChords.length) { host.innerHTML = ''; return; }
    const A = analyse(progChords);
    const prog = progChords.map((c) => esc(cName(c))).join(' → ');
    let h = `<div class="sf-head"><div class="sf-title">Scales that fit</div><div class="sf-prog">${prog}</div></div>`;
    h += `<div class="sf-sub">Chord tones: ${[...new Set(progChords.flatMap(chordSpell))].join(' · ')}.${A.full.length ? ' Every scale below contains all of them.' : ''} Page numbers are from your two books.</div>`;
    if (A.full.length) {
      A.full.slice(0, 4).forEach((g, i) => {
        const lead = g.members[0];
        const names = g.members.map((m) => `<b>${esc(label(m.f, m.r))}</b>`).join(' = ');
        h += `<div class="sf-card ${i === 0 ? 'best' : ''}">${i === 0 ? '<div class="sf-tag">Best fit</div>' : ''}<div class="sf-name">${names}</div>
          <div class="sf-notes">${(() => { const nm = scaleSpell(lead.f, lead.r); return pcsOf(lead.r, lead.f.iv).map((n, i) => `<span class="${A.need.has(n) ? 'ct' : ''}">${nm[i]}</span>`).join(''); })()}</div>
          <div class="sf-ref">${g.members.map((m) => `${esc(label(m.f, m.r))}: ${ref(m.f, m.r)}`).join('<br>')}${g.members.some((m) => m.f.note) ? `<br><span class="sf-faint">${esc(g.members.find((m) => m.f.note).f.note)}</span>` : ''}</div>
          ${modeHints(g, A.first) ? `<div class="sf-hint">${modeHints(g, A.first)}</div>` : ''}
          ${g.members.filter((m) => m.f.practice).slice(0, 2).map((m) => `<button class="sf-btn" data-sf-root="${m.r}" data-sf-q="${m.f.practice.q}" data-sf-step="${m.f.practice.step}">Show ${esc(label(m.f, m.r))} on the fretboard</button>`).join('')}</div>`;
      });
    } else {
      h += `<div class="sf-card"><div class="sf-name">No single scale in the books contains every chord tone</div><div class="sf-sub" style="margin:4px 0 0">The chords borrow from different keys.${A.near.length ? ' Closest fits, each one note away:' : ' See the options below.'}</div>
        ${A.near.map((x) => `<div class="sf-ref" style="margin-top:6px"><b>${esc(label(x.f, x.r))}</b> (${ref(x.f, x.r)}): missing ${PCN[x.missing[0]]}, so bend or avoid that note over ${esc(progChords.filter((c) => chordTones(c).includes(x.missing[0])).map(cName).join(', '))}.</div>`).join('')}</div>`;
    }
    // blues: dominant 7ths — the minor pentatonic of the key clashes on purpose (blue notes), Mixolydian follows each chord
    const doms = progChords.filter((c) => c.quality === 'dom7');
    if (doms.length >= 2 || (progChords[0].quality === 'dom7' && doms.length === progChords.length)) {
      const k = progChords[0].keyIdx, mp = FAMILIES[3], Mp = FAMILIES[2];
      h += `<div class="sf-card ${A.full.length ? '' : 'best'}">${A.full.length ? '' : '<div class="sf-tag">Blues approach</div>'}<div class="sf-name"><b>${esc(MIN_NAME[k])} minor pentatonic</b> over the whole progression</div>
        <div class="sf-sub" style="margin:4px 0 6px">The blues sound: its minor 3rd (${spell(MIN_NAME[k], [3], [2])[0]}) rubs against the chord’s major 3rd (${spell(MIN_NAME[k], [4], [2])[0]}) on purpose. Bend it up slightly. Mix in <b>${esc(MAJ_NAME[k])} major pentatonic</b> for a sweeter, country-blues colour.</div>
        <div class="sf-ref">${esc(MIN_NAME[k])} minor pentatonic: ${ref(mp, k)} · ${esc(MAJ_NAME[k])} major pentatonic: ${ref(Mp, k)}</div>
        <button class="sf-btn" data-sf-root="${k}" data-sf-q="minor" data-sf-step="2">Show ${esc(MIN_NAME[k])} minor pentatonic</button></div>`;
    }
    // chord by chord (always useful; essential when no single scale fits)
    if (!A.full.length) {
      const maj = FAMILIES[0], min = FAMILIES[1];
      h += `<div class="sf-card"><div class="sf-name">Or follow each chord</div><div class="sf-sub" style="margin:2px 0 6px">Switch scale as each chord arrives.</div>
        ${progChords.map((c) => c.quality === 'minor' ? `<div class="sf-ref"><b>${esc(cName(c))}</b>: ${esc(MIN_NAME[c.keyIdx])} natural minor (${ref(min, c.keyIdx)})</div>` : c.quality === 'dom7' ? `<div class="sf-ref"><b>${esc(cName(c))}</b>: ${esc(MAJ_NAME[c.keyIdx])} Mixolydian = the ${esc(MAJ_NAME[(c.keyIdx + 5) % 12])} major scale from ${esc(MAJ_NAME[c.keyIdx])} (${ref(maj, (c.keyIdx + 5) % 12)})</div>` : `<div class="sf-ref"><b>${esc(cName(c))}</b>: ${esc(MAJ_NAME[c.keyIdx])} major (${ref(maj, c.keyIdx)})</div>`).join('')}</div>`;
    }
    if (A.pents.length) {
      h += `<div class="sf-card"><div class="sf-name">Pentatonics that are safe throughout</div><div class="sf-sub" style="margin:2px 0 8px">Five notes, none of which clash with any chord. The easiest place to start.</div>
        ${A.pents.slice(0, 4).map((g) => `<div class="sf-pent"><div><b>${g.members.map((m) => esc(label(m.f, m.r))).join(' = ')}</b><div class="sf-faint">${g.members.map((m) => `${esc(m.f.names[m.r])} ${m.f.id === 'majpent' ? 'maj.' : 'min.'}: p.&nbsp;${pageOf(m.f, m.r)}`).join(' · ')} (${MC}) · ${scaleSpell(g.members[0].f, g.members[0].r).join(' ')}</div></div>${g.members[0].f.practice ? `<button class="sf-btn sm" data-sf-root="${g.members[0].r}" data-sf-q="${g.members[0].f.practice.q}" data-sf-step="2">Show</button>` : ''}</div>`).join('')}</div>`;
    }
    // chord-tone targets per chord: triad arpeggio pages
    h += `<div class="sf-card"><div class="sf-name">Target the chord tones</div><div class="sf-sub" style="margin:2px 0 6px">Land on these as each chord arrives. That's what makes a scale sound like it belongs.</div>
      ${progChords.map((c) => { const minor = c.quality === 'minor'; const f = { order: minor ? MIN_ORDER : MAJ_ORDER, p0: minor ? 13 : 7 }; return `<div class="sf-ref"><b>${esc(cName(c))}</b>: ${chordSpell(c).join(' – ')} · ${minor ? 'minor' : 'major'} triad arpeggio, ${MC} p.&nbsp;${f.p0 + Math.floor(f.order.indexOf(c.keyIdx) / 4)}${c.quality === 'dom7' ? ' (add the ♭7: ' + chordSpell(c)[3] + ')' : ''}</div>`; }).join('')}</div>`;
    host.innerHTML = h;
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sf-root]');
    if (!b) return;
    keyIdx = +b.dataset.sfRoot; quality = b.dataset.sfQ; step = +b.dataset.sfStep;
    switchMainTab(0);
    window.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  const css = document.createElement('style');
  css.textContent = `#scaleFit{margin-top:12px}
  .sf-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:4px 2px 4px}
  .sf-title{font-size:15px;font-weight:700;color:#1e293b}.sf-prog{font-size:12px;color:#64748b;font-weight:600}
  .sf-sub{font-size:12px;color:#64748b;line-height:1.5;margin:0 2px 10px}
  .sf-card{background:#fff;border:.5px solid #e2e8f0;border-radius:14px;padding:12px;margin-bottom:10px;position:relative}
  .sf-card.best{border:1.5px solid #3F9E6E;background:#f6fbf8}
  .sf-tag{position:absolute;top:-9px;right:12px;background:#3F9E6E;color:#fff;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:2px 8px;border-radius:999px}
  .sf-name{font-size:14px;color:#1e293b;line-height:1.4}
  .sf-notes{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
  .sf-notes span{min-width:30px;text-align:center;padding:5px 6px;border-radius:8px;background:#f3f1ee;font-size:12.5px;font-weight:600;color:#475569}
  .sf-notes span.ct{background:#1e293b;color:#fff}
  .sf-ref{font-size:12px;color:#475569;line-height:1.55;margin-top:2px}
  .sf-faint{font-size:11px;color:#94a3b8}
  .sf-hint{font-size:12px;color:#1e293b;background:#fdf6e3;border-radius:8px;padding:7px 9px;margin-top:8px;line-height:1.5}
  .sf-btn{margin-top:8px;margin-right:6px;padding:9px 12px;border-radius:10px;border:.5px solid #cbd5e1;background:#fff;font-size:12.5px;font-weight:600;color:#1e293b;min-height:40px;touch-action:manipulation}
  .sf-btn.sm{margin:0;padding:7px 10px;min-height:36px}
  .sf-pent{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-top:.5px solid #eef0f2;font-size:13px;color:#1e293b}
  .sf-pent:first-of-type{border-top:none}`;
  document.head.appendChild(css);
  const orig = window.renderProgression;
  window.renderProgression = function () { const r = orig.apply(this, arguments); try { render(); } catch (e) { console.error(e); } return r; };
  window.ScaleFit = { analyse, render };
})();
