/* Hirebit dashboard prototype. Vanilla JS, one state object, everything derived. */
(() => {
const D = window.HB;
const $ = (s, el = document) => el.querySelector(s);
const LEAN = true; // every version here builds on the final Layout 4 rules
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ic = (n, cls = '') => `<i class="bx ${n} ${cls}" aria-hidden="true"></i>`;
const AI = `<i class="bx bxs-magic-wand ai-mark" aria-hidden="true"></i>`;
const lakh = (n) => `₹${Number(n).toFixed(1).replace(/\.0$/, '')}L`;
const role = (id) => D.roles.find((r) => r.id === id);
const client = (id) => D.clients[id];
// Meta text like "Acme Fintech · ₹4.2L at stake · joins 23 Dec": each fact gets a small icon so its kind is obvious
const META_ICON = { client: 'bx-buildings', money: 'bx-rupee', date: 'bx-calendar' };
const metaKind = (seg) => {
  const t = seg.trim();
  if (/₹/.test(t)) return 'money';
  if (Object.values(D.clients).some((c) => t === c.name || t === c.name.split(' ')[0] || t.startsWith(c.name + ' ') || t.startsWith(c.name + ','))) return 'client';
  if (/\b\d{1,2} (Dec|Jan|Nov)\b/.test(t)) return 'date';
  return '';
};
const meta = (str) => String(str).split(' · ').map((seg) => { const k = metaKind(seg); return k ? `<span class="mi ${k}">${ic(META_ICON[k])}${esc(seg)}</span>` : esc(seg); }).join('<span class="mi-sep">·</span>');
const person = (id) => D.people[id];
const av = (p, cls = '') => `<span class="av ${cls}" style="--h:${p.hue}" aria-hidden="true">${p.initials}</span>`;
const cav = (name, cls = '') => `<span class="av cand ${cls}" aria-hidden="true">${name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>`;

/* ---------------- state ---------------- */
const params = new URLSearchParams(location.search);
// Signed in as one person from the sign-in page; nobody signed in goes back there
// Embedded in the case study: the role comes from the URL (?role=manager|recruiter), no sign-in
const SIGNED_IN = params.get('role') === 'recruiter' ? 'recruiter' : 'manager';
const S = {
  layout: 2,
  page: 'today', v4tab: 'running',
  role: SIGNED_IN || 'manager',
  mode: 'normal',
  sel: null,
  fold: {},              // version 2 list: groups folded by the manager or recruiter
  drawer: null,          // {type, id}
  clock: 31,
  drafts: {}, captures: {}, calls: {}, updates: {}, editLines: {}, editing: null, filled: {},
  sl: { dec: {}, reasons: {}, idx: 0, ev: false, pending: null, confirmed: false, submitted: false, history: [] },
  reassigned: false, vikram: null, logCall: false,
  widened: false, widenRunning: false,
  baAdded: {}, unreadDone: false,
  low: { musts: [], running: false, ranked: false },
  progress: 276,
  autonomy: { screening: 'Act', rediscover: 'Act', joinwatch: 'Act', followups: 'Draft', updates: 'Draft', capture: 'Draft' },
  search: null,
  more: {}, base: {}, filter: null,
  mgPlan: false,         // version 2 manager: the weekly plan under This month
};
const me = () => (S.role === 'manager' ? person('meera') : person('priya'));
const tick = () => `9:${String(S.clock++).padStart(2, '0')} am`;

/* ---------------- derived ---------------- */
const draftsWaiting = (owner) => D.drafts.filter((d) => !S.drafts[d.id] && (!owner || d.owner === owner));
const sentNow = () => Object.values(S.drafts).filter((x) => x.status === 'sent').length;
const capturesWaiting = () => D.captures.filter((c) => !S.captures[c.id]);
const updatesWaiting = () => D.updates.filter((u) => !S.updates[u.id]);
const slShortlisted = () => Object.values(S.sl.dec).filter((v) => v === 's').length;
const funnel = (id) => {
  const f = [...role(id).funnel];
  if (id === 'java' && S.sl.submitted) f[2] += slShortlisted();
  return f;
};
const stageIdx = { sourced: 0, screened: 1, submitted: 2, interviewing: 3, offered: 4, joined: 5 };
const tokenVal = (tok) => {
  const [r, k] = tok.split('.');
  if (k === 'rediscovered') return D.rediscover.backend.count;
  return funnel(r)[stageIdx[k]];
};
const openings = (pid) => D.roles.filter((r) => r.owner === pid).reduce((a, r) => a + r.openings, 0) + (pid === 'priya' && S.reassigned === true ? -1 : 0) + (pid === 'rahul' && S.reassigned === true ? 1 : 0);
const rolesOf = (pid) => D.roles.filter((r) => r.owner === pid).length + (pid === 'rahul' && S.reassigned === true ? 1 : 0);
const loadState = (pid) => { const o = openings(pid); return o > 8 ? ['amber', 'Stretched'] : o >= 6 ? ['', 'Steady'] : ['green', 'Has room']; };
const vikramOpen = () => !S.vikram || S.vikram === 'noanswer' || (S.vikram === 'asked' && S.role === 'recruiter');
const empty = () => S.mode === 'nothing';
const javaStrong = () => (S.mode === 'working' ? Math.round((S.progress / 430) * 12) : 12);

/* ---------------- items ---------------- */
function mgrItems() {
  if (empty()) return [];
  const it = [];
  if (!S.reassigned) it.push({ id: 'slip', type: 'slip', group: 'Decide', icon: 'bx-time-five', tone: 'red', title: 'Java Developer is 9 days past its deadline', sub: 'Acme Fintech · opening 3 of 3 · Priya is stretched', fee: 4.2, chip: ['red', 'Slipping'] });
  if (vikramOpen()) it.push({ id: 'join', type: 'join', group: 'Decide', icon: 'bx-shield-quarter', tone: 'amber', title: 'Vikram Joshi may not join Orbit', sub: 'DevOps Engineer · joins 23 Dec · 3 signals', fee: 3.6, chip: ['amber', 'At risk'] });
  if (!S.widened) it.push({ id: 'nopipe', type: 'nopipe', group: 'Decide', icon: 'bx-search-alt', tone: 'amber', title: 'Data Analyst has no pipeline', sub: 'Orbit Systems · 0 active candidates after 6 days · Neha', fee: 2.2, chip: ['amber', 'No pipeline'] });
  updatesWaiting().forEach((u) => {
    const c = client(u.client);
    it.push({ id: 'upd-' + u.id, ref: u.id, type: 'update', group: 'Approve', icon: 'bx-envelope', tone: 'orange', ai: true, title: `${c.name} update is ready`, sub: `To ${c.contact} · ${u.lines.length} roles · drafted from live pipelines`, chip: ['orange', 'Draft'] });
  });
  return it;
}

function recItems() {
  if (empty()) return [];
  const it = [];
  // Review
  if (S.mode === 'working') it.push({ id: 'shortlist', type: 'shortlist', group: 'Ready for you', icon: 'bx-filter-alt', tone: 'orange', ai: true, title: 'Java Developer shortlist is filling up', sub: `Screening ${S.progress} of 430 · ${javaStrong()} strong so far`, chip: ['orange', 'Running'] });
  else if (!S.sl.submitted) it.push({ id: 'shortlist', type: 'shortlist', group: 'Ready for you', icon: 'bx-filter-alt', tone: 'orange', ai: true, title: S.sl.confirmed ? `Submit ${slShortlisted()} candidates to Acme` : 'Java Developer shortlist is ready', sub: S.sl.confirmed ? 'Shortlist confirmed by you · submission draft ready' : 'Acme Fintech · 430 applicants · 12 strong, 31 maybe', chip: S.sl.confirmed ? ['green', 'Confirmed'] : ['orange', '12 strong'] });
  if (S.mode === 'cantread' && !S.unreadDone) it.push({ id: 'unread', type: 'unread', group: 'Ready for you', icon: 'bx-error-circle', tone: 'amber', title: 'Screening couldn\'t read 14 CVs', sub: 'Java Developer · scanned images, no text layer', chip: ['amber', 'Needs you'] });
  if (S.mode === 'lowconf' && !S.low.ranked) it.push({ id: 'low', type: 'low', group: 'Ready for you', icon: 'bx-help-circle', tone: 'amber', title: 'Product Analyst JD is too vague to rank', sub: 'Nova Retail · 118 applicants waiting · add must-haves', chip: ['amber', 'Low confidence'] });
  const baLeft = D.rediscover.ba.filter((c) => !S.baAdded[c.name]).length;
  if (baLeft) it.push({ id: 'redis', type: 'rediscover', group: 'Ready for you', icon: 'bx-history', tone: 'orange', ai: true, title: `${baLeft} past candidates fit Business Analyst`, sub: 'Acme Fintech · from your own database · before paid sourcing', chip: ['orange', 'Rediscover'] });
  // Calls
  callList().forEach((c, i) => it.push({ id: 'call-' + c.id, ref: c.id, type: 'call', group: 'Call first', rank: i + 1, name: c.name, title: c.name, sub: c.reasonNow, chip: c.chip }));
  // Drafts
  draftsWaiting('priya').forEach((d) => it.push({ id: 'draft-' + d.id, ref: d.id, type: 'draft', group: 'Approve', icon: d.channel === 'whatsapp' ? 'bxl-whatsapp' : 'bx-envelope', tone: d.channel === 'whatsapp' ? 'green' : '', ai: true, title: `${d.kind} to ${d.to}`, sub: d.reason, chip: ['', d.when] }));
  // Confirm
  capturesWaiting().forEach((c) => it.push({ id: 'cap-' + c.id, ref: c.id, type: 'capture', group: 'Confirm', icon: 'bx-phone-call', tone: '', ai: true, title: `Confirm facts from ${c.name}`, sub: `${c.via} at ${c.at} · ${c.fields.length} fields to confirm`, chip: ['amber', 'To confirm'] }));
  return it;
}

function callList() {
  return D.calls.filter((c) => !S.calls[c.id]).map((c) => {
    let reasonNow = c.reason, chip = c.ready === 'risk' ? ['amber', 'Join risk'] : c.ready === 'mid' ? ['', 'Check facts'] : ['green', 'Ready'];
    if (c.id === 'k1' && S.drafts.d1?.status === 'sent') reasonNow = `Confirmation sent by you at ${S.drafts.d1.at}. Check in between 10:30 and 10:50 am`;
    if (c.id === 'k2') {
      if (S.vikram === 'asked') reasonNow = 'Meera asked you to call today · ' + c.reason;
      if (S.vikram === 'noanswer') reasonNow = 'No answer at ' + S.vikramAt + '. Try again after 1 pm';
      if (S.drafts.d2?.status === 'sent') reasonNow = `Check-in sent by you at ${S.drafts.d2.at}. Call if no reply by 1 pm`;
    }
    if (c.capture && S.captures[c.capture]) {
      const cap = S.captures[c.capture];
      const n = cap.values.notice;
      reasonNow = `Facts confirmed by you · notice ${n}` + (cap.corrected.length ? ` (corrected)` : '');
      if (/60|90/.test(n)) chip = ['amber', 'Long notice']; else chip = ['green', 'Ready'];
    }
    return { ...c, reasonNow, chip };
  }).sort((a, b) => (a.id === 'k5' && S.captures.c1 && /60|90/.test(S.captures.c1.values.notice) ? 1 : 0) - (b.id === 'k5' && S.captures.c1 && /60|90/.test(S.captures.c1.values.notice) ? 1 : 0));
}

const items = () => (S.role === 'manager' ? mgrItems() : recItems());
function findItem(id) {
  const all = [...mgrItems(), ...recItems()];
  let f = all.find((i) => i.id === id);
  if (f) return f;
  // items not in queue but openable
  if (id === 'join') return { id: 'join', type: 'join' };
  if (id?.startsWith('job-')) return { id, type: 'job', ref: id.slice(4) };
  if (id?.startsWith('client-')) return { id, type: 'client', ref: id.slice(7) };
  if (id?.startsWith('person-')) return { id, type: 'person', ref: id.slice(7) };
  if (id?.startsWith('draft-')) return { id, type: 'draft', ref: id.slice(6) };
  if (id?.startsWith('upd-')) return { id, type: 'update', ref: id.slice(4) };
  if (id?.startsWith('cap-')) return { id, type: 'capture', ref: id.slice(4) };
  if (id === 'shortlist') return { id, type: 'shortlist' };
  if (id === 'search') return { id, type: 'search' };
  if (id === 'automations') return { id, type: 'automations' };
  return null;
}

/* ---------------- shell ---------------- */
function renderSide() {
  if (S.layout === 4) return renderSide4();
  const waiting = {
    screening: S.sl.confirmed || S.mode === 'nothing' ? 0 : 1,
    rediscover: S.mode === 'nothing' ? 0 : (D.rediscover.ba.some((c) => !S.baAdded[c.name]) ? 1 : 0) + 1,
    followups: S.mode === 'nothing' ? 0 : (S.role === 'manager' ? draftsWaiting().length : draftsWaiting('priya').length),
    joinwatch: S.mode === 'nothing' ? 0 : vikramOpen() ? 1 : 0,
    updates: S.mode === 'nothing' ? 0 : updatesWaiting().length,
    capture: S.mode === 'nothing' ? 0 : capturesWaiting().length,
  };
  const jobs = D.jobs.filter((j) => S.role === 'manager' || j.id !== 'updates');
  $('#side').innerHTML = `
    <div class="brand"><span class="brand-mark">${ic('bxs-bolt')}</span><span class="brand-name">hirebit</span></div>
    <button class="ws" data-act="toast" data-msg="Workspace switching is outside this prototype">
      <span class="ws-logo">NT</span>
      <span><span class="ws-name">Northlane Talent</span><br><span class="ws-sub">Pune · 4 people</span></span>
      ${ic('bx-chevron-down')}
    </button>
    <nav aria-label="Product">
      <button class="nav-item" aria-current="page">${ic('bx-home-alt-2')}Dashboard</button>
      ${[['bx-columns', 'Boards'], ['bx-data', 'Database'], ['bx-envelope', 'Emails'], ['bx-buildings', 'Clients']].map(([i, n]) => `<button class="nav-item" data-act="toast" data-msg="${n} is outside the dashboard redesign">${ic(i)}${n}</button>`).join('')}
    </nav>
    ${LEAN ? '' : `<div class="nav-label"><span>AI jobs</span><span class="c3">${S.mode === 'day1' ? 'Waiting for data' : 'Running'}</span></div>
    <nav aria-label="AI jobs">
      ${jobs.map((j) => `<button class="nav-item" data-act="open" data-id="job-${j.id}">${ic(j.icon)}${j.name}<span class="count ${waiting[j.id] && S.mode !== 'day1' ? 'on' : ''}">${S.mode === 'day1' ? '' : waiting[j.id] || ''}</span></button>`).join('')}
    </nav>`}
    <div class="side-foot">
      ${LEAN ? `<button class="nav-item" data-act="open" data-id="automations">${ic('bx-slider-alt')}Automations</button>` : ''}
      <button class="nav-item" data-act="toast" data-msg="Settings is outside the dashboard redesign">${ic('bx-cog')}Settings</button>
      <div class="me">${av(me(), 'lg')}<div style="min-width:0;flex:1"><div class="w5">${me().name}</div><div class="t-xs c3">${me().title}</div></div></div>
      <div class="caption">Prototype with fictional data, designed in 2026.</div>
    </div>`;
}

function renderTop() {
  if (S.layout === 4) { $('#top').innerHTML = ''; return; }
  $('#top').innerHTML = `
    ${S.layout !== 3 ? `<div class="crumb">${ic('bx-sidebar')}<span>Northlane</span>${ic('bx-chevron-right')}<b>Dashboard</b></div>`
      : `<div class="tbrand"><span class="brand-mark">${ic('bxs-bolt')}</span><span class="brand-name">hirebit</span>${S.layout === 3 ? `<nav class="tnav" aria-label="Product"><button aria-current="page">Dashboard</button>${['Boards', 'Database', 'Emails', 'Clients'].map((n) => `<button data-act="toast" data-msg="${n} is outside the dashboard redesign">${n}</button>`).join('')}<button data-act="open" data-id="automations">Automations</button></nav>` : `<span class="t-sm c3 tws">Northlane Talent</span>`}</div>`}
    <form class="search" role="search" data-search>
      ${ic('bx-search')}
      <input id="q" name="q" autocomplete="off" placeholder="Ask about candidates, roles or clients" aria-label="Search in plain words">
      <span class="kbd">/</span>
      <div class="search-pop" role="listbox">
        <div class="hint">Try a question. You'll see how it was read and can change it.</div>
        ${['Java devs in Pune who can join in 30 days', 'Who has room for a new role?', 'Offers joining this month'].map((s) => `<button type="button" data-act="ask" data-q="${s}">${ic('bx-search-alt')}${s}</button>`).join('')}
      </div>
    </form>
    <button class="icon-btn" aria-label="Notifications" data-act="toast" data-msg="3 notifications: Kavya replied, 2 calls captured">${ic('bx-bell')}<span class="pip"></span></button>`;
}

function renderDock() {
  $('#dock').innerHTML = `
    <span class="lbl">Preview</span>
    <label class="sr" for="mode">Preview state</label>
    ${S.layout === 4 ? `<div class="seg" role="group" aria-label="View as">${[['manager', 'Manager'], ['recruiter', 'Recruiter']].map(([v, l]) => `<button data-act="role" data-v="${v}" aria-pressed="${S.role === v}">${l}</button>`).join('')}</div><span class="sep"></span>` : ''}
    <select id="mode" data-mode aria-label="Preview state">
      ${[['normal', 'Normal day'], ['day1', 'Day one'], ['working', 'AI working'], ['cantread', 'AI couldn\'t do it'], ['lowconf', 'Low confidence'], ['nothing', 'Nothing waiting'], ['undo', 'Error and undo']].map(([v, l]) => `<option value="${v}" ${S.mode === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select>`;
}

/* ---------------- shared blocks ---------------- */
const greet = () => `Good morning, ${me().first}`;
const since = () => empty()
  ? `Since ${D.now.lastLook}: Hirebit checked everything overnight and found nothing that needs you. Pipelines are moving on their own.`
  : S.role === 'manager'
  ? `Since ${D.now.lastLook}, 430 Java applicants were ranked, Vikram Joshi went quiet, Acme's Java deadline passed and 3 client updates were drafted for you.`
  : `Since ${D.now.lastLook}, 430 Java applicants were ranked, Kavya replied on WhatsApp, 2 calls were captured and 5 messages were drafted for you.`;

const SRC = { shortlist: 'Screening', unread: 'Screening', low: 'Screening', rediscover: 'Rediscover', draft: 'Follow-ups', update: 'Client updates', capture: 'Call capture', join: 'Join watch' };
const byTag = (i) => SRC[i.type] ? `<span class="by">${ic('bxs-magic-wand')}${SRC[i.type]}</span>` : '';
function rowHTML(i, opts = {}) {
  const lead = i.type === 'call'
    ? `<span class="row-lead" style="background:transparent;width:auto"><span class="t-sm c3 num" style="width:16px;text-align:right">${i.rank}</span></span>`
    : `<span class="row-lead ${i.tone || ''}">${ic(i.icon)}</span>`;
  const sel = opts.selectable && S.sel === i.id;
  return `<button class="row" data-act="open" data-id="${i.id}" ${opts.selectable ? `role="option" aria-selected="${sel}"` : ''}>
    ${i.type === 'call' ? `<span style="display:flex;align-items:center;gap:12px">${lead}${cav(i.name)}</span>` : lead}
    <span style="min-width:0"><span class="row-title"><span class="trunc">${esc(i.title)}</span>${LEAN ? byTag(i) : i.ai ? AI : ''}</span><span class="row-sub">${meta(i.sub)}</span></span>
    <span class="row-meta">${i.fee ? `<span class="fee">${lakh(i.fee)}</span>` : ''}${i.chip && !(LEAN && i.chip[1] === SRC[i.type]) ? `<span class="chip ${i.chip[0]}">${i.chip[0] ? '<span class="dot"></span>' : ''}${esc(i.chip[1])}</span>` : ''}${opts.chev ? ic('bx-chevron-right', 'chev') : ''}</span>
  </button>`;
}
function grouped(list, opts = {}) {
  const groups = [];
  list.forEach((i) => { let g = groups.find((x) => x.name === i.group); if (!g) groups.push(g = { name: i.group, items: [] }); g.items.push(i); });
  const asides = { Decide: 'Only you can make these calls', Approve: 'Nothing leaves without you', 'Call first': 'Ranked by readiness and time', 'Ready for you': 'Prepared overnight', Confirm: 'Captured from calls, not yet confirmed' };
  return groups.map((g) => `<div class="group-head"><span>${g.name}</span><span class="n">${g.items.length}</span><span class="aside">${asides[g.name] || ''}</span></div>${g.items.map((i) => rowHTML(i, opts)).join('')}`).join('');
}

function recruitersNote() {
  const d = draftsWaiting().filter((x) => x.owner !== 'meera').length, c = capturesWaiting().length;
  return `<div class="t-sm c3" style="padding:14px 20px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center">${ic('bx-group')}With your recruiters, not on your list: ${d} drafts, ${c} calls to confirm${S.sl.confirmed ? '' : ', 1 shortlist to review'}. <button class="link" data-act="open" data-id="job-followups" style="margin-left:auto">See AI work</button></div>`;
}

function monthBlock(compact, insight = false) {
  if (S.role === 'recruiter') {
    const m = D.recruiterMonth;
    const sub = m.submissions + (S.sl.submitted ? slShortlisted() : 0);
    return `<div class="${compact ? '' : 'card'}">
      ${compact ? '' : `<div class="card-head"><span class="t-head">Your month</span><span class="spacer"></span><span class="t-xs c3">December</span></div>`}
      <div class="${compact ? '' : 'card-body'}" style="display:flex;flex-direction:column;gap:16px">
        ${insight ? monthInsight(m.submissionsTarget - sub) : ''}
        ${[['Submissions', sub, m.submissionsTarget], ['Placements joined', m.placements, m.placementsTarget]].map(([l, v, t]) => `<div>
          <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="t-sm c2">${l}</span><span class="num"><b class="w6">${v}</b><span class="c3"> of ${t}</span></span></div>
          <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, (v / t) * 100)}%"></i></div></div>`).join('')}
        <div class="t-xs c3">${insight ? 'Calculated from your pipeline.' : `${D.recruiterMonth.submissionsTarget - sub} submissions to go in 17 days. Calculated from your pipeline.`}</div>
      </div></div>`;
  }
  const m = D.month, watch = D.join.length;
  const slots = Array.from({ length: m.target }, (_, i) => i < m.joined ? 'joined' : i < m.joined + watch ? ('watch' + (i === m.joined && vikramOpen() ? ' risk' : '')) : '');
  return `<div class="${compact ? '' : 'card'}">
    ${compact ? '' : `<div class="card-head"><span class="t-head">Placements this month</span><span class="spacer"></span><span class="src">${ic('bx-calculator')}Calculated</span></div>`}
    <div class="${compact ? '' : 'card-body'}">
      <div class="big-num" style="${compact ? 'font-size:32px;line-height:36px' : ''}">${m.joined}<span class="of"> of ${m.target} joined</span></div>
      <div class="slots" style="grid-template-columns:repeat(${m.target},1fr);margin:16px 0 12px">${slots.map((s, i) => `<span class="slot ${s}" title="${s.startsWith('joined') ? m.joinedNames[i] : s.startsWith('watch') ? 'In Join watch' : 'Open'}"></span>`).join('')}</div>
      <div class="legend"><span><i style="background:var(--ink)"></i>Joined ${m.joined}</span><span><i style="background:var(--accent-100);box-shadow:inset 0 0 0 1px rgba(242,107,29,.4)"></i>In Join watch ${watch}</span><span><i style="background:var(--muted);box-shadow:inset 0 0 0 1px var(--line)"></i>Open ${m.target - m.joined - watch}</span></div>
      <p class="t-sm c2" style="margin:16px 0 0">If all ${watch} offers join, you reach ${m.joined + watch}. One more offer is needed by 31 Dec.${vikramOpen() ? ' <button class="link" data-act="open" data-id="join">Vikram Joshi shows 3 signals</button>' : ''}</p>
    </div></div>`;
}

// Version 2, manager: Team load as capacity bars, with the one reassignment suggestion under them.
// Dark is within capacity, orange is over it, green is room left before capacity.
const CAP = 8, TL_SCALE = 12, TEAM = ['priya', 'neha', 'rahul'];
let sugOpen = false; // the suggestion's popover; opened and closed in place so its transition runs
const tlPct = (n) => `${(n / TL_SCALE) * 100}%`;
const toneChip = (tone, t) => `<span class="chip ${tone}"><span class="dot"></span>${t}</span>`;
function teamChart() {
  const pri = openings('priya'), rah = openings('rahul'), after = pri - 1, pending = !S.reassigned;
  const arrow = `${ic('bx-right-arrow-alt')}<span class="sr">to</span>`;
  // Where a number leaves someone against capacity, said plainly
  const vsCap = (n, moved) => n > CAP ? `${moved ? 'still ' : ''}${n - CAP} above capacity` : n === CAP ? 'at capacity' : `${CAP - n} ${CAP - n === 1 ? 'opening' : 'openings'} available`;
  const res = (pFrom, pTo, rFrom, rTo) => `<ul class="sd-res">
      <li><span>Priya</span><span class="num">${pFrom === pTo ? pTo : `${pFrom} ${arrow} ${pTo}`} <em class="${pTo > CAP ? 'warn' : ''}">(${vsCap(pTo, true)})</em></span></li>
      <li><span>Rahul</span><span class="num">${rFrom === rTo ? rTo : `${rFrom} ${arrow} ${rTo}`} <em>(${vsCap(rTo)})</em></span></li>
    </ul>`;
  const nums = S.reassigned ? `Priya ${pri} · Rahul ${rah}` : `Priya ${pri} ${arrow} ${after} · Rahul ${rah} ${arrow} ${rah + 1}`;
  const lead = S.reassigned === true ? 'Java opening 3 moved to Rahul' : S.reassigned === 'kept' ? 'Priya keeps Java opening 3' : 'Move Java opening 3 to Rahul';
  const moreLabel = S.reassigned === true ? 'What changed' : S.reassigned === 'kept' ? 'What happens next' : 'Why this recommendation';
  // The full reasoning, shown only on request, over the chart so the card never changes height
  const details = pending ? `<div class="sd">
      <div class="sd-h">${ic('bxs-magic-wand')}<span class="w6">Move Java opening 3 from Priya to Rahul</span></div>
      <div class="sd-sec"><span class="sd-l">Why this opening</span><p>It is 9 days past Acme's 5 Dec deadline with no profiles submitted. Rahul placed 2 Java developers at Acme in 2025.</p></div>
      <div class="sd-sec"><span class="sd-l">Why only one</span><p>Rahul has room for ${CAP - rah}, but this is Priya's only late opening. Openings 1 and 2 stay with her, where her interviews are.</p></div>
      ${res(pri, after, rah, rah + 1)}
      <div class="sd-foot"><span class="c3">Nothing changes until you approve it.</span></div>
    </div>`
    : `<div class="sd"><div class="sd-h">${ic(S.reassigned === true ? 'bx-check' : 'bx-time-five')}<span class="w6">${lead}</span></div>
      ${res(pri, pri, rah, rah)}
      ${S.reassigned === 'kept' ? '<p class="sd-note c3">If nothing is submitted by Wednesday, it comes back to you.</p>' : ''}</div>`;
  const preview = pending ? { priya: after, rahul: rah + 1 } : {};
  const TONE = { amber: 'over', '': '', green: 'room' };
  return `<section class="v2-card ch ${sugOpen ? 'sd-open' : ''}">
    <h3>Team load<span class="aside">Active openings per recruiter</span></h3>
    <div class="ch-bars" style="--cap:${tlPct(CAP)}">
      <span class="ch-caplbl" aria-hidden="true">Recommended capacity: ${CAP}</span>
      ${TEAM.map((pid) => { const p = person(pid), o = openings(pid), [tone, label] = loadState(pid); return `<button class="ch-row" data-act="open" data-id="person-${pid}" aria-label="${p.first}: ${o} active openings, recommended capacity ${CAP}, ${label}. Open details">
        <span class="ch-who">${av(p)}<span class="ch-name"><span class="w5">${p.first}</span><span class="ch-st ${TONE[tone]}">${label}</span></span></span>
        <span class="ch-track"><i style="width:${tlPct(Math.min(o, CAP))}"></i>${o > CAP ? `<i class="over" style="left:${tlPct(CAP)};width:${tlPct(o - CAP)}"></i>` : ''}${o < CAP ? `<i class="room" style="left:${tlPct(o)};width:${tlPct(CAP - o)}"></i>` : ''}${preview[pid] != null ? `<b class="ch-ghost" style="left:${tlPct(preview[pid])}"></b>` : ''}</span>
        <span class="ch-val num"><b class="w6">${o}</b></span>
        <span class="ch-go" aria-hidden="true">${ic('bx-chevron-right')}</span></button>`; }).join('')}
      <span class="ch-legend" aria-hidden="true"><span><i class="in"></i>Within capacity</span><span><i class="over"></i>Over capacity</span><span><i class="room"></i>Room before capacity</span></span>
    </div>
    <div class="sd-wrap">
      <div class="sd-bar ${pending ? '' : 'quiet'}">${ic(pending ? 'bxs-magic-wand' : S.reassigned === true ? 'bx-check' : 'bx-time-five')}<span class="sd-txt"><span class="sd-line"><b class="w6">${lead}</b><span class="c2 sd-n1"> · ${nums}</span></span><span class="sd-row2"><span class="c2 sd-n2">${nums}</span><button class="sd-more" data-act="sug" aria-expanded="${sugOpen}">${moreLabel}${ic('bx-chevron-up')}</button></span></span>${pending ? `<button class="btn" data-act="pick" data-id="slip">Review</button>` : ''}</div>
      <div class="sd-pop up" role="dialog" aria-label="${moreLabel}">${details}</div>
    </div>
  </section>`;
}
function setSug(v) {
  sugOpen = v;
  const card = document.querySelector('.v2-more .ch');
  if (!card) return;
  card.classList.toggle('sd-open', v);
  card.querySelectorAll('[data-act="sug"]').forEach((b) => b.setAttribute('aria-expanded', v));
}
// Version 2, manager: a recruiter's openings grouped by what they need, with deadlines and the load split
function personPanel(pid) {
  const p = person(pid), [tone, label] = loadState(pid), o = openings(pid), moved = S.reassigned === true;
  const rows = [];
  D.roles.filter((r) => r.owner === pid).forEach((r) => {
    const c = client(r.client).name, j = D.join.find((x) => x.role === r.id);
    if (r.id === 'java') {
      rows.push({ g: 'track', t: 'Java Developer, openings 1 and 2', c, n: 2, when: '3 in interviews' });
      if (!moved) rows.push({ g: 'att', t: 'Java Developer, opening 3', c, n: 1, when: 'Due 5 Dec', chip: ['red', '9 days late'], act: 'slip' });
      return;
    }
    if (r.deadline === 'Filled') { const risk = r.status === 'risk' && vikramOpen(); rows.push({ g: 'join', t: r.title, c, n: r.openings, when: j ? `${j.name.split(' ')[0]} joins ${j.joins}` : 'Offer accepted', chip: risk ? ['amber', 'Join risk'] : null, act: risk ? 'join' : null }); return; }
    if (r.status === 'nopipe' && !S.widened) { rows.push({ g: 'att', t: r.title, c, n: r.openings, when: `Due ${r.deadline}`, chip: ['amber', 'No pipeline'], act: 'nopipe' }); return; }
    rows.push({ g: 'track', t: r.title, c, n: r.openings, when: `Due ${r.deadline}`, chip: r.status === 'new' ? ['', 'New'] : null });
  });
  if (pid === 'rahul' && moved) rows.unshift({ g: 'track', t: 'Java Developer, opening 3', c: 'Acme Fintech', n: 1, when: 'Due 18 Dec', chip: ['orange', 'Moved from Priya today'] });
  const G = [['att', 'Needs attention'], ['track', 'In progress'], ['join', 'Offer accepted, waiting to join']];
  const count = (g) => rows.filter((r) => r.g === g).reduce((a, r) => a + r.n, 0);
  const scale = Math.max(TL_SCALE, o), w = (n) => `${(n / scale) * 100}%`, over = o - CAP;
  const ivN = D.interviews.filter((i) => i.owner === pid).length, joinN = D.join.filter((j) => j.owner === pid).length;
  return `<div class="pp">
    <div class="pp-head">${av(p, 'lg')}<span class="pp-who"><span class="pp-name">${p.name}</span><span class="c3 t-sm">${p.title} · ${rolesOf(pid)} roles</span></span>${toneChip(tone, label)}</div>
    <section class="pp-load">
      <div class="pp-n"><span class="num"><b>${o}</b></span><span>active openings</span><span class="c3">· recommended capacity ${CAP}</span></div>
      <div class="pp-bar" style="--cap:${w(CAP)}">${G.map(([g]) => count(g) ? `<i class="${g}" style="width:${w(count(g))}"></i>` : '').join('')}</div>
      <div class="pp-leg">${G.map(([g, l]) => count(g) ? `<span><i class="${g}"></i>${g === 'join' ? 'Waiting to join' : l} <b class="num">${count(g)}</b></span>` : '').join('')}</div>
      <p class="pp-cap ${over > 0 ? 'over' : 'ok'}">${over > 0 ? `${over} above recommended capacity` : over === 0 ? 'At recommended capacity' : `${-over} ${-over === 1 ? 'opening' : 'openings'} available before capacity`}</p>
    </section>
    <div class="pp-facts"><span>${ic('bx-calendar')}${ivN ? `${ivN} interview${ivN > 1 ? 's' : ''} today` : 'No interviews today'}</span><span>${ic('bx-user-check')}${joinN ? `${joinN} offer${joinN > 1 ? 's' : ''} waiting to join` : 'No offers waiting to join'}</span></div>
    ${G.map(([g, l]) => { const rs = rows.filter((r) => r.g === g); return rs.length ? `<section class="pp-grp"><h4>${l}<span class="num">${count(g)}</span></h4>
      ${rs.map((r) => `<${r.act ? `button data-act="pick" data-id="${r.act}"` : 'div'} class="pp-row ${r.act ? 'act' : ''}">
        <span class="pp-t"><span class="w5">${r.t}</span><span class="c3">${r.c} · ${r.n} opening${r.n > 1 ? 's' : ''}</span></span>
        <span class="pp-when"><span class="num">${r.when}</span>${r.chip ? toneChip(r.chip[0], r.chip[1]) : ''}</span>${r.act ? ic('bx-chevron-right') : ''}</${r.act ? 'button' : 'div'}>`).join('')}</section>` : ''; }).join('')}
    <p class="pp-foot">${ic('bx-info-circle')}Load counts open openings. Hirebit doesn't track calls, time or activity per person.</p>
  </div>`;
}

// Version 2, manager: placements against the target on a half dial, then the gap split into the weeks left
function monthGauge() {
  const m = D.month, done = m.joined, target = m.target, left = Math.max(0, target - done), p = Math.min(1, done / target);
  const today = +D.now.label.match(/(\d+) Dec/)[1], daysLeft = 31 - today; // Mon, 14 Dec -> 17 days
  // Each week is asked for its share of the gap by days, largest remainder first so the weeks add up
  const weeks = [];
  for (let d = today; d <= 31; d += 7) weeks.push({ from: d, to: Math.min(d + 6, 31) });
  const share = weeks.map((w) => left * (w.to - w.from + 1) / (daysLeft + 1));
  weeks.forEach((w, i) => { w.n = Math.floor(share[i]); });
  let rest = left - weeks.reduce((t, w) => t + w.n, 0);
  weeks.map((w, i) => [share[i] - w.n, i]).sort((x, y) => y[0] - x[0]).forEach(([, i]) => { if (rest > 0) { weeks[i].n++; rest--; } });
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // Where the month should be by now if joins were spread evenly, to say whether the team is on pace
  const expected = target * (today - 1) / 31;
  const pace = left === 0 ? ['done', 'Target reached for December', 'Every join from here is above target.']
    : done >= expected ? ['ok', 'On track for the month', `${plural(left, 'more join', 'more joins')} in ${daysLeft} days keeps you on target.`]
    : ['behind', expected - done < 1 ? 'Slightly behind pace' : 'Behind pace', `${plural(left, 'more join', 'more joins')} in ${daysLeft} days. About ${plural(Math.max(1, Math.round(left / (daysLeft / 7))), 'join', 'joins')} a week gets you to ${target}.`];
  // A half dial of ticks; the filled ones are the share joined
  const N = 41, on = Math.round(p * N), cx = 120, cy = 116;
  const ticks = Array.from({ length: N }, (_, k) => {
    const a = Math.PI - (k / (N - 1)) * Math.PI, c = Math.cos(a), sn = Math.sin(a);
    return `<line class="${k < on ? 'on' : ''}" style="--k:${on ? k / Math.max(1, on - 1) : 0}" x1="${(cx + 84 * c).toFixed(1)}" y1="${(cy - 84 * sn).toFixed(1)}" x2="${(cx + 106 * c).toFixed(1)}" y2="${(cy - 106 * sn).toFixed(1)}"/>`;
  }).join('');
  const pct = `${Math.round(p * 1000) / 10}%`;
  return `<div class="gg">
      <div class="gg-dial" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${done}" aria-label="${done} of ${target} placements joined">
        <svg viewBox="0 0 240 124" aria-hidden="true">${ticks}</svg>
        <div class="gg-mid"><span class="gg-n num">${done}<span>/ ${target}</span></span><span class="chip sm out">${pct} joined</span></div>
        <span class="gg-end num">0</span><span class="gg-end r num">${target}</span>
      </div>
      <button class="gg-ins ${pace[0]}" data-act="mgplan" aria-expanded="${!!S.mgPlan}" ${left ? '' : 'disabled'}>
        <span class="gg-orb" aria-hidden="true"></span>
        <span class="gg-t"><b>${pace[1]}</b><span>${pace[2]}</span></span>
        ${left ? `<span class="gg-more">${S.mgPlan ? 'Hide plan' : 'Weekly plan'}${ic(S.mgPlan ? 'bx-chevron-up' : 'bx-chevron-down')}</span>` : ''}
      </button>
      ${left && S.mgPlan ? `<ol class="mg-weeks" aria-label="Joins required each week">${weeks.map((w, i) => `<li class="${i === 0 ? 'now' : ''}">
        <span class="mg-wl">${i === 0 ? 'This week' : `${w.from} to ${w.to} Dec`}</span>
        <span class="mg-wn"><span class="mg-dots" aria-hidden="true">${'<i></i>'.repeat(w.n)}</span>${plural(w.n, 'join', 'joins')}</span>
      </li>`).join('')}</ol>` : ''}
    </div>`;
}

function monthInsight(left) {
  if (left <= 0) return `<div class="m-insight">${ic('bx-check-circle')}<div><b class="w6">Monthly submission target reached.</b></div></div>`;
  const r = (left / 17) * 7, lo = Math.floor(r), hi = Math.ceil(r);
  return `<div class="m-insight">${ic('bx-target-lock')}<div><b class="w6">${left} more ${left === 1 ? 'submission' : 'submissions'} needed to reach your monthly target.</b><span class="t-sm c3">That is about ${lo === hi ? lo : `${lo} to ${hi}`} a week for the 17 days left.</span></div></div>`;
}
function teamBlock(compact) {
  const ppl = ['priya', 'neha', 'rahul'];
  return `<div class="${compact ? '' : 'card'}">
    ${compact ? '' : `<div class="card-head"><span class="t-head">Team load</span><span class="spacer"></span><span class="t-xs c3">Openings per person</span></div>`}
    <div class="${compact ? '' : 'card-body'}" style="display:flex;flex-direction:column;gap:${compact ? 12 : 16}px">
      ${ppl.map((pid) => {
        const p = person(pid), o = openings(pid), [tone, label] = loadState(pid);
        const block = { priya: S.reassigned === true ? 'Java opening 3 moved to Rahul' : '2 roles waiting on client feedback', neha: 'Sales Manager needs must-haves from Nova', rahul: S.reassigned === true ? 'Picked up Java opening 3 today' : 'Nothing blocking' }[pid];
        return `<button class="row" style="padding:0;border:0;min-height:0;grid-template-columns:auto 1fr;background:none" data-act="open" data-id="person-${pid}">
          ${av(p, compact ? '' : 'lg')}
          <span style="min-width:0;display:flex;flex-direction:column;gap:6px">
            <span style="display:flex;align-items:center;gap:8px"><span class="w5">${p.first}</span><span class="t-xs c3 num">${compact ? `${o} openings` : `${rolesOf(pid)} roles · ${o} openings`}</span><span class="chip ${tone}" style="margin-left:auto"><span class="dot"></span>${label}</span></span>
            <span class="load" aria-label="${o} of 8 openings">${Array.from({ length: 10 }, (_, i) => `<i class="${i < o ? 'on' + (o > 8 ? ' hot' : '') : ''} ${i === 7 ? 'cap' : ''}"></i>`).join('')}</span>
            ${compact ? '' : `<span class="t-xs c3">${block}</span>`}
          </span></button>`;
      }).join('')}
      ${compact ? '' : `<div class="t-xs c3" style="display:flex;gap:6px;align-items:center">${ic('bx-info-circle')}You also own 2 roles. Load counts open openings, never activity.</div>`}
    </div></div>`;
}

function jobState(id) {
  const nothing = S.mode === 'nothing';
  const s = {
    screening: { wait: nothing || S.sl.confirmed ? 'Nothing waiting' : S.role === 'manager' ? 'Java Developer: 12 strong for Priya' : 'Java Developer: 12 strong for you', cant: S.mode === 'cantread' && !S.unreadDone ? '14 CVs unreadable (scanned)' : S.mode === 'lowconf' && !S.low.ranked ? 'Product Analyst JD too vague' : null, run: S.mode === 'working' ? `Ranking ${S.progress} of 430` : null },
    rediscover: { wait: nothing ? 'Nothing waiting' : S.role === 'manager' ? 'Backend Developer: 9 for Rahul' : `Business Analyst: ${D.rediscover.ba.filter((c) => !S.baAdded[c.name]).length} for you`, cant: !S.widened && S.role === 'manager' ? 'Data Analyst: no past matches' : null },
    followups: { wait: nothing ? 'Nothing waiting' : `${S.role === 'manager' ? draftsWaiting().length : draftsWaiting('priya').length} drafts waiting` },
    joinwatch: { wait: nothing || !vikramOpen() ? 'No signals need action' : '1 offer with 3 signals' },
    updates: { wait: nothing ? 'Nothing waiting' : `${updatesWaiting().length} to approve` },
    capture: { wait: nothing ? 'Nothing waiting' : `${capturesWaiting().length} calls to confirm` },
  };
  return s[id];
}

function aiWorkGrid() {
  const jobs = D.jobs.filter((j) => S.role === 'manager' || j.id !== 'updates');
  return `<div class="l2-jobs">${jobs.map((j) => {
    const st = jobState(j.id);
    return `<button class="job-card" data-act="open" data-id="job-${j.id}">
      <span class="jt">${ic(j.icon)}${j.name}<span class="t-xs c3" style="margin-left:auto;font-weight:400">${S.autonomy[j.id]}</span></span>
      <span class="jd">${j.did}</span>
      <span class="jm">${st.run ? `<span class="chip orange"><span class="pulse-dot" style="width:6px;height:6px"></span>${st.run}</span>` : ''}<span class="chip ${/Nothing|No signals/.test(st.wait) ? '' : 'orange'}">${/Nothing|No signals/.test(st.wait) ? '' : '<span class="dot"></span>'}${st.wait}</span>${st.cant ? `<span class="chip amber"><span class="dot"></span>${st.cant}</span>` : ''}</span>
    </button>`;
  }).join('')}</div>`;
}

function jobLines() {
  const jobs = D.jobs.filter((j) => S.role === 'manager' || j.id !== 'updates');
  return jobs.map((j) => {
    const st = jobState(j.id), quiet = /Nothing|No signals/.test(st.wait);
    return `<button class="job-line" data-act="open" data-id="job-${j.id}">${ic(j.icon)}<span>${j.name}</span><span class="n ${quiet ? '' : 'on'}">${st.run ? '<span class="pulse-dot" style="width:6px;height:6px"></span>Running' : st.cant ? '<span class="dot-i amber"></span>Needs you' : quiet ? 'Clear' : st.wait.replace(/^.*?: /, '').replace(/ for (you|Priya|Rahul)$/, '')}</span></button>`;
  }).join('');
}

function valueBlock(compact) {
  const w = D.week;
  const cells = [[w.screened.toLocaleString('en-IN'), 'applicants screened'], [w.rediscovered, 'past candidates rediscovered'], [w.drafts, `drafts prepared, ${26 + sentNow()} sent by your team`], [`${w.offersJoined} of ${w.offersMade}`, 'offers joined this quarter']];
  return `<div class="${compact ? '' : 'card'}">
    ${compact ? '' : `<div class="card-head"><span class="t-head">This week, Hirebit did</span><span class="spacer"></span><span class="src">${ic('bx-calculator')}Calculated</span></div>`}
    <div class="${compact ? '' : 'card-body'}" style="display:grid;grid-template-columns:${compact ? '1fr 1fr' : 'repeat(4,1fr)'};gap:${compact ? '12px 16px' : '16px'}">
      ${cells.map(([v, l]) => `<div><div class="num w6" style="font-size:${compact ? 16 : 20}px;line-height:${compact ? 22 : 28}px;letter-spacing:-0.015em">${v}</div><div class="t-xs c3">${l}</div></div>`).join('')}
    </div></div>`;
}

function clientStatus(id) {
  if (id === 'acme') return S.reassigned === true ? ['amber', 'Recovering', 'Opening 3 moved to Rahul; 3 profiles promised by 18 Dec'] : ['red', 'Slipping', 'Java Developer opening 3 is 9 days past the 5 Dec deadline'];
  if (id === 'orbit') return vikramOpen() ? ['amber', 'At risk', 'DevOps offer shows 3 signals' + (S.widened ? '' : '; Data Analyst has no pipeline')] : !S.widened ? ['amber', 'At risk', 'Data Analyst has no pipeline'] : ['green', 'On track', 'Offer back on track; 3 rediscovered for Data Analyst'];
  if (id === 'nova') return ['green', 'On track', S.updates.u3 ? 'Update sent today' : 'Weekly update ready to send'];
  if (id === 'zeta') return ['green', 'On track', 'Backend Developer opened Friday; 9 past candidates found'];
  return ['green', 'On track', 'QA offer joins 4 Jan; 3 roles moving'];
}
function feeAtStake(id) {
  if (id === 'acme') return S.reassigned === true ? 0 : 4.2;
  if (id === 'orbit') return (vikramOpen() ? 3.6 : 0) + (S.widened ? 0 : 2.2);
  return 0;
}
function clientsBlock(compact) {
  const ids = ['acme', 'orbit', 'nova', 'zeta', 'kestrel'];
  return `<div class="card">
    <div class="card-head"><span class="t-head">Client commitments</span><span class="count">5</span><span class="spacer"></span><span class="t-xs c3">Sorted by risk</span></div>
    <div class="list">${ids.map((id) => {
      const c = client(id), rs = D.roles.filter((r) => r.client === id), [tone, label, why] = clientStatus(id);
      const f = rs.reduce((a, r) => funnel(r.id).map((v, i) => a[i] + v), [0, 0, 0, 0, 0, 0]).slice(1);
      const mx = Math.max(...f, 1), fee = feeAtStake(id);
      const next = rs.map((r) => r.deadline).filter((d) => d !== 'Filled')[0];
      return `<button class="row" data-act="open" data-id="client-${id}" style="grid-template-columns:minmax(0,1.4fr) ${compact ? '' : '96px '}minmax(0,90px) auto">
        <span style="min-width:0"><span class="row-title">${c.name}<span class="t-xs c3" style="font-weight:400">${rs.length} roles</span></span><span class="row-sub">${why}</span></span>
        ${compact ? '' : `<span class="funnel" title="Screened, submitted, interviewing, offered, joined">${f.map((v, i) => `<i class="${v ? 'lit' : ''}" style="height:${Math.max(3, (Math.log(v + 1) / Math.log(mx + 1)) * 24)}px" title="${v}"></i>`).join('')}</span>`}
        <span class="t-sm num" style="text-align:right">${fee ? `<b class="w5" style="color:var(--ink)">${lakh(fee)}</b><br><span class="t-xs c3">at stake</span>` : `<span class="c3">None at stake</span>`}</span>
        <span class="chip ${tone}" style="justify-self:end"><span class="dot"></span>${label}</span>
      </button>`;
    }).join('')}</div></div>`;
}

function todayBlock(compact) {
  const mine = D.interviews.filter((i) => i.owner === 'priya');
  const days = [['Mon', 14], ['Tue', 15], ['Wed', 16], ['Thu', 17], ['Fri', 18], ['Sat', 19]];
  return `<div class="${compact ? '' : 'card'}">
    ${compact ? '' : `<div class="card-head"><span class="t-head">Today</span><span class="count">${mine.length} interviews</span><span class="spacer"></span><span class="t-xs c3">${D.now.label}</span></div>`}
    <div class="${compact ? '' : 'card-body'}">
      ${compact ? '' : `<div class="datestrip">${days.map(([d, n], i) => `<div class="${i === 0 ? 'on' : ''}"><b>${n}</b>${d}</div>`).join('')}</div>`}
      <div class="sched">
        ${mine.map((i) => `<div class="sched-item">
          <span class="tm">${i.time}</span>
          <span style="min-width:0"><span class="w5">${i.name}</span><span class="t-sm c3" style="display:block">${role(i.role).title}, ${i.round}</span>
            ${i.check ? `<span class="sched-check">${ic('bx-phone-call')}Pre-interview call ${i.check}${S.drafts.d1?.status === 'sent' ? ' · confirmation sent' : ''}</span>` : ''}</span>
          <span class="t-xs c3">${client(role(i.role).client).name.split(' ')[0]}</span>
        </div>`).join('')}
      </div></div></div>`;
}

/* Version 2, recruiter: today's interviews with a status that follows the clock.
   The clock is the prototype's own (Mon 14 Dec, 9:30 am). Add ?at=13:10 to the URL to see a later moment. */
const toMin = (t, ap) => {
  const m = String(t).trim().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i); if (!m) return 0;
  let h = +m[1]; const suf = (m[3] || ap || '').toLowerCase();
  if (suf) h = (h % 12) + (suf === 'pm' ? 12 : 0);
  return h * 60 + (+m[2] || 0);
};
const nowMin = () => { const at = new URLSearchParams(location.search).get('at'); return at ? toMin(at) : toMin(D.now.time); };
const INTERVIEW_MIN = 60; // a round is booked for an hour
function todayLive() {
  const mine = D.interviews.filter((i) => i.owner === 'priya'), now = nowMin();
  const first = (n) => n.split(' ')[0];
  const cl = (i) => client(role(i.role).client).name.split(' ')[0];
  // Everything on Priya's day in order: the pre-interview call, then each interview
  const ev = [];
  mine.forEach((i) => {
    if (i.check) {
      const [a, b] = i.check.split(' to '), ap = (b.match(/am|pm/i) || [''])[0];
      ev.push({ id: i.id + '-call', kind: 'call', i, start: toMin(a, ap), end: toMin(b), when: a + (/(am|pm)$/i.test(a) ? '' : ' ' + ap) });
    }
    ev.push({ id: i.id, kind: 'int', i, start: toMin(i.time), end: toMin(i.time) + INTERVIEW_MIN, when: i.time });
  });
  // The pre-interview call is the candidate's existing call item; it is done once Priya marks it called there
  const callOf = (i) => D.calls.find((c) => c.name === i.name);
  const isDone = (e) => now >= e.end || (e.kind === 'call' && !!S.calls[callOf(e.i)?.id]);
  const next = ev.find((e) => !isDone(e));
  const fmt = (t) => { const h = Math.floor(t / 60), mm = t % 60; return `${((h + 11) % 12) + 1}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
  // One row per event on a vertical line. The current or next event is the highlighted row, with its action
  const PILL = { done: 'Completed', live: 'In progress', nx: 'Up next', '': 'Upcoming' };
  const rows = ev.map((e) => {
    const i = e.i, focus = next && e.id === next.id;
    const st = isDone(e) ? 'done' : now >= e.start ? 'live' : focus ? 'nx' : '';
    const call = e.kind === 'call', c = call ? callOf(i) : null;
    // No calling integration: Call opens her existing call item, where the call is marked done
    const act = focus && call && c ? `<button class="btn sm primary" data-act="pick" data-id="call-${c.id}">${ic('bx-phone')}Call ${first(i.name)}</button>` : '';
    return `<li class="tv-row ${st}${focus ? ' focus' : ''}">
      <span class="tv-tm num">${e.when}</span>
      <span class="tv-dot" aria-hidden="true"></span>
      <div class="tv-card">
        <span class="tv-ic ${call ? 'call' : ''}" aria-hidden="true">${ic(call ? 'bx-phone-call' : 'bx-video')}</span>
        <span class="tv-m"><b>${call ? `Call ${i.name}` : i.name}</b><span>${call ? `Pre-interview check · until ${fmt(e.end)}` : meta(`${i.round} · ${client(role(i.role).client).name}`)}</span></span>
        ${act || `<span class="chip ${{ done: '', live: 'green', nx: 'orange', '': 'out' }[st]}">${st === 'live' || st === 'nx' ? '<span class="dot"></span>' : st === 'done' ? ic('bx-check') : ''}${PILL[st]}</span>`}
      </div>
    </li>`;
  }).join('');
  // A plain fact for the footer: the longest free stretch between events today
  const gaps = ev.slice(1).map((e, k) => [Math.max(ev[k].end, now), e.start]).filter(([a, b]) => b - a >= 60).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]));
  const finals = mine.filter((i) => /final/i.test(i.round)).length;
  const foot = !next ? `${ic('bx-check-circle')}<span><b>All interviews completed today</b></span>`
    : `${ic('bx-time-five')}<span><b>${gaps.length ? `Free from ${fmt(gaps[0][0])} to ${fmt(gaps[0][1])}` : 'No long breaks left today'}</b>${finals ? `${finals} final ${finals === 1 ? 'round' : 'rounds'} today` : ''}</span>`;
  return `<ol class="tv">${rows}</ol><div class="tv-foot">${foot}</div>`;
}
/* Version 2, recruiter: the month as one number to chase, then the two targets */
function monthTargets() {
  const m = D.recruiterMonth, sub = m.submissions + (S.sl.submitted ? slShortlisted() : 0);
  const daysLeft = 31 - +D.now.label.match(/(\d+) Dec/)[1]; // Mon, 14 Dec -> 17
  const left = Math.max(0, m.submissionsTarget - sub);
  const rate = (left / daysLeft) * 7, lo = Math.max(1, Math.floor(rate)), hi = Math.max(1, Math.ceil(rate));
  const pct = (v, t) => Math.min(100, t ? (v / t) * 100 : 0);
  const pctLabel = (v, t) => `${Math.round(pct(v, t) * 10) / 10}%`;
  const bar = (label, v, t, tone = '') => `<div class="yg-row ${tone}"><div class="yg-top"><span>${label}</span><span class="num"><b>${v}</b> of ${t} · ${pctLabel(v, t)}</span></div><div class="bar"><i style="width:${pct(v, t)}%"></i></div></div>`;
  // December day by day: what was submitted each day so far, and the days still to come
  const today = +D.now.label.match(/(\d+) Dec/)[1];
  const daily = m.daily.map((v, k) => (k + 1 === today && S.sl.submitted ? v + slShortlisted() : v));
  const dmax = Math.max(3, ...daily);
  const best = daily.reduce((b, v, k) => (v > daily[b] ? k : b), 0);
  const strip = `<div class="yg-days">
      <div class="yg-top"><span>Daily submissions</span><span class="c3">Best day ${best + 1} Dec · ${daily[best]}</span></div>
      <div class="yg-cols" role="img" aria-label="Submissions each day in December">${Array.from({ length: 31 }, (_, k) => {
        const d = k + 1, v = daily[k] || 0, wd = (k + 2) % 7; // 1 Dec 2026 is a Tuesday
        const cls = d === today ? 'today' : d > today ? 'ahead' : v ? 'got' : 'none';
        return `<i class="${cls}${wd === 0 || wd === 6 ? ' we' : ''}" style="--v:${d <= today ? Math.max(v ? (v / dmax) * 100 : 0, 0) : 0}%;--s:${v ? Math.round(25 + 75 * (v / dmax)) : 0}%" title="${d} Dec${d <= today ? ` · ${v} ${v === 1 ? 'submission' : 'submissions'}` : ''}"></i>`; }).join('')}</div>
      <div class="yg-ax"><span>1 Dec</span><span style="left:${((today - 0.5) / 31) * 100}%">Today</span><span>31 Dec</span></div>
    </div>`;
  return `<div class="yg">
    <div class="yg-hero">${left ? `<b class="num">${left}</b><span><span class="yg-h">${left === 1 ? 'submission' : 'submissions'} to go</span><span class="yg-s">Approximately ${lo === hi ? lo : `${lo} to ${hi}`} ${hi === 1 ? 'submission' : 'submissions'} per week to reach ${m.submissionsTarget} by 31 December</span></span>` : `<span><span class="yg-h">Submission target reached</span></span>`}</div>
    ${bar('Submissions', sub, m.submissionsTarget)}
    ${bar('Placements joined', m.placements, m.placementsTarget, 'soft')}
    ${strip}
  </div>`;
}

function joinBlock(compact) {
  const mine = D.join.filter((j) => j.owner === 'priya');
  return `<div class="${compact ? '' : 'card'}">
    ${compact ? '' : `<div class="card-head"><span class="t-head">Join watch</span><span class="count">${mine.length}</span><span class="spacer"></span><span class="t-xs c3">Signals, never scores</span></div>`}
    <div class="list">${mine.map((j) => {
      const risky = j.id === 'j1' && vikramOpen();
      const resolvedNote = j.id === 'j1' && !risky ? (S.vikram === 'reached' ? 'You spoke today · joining confirmed' : 'Check-in sent by you') : '';
      return `<button class="row" ${j.id === 'j1' ? 'data-act="open" data-id="join"' : 'data-act="toast" data-msg="No signals. Ananya resigned on 1 Dec and replied yesterday."'} style="${compact ? 'padding-left:0;padding-right:0' : ''}">
        ${cav(j.name)}
        <span style="min-width:0"><span class="row-title">${j.name}<span class="t-xs c3" style="font-weight:400">joins ${j.joins}</span></span>
          <span class="row-sub">${risky ? j.signals.slice(0, 3).map((s) => s.t).join(' · ') : resolvedNote || 'No signals · resignation accepted, replied yesterday'}</span></span>
        <span class="chip ${risky ? 'amber' : 'green'}"><span class="dot"></span>${risky ? '3 signals' : 'On track'}</span>
      </button>`;
    }).join('')}</div></div>`;
}

/* ---------------- states that replace the page ---------------- */
function day1() {
  const mgr = S.role === 'manager';
  return `<div class="enter" style="max-width:960px;margin:0 auto">
    <div style="margin:24px 0 32px"><div class="t-sm c3" style="margin-bottom:8px">Day one at Northlane Talent</div>
      <h1 class="t-display" style="margin:0">${LEAN ? 'Let\'s set up your first role.' : 'Let\'s give the AI jobs something to work with.'}</h1>
      <p class="c2" style="margin:12px 0 0;max-width:620px;font-size:15px;line-height:24px">Your database is empty, so Screening, Rediscover and Join watch are waiting. Two steps get them going. Nothing is sent to a candidate or client without you.</p></div>
    <div class="onboard">
      <div class="step on"><span class="n">1</span><div class="t-head">Bring in your candidates</div><div class="t-sm c2">Google Sheets, CSV exports or a folder of CVs. Rediscover starts searching them the moment they land.</div>
        <div class="drop">${ic('bx-cloud-upload')}<br>Drop a sheet or a CV folder</div>
        <div class="actions"><button class="btn primary" data-act="toast" data-msg="Import opens here in the full product">${ic('bx-import')}Import candidates</button><button class="btn ghost" data-act="toast" data-msg="Google Sheets connection opens here">Connect Sheets</button></div></div>
      <div class="step"><span class="n">2</span><div class="t-head">Add your first role</div><div class="t-sm c2">Paste the client's JD. Screening pulls out must-haves for you to check before it ranks anyone.</div>
        <div class="drop" style="text-align:left">Paste a job description</div>
        <div class="actions"><button class="btn" data-act="toast" data-msg="Role setup opens here">Add role</button></div></div>
      <div class="step"><span class="n">3</span><div class="t-head">${mgr ? 'Invite your recruiters' : 'Connect WhatsApp'}</div><div class="t-sm c2">${mgr ? 'Each recruiter sees only their roles. You see outcomes per role and client, never activity.' : 'Follow-ups drafts messages for you to send from your own number.'}</div>
        <div class="actions" style="margin-top:auto"><button class="btn" data-act="toast" data-msg="Invites open here">${mgr ? 'Invite' : 'Connect'}</button></div></div>
    </div>
    <div class="well" style="margin-top:24px;padding:16px 20px;display:flex;gap:24px;flex-wrap:wrap">${D.jobs.map((j) => `<span class="t-sm c3" style="display:inline-flex;gap:8px;align-items:center">${ic(j.icon)}${j.name}<span class="c4">· waiting</span></span>`).join('')}</div>
  </div>`;
}
function emptyState() {
  return `<div class="empty card swap">
    <div class="ring">${ic('bx-check')}</div>
    <h2 class="t-title" style="margin:0">You're clear for now</h2>
    <p class="c2" style="margin:8px auto 0;max-width:440px">Nothing needs you this morning. Screening is watching 3 roles for new applicants, and Join watch will tell you if an offer changes.</p>
    <div class="actions" style="justify-content:center;margin-top:24px">${LEAN ? `<button class="btn" data-act="open" data-id="automations">See automations</button>` : `<button class="btn" data-act="open" data-id="job-screening">See what's running</button>`}</div>
  </div>`;
}

/* ---------------- LAYOUT 1: queue + decision panel ---------------- */
function layout1() {
  const list = items();
  if (!list.find((i) => i.id === S.sel) && (!S.sel || S.justDone !== S.sel)) S.sel = list[0]?.id || null;
  const mgr = S.role === 'manager';
  const sel = list.find((i) => i.id === S.sel) || (S.justDone === S.sel ? findItem(S.sel) : null);
  const stats = mgr
    ? [[D.week.screened.toLocaleString('en-IN'), 'screened this week'], [draftsWaiting().length + updatesWaiting().length, 'drafts waiting'], [`${D.month.joined} of ${D.month.target}`, 'joined this month']]
    : [[S.mode === 'working' ? `${S.progress}` : '430', 'Java applicants ranked'], [draftsWaiting('priya').length, 'drafts ready'], [capturesWaiting().length, 'calls captured']];
  return `<div class="enter">
    <div class="l1-hello"><div><h1 class="t-display" style="margin:0">${greet()}</h1><p class="c2" style="max-width:760px">${since()}</p></div><span class="t-sm c3 num" style="white-space:nowrap">${D.now.label} · ${D.now.time}</span></div>
    <div class="ran">
      <span class="ran-ico">${S.mode === 'working' ? `<i class="bx bx-loader-alt spin"></i>` : ic('bxs-magic-wand')}</span>
      <div><div class="w5">${S.mode === 'working' ? 'Screening is still running on Java Developer' : 'The AI jobs finished their overnight run at 6:40 am'}</div><div class="t-sm c3">${S.mode === 'working' ? 'Partial results are ready to review. The rest arrive in about 4 minutes.' : 'Everything below links to its source. Drafts wait for a person.'}</div></div>
      <div class="stats">${stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span class="t-xs c3">${l}</span></div>`).join('')}</div>
    </div>
    ${empty() ? emptyState() : `<div class="l1-grid">
      <div class="card" style="overflow:hidden">
        <div class="card-head"><span class="t-head">${mgr ? 'Needs you' : 'Your queue'}</span><span class="count">${list.length}</span></div>
        <div class="list" role="listbox" aria-label="${mgr ? 'Needs you' : 'Your queue'}" data-l1list>${grouped(list, { selectable: true })}</div>
        ${mgr ? recruitersNote() : ''}
      </div>
      <aside class="card l1-panel" aria-label="Your call">
        <div class="l1-panel-head"><span class="t-head">Your call</span>${S.justDone === S.sel && list.length ? `<button class="btn quiet" style="margin-left:auto;height:28px" data-act="next">Next ${ic('bx-right-arrow-alt')}</button>` : sel && list.includes(sel) ? `<span class="t-xs c3 num" style="margin-left:auto">${list.indexOf(sel) + 1} of ${list.length}</span>` : ''}</div>
        <div class="card-body swap" data-panel>${sel ? detailHTML(sel) : ''}</div>
      </aside>
    </div>`}
    ${mgr ? `<div class="l1-clients">${clientsBlock()}</div>
      <div class="l1-row3">${monthBlock()}${teamBlock()}<div class="card"><div class="card-head"><span class="t-head">AI work</span><span class="spacer"></span><button class="link" data-act="open" data-id="job-screening">Settings</button></div><div class="card-body" style="padding-top:0">${jobLines()}</div><hr class="hair"><div class="card-body" style="padding-top:16px">${valueBlock(true)}</div></div></div>`
    : `<div class="l1-row3">${todayBlock()}${joinBlock()}${monthBlock()}</div>`}
  </div>`;
}

/* ---------------- LAYOUT 2: overview cards + drawer ---------------- */
function insight(o) {
  return `<div class="insight">
    <div class="insight-top"><div class="insight-title"><span class="ins-ico ${o.tone}">${ic(o.icon)}</span>${o.title}</div><p>${o.text}</p></div>
    <div class="insight-foot"><span class="t-sm">${o.foot}</span>${o.act ? `<button class="link" data-act="open" data-id="${o.id}">${o.act}${ic('bx-right-arrow-alt')}</button>` : `<span class="chip green"><span class="dot"></span>Handled</span>`}</div>
  </div>`;
}
function layout2() {
  const mgr = S.role === 'manager';
  let ins;
  if (mgr) ins = [
    S.reassigned ? { tone: 'green', icon: 'bx-check', title: 'Acme Java is recovering', text: 'Opening 3 moved to Rahul. Acme gets 3 more profiles by 18 Dec.', foot: 'Moved by you today' }
      : { id: 'slip', tone: 'red', icon: 'bx-time-five', title: 'Acme Java is 9 days late', text: 'Opening 3 of the Java Developer role has no submissions. ₹4.2L in fees is at stake on your oldest account.', foot: '1 suggested action', act: 'Review' },
    vikramOpen() ? { id: 'join', tone: 'amber', icon: 'bx-shield-quarter', title: 'Vikram may not join', text: 'He holds 2 other offers, hasn\'t replied in 5 days and joins Orbit in 9 days.', foot: 'Call today, check-in drafted', act: 'Review' }
      : { tone: 'green', icon: 'bx-check', title: 'Vikram is back on track', text: S.vikram === 'asked' ? 'Priya has the call at the top of her list today.' : 'Joining on 23 Dec is confirmed.', foot: 'Handled today' },
    updatesWaiting().length ? { id: 'upd-' + updatesWaiting()[0].id, tone: 'orange', icon: 'bx-envelope', title: `${updatesWaiting().length} client updates ready`, text: `${updatesWaiting().map((u) => client(u.client).name).join(', ')}. Every number links to the pipeline it came from.`, foot: `${updatesWaiting().length} drafts to approve`, act: 'Approve' }
      : { tone: 'green', icon: 'bx-check', title: 'Client updates sent', text: 'All three Monday updates went out from you.', foot: 'Sent by you' },
  ];
  else ins = [
    S.mode === 'working' ? { id: 'shortlist', tone: 'orange', icon: 'bx-loader-alt', title: 'Screening is running', text: `${S.progress} of 430 Java applicants ranked. ${javaStrong()} strong so far, ready to review now.`, foot: 'Partial results', act: 'Review' }
      : S.sl.submitted ? { tone: 'green', icon: 'bx-check', title: 'Submitted to Acme', text: `${slShortlisted()} Java candidates sent by you this morning.`, foot: 'Sent by you' }
      : { id: 'shortlist', tone: 'ink', icon: 'bx-filter-alt', title: S.sl.confirmed ? 'Shortlist confirmed' : 'Java shortlist is ready', text: S.sl.confirmed ? `${slShortlisted()} candidates are ready to submit to Acme.` : 'Screening ranked 430 applicants: 12 strong, 31 maybe. Nobody was rejected.', foot: S.sl.confirmed ? 'Submission drafted' : 'About 3 hours of reading, done', act: S.sl.confirmed ? 'Submit' : 'Review' },
    capturesWaiting().length ? { id: 'cap-' + capturesWaiting()[0].id, tone: 'orange', icon: 'bx-phone-call', title: `${capturesWaiting().length} calls to confirm`, text: `${capturesWaiting().map((c) => c.name.split(' ')[0]).join(' and ')}: notice, CTC and other offers were pulled from this morning's calls.`, foot: 'One step each', act: 'Confirm' }
      : { tone: 'green', icon: 'bx-check', title: 'Call facts confirmed', text: 'Readiness and Join watch signals are up to date.', foot: 'Confirmed by you' },
    vikramOpen() ? { id: 'join', tone: 'amber', icon: 'bx-shield-quarter', title: 'Vikram may not join', text: 'Holding 2 other offers, no reply for 5 days, joins Orbit in 9 days.', foot: 'Call today, check-in drafted', act: 'Review' }
      : { tone: 'green', icon: 'bx-check', title: 'Vikram is on track', text: 'Join watch keeps watching until 23 Dec.', foot: 'Handled today' },
  ];
  const head = `<div class="l2-head"><div><h1 class="t-display" style="margin:0">${greet()}</h1><p class="c2" style="max-width:760px">${since()}</p></div>
    <div class="actions"><span class="t-sm c3 num">${D.now.label} · ${D.now.time}</span></div></div>`;
  if (empty()) return `<div class="enter">${head}${emptyState()}</div>`;
  const lists = items();
  if (mgr) return `<div class="enter">${head}
    <div class="insights">${ins.map(insight).join('')}</div>
    <div class="l2-two">${clientsBlock()}${monthBlock()}</div>
    <div class="l2-two" style="grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)">
      <div class="card"><div class="card-head"><span class="t-head">AI work</span><span class="t-sm c3">What it did, what waits on a person</span><span class="spacer"></span></div><div class="card-body">${aiWorkGrid()}</div></div>
      ${teamBlock()}
    </div>
    ${lists.filter((i) => i.group === 'Decide').length || updatesWaiting().length ? '' : ''}
    ${valueBlock()}
  </div>`;
  const calls = lists.filter((i) => i.type === 'call');
  const drafts = lists.filter((i) => i.type === 'draft');
  const extra = lists.filter((i) => ['unread', 'low', 'rediscover'].includes(i.type));
  return `<div class="enter">${head}
    <div class="insights">${ins.map(insight).join('')}</div>
    <div class="l2-two">
      <div class="card" style="overflow:hidden"><div class="card-head"><span class="t-head">Call first</span><span class="count">${calls.length}</span><span class="spacer"></span><span class="t-xs c3">Ranked by readiness and time</span></div>
        <div class="list">${calls.map((i) => rowHTML(i, { chev: true })).join('') || `<div class="card-body c3">No calls waiting.</div>`}</div></div>
      ${todayBlock()}
    </div>
    <div class="l2-two">
      <div class="card" style="overflow:hidden"><div class="card-head"><span class="t-head">Waiting for your approval</span><span class="count">${drafts.length + extra.length}</span><span class="spacer"></span><span class="t-xs c3">Nothing sends without you</span></div>
        <div class="list">${[...extra, ...drafts].map((i) => rowHTML(i, { chev: true })).join('') || `<div class="card-body c3">All drafts handled.</div>`}</div></div>
      <div style="display:flex;flex-direction:column;gap:16px">${joinBlock()}${monthBlock()}</div>
    </div>
  </div>`;
}

/* ---------------- LAYOUT 3: focus column + rail ---------------- */
const GROUP_ASIDE = { Decide: 'Only you can make these calls', Approve: 'Nothing leaves without you', 'Call first': 'Ranked by readiness and time', 'Ready for you': 'Prepared overnight', Confirm: 'Pulled from calls, not yet confirmed' };
function progHead(cur, list) {
  const key = S.role + S.mode;
  S.base[key] = Math.max(S.base[key] || 0, list.length);
  const total = S.base[key], left = list.length, done = total - left;
  const segs = Array.from({ length: total }, (_, k) => `<i class="${k < done ? 'done' : k === done && list.includes(cur) ? 'cur' : ''}"></i>`).join('');
  return `<div class="fprog"><div class="fprog-text"><b class="w6">${list.includes(cur) ? cur.group : 'Done'}</b><span class="c3 num" style="margin-left:auto">${done} of ${total} done</span></div><div class="fprog-bar" aria-hidden="true">${segs}</div></div>`;
}
function thenGroups(rest) {
  if (!rest.length) return '';
  const groups = [];
  rest.forEach((i) => { let g = groups.find((x) => x.name === i.group); if (!g) groups.push(g = { name: i.group, items: [] }); g.items.push(i); });
  return `<div class="then l4-then"><div class="sect-label">Up next</div><div class="tgs">${groups.map((g) => {
    const open = S.more[g.name], shown = open ? g.items : g.items.slice(0, 3), hidden = g.items.length - shown.length;
    return `<section class="tg"><div class="tg-head"><span class="w6">${g.name}</span><span class="n num">${g.items.length}</span><span class="aside">${GROUP_ASIDE[g.name] || ''}</span></div>
      <div class="list">${shown.map((i) => rowHTML(i, { chev: true })).join('')}</div>
      ${hidden > 0 ? `<button class="tg-more" data-act="more" data-g="${g.name}">Show ${hidden} more${ic('bx-chevron-down')}</button>` : open && g.items.length > 3 ? `<button class="tg-more" data-act="more" data-g="${g.name}">Show less${ic('bx-chevron-up')}</button>` : ''}
    </section>`;
  }).join('')}</div></div>`;
}
function layout3(lean = false) {
  const mgr = S.role === 'manager';
  const list = items();
  if (!list.find((i) => i.id === S.sel) && (!S.sel || S.justDone !== S.sel)) S.sel = list[0]?.id || null;
  const cur = list.find((i) => i.id === S.sel) || (S.justDone === S.sel ? findItem(S.sel) : null);
  const rest = list.filter((i) => i !== cur);
  const n = list.length;
  const recParts = [callList().length && `${callList().length} calls`, draftsWaiting('priya').length && `${draftsWaiting('priya').length} drafts`, !S.sl.confirmed && 'a shortlist'].filter(Boolean);
  const recHead = recParts.length > 1 ? `${recParts.slice(0, -1).join(', ').replace(/^./, (c) => c.toUpperCase())} and ${recParts.at(-1)} are ready.` : recParts.length ? `${recParts[0][0].toUpperCase()}${recParts[0].slice(1)} ${recParts[0].startsWith('a ') ? 'is' : 'are'} ready.` : 'Nothing needs you this morning.';
  const headline = empty() || !n ? 'Nothing needs you this morning.' : mgr ? `${n} ${n === 1 ? 'thing needs' : 'things need'} you this morning.` : recHead;
  return `<div class="l3 ${lean ? 'l4' : ''} enter">
    <div class="l3-col">
      <div class="l3-hello">
        <div class="eyebrow">${D.now.label} · ${D.now.time}<span class="c4">·</span>${greet()}</div>
        <h1 class="t-display-l" style="margin:0;max-width:640px">${headline}</h1>
        <p class="c2" style="margin:12px 0 0;font-size:15px;line-height:24px">${since()}</p>
      </div>
      ${lean ? '' : `<form class="ask" data-search>
        <div class="ask-box">${ic('bx-search', 'c3')}<input name="q" placeholder="Ask about candidates, roles or clients" aria-label="Ask in plain words"><button class="btn dark" type="submit">${ic('bx-up-arrow-alt')}</button></div>
      </form>
      <div class="ask-chips">${['Java devs in Pune who can join in 30 days', mgr ? 'Who has room for a new role?' : 'Who replied since Friday?', 'Offers joining this month'].map((s) => `<button class="ask-chip" data-act="ask" data-q="${s}">${s}${ic('bx-plus')}</button>`).join('')}</div>`}
      ${empty() || !cur ? emptyState() : `
        <div class="focus-card swap" data-focus>
          <div class="focus-top">${lean ? progHead(cur, list) : `<span class="t-sm c3 num">${list.includes(cur) ? `${list.indexOf(cur) + 1} of ${n} · ${cur.group}` : `Done · ${n} left`}</span>`}${list.includes(cur) ? '' : `<button class="btn quiet" data-act="next">Next ${ic('bx-right-arrow-alt')}</button>`}
            <span class="actions" ${list.includes(cur) ? '' : 'hidden'}><button class="icon-btn" aria-label="Previous" data-act="focus" data-d="-1">${ic('bx-chevron-up')}</button><button class="icon-btn" aria-label="Next" data-act="focus" data-d="1">${ic('bx-chevron-down')}</button></span></div>
          ${detailHTML(cur)}
        </div>
        ${rest.length ? '<div class="stack-peek"></div>' : ''}${rest.length > 1 ? '<div class="stack-peek two"></div>' : ''}
        ${lean ? thenGroups(rest) : `<div class="then"><div class="sect-label" style="margin-bottom:4px">Then</div><div class="list">${rest.map((i) => rowHTML(i, { chev: true })).join('')}</div></div>`}`}
      ${mgr && !lean ? `<div style="margin-top:40px">${clientsBlock(true)}</div>` : ''}
    </div>
    ${lean ? `<aside class="rail" aria-label="Context">
      ${mgr ? '' : `<div class="rail-sec"><h3>Today<span class="aside">${D.interviews.filter((i) => i.owner === 'priya').length} interviews</span></h3>${todayBlock(true)}</div>`}
      <div class="rail-sec"><h3>${mgr ? 'This month' : 'Your month'}<span class="aside">December</span></h3>${monthBlock(true)}</div>
      ${mgr ? `<div class="rail-sec"><h3>Team load<span class="aside">Openings</span></h3>${teamBlock(true)}</div>` : ''}
    </aside>` : `<aside class="rail" aria-label="Running for you">
      ${mgr ? '' : `<div class="rail-sec"><h3>Today<span class="aside">${D.interviews.filter((i) => i.owner === 'priya').length} interviews</span></h3>${todayBlock(true)}</div>`}
      <div class="rail-sec"><h3>${S.mode === 'working' ? '<span class="pulse-dot"></span>' : ''}Running for you<span class="aside">AI jobs</span></h3>${jobLines()}</div>
      <div class="rail-sec"><h3>${mgr ? 'Placements this month' : 'Your month'}</h3>${monthBlock(true)}</div>
      ${mgr ? `<div class="rail-sec"><h3>Team load<span class="aside">Openings</span></h3>${teamBlock(true)}</div><div class="rail-sec"><h3>This week<span class="aside">Calculated</span></h3>${valueBlock(true)}</div>` : `<div class="rail-sec"><h3>Join watch</h3>${joinBlock(true)}</div>`}
    </aside>`}
  </div>`;
}

/* ---------------- details (shared by panel, focus card, drawer) ---------------- */
function dAutomations() {
  const lvl = (id) => S.autonomy?.[id] || D.jobs.find((x) => x.id === id)?.level || 'Draft';
  return `<div class="detail">
    ${head(`<span class="t-sm c3">Settings</span>`, 'Automations', 'The work Hirebit prepares before you start. Whatever it makes shows up in your list, marked with where it came from. Nothing is sent without you.')}
    <div class="list auto-list">${D.jobs.filter((x) => S.role === 'manager' || x.id !== 'updates').map((x) => `<button class="row" data-act="open" data-id="job-${x.id}">
      <span class="row-lead">${ic(x.icon)}</span>
      <span style="min-width:0"><span class="row-title"><span class="trunc">${x.name}</span></span><span class="row-sub">${({ screening: 'Ranks new applicants against each job\'s must-haves', rediscover: 'Finds past candidates in your database for open roles', followups: 'Writes reminders and confirmations for you to send', joinwatch: 'Flags accepted offers that show signs of not joining', updates: 'Drafts the weekly client email from live pipelines', capture: 'Pulls notice, CTC and offers out of calls and chats' })[x.id]}</span></span>
      <span class="row-meta"><span class="chip out">${lvl(x.id)}</span>${ic('bx-chevron-right', 'chev')}</span></button>`).join('')}</div>
  </div>`;
}

function head(kicker, title, sub) {
  kicker = String(kicker).replace(/<span class="t-sm c3">([^<]*)<\/span>/g, (_, t) => `<span class="t-sm c3">${meta(t.replace(/&amp;/g, '&'))}</span>`);
  return `<div style="display:flex;flex-direction:column;gap:8px"><div class="kicker">${kicker}</div><h2 class="t-title">${title}</h2>${sub ? `<p class="c2" style="margin:0">${sub}</p>` : ''}</div>`;
}
const srcTag = (s) => s === 'Confirmed' ? `<span class="src ok">${ic('bx-check-circle')}Confirmed</span>` : s === 'Calculated' ? `<span class="src">${ic('bx-calculator')}Calculated</span>` : `<span class="src ai">${ic('bxs-magic-wand')}AI suggested</span>`;

function detailHTML(i) {
  switch (i.type) {
    case 'slip': return dSlip();
    case 'join': return dJoin();
    case 'nopipe': return dNoPipe();
    case 'update': return dUpdate(i.ref);
    case 'shortlist': return dShortlist();
    case 'rediscover': return dRediscover();
    case 'call': return dCall(i.ref);
    case 'draft': return dDraft(i.ref);
    case 'capture': return dCapture(i.ref);
    case 'unread': return dUnread();
    case 'low': return dLow();
    case 'job': return dJob(i.ref);
    case 'automations': return dAutomations();
    case 'client': return dClient(i.ref);
    case 'person': return dPerson(i.ref);
    case 'search': return dSearch();
    default: return '';
  }
}

function dSlip() {
  return `<div class="detail">
    ${head(`<span class="chip red"><span class="dot"></span>Slipping</span><span class="t-sm c3">Acme Fintech · ${lakh(4.2)} at stake</span>`, 'Java Developer is 9 days past its submission deadline', 'Acme asked for profiles for opening 3 by 5 Dec. None have gone out.')}
    <div><div class="sect-label">Why it's slipping</div><ul class="checks">
      <li class="no">${ic('bx-x-circle')}<span>0 profiles submitted for opening 3; openings 1 and 2 have ${funnel('java')[3]} in interviews</span>${srcTag('Calculated')}</li>
      <li class="no">${ic('bx-x-circle')}<span>Priya carries ${openings('priya')} openings, above the 8 she can run well</span>${srcTag('Calculated')}</li>
      <li class="yes">${ic('bx-check-circle')}<span>Screening has 12 strong applicants ready to review</span>${srcTag('Calculated')}</li>
    </ul></div>
    <div class="suggest">
      <div class="lead">${AI}<span>Move opening 3 to Rahul and tell Acme you'll send 3 profiles by 18 Dec.</span></div>
      <div class="why">Rahul has room at 5 openings and placed 2 Java developers at Acme in 2025. Priya keeps openings 1 and 2, where her interviews are.</div>
      <div class="alt">Not Neha: she's steady at 7 openings with 2 interview rounds this week.</div>
    </div>
    <div class="actions"><button class="btn primary" data-act="reassign">${ic('bx-transfer-alt')}Move opening 3 to Rahul</button><button class="btn" data-act="open" data-id="upd-u1">Review Acme update</button></div>
    <div class="alt-decision">
      <div class="alt-text"><span class="w6">Or keep opening 3 with Priya</span><span class="c3">She works from the 12 strong applicants. If nothing is submitted by Wednesday, this comes back to you.</span></div>
      <button class="btn" data-act="keep">Keep with Priya</button>
    </div>
  </div>`;
}

function dJoin() {
  const j = D.join[0], mgr = S.role === 'manager';
  const done = !vikramOpen();
  return `<div class="detail">
    ${head(`<span class="chip ${done ? 'green' : 'amber'}"><span class="dot"></span>${done ? 'Watching' : 'Join risk'}</span><span class="t-sm c3">Orbit Systems · ${lakh(j.fee)} fee on joining</span>`, done ? 'Vikram Joshi is back on track' : 'Vikram Joshi may not join on 23 Dec', `DevOps Engineer · joins in ${j.inDays} days · recruiter Priya Nair`)}
    <div><div class="sect-label">Signals</div><ul class="signals">
      ${j.signals.map((s) => `<li><span><span class="t">${s.t}</span><span class="t-xs c3">${s.from}</span></span>${srcTag(s.src)}</li>`).join('')}
      ${S.vikram === 'reached' ? `<li><span><span class="t" style="color:var(--green-ink)">${ic('bx-check')}Spoke at ${S.vikramAt}: joining confirmed, buyout agreed</span><span class="t-xs c3">Logged by you</span></span>${srcTag('Confirmed')}</li>` : ''}
      ${S.vikram === 'noanswer' ? `<li><span><span class="t">No answer at ${S.vikramAt}</span><span class="t-xs c3">Logged by you</span></span>${srcTag('Confirmed')}</li>` : ''}
    </ul></div>
    ${done ? '' : `<div class="suggest"><div class="lead">${AI}<span>Call him before 1 pm today. If he doesn't pick up, send the check-in.</span></div><div class="why">Silence this close to joining often means a counter-offer. A call gets the real answer; a message keeps it warm.</div></div>
    ${S.logCall ? `<div class="well" style="padding:16px"><div class="sect-label">How did the call go?</div><div class="reasons"><button data-act="vik" data-v="reached">Reached him, joining is on</button><button data-act="vik" data-v="noanswer">No answer</button><button data-act="logcall-cancel">Cancel</button></div></div>` : ''}
    <div class="actions">${mgr ? `<button class="btn primary" data-act="vik" data-v="asked">${ic('bx-user-voice')}Ask Priya to call today</button><button class="btn" data-act="logcall">I'll call him</button>` : `<button class="btn primary" data-act="logcall">${ic('bx-phone')}Log call outcome</button>${S.drafts.d2 ? '' : `<button class="btn" data-act="open" data-id="draft-d2">${ic('bxl-whatsapp')}Review check-in</button>`}`}</div>`}
  </div>`;
}

function dNoPipe() {
  return `<div class="detail">
    ${head(`<span class="chip amber"><span class="dot"></span>No pipeline</span><span class="t-sm c3">Orbit Systems · ${lakh(2.2)} fee</span>`, 'Data Analyst has no active candidates after 6 days', 'Neha owns it. 12 applied, none met the must-haves.')}
    <div><div class="sect-label">What was tried</div><ul class="checks">
      <li class="yes">${ic('bx-check-circle')}<span>Screening ranked all 12 applicants: 0 strong, 2 maybe</span>${srcTag('Calculated')}</li>
      <li class="no">${ic('bx-x-circle')}<span>Rediscover searched 3,420 past profiles: 0 with logistics domain and Tableau</span>${srcTag('Calculated')}</li>
    </ul></div>
    <div class="suggest"><div class="lead">${AI}<span>Drop "logistics domain" and widen to 2 to 5 years, then search again.</span></div><div class="why">The domain filter removed 41 otherwise good fits. Orbit's JD lists it as nice to have, not a must.</div><div class="alt">Paid sourcing would cost a LinkedIn recruiter seat; try your own database first.</div></div>
    <div class="actions"><button class="btn primary" data-act="widen" ${S.widenRunning ? 'disabled' : ''}>${S.widenRunning ? '<i class="bx bx-loader-alt spin"></i>Searching your database' : ic('bx-search-alt') + 'Widen and search again'}</button><button class="btn ghost" data-act="toast" data-msg="Note to Orbit drafted. It waits in Client updates.">Ask Orbit first</button></div>
  </div>`;
}

function dUpdate(id) {
  const u = D.updates.find((x) => x.id === id), c = client(u.client), sent = S.updates[id];
  const lineHTML = (l, idx) => {
    const key = id + ':' + idx;
    const txt = S.editLines[key] ?? l.t;
    const editing = S.editing === key;
    const html = editing ? esc(txt.replace(/\{([a-z]+\.[a-z]+)\}/g, (_, t) => tokenVal(t))) : esc(txt).replace(/\{([a-z]+\.[a-z]+)\}/g, (_, t) => `<button class="numlink" data-act="src" data-src="${esc(l.src[0])}" data-v="${tokenVal(t)}" title="From ${esc(l.src[0])}">${tokenVal(t)}</button>`);
    return `<div class="uline" data-line="${key}" ${editing ? 'contenteditable="true"' : ''} style="display:flex;gap:8px;align-items:flex-start"><span style="flex:1">${html}</span>${sent ? '' : editing ? `<button class="btn quiet" data-act="saveline" data-key="${key}" style="height:28px">Done</button>` : `<button class="icon-btn edit-btn" style="width:28px;height:28px" aria-label="Edit line" data-act="editline" data-key="${key}">${ic('bx-pencil')}</button>`}</div>`;
  };
  return `<div class="detail">
    ${head(`<span class="chip ${sent ? 'green' : 'orange'}"><span class="dot"></span>${sent ? `Sent by ${me().first}` : 'Draft'}</span><span class="t-sm c3">Client updates job · drafted at 6:40 am</span>`, `Weekly update for ${c.name}`)}
    <dl class="meta-grid"><dt>To</dt><dd>${c.contact}, ${c.contactRole}</dd><dt>From</dt><dd>${me().name}</dd><dt>Subject</dt><dd>${u.subject}</dd><dt>Why now</dt><dd>${c.name.split(' ')[0]} prefers a Monday email to logging in</dd></dl>
    <div class="msg">
      <div style="margin-bottom:8px">Hi ${c.contact.split(' ')[0]},</div>
      ${u.lines.map(lineHTML).join('')}
      <div style="margin-top:8px">Best,<br>${me().first}</div>
    </div>
    <div class="t-xs c3" style="display:flex;gap:6px;align-items:center;margin-top:-12px">${ic('bx-link')}Highlighted numbers are live from the pipeline. Click one to see its source.</div>
    ${sent ? `<div class="chip green" style="align-self:flex-start"><span class="dot"></span>Sent by you at ${sent.at}</div>` : `<div class="actions"><button class="btn primary" data-act="sendupd" data-id="${id}">${ic('bx-send')}Send as ${me().first}</button><button class="btn ghost" data-act="skipupd" data-id="${id}">Not this week</button></div>`}
  </div>`;
}

function dShortlist() {
  const working = S.mode === 'working';
  if (S.sl.confirmed && !S.sl.submitted) return `<div class="detail">
    ${head(`<span class="chip green"><span class="dot"></span>Confirmed by you</span><span class="t-sm c3">Acme Fintech</span>`, `${slShortlisted()} Java candidates are ready to submit`, 'The submission email is drafted with each profile and why it fits.')}
    <div class="actions"><button class="btn primary" data-act="submitjava">${ic('bx-send')}Send submission to Anil</button><button class="btn" data-act="open" data-id="shortlist-sheet">Reopen shortlist</button></div></div>`;
  return `<div class="detail">
    ${head(`<span class="chip orange">${AI}Screening</span><span class="t-sm c3">Acme Fintech · deadline passed for opening 3</span>`, working ? `Screening has ranked ${S.progress} of 430 applicants` : 'Java Developer shortlist is ready', working ? `${javaStrong()} strong so far. You can start now; new matches slot in as they arrive.` : '430 applicants ranked against Acme\'s 6 must-haves. Nobody was rejected; the rest are ranked lower.')}
    ${working ? `<div><div class="prog"><i style="width:${(S.progress / 430) * 100}%"></i></div><div class="t-xs c3" style="margin-top:8px">About 4 minutes left</div></div>` : ''}
    <div class="facts">
      <div class="fact"><div class="k">Strong</div><div class="v">${javaStrong()}</div></div>
      <div class="fact"><div class="k">Maybe</div><div class="v">${working ? Math.round((S.progress / 430) * 31) : 31}</div></div>
      <div class="fact"><div class="k">Ranked lower</div><div class="v">${working ? S.progress - javaStrong() - Math.round((S.progress / 430) * 31) : 387}</div></div>
      <div class="fact"><div class="k">Couldn't read</div><div class="v">${S.mode === 'cantread' ? '14 CVs' : 'None'}</div></div>
    </div>
    <div><div class="sect-label">Must-haves from the JD</div><div class="reasons" style="gap:6px">${D.mustHaves.map((m) => `<span class="chip out">${m}</span>`).join('')}</div></div>
    <div class="actions"><button class="btn primary" data-act="open" data-id="shortlist-sheet">${ic('bx-list-check')}Review ${working ? 'the ' + javaStrong() + ' so far' : javaStrong() + ' strong candidates'}</button></div>
  </div>`;
}

function dRediscover() {
  return `<div class="detail">
    ${head(`<span class="chip orange">${AI}Rediscover</span><span class="t-sm c3">Acme Fintech · from your own database</span>`, 'Past candidates who fit Business Analyst', 'Found before any paid sourcing. Each was last contacted by Northlane.')}
    <div class="list" style="margin:0 -4px">${D.rediscover.ba.map((c) => `<div class="row" style="cursor:default;padding:12px 4px;grid-template-columns:auto 1fr auto">
      ${cav(c.name)}<span style="min-width:0"><span class="row-title">${c.name}<span class="t-xs c3" style="font-weight:400">${c.yrs} yrs · last contacted ${c.last}</span></span><span class="row-sub">${c.why}</span></span>
      ${S.baAdded[c.name] ? `<span class="chip green"><span class="dot"></span>Added</span>` : `<span class="actions"><button class="btn" data-act="baadd" data-n="${c.name}">Re-approach</button></span>`}
    </div>`).join('')}</div>
  </div>`;
}

function dCall(id) {
  const c = callList().find((x) => x.id === id) || D.calls.find((x) => x.id === id);
  const r = role(c.role);
  return `<div class="detail">
    ${head(`<span class="chip ${c.chip?.[0] || ''}"><span class="dot"></span>${c.chip?.[1] || ''}</span><span class="t-sm c3">${r.title} · ${client(r.client).name}</span>`, `Call ${c.name}`, c.reasonNow || c.reason)}
    <div class="facts">${[['Notice period', c.facts.notice], ['Current CTC', c.facts.cur], ['Expected CTC', c.facts.exp], ['Other offers', c.facts.offers]].map(([k, v]) => `<div class="fact"><div class="k">${k}</div><div class="v ${v === 'Unknown' ? 'missing' : ''}">${v === 'Unknown' ? 'Not known yet' : v}</div></div>`).join('')}</div>
    <div class="t-xs c3" style="margin-top:-12px">CTC is visible to you and Meera only.</div>
    <div class="actions">
      ${c.draft && !S.drafts[c.draft] ? `<button class="btn primary" data-act="open" data-id="draft-${c.draft}">${ic('bxl-whatsapp')}Review confirmation</button>` : ''}
      ${c.join ? `<button class="btn ${c.draft ? '' : 'primary'}" data-act="open" data-id="join">${ic('bx-shield-quarter')}See join signals</button>` : ''}
      ${c.capture && !S.captures[c.capture] ? `<button class="btn primary" data-act="open" data-id="cap-${c.capture}">${ic('bx-check-double')}Confirm call facts</button>` : ''}
      <button class="btn ${c.draft || c.join || (c.capture && !S.captures[c.capture]) ? '' : 'primary'}" data-act="called" data-id="${c.id}">${ic('bx-phone')}Mark as called</button>
    </div></div>`;
}

function dDraft(id) {
  const d = D.drafts.find((x) => x.id === id), st = S.drafts[id];
  const r = role(d.role);
  const parts = d.text.split(/(\{[^}]+\})/);
  const editing = S.editing === id;
  const filled = S.filled[id] || {};
  const body = editing
    ? `<textarea data-draftedit="${id}" aria-label="Edit message">${esc(S.filled[id]?._text ?? d.text)}</textarea>`
    : (S.filled[id]?._text ? esc(S.filled[id]._text) : parts.map((p) => p.startsWith('{') ? `<span class="ph"><input data-ph="${id}" data-k="${p.slice(1, -1)}" value="${esc(filled[p.slice(1, -1)] || '')}" placeholder="${p.slice(1, -1)}" class="${filled[p.slice(1, -1)] ? 'filled' : ''}" aria-label="Fill ${p.slice(1, -1)}"></span>` : esc(p)).join(''));
  const holes = parts.filter((p) => p.startsWith('{')).map((p) => p.slice(1, -1));
  return `<div class="detail">
    ${head(`<span class="chip orange">${AI}Follow-ups drafted this</span><span class="t-sm c3">${d.when}</span>`, `${d.kind} to ${d.to}`)}
    <dl class="meta-grid"><dt>To</dt><dd>${d.to}</dd><dt>Channel</dt><dd>${d.channel === 'whatsapp' ? ic('bxl-whatsapp') + 'WhatsApp, from your number' : ic('bx-envelope') + 'Email'}</dd><dt>Role</dt><dd>${r.title}, ${client(r.client).name}</dd><dt>Why</dt><dd>${d.reason}</dd></dl>
    <div class="msg ${d.channel === 'whatsapp' ? 'wa' : ''}">${body}</div>
    ${holes.length && !editing && !S.filled[id]?._text ? `<div class="t-xs c3" style="margin-top:-12px;display:flex;gap:6px;align-items:center">${ic('bx-info-circle')}The draft leaves ${holes.join(' and ')} blank instead of guessing. Fill ${holes.length > 1 ? 'them' : 'it'} to send.</div>` : ''}
    ${st ? `<div class="chip green" style="align-self:flex-start"><span class="dot"></span>${st.status === 'sent' ? `Sent by you at ${st.at}` : 'Skipped'}</div>` : `<div class="actions"><button class="btn primary" data-act="senddraft" data-id="${id}">${ic('bx-send')}Send</button><button class="btn" data-act="editdraft" data-id="${id}">${editing ? 'Done editing' : ic('bx-pencil') + 'Edit'}</button><button class="btn ghost push" data-act="skipdraft" data-id="${id}">Skip</button></div>`}
  </div>`;
}

function dCapture(id) {
  const c = D.captures.find((x) => x.id === id), st = S.captures[id];
  const r = role(c.role);
  return `<div class="detail">
    ${head(`<span class="chip ${st ? 'green' : 'amber'}"><span class="dot"></span>${st ? 'Confirmed by you' : 'To confirm'}</span><span class="t-sm c3">${c.via} · ${c.at} · ${c.length}</span>`, `Facts from your ${c.via === 'Phone call' ? 'call' : 'chat'} with ${c.name}`, `${r.title}, ${client(r.client).name}. Call capture pulled these out. Correct anything that's off, then confirm once.`)}
    <div class="cap" data-cap="${id}">${c.fields.map((f) => {
      const v = st ? st.values[f.k] : f.v;
      return `<div class="cap-row"><label class="t-sm c2" for="f-${id}-${f.k}">${f.label}</label>
        <input id="f-${id}-${f.k}" data-k="${f.k}" value="${esc(v || '')}" placeholder="${f.v ? '' : 'Missing, ask on next call'}" class="${v ? '' : 'empty'}" ${st ? 'disabled' : ''}>
        ${st ? (st.corrected.includes(f.k) ? `<span class="src ok">${ic('bx-check-circle')}Corrected</span>` : `<span class="src ok">${ic('bx-check-circle')}Confirmed</span>`) : f.v ? `<span class="src ai">${ic('bxs-magic-wand')}From ${c.via === 'Phone call' ? 'call' : 'chat'}</span>` : `<span class="src">${ic('bx-question-mark')}Missing</span>`}
        <span class="q">${esc(f.q)}</span></div>`;
    }).join('')}</div>
    ${st ? `<div class="suggest" style="background:var(--green-50);box-shadow:inset 0 0 0 1px rgba(47,161,96,.2)"><div class="lead">${ic('bx-check-circle', 'c3')}<span>Readiness updated: ${/60|90/.test(st.values.notice) ? `notice ${st.values.notice} is past Acme's 30 day must-have. ${c.name.split(' ')[0]} moves down your call list, and Join watch will flag the notice if an offer is made.` : `${c.name.split(' ')[0]} can join in ${st.values.notice}.`}</span></div></div>`
    : `<div class="actions"><button class="btn primary" data-act="confirmcap" data-id="${id}">${ic('bx-check-double')}Confirm all</button><span class="t-xs c3">Edits are saved as corrections by you.</span></div>`}
  </div>`;
}

function dUnread() {
  const files = ['Rakesh_CV_scan.pdf', 'resume-final(2).pdf', 'Anjali Joshi CV.jpg', 'CV_scan_0034.pdf', 'Profile_Yash.pdf'];
  return `<div class="detail">
    ${head(`<span class="chip amber"><span class="dot"></span>Couldn't do it</span><span class="t-sm c3">Screening · Java Developer</span>`, 'Screening couldn\'t read 14 CVs', 'They\'re scanned images with no text, so they weren\'t ranked. They are not rejected; they\'re set aside for you.')}
    <div class="well" style="padding:8px 16px">${files.map((f) => `<div class="t-sm" style="display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line)">${ic('bx-file', 'c3')}${f}<span class="t-xs c3" style="margin-left:auto">Image only</span></div>`).join('').replace('border-top:1px solid var(--line)', '')}<div class="t-xs c3" style="padding:8px 0">and 9 more</div></div>
    <div class="actions"><button class="btn primary" data-act="unreaddone">Review them myself</button><button class="btn" data-act="toast" data-msg="Draft asking for a text CV added to Follow-ups for each of the 14 candidates">Ask for a text CV</button></div>
  </div>`;
}

function dLow() {
  const sugg = ['SQL', 'A/B testing', '2 to 4 years', 'Retail or ecommerce', 'Mixpanel or Amplitude', 'Notice 30 days or less'];
  return `<div class="detail">
    ${head(`<span class="chip amber"><span class="dot"></span>Low confidence</span><span class="t-sm c3">Screening · Nova Retail</span>`, 'The Product Analyst JD is too vague to rank well', 'It says "strong analytical skills" and "a go-getter" but no tools, years or domain. Ranking now would be guessing, so Screening is holding 118 applicants.')}
    <div><div class="sect-label">Pick the must-haves. Screening suggested these from similar Nova roles.</div>
      <div class="reasons">${sugg.map((m) => `<button data-act="must" data-v="${m}" style="${S.low.musts.includes(m) ? 'background:var(--ink);color:#fff;box-shadow:none' : 'border:1px dashed var(--line-2);box-shadow:none'}">${S.low.musts.includes(m) ? ic('bx-check') + ' ' : ''}${m}</button>`).join('')}</div></div>
    ${S.low.running ? `<div><div class="prog"><i style="width:70%"></i></div><div class="t-xs c3" style="margin-top:8px">Ranking 118 applicants against ${S.low.musts.length} must-haves</div></div>` : ''}
    <div class="actions"><button class="btn primary" data-act="rank" ${S.low.musts.length < 2 || S.low.running ? 'disabled' : ''}>Rank with ${S.low.musts.length || 'these'} must-haves</button><span class="t-xs c3">Pick at least 2</span></div>
  </div>`;
}

function dJob(id) {
  const j = D.jobs.find((x) => x.id === id), st = jobState(id);
  const outward = ['followups', 'updates', 'capture'].includes(id);
  const lvl = S.autonomy[id];
  const trail = {
    screening: [['6:40 am', 'Ranked 430 applicants for Java Developer'], ['Fri 5:10 pm', 'Priya corrected 2 rankings for Data Engineer: notice too long'], ['Fri 11:20 am', 'Ranked 96 applicants for Business Analyst']],
    rediscover: [['Fri 4:05 pm', 'Found 9 past candidates for Backend Developer'], ['Thu 2:30 pm', 'Found 4 past candidates for Business Analyst']],
    followups: [['6:40 am', '5 drafts prepared for Priya'], ['Fri 6:00 pm', 'Neha sent 4 drafts, edited 1'], ['Fri 3:15 pm', 'Rahul skipped 1 nudge: candidate already replied']],
    joinwatch: [['6:40 am', 'New signal: Vikram Joshi, no reply for 5 days'], ['Thu 9:00 am', 'New signal: Farhan Shaikh, last working day unconfirmed']],
    updates: [['6:40 am', 'Drafted updates for Acme, Zeta and Nova'], ['Mon 7 Dec', 'Meera sent 3 updates, edited 2 lines']],
    capture: [['9:05 am', 'Captured 5 fields from a call with Rohan Mehta'], ['8:40 am', 'Captured 4 fields from a WhatsApp thread with Deepa Raghavan']],
  }[id];
  return `<div class="detail">
    ${head(`<span class="chip">${ic(j.icon)}AI job</span><span class="t-sm c3">Runs for the whole team</span>`, j.name, j.did + '.')}
    <div class="facts" style="grid-template-columns:1fr">
      <div class="fact"><div class="k">Waiting on a person</div><div class="v">${st.wait}</div></div>
      <div class="fact"><div class="k">Couldn't do</div><div class="v ${st.cant ? '' : 'c3'}" style="${st.cant ? '' : 'font-weight:400'}">${st.cant || 'Nothing this week'}</div></div>
    </div>
    <div><div class="sect-label">Autonomy</div>
      <div class="seg" role="group" aria-label="Autonomy for ${j.name}">${['Suggest', 'Draft', 'Act'].map((l) => `<button data-act="auto" data-job="${id}" data-v="${l}" aria-pressed="${lvl === l}" ${l === 'Act' && outward ? 'disabled title="Available later"' : ''} style="${l === 'Act' && outward ? 'opacity:.5;cursor:not-allowed' : ''}">${l}${l === 'Act' && outward ? '<span class="t-xs c3" style="font-weight:400">Available later</span>' : ''}</button>`).join('')}</div>
      <p class="t-sm c3" style="margin:12px 0 0">${outward ? 'Anything that reaches a candidate or client stays at Draft: a person reads and sends it.' : id === 'screening' ? 'Ranking runs on its own because it\'s reversible. Screening never rejects anyone.' : 'This is internal and reversible, so it runs on its own and only flags things to people.'}</p></div>
    <div><div class="sect-label">History</div><ul class="signals">${trail.map(([t, x]) => `<li><span class="t-sm">${x}</span><span class="t-xs c3 num">${t}</span></li>`).join('')}</ul></div>
  </div>`;
}

function dClient(id) {
  if (id === 'acme' && !S.reassigned) return dSlip();
  const c = client(id), rs = D.roles.filter((r) => r.client === id), [tone, label, why] = clientStatus(id);
  const st = ['Screened', 'Submitted', 'Interviewing', 'Offered'];
  return `<div class="detail">
    ${head(`<span class="chip ${tone}"><span class="dot"></span>${label}</span><span class="t-sm c3">${c.contact}, ${c.contactRole}</span>`, c.name, why)}
    <div class="cap">${rs.map((r) => `<div class="cap-row" style="grid-template-columns:1fr auto">
      <span><span class="w5">${r.title}</span><br><span class="t-xs c3">${person(r.owner).first} · deadline ${r.deadline} · ${lakh(r.fee)} fee</span></span>
      <span class="t-xs c3 num" style="text-align:right">${funnel(r.id).slice(1, 5).map((v, i) => `${st[i]} <b style="color:var(--ink)">${v}</b>`).join(' · ')}</span></div>`).join('')}</div>
    ${D.updates.find((u) => u.client === id) ? `<div class="actions"><button class="btn" data-act="open" data-id="upd-${D.updates.find((u) => u.client === id).id}">${ic('bx-envelope')}Weekly update</button></div>` : ''}
  </div>`;
}

function dPerson(pid) {
  if (S.layout === 2 && S.role === 'manager') return personPanel(pid);
  const p = person(pid), rs = D.roles.filter((r) => r.owner === pid), [tone, label] = loadState(pid);
  return `<div class="detail">
    ${head(`<span class="chip ${tone}"><span class="dot"></span>${label}</span><span class="t-sm c3 num">${openings(pid)} openings across ${rolesOf(pid)} roles</span>`, p.name, 'Load counts open openings. Hirebit doesn\'t track calls, time or activity per person.')}
    <div class="cap">${rs.map((r) => `<div class="cap-row" style="grid-template-columns:1fr auto"><span><span class="w5">${r.title}</span><br><span class="t-xs c3">${client(r.client).name} · ${r.openings} opening${r.openings > 1 ? 's' : ''}</span></span><span class="t-xs c3">${r.deadline === 'Filled' ? 'In Join watch' : 'Due ' + r.deadline}</span></div>`).join('')}
    ${pid === 'rahul' && S.reassigned === true ? `<div class="cap-row" style="grid-template-columns:1fr auto"><span><span class="w5">Java Developer, opening 3</span><br><span class="t-xs c3">Acme Fintech · moved from Priya today</span></span><span class="t-xs c3">Due 18 Dec</span></div>` : ''}</div>
  </div>`;
}

function parseQ(q) {
  const chips = [];
  const s = q.toLowerCase();
  const skill = ['java', 'python', 'devops', 'ux', 'sql'].find((k) => s.includes(k));
  if (skill) chips.push(['Skill', skill[0].toUpperCase() + skill.slice(1)]);
  const loc = ['pune', 'mumbai', 'bengaluru', 'nashik'].find((k) => s.includes(k));
  if (loc) chips.push(['Location', loc[0].toUpperCase() + loc.slice(1)]);
  const m = s.match(/(\d+)\s*days?/);
  if (m) chips.push(['Notice', `${m[1]} days or less`]);
  return chips;
}
function dSearch() {
  const sr = S.search;
  const nd = (n) => n === 'Immediate' ? 0 : n ? parseInt(n, 10) : null;
  const has = (k) => sr.chips.find((c) => c[0] === k);
  let pool = D.shortlist;
  const skill = has('Skill');
  if (skill && skill[1] !== 'Java') pool = [];
  if (has('Location')) pool = pool.filter((c) => c.loc === has('Location')[1]);
  const limit = has('Notice') ? parseInt(has('Notice')[1], 10) : null;
  const missing = limit != null ? pool.filter((c) => nd(c.notice) == null) : [];
  if (limit != null) pool = pool.filter((c) => nd(c.notice) != null && nd(c.notice) <= limit);
  return `<div class="detail">
    <div><div class="sect-label">You asked</div><div class="t-head">"${esc(sr.q)}"</div></div>
    <div><div class="sect-label">Read as</div><div class="reasons" style="gap:6px">${sr.chips.map(([k, v], i) => `<span class="chip out" style="height:28px;padding:0 6px 0 10px"><span class="c3">${k}:</span> ${v}<button class="icon-btn" style="width:20px;height:20px" aria-label="Remove ${k}" data-act="rmchip" data-i="${i}">${ic('bx-x')}</button></span>`).join('') || '<span class="t-sm c3">No filters understood. Try a skill, a city or a notice period.</span>'}</div></div>
    <div><div class="sect-label">${pool.length} candidates in your database</div>
      <div class="cap">${pool.map((c) => `<div class="cap-row" style="grid-template-columns:auto 1fr auto auto">${cav(c.name, 'sm')}<span><span class="w5">${c.name}</span><br><span class="t-xs c3">${c.exp} yrs · ${c.loc} · ${c.src}</span></span><span class="t-sm num">${c.notice}</span><span class="t-xs c3">Java Developer</span></div>`).join('') || '<div class="cap-row c3" style="grid-template-columns:1fr">No matches. Remove a filter to widen.</div>'}</div></div>
    ${missing.length ? `<div class="t-sm c3" style="display:flex;gap:8px;align-items:center">${ic('bx-help-circle')}${missing.length} more match everything else but have no notice period on file: ${missing.map((c) => c.name).join(', ')}.</div>` : ''}
  </div>`;
}

/* ---------------- shortlist sheet (flow 1) ---------------- */
function slSheet() {
  const list = D.shortlist.slice(0, javaStrong());
  const i = Math.min(S.sl.idx, list.length - 1);
  const c = list[i];
  const decided = Object.keys(S.sl.dec).length;
  if (S.sl.confirmed) return {
    head: `<div class="grow"><div class="t-head">Java Developer shortlist</div><div class="t-xs c3">Acme Fintech</div></div><button class="icon-btn" data-act="close" aria-label="Close">${ic('bx-x')}</button>`,
    body: `<div class="empty"><div class="ring">${ic('bx-check')}</div><h2 class="t-title" style="margin:0">Shortlist confirmed: ${slShortlisted()} candidates</h2>
      <p class="c2" style="max-width:460px;margin:8px auto 0">${Object.keys(S.sl.reasons).length ? `You corrected Screening ${Object.keys(S.sl.reasons).length} time${Object.keys(S.sl.reasons).length > 1 ? 's' : ''}. It will use that for Java Developer only.` : 'Screening\'s ranking matched your calls.'} The dashboard count is updated.</p>
      <div class="actions" style="justify-content:center;margin-top:24px">${S.sl.submitted ? `<span class="chip green"><span class="dot"></span>Submitted by you</span>` : `<button class="btn primary lg" data-act="submitjava">${ic('bx-send')}Prepare client submission</button>`}<button class="btn lg" data-act="close">Back to dashboard</button></div></div>`,
    foot: '',
  };
  const dec = S.sl.dec[c.id];
  const reason = S.sl.reasons[c.id];
  const mh = c.m.map((v, k) => `<li class="${v === 1 ? 'yes' : v === 0 ? 'no' : 'unk'}">${ic(v === 1 ? 'bx-check-circle' : v === 0 ? 'bx-x-circle' : 'bx-help-circle')}<span>${D.mustHaves[k]}${v == null ? ' <span class="c3">(not in CV)</span>' : ''}</span><span></span></li>`).join('');
  return {
    head: `<div class="grow"><div class="t-head">Java Developer shortlist</div><div class="t-xs c3">Acme Fintech · ${list.length} strong · ${decided} decided</div></div>
      <div class="prog" style="width:160px"><i style="width:${(decided / list.length) * 100}%"></i></div>
      <button class="icon-btn" data-act="close" aria-label="Close">${ic('bx-x')}</button>`,
    body: `<div class="sl">
      <div class="sl-list" role="listbox" aria-label="Candidates">${list.map((x, k) => `<button class="sl-item" role="option" aria-selected="${k === i}" data-act="slgo" data-i="${k}"><span class="nm">${x.name}</span><span class="sb">${x.exp} yrs · ${x.notice || 'notice unknown'} · ${x.loc}</span><span class="st">${S.sl.dec[x.id] === 's' ? '<span class="decision s">Kept</span>' : S.sl.dec[x.id] === 'r' ? `<span class="decision ${S.sl.reasons[x.id] ? 'o' : 'r'}">Passed</span>` : '<span class="t-xs c3">Strong</span>'}</span></button>`).join('')}
        <div class="t-xs c3" style="padding:12px">31 maybe are next, after these.</div></div>
      <div class="sl-main" data-slmain>
        <div class="detail">
          ${head(`<span class="chip orange">${AI}Screening: strong match</span><span class="t-sm c3">${c.src}</span>`, c.name, `${c.exp} years · ${c.loc} · notice ${c.notice || '<span class="missing">not in CV</span>'}`)}
          <div class="suggest"><div class="lead">${AI}<span>${c.why}</span></div></div>
          <div><div class="sect-label">Must-haves</div><ul class="checks">${mh}</ul></div>
          <div class="facts">
            <div class="fact"><div class="k">Current CTC</div><div class="v ${c.cur ? '' : 'missing'}">${c.cur ? lakh(c.cur) : 'Missing'}</div></div>
            <div class="fact"><div class="k">Expected CTC</div><div class="v ${c.exp_ctc ? '' : 'missing'}">${c.exp_ctc ? lakh(c.exp_ctc) : 'Missing'}</div></div></div>
          ${S.sl.ev ? `<div><div class="sect-label">Evidence from the CV</div><div class="cv">"…${c.line.replace(/(Spring Boot|Spring|microservices|Microservices|Java \d+|Kafka|SQL|MySQL|PostgreSQL)/, '<mark>$1</mark>')}…"</div><div class="t-xs c3" style="margin-top:8px">Page 1, experience section · source ${c.src}</div></div>` : `<button class="link" data-act="slev" style="align-self:flex-start">${ic('bx-show')}Show evidence</button>`}
          ${S.sl.pending === c.id ? `<div class="well" style="padding:16px"><div class="sect-label">Screening marked ${c.name.split(' ')[0]} strong. Why pass?</div><div class="reasons">${['Wrong skill read', 'Notice too long', 'Salary mismatch', 'Other'].map((r, k) => `<button data-act="slreason" data-v="${r}">${r}</button>`).join('')}</div><div class="t-xs c3" style="margin-top:12px">Screening will use this for Java Developer only.</div></div>` : ''}
          ${reason ? `<div class="chip orange" style="align-self:flex-start">${ic('bx-revision')}You corrected Screening: ${reason}</div>` : ''}
          ${dec ? `<div class="chip ${dec === 's' ? 'green' : ''}" style="align-self:flex-start"><span class="dot"></span>${dec === 's' ? 'Kept on the shortlist' : 'Passed, still in the database'}</div>` : ''}
        </div>
      </div></div>`,
    foot: `<span style="flex:1"></span>
      <button class="btn" data-act="sldec" data-v="r">Pass</button><button class="btn" data-act="sldec" data-v="s">Keep</button>
      <button class="btn primary" data-act="slconfirm" ${slShortlisted() ? '' : 'disabled'}>Confirm shortlist (${slShortlisted()})</button>`,
  };
}

/* ---------------- drawer ---------------- */
function renderDrawer() {
  const dr = $('#drawer'), sc = $('#scrim');
  if (!S.drawer) { dr.classList.remove('on'); sc.classList.remove('on'); dr.setAttribute('aria-hidden', 'true'); return; }
  dr.setAttribute('aria-hidden', 'false');
  let h, b, f = '';
  if (S.drawer.type === 'shortlist-sheet') {
    dr.classList.add('wide');
    const s = slSheet(); h = s.head; b = s.body; f = s.foot;
    $('#drawer').innerHTML = `<div class="drawer-head">${h}</div><div class="drawer-body" style="padding:0;overflow:hidden">${b}</div>${f ? `<div class="drawer-foot">${f}</div>` : ''}`;
  } else {
    dr.classList.remove('wide');
    const it = findItem(S.drawer.id);
    if (!it) { closeDrawer(); return; }
    const titles = { job: 'AI job', client: 'Client', person: 'Team', search: 'Search', update: 'Client update', draft: 'Draft', capture: 'Call capture', join: 'Join watch', slip: 'Client role', nopipe: 'Client role', shortlist: 'Screening', rediscover: 'Rediscover', call: 'Call list', unread: 'Screening', low: 'Screening' };
    $('#drawer').innerHTML = `<div class="drawer-head"><div class="grow t-sm c3">${titles[it.type] || ''}</div><button class="icon-btn" data-act="close" aria-label="Close">${ic('bx-x')}</button></div><div class="drawer-body">${detailHTML(it)}</div>`;
  }
  if (!dr.classList.contains('on')) { void dr.offsetWidth; dr.classList.add('on'); sc.classList.add('on'); }
}
function openDrawer(id) {
  const was = !!S.drawer;
  S.drawer = { id, type: id === 'shortlist-sheet' ? 'shortlist-sheet' : 'item' };
  renderDrawer();
  if (!was) setTimeout(() => $('#drawer .icon-btn[data-act="close"]')?.focus({ preventScroll: true }), 60);
}
function closeDrawer() { S.drawer = null; S.editing = null; renderDrawer(); }

/* ================= Version 2: React Bits style =================
   Vanilla versions of React Bits components: BlurText, CountUp, SpotlightCard,
   AnimatedList, and ShinyText. Written here, not copied. */
const blurText = (s) => s.split(' ').map((w, k) => `<span class="bw" style="--i:${k}">${w}</span>`).join(' ');
const countUp = (n, dec = 0) => `<span class="cu num" data-count="${n}" data-dec="${dec}">${Number(n).toFixed(dec)}</span>`;
const bitsSub = () => empty() ? since()
  : S.role === 'manager'
    ? `430 Java applicants ranked and 3 client updates drafted since Friday. Your priorities are ready.`
    : `${S.mode === 'working' ? `${S.progress} of 430 applicants ranked so far` : '430 applicants ranked'}, 2 calls captured and 5 messages drafted since Friday. Your priorities are ready.`;
// version 2 names each group by what you do with it
const BITS_LABEL = { Decide: 'Decisions to make', 'Ready for you': 'Ready to review', 'Call first': 'People to follow up', Confirm: 'Facts to confirm' };
// One plain line per group, shown when the pointer is on its header
const BITS_HINT = { Decide: 'Only you can make these calls', Approve: 'Nothing leaves without you', 'Ready for you': 'Prepared overnight', 'Call first': 'Ranked by readiness', Confirm: 'Heard on calls, not yet confirmed' };
const bitsLabel = (g) => g === 'Approve' ? (S.role === 'manager' ? 'Updates to approve' : 'Messages to approve') : BITS_LABEL[g] || g;
const GROUP_ICON = { Decide: 'bx-flag', Approve: 'bx-check-double', 'Ready for you': 'bx-sun', 'Call first': 'bx-phone', Confirm: 'bx-list-check' };
const visibleItems = () => ((S.layout === 2 || S.layout === 4) && S.filter ? items().filter((i) => i.group === S.filter) : items());

const FEE_LABEL = { slip: ['Java Developer', 'Acme Fintech'], join: ['Vikram Joshi', 'DevOps Engineer, Orbit'], nopipe: ['Data Analyst', 'Orbit Systems'] };
function bitsTiles(all) {
  const mgr = S.role === 'manager';
  const groups = mgr ? ['Decide', 'Approve'] : ['Ready for you', 'Call first', 'Approve', 'Confirm'];
  const t = groups.map((g) => {
    const c = all.filter((i) => i.group === g).length, on = S.filter === g;
    return `<button class="tile spot ${on ? 'on' : ''}" data-act="filter" data-g="${g}" aria-pressed="${on}" ${c ? '' : 'disabled'}>
      <span class="tile-top">${ic(GROUP_ICON[g])}<span>${bitsLabel(g)}</span>${on ? `<span class="tile-x">${ic('bx-x')}</span>` : ''}</span>
      <span class="tile-n">${countUp(c)}</span>
      <span class="tile-sub">${GROUP_ASIDE[g]}</span></button>`;
  });
  if (mgr) {
    const fee = all.reduce((s, i) => s + (i.fee || 0), 0);
    // Offers yet to join: the count is Join watch, the chip is only what carries risk signals today
    const risky = vikramOpen();
    t.push(`<${risky ? 'button data-act="pick" data-id="join"' : 'div'} class="tile spot ${risky ? '' : 'info'}"><span class="tile-top">${ic('bx-shield-quarter')}<span>Offers to watch</span></span><span class="tile-n">${countUp(D.join.length)}<span class="of">yet to join</span></span><span class="tile-sub">${risky ? `<span class="chip amber"><span class="dot"></span>1 at risk</span> Vikram Joshi` : 'None at risk this morning'}</span></${risky ? 'button' : 'div'}>`);
    // Fees at stake: the total is the sum of the decisions' own fees, so the breakdown is exact
    const parts = all.filter((i) => i.fee);
    t.push(`<div class="tile-wrap"><button class="tile spot ${S.feeOpen ? 'on' : ''}" data-act="feebreak" aria-expanded="${!!S.feeOpen}" ${parts.length ? '' : 'disabled'}><span class="tile-top">${ic('bx-wallet')}<span>Fees at stake</span>${parts.length ? `<span class="tile-x">${ic(S.feeOpen ? 'bx-chevron-up' : 'bx-chevron-down')}</span>` : ''}</span><span class="tile-n">₹${countUp(fee, fee % 1 ? 1 : 0)}L</span>${parts.length ? `<span class="fee-bar">${parts.map((i, k) => `<i style="flex:${i.fee};--o:${1 - k * 0.3}"></i>`).join('')}</span>` : ''}<span class="tile-sub">${parts.length ? `Across ${parts.length} ${parts.length === 1 ? 'decision' : 'decisions'}. See breakdown` : 'Nothing at stake right now'}</span></button>
      ${S.feeOpen && parts.length ? `<div class="fee-pop" role="dialog" aria-label="Fees at stake">${parts.map((i, k) => `<button class="fee-row" data-act="pick" data-id="${i.id}"><i class="fee-sw" style="--o:${1 - k * 0.3}"></i><span class="fee-txt"><span class="w6">${(FEE_LABEL[i.id] || [i.title])[0]}</span><span class="c3">${(FEE_LABEL[i.id] || ['', ''])[1]}</span></span><span class="chip ${i.chip[0]}"><span class="dot"></span>${i.chip[1]}</span><span class="num w6">${lakh(i.fee)}</span></button>`).join('')}<div class="fee-foot"><span>Total</span><span class="num w6">${lakh(fee)}</span></div><div class="fee-note">${ic('bx-calculator')}Each role's placement fee, from its client agreement.</div></div>` : ''}</div>`);
  }
  return t.join('');
}

/* One event, two views. Each fact lives once; the manager sees its business
   side, the recruiter sees the task. The detail pane names the other side. */
const roleOwner = (rid) => D.roles.find((r) => r.id === rid)?.owner;
function twinOf(i) {
  if (!i) return null;
  if (S.role === 'manager') {
    if (i.type === 'slip') return { p: 'priya', as: 'Task', title: S.mode === 'working' ? `Review the ${javaStrong()} strong Java candidates so far` : 'Review 12 strong Java candidates and submit to Acme', sub: `Her load: ${openings('priya')} openings, stretched` };
    if (i.type === 'join') return { p: 'priya', as: 'Follow-up', title: 'Call Vikram Joshi, first on her call list', sub: 'A join check-in is drafted for her to send' };
    if (i.type === 'nopipe') return { p: 'neha', as: 'Task', title: 'Find Data Analyst candidates for Orbit', sub: `0 active after 6 days. Her load: ${openings('neha')} openings` };
    if (i.type === 'update') {
      const u = D.updates.find((x) => x.id === i.ref); if (!u) return null;
      const per = {};
      u.lines.forEach((l) => { const o = roleOwner((l.t.match(/\{(\w+)\./) || [])[1]); if (o && o !== 'meera') per[o] = (per[o] || 0) + 1; });
      const ps = Object.keys(per); if (!ps.length) return null;
      return { ps, as: 'Read only', title: ps.length === 1 ? `${person(ps[0]).first} sees the lines from her own roles` : 'Each recruiter sees the lines from their own roles', sub: ps.map((p) => `${person(p).first}: ${per[p]} of ${u.lines.length} lines`).join(', ') };
    }
    return null;
  }
  if (i.type === 'shortlist') return S.reassigned === true ? { p: 'meera', as: 'Decided', title: 'Meera moved opening 3 to Rahul', sub: 'Openings 1 and 2 stay with you' }
    : S.reassigned === 'kept' ? { p: 'meera', as: 'Decided', title: 'Meera kept opening 3 with you', sub: 'It goes back to her on Wednesday if nothing is submitted' }
    : { p: 'meera', as: 'Decision', title: 'Java opening 3 is 9 days late, ₹4.2L at stake', sub: `She may move it to Rahul. Your load: ${openings('priya')} openings` };
  if ((i.type === 'call' && i.ref === 'k2') || (i.type === 'draft' && i.ref === 'd2')) return { p: 'meera', as: 'Joining risk', title: 'Vikram may not join Orbit, ₹3.6L fee at stake', sub: S.vikram === 'asked' ? 'She asked you to call him today' : '3 signals on Join watch' };
  return null;
}
function twinHTML(i) {
  const t = twinOf(i); if (!t) return '';
  const ps = (t.ps || [t.p]).map(person);
  return `<div class="twin"><span class="twin-avs">${ps.map((p) => av(p)).join('')}</span>
    <span class="twin-txt"><span class="twin-h"><span class="c3">${ps.length === 1 ? `In ${ps[0].first}'s view` : 'In the team\'s view'}</span><span class="chip">${t.as}</span></span><span class="w5">${t.title}</span><span class="c3">${t.sub}</span></span></div>`;
}

function layoutBits() {
  const mgr = S.role === 'manager';
  const all = items();
  const list = visibleItems();
  if (!list.find((i) => i.id === S.sel) && (!S.sel || S.justDone !== S.sel)) S.sel = list[0]?.id || null;
  const cur = list.find((i) => i.id === S.sel) || (S.justDone === S.sel ? findItem(S.sel) : null);
  const n = all.length;
  const headline = empty() || !n ? 'Nothing needs you this morning.' : `${n} ${n === 1 ? 'thing is' : 'things are'} ready for you.`;
  return `<div class="v2 enter">
    <header class="v2-hero">
      <div class="v2-eyebrow"><span class="shiny">${ic('bxs-magic-wand')}Prepared while you were away</span><span class="c3">${D.now.label} · ${D.now.time}</span></div>
      <h1 class="v2-title"><span class="c3 v2-hi">${blurText(greet() + '.')}</span><br>${blurText(headline)}</h1>
      <p class="v2-sub">${bitsSub()}</p>
    </header>
    ${empty() || !n ? emptyState() : `
    <div class="v2-tiles">${bitsTiles(all)}</div>
    <div class="v2-split">
      <section class="v2-list spot-plain">
        <div class="v2-list-head"><span class="w6">${S.filter ? bitsLabel(S.filter) : 'Everything'}</span><span class="c3 num">${list.length}</span>${S.filter ? `<button class="link" data-act="filter" data-g="${S.filter}">Show all</button>` : ''}</div>
        <div class="alist" role="listbox" aria-label="${S.filter ? bitsLabel(S.filter) : 'Everything'}">${list.map((i, k) => { const folded = !S.filter && S.fold[i.group]; return `${!S.filter && (k === 0 || list[k - 1].group !== i.group) ? `<div class="al-group al-item ${folded ? 'folded' : ''}" style="--i:${k}" role="presentation"><button class="alg" data-act="fold" data-g="${i.group}" aria-expanded="${!folded}"><i class="bx bxs-down-arrow alg-caret" aria-hidden="true"></i><span class="alg-t">${bitsLabel(i.group)}</span><span class="num">${list.filter((x) => x.group === i.group).length}</span>${BITS_HINT[i.group] ? `<span class="alg-hint">${BITS_HINT[i.group]}</span>` : ''}</button></div>` : ''}${folded ? '' : `<div class="al-item" style="--i:${k}">${rowHTML(i, { selectable: true })}</div>`}`; }).join('')}</div>
      </section>
      <section class="v2-detail">${cur ? `<div class="v2-list-head v2-detail-head"><span class="w6">${bitsLabel(cur.group)}</span>${list.findIndex((x) => x.id === cur.id) >= 0 ? `<span class="c3 num">${list.findIndex((x) => x.id === cur.id) + 1} of ${list.length}</span>` : ''}</div>` : ''}<div class="v2-detail-in">${cur ? `${S.justDone === S.sel && list.length ? `<div class="v2-next"><span class="c3">${ic('bx-check-circle')}Done</span><button class="btn quiet" data-act="next">Next ${ic('bx-right-arrow-alt')}</button></div>` : ''}${detailHTML(cur)}${S.justDone === S.sel ? '' : twinHTML(cur)}` : ''}</div></section>
    </div>
    <div class="v2-more">${mgr
      ? `${teamChart()}<section class="v2-card mg-card"><h3>This month<span class="aside">December placements</span></h3>${monthGauge()}</section>`
      : `<section class="v2-card td-card"><h3>Today<span class="aside">${D.interviews.filter((i) => i.owner === 'priya').length} interviews</span></h3>${todayLive()}</section><section class="v2-card ym-card"><h3>Your month<span class="aside">December</span></h3>${monthTargets()}</section>`}</div>`}
  </div>`;
}

/* ================= Version 3: the day, planned ================= */
const BUCKETS = [['now', 'Now', '9:30 am'], ['b11', 'Before 11 am', ''], ['b1', 'Before 1 pm', ''], ['aft', 'This afternoon', 'Until 6 pm']];
const EVENT_BUCKET = { '11:00 am': 'b11', '12:30 pm': 'b1', '3:00 pm': 'aft', '4:30 pm': 'aft' };
function bucketOf(i) {
  if (S.role === 'manager') return { slip: 'now', update: 'b11', nopipe: 'b1', join: 'b1' }[i.type] || 'aft';
  if (['shortlist', 'unread', 'low'].includes(i.type)) return 'now';
  if (i.type === 'call') return i.rank <= 2 ? 'b11' : 'b1';
  if (i.type === 'draft') { const w = i.chip?.[1] || ''; return /10:00/.test(w) ? 'now' : /morning/.test(w) ? 'b11' : 'aft'; }
  if (i.type === 'capture') return 'b11';
  return 'aft';
}
function dayEvent(ev) {
  const r = role(ev.role), who = S.role === 'manager' ? person(ev.owner) : null;
  return `<div class="v3-event"><span class="v3-ev-time num">${ev.time}</span><span class="v3-ev-bar"></span>
    <span style="min-width:0"><span class="w5">Interview · ${ev.name}</span><span class="t-sm c3" style="display:block">${r.title}, ${ev.round} · ${client(r.client).name}</span></span>
    ${who ? `<span class="v3-ev-who">${av(who)}<span class="t-xs c3">${who.first}</span></span>` : ''}</div>`;
}
function layoutDay() {
  const mgr = S.role === 'manager';
  const list = items();
  if (S.sel !== 'none' && !list.find((i) => i.id === S.sel)) S.sel = list[0]?.id || null;
  const evs = D.interviews.filter((e) => mgr || e.owner === 'priya');
  const glance = [[list.length, list.length === 1 ? 'thing for you' : 'things for you'], [evs.length, mgr ? 'team interviews today' : 'interviews today'],
    mgr ? [`${D.month.joined} of ${D.month.target}`, 'joined this month'] : [`${D.recruiterMonth.submissions + (S.sl.submitted ? slShortlisted() : 0)} of ${D.recruiterMonth.submissionsTarget}`, 'submissions this month']];
  const blocks = BUCKETS.map(([b, label, sub]) => {
    const its = list.filter((i) => bucketOf(i) === b), es = evs.filter((e) => EVENT_BUCKET[e.time] === b);
    if (!its.length && !es.length) return '';
    const isNow = b === 'now';
    return `<section class="v3-blk ${isNow ? 'now' : ''}">
      <div class="v3-when"><span class="w6">${label}</span>${sub ? `<span class="t-xs c3 num">${sub}</span>` : ''}</div>
      <div class="v3-rail" aria-hidden="true"><span class="v3-dot"></span></div>
      <div class="v3-items">
        ${its.map((i) => { const open = S.sel === i.id; return `<div class="v3-item ${open ? 'open' : ''}">${rowHTML(i, { chev: true })}${open ? `<div class="v3-detail">${detailHTML(i)}</div>` : ''}</div>`; }).join('')}
        ${es.map(dayEvent).join('')}
        ${!its.length && es.length ? '' : ''}
      </div>
    </section>`;
  }).join('');
  return `<div class="v3 enter">
    <header class="v3-head">
      <div>
        <div class="v3-date">Monday, 14 December</div>
        <h1 class="t-display-l" style="margin:0">${greet()}</h1>
        <p class="c2 v3-lede">${empty() || !list.length ? 'Nothing needs you this morning.' : mgr ? 'Your morning in the order it needs you. Team interviews sit on the same timeline.' : 'Your day, planned around your interviews. Start at the top and work down.'}</p>
      </div>
      <dl class="v3-glance">${glance.map(([v, l]) => `<div><dt class="num">${v}</dt><dd>${l}</dd></div>`).join('')}</dl>
    </header>
    <div class="v3-grid">
      <div class="v3-plan">${empty() || !list.length ? emptyState() : blocks}</div>
      <aside class="v3-aside">
        <section class="v3-card"><h3>${mgr ? 'This month' : 'Your month'}<span class="aside">December</span></h3>${monthBlock(true)}</section>
        ${mgr ? `<section class="v3-card"><h3>Team load<span class="aside">Openings</span></h3>${teamBlock(true)}</section>` : ''}
        <p class="t-xs c3 v3-hint">Click an open item to fold it.</p>
      </aside>
    </div>
  </div>`;
}

/* ================= shared motion helpers ================= */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function afterRender(root, quiet) {
  if (quiet || reduced()) return;
  root.querySelectorAll('[data-count]').forEach((el) => {
    const to = +el.dataset.count, dec = +el.dataset.dec || 0, t0 = performance.now(), dur = 900;
    el.textContent = (0).toFixed(dec);
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = (to * e).toFixed(dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
// SpotlightCard: the glow follows the pointer
document.addEventListener('pointermove', (e) => {
  const s = e.target.closest?.('.spot');
  if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('--mx', `${e.clientX - r.left}px`); s.style.setProperty('--my', `${e.clientY - r.top}px`); }
}, { passive: true });

/* ================= Version 4: workbench (Linear structure, shadcn parts) ================= */
const V4_GROUP_SHORT = { Decide: 'Decide', Approve: 'Approve', 'Ready for you': 'Review', 'Call first': 'Follow up', Confirm: 'Confirm' };
const V4_TEMPLATES = [
  { icon: 'bx-calendar-check', name: 'Interview reminders', desc: 'Drafts a WhatsApp reminder for every candidate the evening before their interview.', from: ['bx-calendar', 'Interview booked'], to: ['bxl-whatsapp', 'Draft reminder'], cat: 'Candidates' },
  { icon: 'bx-time', name: 'Stale pipeline alert', desc: 'Flags any role with no new submission in 5 working days, with the reason it found.', from: ['bx-time-five', 'Daily'], to: ['bx-flag', 'Flag on Today'], cat: 'Pipeline' },
  { icon: 'bx-receipt', name: 'Offer follow-up', desc: 'Checks in with candidates 3 days after an offer and captures what they say.', from: ['bx-check-shield', 'Offer accepted'], to: ['bx-message-rounded-dots', 'Draft check-in'], cat: 'Candidates' },
  { icon: 'bx-bar-chart-alt-2', name: 'Weekly team digest', desc: 'Sums up submissions, interviews and joins per recruiter every Friday evening.', from: ['bx-calendar-week', 'Weekly'], to: ['bx-envelope', 'Draft digest'], cat: 'Reporting' },
];
const V4_FLOW = {
  screening: [['bx-user-plus', 'New applicant'], ['bx-filter-alt', 'Rank against must-haves']],
  rediscover: [['bx-briefcase', 'New role'], ['bx-history', 'Search your database']],
  followups: [['bx-time-five', 'No reply in 2 days'], ['bx-message-rounded-dots', 'Draft a message']],
  joinwatch: [['bx-check-shield', 'Offer accepted'], ['bx-shield-quarter', 'Watch until joining']],
  updates: [['bx-calendar-week', 'Every Monday'], ['bx-envelope', 'Draft client update']],
  capture: [['bx-phone-call', 'Call or chat ends'], ['bx-list-check', 'Pull out the facts']],
};
const V4_DESC = { screening: 'Ranks new applicants against each job\'s must-haves.', rediscover: 'Finds past candidates in your database for open roles.', followups: 'Writes reminders and confirmations for you to send.', joinwatch: 'Flags accepted offers that show signs of not joining.', updates: 'Drafts the weekly client email from live pipelines.', capture: 'Pulls notice, CTC and offers out of calls and chats.' };

function renderSide4() {
  const mgr = S.role === 'manager', all = items();
  const drafts = mgr ? updatesWaiting().length : draftsWaiting('priya').length;
  const auto = S.page === 'automations';
  const nav = (icon, label, opts = {}) => `<button class="v4-nav ${opts.on ? 'on' : ''}" ${opts.act || `data-act="toast" data-msg="${label} is outside the dashboard redesign"`} ${opts.on ? 'aria-current="page"' : ''}>${ic(icon)}<span class="trunc">${label}</span>${opts.count ? `<span class="v4-count">${opts.count}</span>` : ''}</button>`;
  const sec = (label, body) => `<div class="v4-sec"><div class="v4-sec-h">${label}${ic('bxs-down-arrow')}</div>${body}</div>`;
  const yours = mgr
    ? sec('Your team', ['priya', 'neha', 'rahul'].map((p) => { const ls = loadState(p); return `<button class="v4-nav" data-act="open" data-id="person-${p}">${av(person(p), 'xs')}<span class="trunc">${person(p).first}</span><span class="v4-load ${ls[0]}" title="${ls[1]}">${openings(p)}</span></button>`; }).join(''))
    : sec('Interviews today', D.interviews.filter((i) => i.owner === 'priya').map((i) => `<button class="v4-nav" data-act="toast" data-msg="${i.name}, ${role(i.role).title}, ${i.round} at ${i.time}">${cav(i.name, 'xs')}<span class="trunc">${i.name}</span><span class="v4-count">${i.time.replace(':00', '').replace(' am', 'a').replace(' pm', 'p')}</span></button>`).join(''));
  const m = mgr ? [D.month.joined, D.month.target, 'joined'] : [D.recruiterMonth.submissions + (S.sl.submitted ? slShortlisted() : 0), D.recruiterMonth.submissionsTarget, 'submissions'];
  $('#side').innerHTML = `
    <div class="v4-rail">
      <button class="v4-ws" data-act="toast" data-msg="Workspace switching is outside this prototype" aria-label="Northlane Talent">NT</button>
      <button class="v4-ri ${auto ? '' : 'on'}" data-act="v4page" data-p="today" aria-label="Today">${ic('bx-home-alt-2')}</button>
      <button class="v4-ri" data-act="toast" data-msg="3 notifications: Kavya replied, 2 calls captured" aria-label="Inbox">${ic('bx-bell')}<span class="pip"></span></button>
      <button class="v4-ri" data-act="v4search" aria-label="Search">${ic('bx-search')}</button>
      <button class="v4-ri ${auto ? 'on' : ''}" data-act="v4page" data-p="automations" aria-label="Automations">${ic('bx-bot')}</button>
      <span class="grow"></span>
      <button class="v4-ri" data-act="toast" data-msg="Help is outside this prototype" aria-label="Help">${ic('bx-help-circle')}</button>
      <span class="v4-me" title="${me().name}">${av(me())}</span>
    </div>
    <div class="v4-panel">
      <div class="v4-ph"><span class="w5">Northlane</span><span class="grow"></span><button class="v4-ib" data-act="toast" data-msg="Workspace menu is outside this prototype" aria-label="More">${ic('bx-dots-horizontal-rounded')}</button><button class="v4-ib out" data-act="toast" data-msg="New role opens here" aria-label="New role">${ic('bx-edit')}</button></div>
      <form class="v4-search" role="search" data-search>${ic('bx-search')}<input id="q" name="q" autocomplete="off" placeholder="Ask Hirebit" aria-label="Search in plain words"><span class="kbd">/</span></form>
      <div class="v4-sec">
        ${nav('bx-sun', 'Today', { on: !auto, act: 'data-act="v4page" data-p="today"', count: all.length || '' })}
        ${nav('bx-message-square-detail', mgr ? 'Client updates' : 'Drafts', { count: drafts || '', act: `data-act="v4filter" data-g="Approve"` })}
        ${nav('bx-calendar', 'Calendar')}
      </div>
      ${sec('Favorites', `${nav('bx-star', 'Java Developer', { act: `data-act="open" data-id="${mgr ? (S.reassigned ? 'client-acme' : 'slip') : (S.sl.submitted ? 'client-acme' : 'shortlist')}"` })}${nav('bx-buildings', 'Acme Fintech', { act: 'data-act="open" data-id="client-acme"' })}`)}
      ${sec('Workspace', `${nav('bx-columns', 'Boards')}${nav('bx-data', 'Database')}${nav('bx-envelope', 'Emails')}${nav('bx-buildings', 'Clients')}${nav('bx-bot', 'Automations', { on: auto, act: 'data-act="v4page" data-p="automations"' })}`)}
      ${yours}
      <div class="v4-foot">
        <div class="v4-month"><div class="v4-month-t"><span>December</span><span class="num"><b class="w6">${m[0]}</b> of ${m[1]} ${m[2]}</span></div><div class="v4-bar"><i style="width:${Math.min(100, (m[0] / m[1]) * 100)}%"></i></div></div>
        <div class="caption">Prototype with fictional data, designed in 2026.</div>
      </div>
    </div>`;
}

function v4Row(i) {
  const sel = S.sel === i.id;
  const lead = i.type === 'call' ? cav(i.name, 'xs') : `<span class="v4-ico ${i.tone || ''}">${ic(i.icon)}</span>`;
  const st = i.chip && !(i.chip[1] === SRC[i.type]) ? `<span class="chip ${i.chip[0]} sm">${i.chip[0] ? '<span class="dot"></span>' : ''}${esc(i.chip[1])}</span>` : '';
  return `<button class="v4-row" data-act="open" data-id="${i.id}" role="option" aria-selected="${sel}">
    <span class="v4-r1"><span class="trunc">${i.type === 'call' ? `<span class="c3 num">${i.rank}.</span> ` : ''}${esc(i.title)}</span>${i.fee ? `<span class="num v4-fee">${lakh(i.fee)}</span>` : SRC[i.type] ? `<span class="v4-src">${SRC[i.type]}</span>` : ''}</span>
    <span class="v4-r2">${lead}<span class="trunc">${meta(i.sub)}</span>${st}</span>
  </button>`;
}

function v4Props(i) {
  const pills = [];
  if (i.chip) pills.push(`<span class="v4-pill">${i.chip[0] ? `<span class="dot ${i.chip[0]}"></span>` : ''}${esc(i.chip[1])}</span>`);
  if (i.group) pills.push(`<span class="v4-pill">${ic(GROUP_ICON[i.group] || 'bx-circle')}${bitsLabel(i.group)}</span>`);
  pills.push(`<span class="v4-pill">${av(me(), 'xs')}${me().name}</span>`);
  if (i.fee) pills.push(`<span class="v4-pill">${ic('bx-wallet')}${lakh(i.fee)} fee</span>`);
  if (SRC[i.type]) pills.push(`<span class="v4-pill">${ic('bxs-magic-wand')}${SRC[i.type]}</span>`);
  else pills.push(`<span class="v4-pill">${ic('bx-calculator')}Calculated</span>`);
  return `<div class="v4-props">${pills.join('')}</div>`;
}

function v4Activity(i) {
  const src = SRC[i.type];
  const ev = [];
  if (src) ev.push([ic('bxs-magic-wand'), `<b class="w5">${src}</b> prepared this`, D.now.lastLook.startsWith('Friday') ? 'overnight' : '']);
  else ev.push([ic('bx-calculator'), '<b class="w5">Hirebit</b> calculated this from live pipelines', D.now.time]);
  ev.push([av(me(), 'xs'), `<b class="w5">${me().first}</b> opened it`, 'now']);
  return `<div class="v4-act">
    <div class="v4-act-h">Activity</div>
    ${ev.map(([a, t, w]) => `<div class="v4-ev">${a}<span>${t}</span>${w ? `<span class="c3">· ${w}</span>` : ''}</div>`).join('')}
    <form class="v4-note" data-v4note><textarea rows="2" placeholder="Leave a note, or ask Hirebit about this" aria-label="Note"></textarea><div class="v4-note-b"><button type="button" class="v4-ib" data-act="toast" data-msg="Attachments are outside this prototype" aria-label="Attach">${ic('bx-paperclip')}</button><button class="v4-ib out" aria-label="Send">${ic('bx-up-arrow-alt')}</button></div></form>
  </div>`;
}

function v4Automations() {
  const tab = S.v4tab || 'running';
  const jobs = D.jobs.filter((x) => S.role === 'manager' || x.id !== 'updates');
  const lvl = (id) => S.autonomy?.[id] || 'Draft';
  const card = (icon, name, desc, flow, right, attr) => `<button class="v4-card" ${attr}>
    <span class="v4-card-top"><span class="v4-card-ic">${ic(icon)}</span>${right}</span>
    <span class="v4-card-n">${name}</span><span class="v4-card-d">${desc}</span>
    <span class="v4-flow">${ic(flow[0][0])}${flow[0][1]}${ic('bx-right-arrow-alt', 'arr')}${ic(flow[1][0])}${flow[1][1]}</span></button>`;
  return `<div class="v4-main v4-page">
    <div class="v4-bar-h"><span class="w5">Automations</span></div>
    <div class="v4-page-body"><div class="v4-page-in">
      <div class="v4-create"><div><h2>Create an automation</h2><p>Describe the busywork. Hirebit drafts the automation, and you check it before it runs.</p></div><button class="btn" data-act="toast" data-msg="A blank automation opens here">Start fresh</button></div>
      <form class="v4-prompt" data-v4prompt><textarea rows="3" placeholder="Ask Hirebit to build an automation for you, for example: remind candidates the day before their interview" aria-label="Describe an automation"></textarea><div class="v4-note-b"><button type="button" class="v4-ib" data-act="toast" data-msg="Attachments are outside this prototype" aria-label="Attach">${ic('bx-paperclip')}</button><button class="v4-ib dark" aria-label="Build">${ic('bx-up-arrow-alt')}</button></div></form>
      <div class="v4-tabs" role="tablist">${[['running', 'Running', jobs.length], ['templates', 'Templates', V4_TEMPLATES.length]].map(([k, l, n]) => `<button role="tab" aria-selected="${tab === k}" data-act="v4tab" data-t="${k}">${l}<span class="c3 num">${n}</span></button>`).join('')}</div>
      <div class="v4-cards">${tab === 'running'
        ? jobs.map((x) => card(x.icon, x.name, V4_DESC[x.id], V4_FLOW[x.id], `<span class="v4-pill sm">${lvl(x.id) === 'Act' ? ic('bx-play-circle') : ic('bx-edit-alt')}${lvl(x.id) === 'Act' ? 'Acts' : 'Drafts for you'}</span>`, `data-act="open" data-id="job-${x.id}"`)).join('')
        : V4_TEMPLATES.map((t) => card(t.icon, t.name, t.desc, [t.from, t.to], `<span class="v4-pill sm">${t.cat}</span>`, `data-act="toast" data-msg="${t.name}: you'd review the steps before it runs"`)).join('')}</div>
      <p class="v4-fine">${ic('bx-lock-alt')}Automations only draft or flag. Nothing reaches a candidate or client until someone on your team sends it.</p>
    </div></div>
  </div>`;
}

function layoutLin() {
  if (S.page === 'automations') return `<div class="v4 enter">${v4Automations()}</div>`;
  const mgr = S.role === 'manager', all = items(), list = visibleItems();
  if (!list.find((i) => i.id === S.sel) && (!S.sel || S.justDone !== S.sel)) S.sel = list[0]?.id || null;
  let cur = list.find((i) => i.id === S.sel) || (S.justDone === S.sel ? findItem(S.sel) : null);
  // A finished item drops out of the list; keep its title and labels for the Done bar
  if (cur && !cur.title && S.v4cur?.id === cur.id) cur = S.v4cur;
  if (cur?.title) S.v4cur = cur;
  const groups = [...new Set(all.map((i) => i.group))];
  const k = list.findIndex((i) => i.id === S.sel);
  let body = cur ? detailHTML(cur) : '';
  if (cur) body = /<h2 class="t-title">[\s\S]*?<\/h2>/.test(body) ? body.replace(/(<h2 class="t-title">[\s\S]*?<\/h2>)/, `$1${v4Props(cur)}`) : v4Props(cur) + body;
  const summary = empty() ? since() : mgr ? '430 Java applicants ranked and 3 client updates drafted since Friday.' : `${S.mode === 'working' ? `${S.progress} of 430` : '430'} applicants ranked, 2 calls captured and 5 messages drafted since Friday.`;
  return `<div class="v4 enter">
    ${S.mode === 'day1' ? `<div class="v4-main"><div class="v4-bar-h"><span class="w5">Today</span></div><div class="v4-page-body">${day1()}</div></div>` : empty() || !all.length ? `<div class="v4-main"><div class="v4-bar-h"><span class="w5">Today</span><span class="c3">${D.now.label}</span></div><div class="v4-page-body" style="display:grid;place-items:center">${emptyState()}</div></div>` : `
    <section class="v4-list" aria-label="Today">
      <div class="v4-bar-h"><span class="w5">Today</span><span class="c3">${D.now.label}</span><span class="grow"></span><button class="v4-ib" data-act="toast" data-msg="Filters are outside this prototype" aria-label="Filter">${ic('bx-filter')}</button><button class="v4-ib" data-act="toast" data-msg="Display options are outside this prototype" aria-label="Display options">${ic('bx-slider')}</button></div>
      <div class="v4-hello"><div class="w6">${greet()}.</div><div class="c3">${summary} ${all.length} ${all.length === 1 ? 'thing is' : 'things are'} ready for you.</div></div>
      <div class="v4-tabs sm" role="tablist" aria-label="Filter the list"><button role="tab" aria-selected="${!S.filter}" data-act="v4filter" data-g="">All<span class="num">${all.length}</span></button>${groups.map((g) => `<button role="tab" aria-selected="${S.filter === g}" data-act="v4filter" data-g="${g}">${V4_GROUP_SHORT[g] || g}<span class="num">${all.filter((i) => i.group === g).length}</span></button>`).join('')}</div>
      <div class="v4-rows" role="listbox" aria-label="${S.filter ? bitsLabel(S.filter) : 'Everything'}">${list.map((i, n) => `${n === 0 || list[n - 1].group !== i.group ? `<div class="v4-gh">${ic(GROUP_ICON[i.group] || 'bx-circle')}<span>${bitsLabel(i.group)}</span><span class="num c3">${list.filter((x) => x.group === i.group).length}</span></div>` : ''}${v4Row(i)}`).join('')}</div>
    </section>
    <section class="v4-main" aria-label="Details">
      <div class="v4-bar-h">${cur ? `<span class="v4-crumb"><span class="c3">${cur.group ? bitsLabel(cur.group) : 'Today'}</span>${ic('bx-chevron-right', 'c4')}<span class="trunc w5">${esc(cur.title || '')}</span></span><button class="v4-ib" data-act="toast" data-msg="Added to Favorites" aria-label="Favorite">${ic('bx-star')}</button>` : ''}<span class="grow"></span>
        ${S.justDone === S.sel && list.length ? `<span class="v4-done">${ic('bx-check-circle')}Done</span><button class="btn" data-act="next">Next ${ic('bx-right-arrow-alt')}</button>` : ''}
        <span class="v4-nav2"><span class="c3 num">${k >= 0 ? k + 1 : '-'} / ${list.length}</span><button class="v4-ib out" data-act="v4step" data-d="-1" aria-label="Previous" ${k <= 0 ? 'disabled' : ''}>${ic('bx-chevron-up')}</button><button class="v4-ib out" data-act="v4step" data-d="1" aria-label="Next" ${k >= list.length - 1 ? 'disabled' : ''}>${ic('bx-chevron-down')}</button></span>
        <button class="btn v4-ask" data-act="v4search">${ic('bxs-magic-wand')}Ask Hirebit</button></div>
      <div class="v4-scroll"><div class="v4-doc">${body}${cur ? v4Activity(cur) : ''}</div></div>
    </section>`}
  </div>`;
}

/* ---------------- render ---------------- */
let lastKey = '';
let shownSel = null;
function render(opts = {}) {
  document.body.dataset.layout = S.layout;
  renderSide(); renderTop(); renderDock();
  const key = S.layout + S.role + S.mode + S.page;
  const content = $('#content');
  // The version 2 panels scroll inside themselves: keep their places across a re-render
  const was = { list: content.querySelector('.alist')?.scrollTop || 0, detail: content.querySelector('.v2-detail-in')?.scrollTop || 0, sel: shownSel };
  const html = S.layout === 4 ? layoutLin() : S.mode === 'day1' ? day1() : S.layout === 1 ? layout3(true) : S.layout === 2 ? layoutBits() : layoutDay();
  content.innerHTML = html;
  const quiet = key === lastKey || opts.quiet;
  if (quiet) content.querySelectorAll('.enter').forEach((e) => e.classList.remove('enter'));
  if (key === lastKey) {
    const l = content.querySelector('.alist'), d = content.querySelector('.v2-detail-in');
    if (l) { l.scrollTop = was.list; const on = l.querySelector('[aria-selected="true"]'); if (on && S.sel !== was.sel) on.scrollIntoView({ block: 'nearest' }); }
    if (d && S.sel === was.sel) d.scrollTop = was.detail;
  }
  shownSel = S.sel;
  afterRender(content, quiet);
  lastKey = key;
  if (S.drawer) renderDrawer();
}
const update = () => render({ quiet: true });

/* ---------------- toast ---------------- */
function toast(msg, undo, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.setAttribute('role', 'status');
  t.innerHTML = `${ic(err ? 'bx-error-circle' : 'bx-check-circle')}<span>${msg}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  $('#toasts').appendChild(t);
  let timer;
  const kill = () => { clearTimeout(timer); t.classList.add('out'); setTimeout(() => t.remove(), 200); };
  if (undo) t.querySelector('button').onclick = () => { undo(); update(); kill(); toast('Undone'); };
  timer = setTimeout(kill, undo ? 6000 : 3200);
  t.onmouseenter = () => clearTimeout(timer);
  t.onmouseleave = () => { timer = setTimeout(kill, 2000); };
}

/* ---------------- actions ---------------- */
function act(a, el) {
  const id = el.dataset.id;
  switch (a) {
    case 'open': {
      if (id === 'shortlist-sheet') { openDrawer('shortlist-sheet'); return; }
      const inQueue = items().some((i) => i.id === id);
      if (inQueue) S.page = 'today';
      if (inQueue && !S.drawer) { if (S.layout === 3 && S.sel === id) { S.sel = 'none'; update(); return; } S.sel = id; S.justDone = null; update(); focusPanel(); return; }
      openDrawer(id); return;
    }
    case 'close': closeDrawer(); return;
    case 'more': S.more[el.dataset.g] = !S.more[el.dataset.g]; update(); return;
    case 'filter': S.filter = S.filter === el.dataset.g ? null : el.dataset.g; S.sel = null; S.feeOpen = false; update(); return;
    case 'v4page': S.page = el.dataset.p; S.filter = null; closeDrawer(); render(); return;
    case 'v4filter': S.page = 'today'; S.filter = el.dataset.g || null; S.sel = null; S.justDone = null; update(); return;
    case 'v4tab': S.v4tab = el.dataset.t; update(); return;
    case 'v4search': $('#q')?.focus(); return;
    case 'v4step': { const list = visibleItems(), k = list.findIndex((i) => i.id === S.sel), n = list[k + +el.dataset.d]; if (n) { S.sel = n.id; S.justDone = null; update(); } return; }
    case 'feebreak': S.feeOpen = !S.feeOpen; update(); return;
    case 'pick': {
      // From the Team load card or a recruiter's panel: close what is open, then bring the decision into view
      const fromTeam = S.layout === 2 && !!el.closest('.pp, .v2-more');
      if (el.closest('.pp')) closeDrawer();
      sugOpen = false;
      S.filter = null; S.feeOpen = false; S.sel = el.dataset.id; S.justDone = null; update(); focusPanel();
      if (fromTeam) requestAnimationFrame(() => { const d = document.querySelector('.v2-split'), c = $('#content'); if (d && c) c.scrollTo({ top: d.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      return;
    }
    case 'sug': setSug(!sugOpen); return;
    case 'mgplan': S.mgPlan = !S.mgPlan; update(); return;
    case 'fold': S.fold[el.dataset.g] = !S.fold[el.dataset.g]; update(); return;
    case 'next': S.justDone = null; S.sel = items()[0]?.id || null; update(); return;
    case 'focus': {
      const list = items(), k = list.findIndex((i) => i.id === S.sel), d = +el.dataset.d;
      S.justDone = null; S.sel = list[(k + d + list.length) % list.length]?.id; update(); return;
    }
    case 'role': S.role = el.dataset.v; S.filter = null; S.sel = null; S.justDone = null; closeDrawer(); render(); return;
    case 'layout': S.layout = +el.dataset.v; S.sel = null; S.justDone = null; closeDrawer(); render(); window.scrollTo({ top: 0 }); $('#content').scrollTop = 0; return;
    
    case 'toast': toast(el.dataset.msg); return;
    case 'ask': S.search = { q: el.dataset.q, chips: parseQ(el.dataset.q) }; document.activeElement?.blur(); openDrawer('search'); return;
    case 'rmchip': S.search.chips.splice(+el.dataset.i, 1); renderDrawer(); return;
    case 'src': toast(`${el.dataset.v}: from ${el.dataset.src}, live as of ${D.now.time}`); return;

    case 'reassign': {
      S.reassigned = true; closeIfItem('slip'); update();
      toast('Opening 3 moved to Rahul. Acme and team load are updated.', () => { S.reassigned = false; });
      return;
    }
    case 'keep': S.reassigned = 'kept'; closeIfItem('slip'); update(); toast('Kept with Priya. You\'ll see it again Wednesday if nothing is submitted.', () => { S.reassigned = false; }); return;
    case 'logcall': S.logCall = true; update(); return;
    case 'logcall-cancel': S.logCall = false; update(); return;
    case 'vik': {
      const v = el.dataset.v; S.vikram = v; S.vikramAt = tick(); S.logCall = false;
      if (v !== 'noanswer') closeIfItem('join');
      update();
      toast(v === 'asked' ? 'Added to the top of Priya\'s call list with your note' : v === 'reached' ? 'Call logged. Join watch signals updated.' : 'Logged. Join watch will remind you at 1 pm.', () => { S.vikram = null; });
      return;
    }
    case 'widen': {
      S.widenRunning = true; update();
      setTimeout(() => { S.widenRunning = false; S.widened = true; closeIfItem('nopipe'); update(); toast('Rediscover found 3 past candidates for Data Analyst. They\'re with Neha.', () => { S.widened = false; }); }, 1400);
      return;
    }
    case 'editline': S.editing = el.dataset.key; rerenderDetail(); setTimeout(() => { const l = document.querySelector(`[data-line="${el.dataset.key}"]`); l?.focus(); }, 30); return;
    case 'saveline': {
      const l = document.querySelector(`[data-line="${el.dataset.key}"] span`);
      const [uid, idx] = el.dataset.key.split(':');
      const orig = D.updates.find((u) => u.id === uid).lines[idx].t;
      // keep tokens live if the numbers weren't touched
      let t = l.innerText.trim();
      const toks = orig.match(/\{[a-z]+\.[a-z]+\}/g) || [];
      toks.forEach((tk) => { const v = String(tokenVal(tk.slice(1, -1))); t = t.replace(new RegExp(`\\b${v}\\b`), tk); });
      S.editLines[el.dataset.key] = t; S.editing = null; rerenderDetail(); toast('Line edited by you');
      return;
    }
    case 'sendupd': {
      const uid = el.dataset.id; S.updates[uid] = { at: tick() }; if (!S.drawer) S.justDone = 'upd-' + uid; closeIfItem('upd-' + uid, true); update();
      toast(`Sent to ${client(D.updates.find((u) => u.id === uid).client).contact} by you`, () => { delete S.updates[uid]; });
      return;
    }
    case 'skipupd': { const uid = el.dataset.id; S.updates[uid] = { at: tick(), skipped: true }; closeIfItem('upd-' + uid, true); update(); toast('Skipped this week', () => { delete S.updates[uid]; }); return; }

    case 'senddraft': {
      const d = D.drafts.find((x) => x.id === id);
      const holes = (d.text.match(/\{[^}]+\}/g) || []).map((h) => h.slice(1, -1));
      const f = S.filled[id] || {};
      if (!f._text && holes.some((h) => !f[h])) {
        const inp = document.querySelector(`[data-ph="${id}"]:placeholder-shown`);
        inp?.focus(); toast(`Fill ${holes.filter((h) => !f[h]).join(' and ')} before sending`, null, true); return;
      }
      S.drafts[id] = { status: 'sent', at: tick() }; S.editing = null; if (!S.drawer) S.justDone = 'draft-' + id; closeIfItem('draft-' + id, true); update();
      toast(`Sent to ${d.to} on ${d.channel === 'whatsapp' ? 'WhatsApp' : 'email'} by you`, () => { delete S.drafts[id]; });
      return;
    }
    case 'skipdraft': { S.drafts[id] = { status: 'skipped', at: tick() }; closeIfItem('draft-' + id, true); update(); toast('Draft skipped', () => { delete S.drafts[id]; }); return; }
    case 'editdraft': {
      if (S.editing === id) { const ta = document.querySelector(`[data-draftedit="${id}"]`); S.filled[id] = { ...(S.filled[id] || {}), _text: ta.value }; S.editing = null; }
      else S.editing = id;
      rerenderDetail(); if (S.editing) setTimeout(() => document.querySelector(`[data-draftedit="${id}"]`)?.focus(), 30); return;
    }
    case 'confirmcap': {
      const c = D.captures.find((x) => x.id === id);
      const box = document.querySelector(`[data-cap="${id}"]`);
      const values = {}, corrected = [];
      c.fields.forEach((f) => { const v = box.querySelector(`[data-k="${f.k}"]`).value.trim(); values[f.k] = v || null; if ((v || null) !== f.v) corrected.push(f.k); });
      S.captures[id] = { values, corrected }; if (!S.drawer) S.justDone = 'cap-' + id;
      update();
      toast(`Confirmed${corrected.length ? `, ${corrected.length} corrected` : ''}. ${c.name.split(' ')[0]}'s readiness is updated.`, () => { delete S.captures[id]; });
      return;
    }
    case 'called': S.calls[id] = true; closeIfItem('call-' + id, true); update(); toast('Marked as called', () => { delete S.calls[id]; }); return;
    case 'baadd': S.baAdded[el.dataset.n] = true; update(); toast(`${el.dataset.n} added to Business Analyst. Re-approach drafted in Follow-ups.`, () => { delete S.baAdded[el.dataset.n]; }); return;
    case 'unreaddone': S.unreadDone = true; closeIfItem('unread'); update(); toast('14 CVs moved to your manual review list'); return;
    case 'must': { const v = el.dataset.v, m = S.low.musts; m.includes(v) ? m.splice(m.indexOf(v), 1) : m.push(v); rerenderDetail(); return; }
    case 'rank': S.low.running = true; rerenderDetail(); setTimeout(() => { S.low.running = false; S.low.ranked = true; closeIfItem('low'); update(); toast('Ranked 118 applicants: 7 strong, 15 maybe'); }, 1500); return;
    case 'auto': S.autonomy[el.dataset.job] = el.dataset.v; rerenderDetail(); toast(`${D.jobs.find((j) => j.id === el.dataset.job).name} set to ${el.dataset.v}`); return;

    // shortlist
    case 'slgo': S.sl.idx = +el.dataset.i; S.sl.pending = null; renderDrawer(); return;
    case 'slev': S.sl.ev = !S.sl.ev; renderDrawer(); return;
    case 'sldec': slDecide(el.dataset.v); return;
    case 'slreason': slReason(el.dataset.v); return;
    case 'slconfirm': S.sl.confirmed = true; renderDrawer(); update(); toast(`Shortlist confirmed: ${slShortlisted()} candidates`, () => { S.sl.confirmed = false; }); return;
    case 'submitjava': S.sl.submitted = true; S.sl.confirmed = true; update(); renderDrawer(); toast(`Submission sent to Anil Verma by you. Acme now has ${funnel('java')[2]} Java profiles.`, () => { S.sl.submitted = false; }); return;
  }
}
function closeIfItem(id, advance) { if (S.drawer && S.drawer.id === id) closeDrawer(); }
function rerenderDetail() { if (S.drawer) renderDrawer(); else update(); }
function focusPanel() { /* keep keyboard users oriented after selecting a row in layout 1 */ }

function slList() { return D.shortlist.slice(0, javaStrong()); }
function slDecide(v) {
  const c = slList()[S.sl.idx];
  if (!c) return;
  if (v === 'r') { S.sl.pending = c.id; renderDrawer(); return; } // every row is AI-strong, so a pass is an override
  S.sl.history.push([c.id, S.sl.dec[c.id], S.sl.reasons[c.id]]);
  S.sl.dec[c.id] = 's'; delete S.sl.reasons[c.id]; S.sl.pending = null;
  S.sl.idx = Math.min(S.sl.idx + 1, slList().length - 1); S.sl.ev = false; renderDrawer();
}
function slReason(r) {
  const c = slList()[S.sl.idx];
  S.sl.history.push([c.id, S.sl.dec[c.id], S.sl.reasons[c.id]]);
  S.sl.dec[c.id] = 'r'; S.sl.reasons[c.id] = r.toLowerCase(); S.sl.pending = null;
  toast(`Noted: ${r.toLowerCase()}. Screening will use this for Java Developer.`);
  S.sl.idx = Math.min(S.sl.idx + 1, slList().length - 1); S.sl.ev = false; renderDrawer();
}
function slUndo() {
  const h = S.sl.history.pop(); if (!h) return;
  const [cid, d, r] = h; if (d) S.sl.dec[cid] = d; else delete S.sl.dec[cid]; if (r) S.sl.reasons[cid] = r; else delete S.sl.reasons[cid];
  S.sl.idx = slList().findIndex((x) => x.id === cid); renderDrawer(); toast('Decision undone');
}

/* ---------------- modes ---------------- */
let progTimer;
function setMode(m) {
  S.mode = m; S.sel = null; closeDrawer(); clearInterval(progTimer);
  if (m === 'working') { S.progress = 276; progTimer = setInterval(() => { S.progress = Math.min(430, S.progress + 7); if (S.progress >= 430) { clearInterval(progTimer); S.mode = 'normal'; toast('Screening finished: 12 strong, 31 maybe'); } update(); }, 1200); }
  if (m === 'undo') {
    S.mode = 'normal';
    S.sl.reasons.s10 = 'notice too long'; S.sl.dec.s10 = 'r';
    render();
    setTimeout(() => toast('Couldn\'t send: WhatsApp disconnected on this device. Your draft is saved.', null, true), 200);
    setTimeout(() => toast('Reassignment undone. Java opening 3 is back with Priya.'), 900);
    setTimeout(() => toast('You corrected Screening: Abhishek Pawar, notice too long', () => { delete S.sl.reasons.s10; delete S.sl.dec.s10; }), 1600);
    return;
  }
  render();
}

/* ---------------- events ---------------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (sugOpen && !e.target.closest('.sd-pop, [data-act="sug"]')) setSug(false);
  if (S.feeOpen && !e.target.closest('.tile-wrap')) { S.feeOpen = false; if (!el) { update(); return; } }
  if (!el || el.disabled) return;
  e.preventDefault();
  act(el.dataset.act, el);
});
$('#scrim').addEventListener('click', closeDrawer);
document.addEventListener('submit', (e) => {
  if (e.target.matches('[data-v4note], [data-v4prompt]')) {
    e.preventDefault(); const t = e.target.querySelector('textarea'), v = t.value.trim();
    if (!v) { t.focus(); return; }
    toast(e.target.matches('[data-v4note]') ? 'Note saved on this item' : 'Hirebit would draft this automation for you to check. Outside this prototype.'); t.value = ''; return;
  }
  const f = e.target.closest('[data-search]'); if (!f) return;
  e.preventDefault();
  const q = f.querySelector('input').value.trim() || 'Java devs in Pune who can join in 30 days';
  S.search = { q, chips: parseQ(q) }; f.querySelector('input').blur(); openDrawer('search');
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.ph) { S.filled[t.dataset.ph] = { ...(S.filled[t.dataset.ph] || {}), [t.dataset.k]: t.value }; t.classList.toggle('filled', !!t.value); }
  if (t.closest('[data-cap]')) t.classList.toggle('empty', !t.value);
});
document.addEventListener('change', (e) => { if (e.target.matches('[data-mode]')) setMode(e.target.value); });
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
  if (e.key === 'Escape' && S.feeOpen) { S.feeOpen = false; update(); e.preventDefault(); return; }
  if (e.key === 'Escape' && sugOpen && !S.drawer) { setSug(false); e.preventDefault(); return; }
  if (e.key === 'Escape') { if (S.drawer) { closeDrawer(); e.preventDefault(); } else if (typing) e.target.blur(); return; }
  if (typing) return;
  if (e.key === '/') { e.preventDefault(); $('#q')?.focus(); return; }
  if (S.drawer?.type === 'shortlist-sheet' && !S.sl.confirmed) {
    const k = e.key.toLowerCase();
    if (S.sl.pending && /^[1-4]$/.test(k)) { slReason(['Wrong skill read', 'Notice too long', 'Salary mismatch', 'Other'][+k - 1]); return; }
    if (k === 'j' || e.key === 'ArrowDown') { S.sl.idx = Math.min(S.sl.idx + 1, slList().length - 1); S.sl.pending = null; S.sl.ev = false; renderDrawer(); e.preventDefault(); }
    else if (k === 'k' || e.key === 'ArrowUp') { S.sl.idx = Math.max(S.sl.idx - 1, 0); S.sl.pending = null; S.sl.ev = false; renderDrawer(); e.preventDefault(); }
    else if (k === 's') slDecide('s');
    else if (k === 'r') slDecide('r');
    else if (k === 'e') { S.sl.ev = !S.sl.ev; renderDrawer(); }
    else if (k === 'u') slUndo();
    else if (e.key === 'Enter' && slShortlisted()) act('slconfirm', e.target);
    return;
  }
  if (!S.drawer && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const list = visibleItems().filter((i) => !(S.layout === 2 && !S.filter && S.fold[i.group])); if (!list.length) return;
    const k = list.findIndex((i) => i.id === S.sel);
    S.justDone = null; S.sel = list[Math.max(0, Math.min(list.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))].id;
    e.preventDefault(); update();
  }
});

render();
})();
