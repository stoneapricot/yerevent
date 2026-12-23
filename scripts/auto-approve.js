// yerevent auto-approve robot
// Runs every few minutes on GitHub (.github/workflows/auto-approve.yml) and
// publishes events from the Database without waiting for a person:
//
//   1. Ski season: every upcoming event of type "ski" goes live.
//   2. "Likely yes": upcoming events that look like what has always been
//      approved. The robot learns this on every run from two lists:
//        - approved  = what is on the website (events.json)
//        - passed on = Database events whose day went by without being
//                      published (and that weren't a copy of a live event)
//      An event is published when it is complete (name, date, time, place,
//      town, type), its type is nearly always approved, and its venue is a
//      regular one that is nearly always approved too.
//
// It publishes through the same backend call as the admin page's Approve
// button, so a repeat is harmless. Needs the admin password in the
// ADMIN_PASSWORD secret; without it, it does nothing. DRY_RUN=1 only reports.

const fs = require('fs');
const path = require('path');

const API_URL = 'https://script.google.com/macros/s/AKfycbyCsVTwsBMazq5vn5ZOzE4BEmW2QdiGbyjUtIXPgrmevkUGd-fN1etI2GHeGC0cf3UvsA/exec';
const LIVE_FILE = path.join(__dirname, '..', 'events.json');
const DRY_RUN = /^(1|true|yes)$/i.test(process.env.DRY_RUN || '');

// how sure the robot must be before a "likely yes"
const TYPE_MIN_SEEN = 10, TYPE_MIN_RATE = 0.85;
const PLACE_MIN_SEEN = 2, PLACE_MIN_RATE = 0.85;

/* ---------- small helpers (same rules as the admin page) ---------- */
function toDateStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function parseSheetDate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return toDateStr(new Date(new Date(s).getTime() + 12 * 3600 * 1000));
  let m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/);
  if (m) { let [, d, mo, y] = m; if (y.length === 2) y = '20' + y; return y + '-' + mo.padStart(2, '0') + '-' + d.padStart(2, '0'); }
  const d = new Date(s.replace(/[–—]\d+/, ''));
  return isNaN(d) ? '' : toDateStr(d);
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9Ѐ-ӿ԰-֏]/g, '');
const typeOf = s => String(s || '').trim().toLowerCase();
const filled = v => String(v == null ? '' : v).trim() !== '';
function todayYerevan() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Yerevan' }).format(new Date());
}

async function api(payload) {
  payload.password = process.env.ADMIN_PASSWORD;
  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(payload), redirect: 'follow' });
  const text = await res.text();
  let out;
  try { out = JSON.parse(text); } catch (_) { throw new Error('Google sent a page instead of an answer'); }
  if (!out.ok) throw new Error(out.error || 'Something went wrong');
  return out;
}

/* ---------- the decision ---------- */
function learn(live, pending, today) {
  const liveKeys = new Set();
  live.forEach(e => {
    const day = parseSheetDate(e.Date);
    liveKeys.add(day + '|p:' + norm(e.Place));
    liveKeys.add(day + '|n:' + norm(e.name));
  });
  const onSite = ev => liveKeys.has(ev.dateStr + '|n:' + norm(ev.name)) ||
    (norm(ev.place) && liveKeys.has(ev.dateStr + '|p:' + norm(ev.place)));

  const stats = { type: {}, place: {} };
  const count = (kind, key, yes) => {
    if (!key) return;
    const s = stats[kind][key] || (stats[kind][key] = { yes: 0, no: 0 });
    yes ? s.yes++ : s.no++;
  };
  live.forEach(e => { count('type', typeOf(e.Type), true); count('place', norm(e.Place), true); });
  pending.filter(ev => ev.dateStr && ev.dateStr < today && !onSite(ev)).forEach(ev => {
    count('type', typeOf(ev.type), false); count('place', norm(ev.place), false);
  });
  const rate = s => s ? s.yes / (s.yes + s.no) : 0;
  const seen = s => s ? s.yes + s.no : 0;
  return { stats, onSite, rate, seen };
}

function decide(ev, model) {
  if (!filled(ev.name) || !ev.dateStr) return null;
  if (model.onSite(ev)) return null;
  // a lineup, or a detail the reader couldn't confirm from the post: a person decides
  if (filled(ev.flag)) return null;
  if (typeOf(ev.type) === 'ski') return 'ski season';
  const complete = ['time', 'place', 'city', 'type'].every(k => filled(ev[k]));
  if (!complete) return null;
  const t = model.stats.type[typeOf(ev.type)], p = model.stats.place[norm(ev.place)];
  if (model.seen(t) >= TYPE_MIN_SEEN && model.rate(t) >= TYPE_MIN_RATE &&
      model.seen(p) >= PLACE_MIN_SEEN && model.rate(p) >= PLACE_MIN_RATE) {
    return `likely yes (${typeOf(ev.type)} ${Math.round(model.rate(t) * 100)}%, ` +
           `${ev.place} ${p.yes}/${model.seen(p)})`;
  }
  return null;
}

async function main() {
  if (!process.env.ADMIN_PASSWORD) {
    console.log('No ADMIN_PASSWORD secret set — nothing to do.');
    return;
  }
  const live = JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8'));
  const today = todayYerevan();
  const out = await api({ action: 'listPending' });
  const pending = (out.rows || []).map(ev => ({ ...ev, dateStr: parseSheetDate(ev.date) }));

  const model = learn(live, pending, today);
  const picks = [];
  const taken = new Set();   // one per venue and day within a run
  pending
    .filter(ev => ev.dateStr && ev.dateStr >= today)
    .sort((a, b) => a.dateStr.localeCompare(b.dateStr))
    .forEach(ev => {
      const why = decide(ev, model);
      if (!why) return;
      const key = ev.dateStr + '|' + (norm(ev.place) || norm(ev.name));
      if (taken.has(key)) return;
      taken.add(key);
      picks.push({ ev, why });
    });

  const lines = [];
  for (const { ev, why } of picks) {
    if (DRY_RUN) { lines.push(`- would publish **${ev.name}** (${ev.dateStr}) — ${why}`); continue; }
    try {
      const r = await api({ action: 'approveEvent', event: { name: ev.name, date: ev.date, dateStr: ev.dateStr, place: ev.place || '' } });
      lines.push(`- ${r.published ? 'published' : r.already ? 'already live' : 'not found'}: **${ev.name}** (${ev.dateStr}) — ${why}`);
    } catch (e) {
      lines.push(`- failed: **${ev.name}** (${ev.dateStr}) — ${e.message}`);
    }
  }
  const report = `Checked ${pending.length} events in the Database; ${picks.length} picked.\n` + lines.join('\n');
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
}

module.exports = { learn, decide, parseSheetDate };
if (require.main === module) {
  main().catch(err => { console.error('Auto-approve failed:', err.message); process.exit(1); });
}
