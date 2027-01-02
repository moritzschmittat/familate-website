/* The Smiths, in the browser. The test version of the app talks to this instead of the database: everything can
   be ticked, approved and claimed, nothing of it is real, nothing is kept and nothing leaves the page.
   It is loaded before the app itself (see build.sh). The little panel at the bottom left plays the grown-up. */
(() => {
  const F = 'f0000000-0000-4000-8000-000000000001', U = 'a0000000-0000-4000-8000-000000000001';
  const id = (c, n) => `${c}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const DAD = id('b', 1), MIA = id('b', 2), LEO = id('b', 3), AVA = id('b', 4), ALL = [MIA, LEO, AVA];
  const pad = (n) => String(n).padStart(2, '0');
  const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dayOf(new Date());
  const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayOf(d); };
  const iso = () => new Date().toISOString();
  const WEEK = [1, 2, 3, 4, 5, 6, 7];
  const as = new URLSearchParams(location.search).get('as');
  /** Without a name it is the family screen in the kitchen. */
  const screen = !as;
  let next = 1;
  let D;
  function begin() {
    const chore = (n, name, icon, stars, who, more = {}) => ({ id: id('c', n), name, icon, stars, who, days: WEEK, remind_at: null, season: 'always', once_on: null, up_for_grabs: false, taken_by: null, taken_on: null, created_at: '2026-11-20T10:00:00Z', archived_at: null, ...more });
    const member = (mid, role, name, more = {}) => ({ id: mid, family_id: F, role, display_name: name, avatar_color: '#DDDAE6', web_user_id: null, web_last_seen_at: null, last_seen_at: iso(), last_platform: 'ios', recent_notes: [], recent_fixes: [], admin: false, age_band: null, goal_reward_id: null, user_id: null, ...more });
    const reward = (n, name, icon, price) => ({ id: id('e', n), name, icon, price, season: 'always', who: ALL });
    D = {
      members: [member(DAD, 'parent', 'Dad', { user_id: screen ? null : U, admin: true, age_band: '18+' }), member(MIA, 'child', 'Mia', { goal_reward_id: id('e', 3) }), member(LEO, 'child', 'Leo', { goal_reward_id: id('e', 2) }), member(AVA, 'child', 'Ava', { goal_reward_id: id('e', 4) })],
      chores: [chore(1, 'Making the bed', 'bed', 1, ALL), chore(2, 'Feeding the cat', 'cat', 1, [MIA]), chore(3, 'Emptying the dishwasher', 'dishes', 2, ALL), chore(4, 'Doing homework', 'homework', 2, ALL), chore(5, 'Tidying the bedroom', 'tidy', 3, ALL), chore(6, 'Washing the car', 'car', 4, ALL, { once_on: ago(0), up_for_grabs: true })],
      rewards: [reward(1, 'Extra 30 minutes of screen time', 'screen', 10), reward(2, 'Ice cream trip', 'icecream', 15), reward(3, 'Movie night pick', 'film', 30), reward(4, 'Pizza for dinner', 'pizza', 40)],
      done: [], claims: [], ledger: [], stars: { [MIA]: 6, [LEO]: 2, [AVA]: 1 },
      timers: [], timerMembers: [],
    };
    for (let n = 5; n > 0; n--) for (const c of D.chores.slice(0, 5)) for (const m of c.who) if ((n + c.stars + m.charCodeAt(35)) % 4) tick(c.id, m, ago(n), 'approved', true);
    tick(id('c', 1), MIA, today(), 'approved', true);
    tick(id('c', 1), LEO, today(), 'approved', true);
    tick(id('c', 3), LEO, today(), 'waiting');
    tick(id('c', 5), MIA, today(), 'waiting');
    // Mia has treated herself to an ice cream, or there would be nothing left for her to save for.
    const ice = { id: id('8', next++), family_id: F, reward_id: id('e', 2), member_id: MIA, status: 'given', price: 15, reward_name: 'Ice cream trip', reward_icon: 'icecream', claimed_at: `${ago(2)}T16:00:00Z`, created_at: `${ago(2)}T16:00:00Z` };
    D.claims.push(ice);
    // Where their stars came from, adding up to what they have.
    for (const m of ALL) {
      const earned = D.done.filter((c) => c.member_id === m && c.status === 'approved');
      D.ledger.push({ id: id('9', next++), member_id: m, delta: D.stars[m], reason: 'carried_forward', completion_id: null, claim_id: null, created_at: `${ago(6)}T08:00:00Z` });
      for (const c of earned) D.ledger.push({ id: id('9', next++), member_id: m, delta: c.stars, reason: 'chore', completion_id: c.id, claim_id: null, created_at: c.created_at });
      D.stars[m] += earned.reduce((sum, c) => sum + c.stars, 0);
    }
    D.ledger.push({ id: id('9', next++), member_id: MIA, delta: -ice.price, reason: 'reward', completion_id: null, claim_id: ice.id, created_at: ice.created_at });
    D.stars[MIA] -= ice.price;
    D.ledger.sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  }
  function tick(choreId, memberId, day, status, seen) {
    const c = D.chores.find((x) => x.id === choreId);
    const row = { id: id('d', next++), family_id: F, chore_id: choreId, member_id: memberId, day, status, stars: c.stars, chore_name: c.name, chore_icon: c.icon, resolved_by: status === 'approved' ? DAD : null, resolved_at: null, seen_at: seen ? iso() : null, note: null, once: !!c.once_on, grab: c.up_for_grabs, created_at: `${day}T12:00:00Z` };
    D.done.push(row);
    return row;
  }
  const member = (mid) => D.members.find((m) => m.id === mid);
  function earn(mid, delta, reason, more) { D.stars[mid] += delta; D.ledger.push({ id: id('9', next++), member_id: mid, delta, reason, completion_id: null, claim_id: null, created_at: iso(), ...more }); }
  function approve(c, note) { Object.assign(c, { status: 'approved', resolved_by: DAD, resolved_at: iso(), note: note || null }); earn(c.member_id, c.stars, 'chore', { completion_id: c.id }); const ch = D.chores.find((x) => x.id === c.chore_id); if (ch && ch.once_on) ch.archived_at = iso(); }
  const rpc = {
    server_time: iso, app_opened: () => null, screen_pin_set: () => true, chore_plan: () => chores(), all_chores: () => chores(), all_rewards: () => rewards(),
    mark_done: (a) => { D.done = D.done.filter((c) => !(c.chore_id === a.p_chore_id && c.member_id === a.p_member_id && c.day === today() && c.status === 'not_yet')); tick(a.p_chore_id, a.p_member_id, today(), 'waiting'); return null; },
    take_back: (a) => { D.done = D.done.filter((c) => c.id !== a.p_completion_id); return null; },
    resolve_completion: (a) => { const c = D.done.find((x) => x.id === a.p_completion_id); if (a.p_approve) approve(c, a.p_note); else Object.assign(c, { status: 'not_yet', resolved_by: DAD, resolved_at: iso(), note: a.p_note || null }); return null; },
    mark_seen: (a) => { D.done.forEach((c) => { if (c.member_id === a.p_member_id && c.status === 'approved' && !c.seen_at) c.seen_at = iso(); }); return null; },
    claim_reward: (a) => { const r = D.rewards.find((x) => x.id === a.p_reward_id); const c = { id: id('8', next++), family_id: F, reward_id: r.id, member_id: a.p_member_id, status: 'claimed', price: r.price, reward_name: r.name, reward_icon: r.icon, claimed_at: iso(), created_at: iso() }; D.claims.push(c); earn(a.p_member_id, -r.price, 'reward', { claim_id: c.id }); if (member(a.p_member_id).goal_reward_id === r.id) member(a.p_member_id).goal_reward_id = null; return c.id; },
    give_back: (a) => { const c = D.claims.find((x) => x.id === a.p_claim_id); c.status = 'returned'; earn(c.member_id, c.price, 'refund', { claim_id: c.id }); return null; },
    mark_given: (a) => { const c = D.claims.find((x) => x.id === a.p_claim_id); c.status = 'given'; return null; },
    unlock_screen: (a) => (a.p_pin === '1234' ? 'ok' : 'wrong'), keep_unlocked: () => true, lock_screen: () => null,
    set_goal: (a) => { member(a.p_member_id).goal_reward_id = a.p_reward_id; return null; },
  };
  const live = (rows) => rows.filter((c) => !c.archived_at);
  const chores = () => live(D.chores).map(({ who, ...c }) => c);
  const rewards = () => D.rewards.map(({ who, ...r }) => r);
  const table = {
    family_members: () => D.members, families: () => ({ id: F, name: 'The Smiths', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }), member_balances: () => ALL.map((m) => ({ member_id: m, stars: D.stars[m] })), family_screens: () => (screen ? [{ id: id('7', 1), family_id: F, name: 'Kitchen iPad', user_id: U, created_at: '2026-12-01T10:00:00Z', last_seen_at: iso() }] : []), invites: () => [], chore_days_off: () => [],
    chores, rewards, chore_assignments: () => live(D.chores).flatMap((c) => c.who.map((m) => ({ chore_id: c.id, member_id: m }))), reward_assignments: () => D.rewards.flatMap((r) => r.who.map((m) => ({ reward_id: r.id, member_id: m }))),
    chore_completions: (q) => q.includes('member_id=eq.') && !q.includes('day=') ? D.done.filter((c) => q.includes(c.member_id)) : D.done.filter((c) => (q.includes('day=gte') ? true : c.day === today() || c.status === 'waiting' || (c.status === 'approved' && !c.seen_at))), reward_claims: (q) => D.claims.filter((c) => q.includes('claimed') ? c.status === 'claimed' : true),
    holidays: () => ({ starts_on: null, ends_on: null, past_from: null, past_to: null }), star_ledger: (q) => D.ledger.filter((l) => !q.includes('member_id=eq.') || q.includes(l.member_id)).slice().reverse(), timers: () => D.timers, timer_members: () => D.timerMembers,
  };
  begin();

  // ---- nothing is kept: the app's own storage is a list that lives as long as this page ----
  const b = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const exp = 1999999999, user = { id: U, aud: 'authenticated', role: 'authenticated', email: 'demo@example.com', is_anonymous: false, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
  const session = { access_token: `${b({ alg: 'HS256', typ: 'JWT' })}.${b({ sub: U, exp, role: 'authenticated' })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 9e6, expires_at: exp, user };
  const kept = new Map([['sb-vxigvxldezihgorynckd-auth-token', JSON.stringify(session)], ['familate.parentPin', '1234'], ['familate.pushAsked', '1'], ...['tap-for-day', 'chores-approval', 'rewards-spend', 'timers-several'].map((h) => [`familate.hint.${h}`, 'closed'])]);
  if (as && as !== 'dad') kept.set('familate.persona', { mia: MIA, leo: LEO, ava: AVA }[as] || 'who');
  Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k), clear: () => kept.clear(), key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } } });
  // ---- and the network ends here ----
  const answer = (body, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const real = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url ?? String(input);
    if (!url.includes('.supabase.co')) return real(input, init);
    const { pathname, search } = new URL(url), last = pathname.split('/').pop();
    await new Promise((r) => setTimeout(r, 90 + Math.random() * 120));
    if (pathname.includes('/auth/')) return answer(last === 'user' ? user : session);
    if (pathname.includes('/rpc/')) { const f = rpc[last]; if (!f) return answer({ message: 'Not in the test version' }, 400); return answer(f(init.body ? JSON.parse(init.body) : {}) ?? null); }
    if (pathname.includes('/rest/')) return answer((table[last] ?? (() => []))(decodeURIComponent(search)));
    return answer(null);
  };
  window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} addEventListener() {} removeEventListener() {} };
  Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });

  // ---- the panel: a grown-up on their own phone, slow motion, and a fresh start ----
  const look = () => document.dispatchEvent(new Event('visibilitychange'));
  const waiting = () => D.done.filter((c) => c.status === 'waiting');
  const act = {
    approve: () => { const w = waiting(); if (w.length) { const c = w[w.length - 1]; approve(c, Math.random() < 0.4 ? 'So proud of you!' : ''); look(); } else say('Tick a chore first, then a grown-up can approve it.'); },
    all: () => { const w = waiting(); if (w.length) { w.forEach((c) => approve(c)); look(); } else say('Tick a few chores first.'); },
    notyet: () => { const w = waiting(); if (w.length) { const c = w[w.length - 1]; Object.assign(c, { status: 'not_yet', resolved_by: DAD, resolved_at: iso(), note: 'Nearly there!' }); look(); } else say('Tick a chore first.'); },
    rich: () => { ALL.forEach((m) => earn(m, 5, 'chore')); look(); },
    timer: () => { const c = D.chores[4]; D.timers = [{ id: 't' + next++, label: c.name, icon: c.icon, ends_at: new Date(Date.now() + 20000).toISOString(), seconds: 20, started_at: iso(), slot: 1, kind: 'chore' }]; D.timerMembers = [{ timer_id: D.timers[0].id, member_id: MIA }]; look(); },
    slow: (button) => { window.familateSlow = window.familateSlow > 1 ? 1 : 5; button.textContent = window.familateSlow > 1 ? 'Normal speed' : 'Slow motion'; button.classList.toggle('on', window.familateSlow > 1); },
    again: () => location.reload(),
  };
  let note;
  function say(text) { note.textContent = text; clearTimeout(say.t); say.t = setTimeout(() => (note.textContent = ''), 3500); }
  window.familateLab = { act, data: () => D };
  addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `#lab{position:fixed;left:0;top:46%;z-index:9999;font:600 13px/1.3 system-ui,sans-serif;color:#221240}#lab summary{list-style:none;cursor:pointer;padding:12px 7px;border-radius:0 10px 10px 0;writing-mode:vertical-rl;opacity:.92;background:#FFB627;box-shadow:0 3px 12px #150a3366;width:max-content}#lab summary::-webkit-details-marker{display:none}#lab div{position:absolute;left:38px;top:50%;transform:translateY(-50%);display:grid;gap:6px;padding:10px;border-radius:14px;background:#fff;box-shadow:0 3px 16px #150a3377;width:200px}#lab button,#lab a{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 11px;border-radius:9px;background:#ECEAF1;text-align:left}#lab button:active{opacity:.6}#lab .on{background:#15803D;color:#fff}#lab p{margin:0;font-weight:400}#lab p:empty{display:none}`;
    const box = document.createElement('details');
    box.id = 'lab';
    box.innerHTML = `<summary>Test</summary><div><p>The Smiths are made up.<br>Their PIN is 1234.</p><p class="note"></p><button data-do="approve">A grown-up approves one</button><button data-do="all">A grown-up approves all</button><button data-do="notyet">A grown-up says "Not yet"</button><button data-do="rich">5 stars for everybody</button><button data-do="timer">Start a 20-second timer</button><button data-do="slow">Slow motion</button><a href="?">Family screen</a><a href="?as=mia">Mia's own device</a><a href="?as=dad">Dad's device</a><button data-do="again">Start again</button></div>`;
    note = box.querySelector('.note');
    box.addEventListener('click', (e) => { const button = e.target.closest('[data-do]'); if (!button) return; note.textContent = ''; act[button.dataset.do](button); if (!note.textContent) box.open = false; });
    document.head.append(style);
    document.body.append(box);
  });
})();
