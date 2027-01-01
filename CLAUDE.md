# yerevent

Static site (GitHub Pages, `yerevent.club`) listing events in Armenia. Everything
lives in `index.html`; event data comes from `events.json` (synced from a Google
Sheet by `scripts/sync-events.js`). Don't hand-edit `events.json`.

## Festival bundles ("guides")

A bundle groups several events (a city festival, a fashion week, a weekend of
stages) into one festival-style page. They are data-driven: **adding a bundle
means adding an entry to `guides.json` and a redirect folder. Don't add
per-bundle code or CSS.** Every bundle gets the same look and behaviour below.

### Adding a bundle

1. Append an object to `guides.json`. Fields:
   - `slug`, `title`, `subtitle`, `dates` (every `YYYY-MM-DD` it runs),
     `blurb` (one or two plain sentences), `price` (e.g. `"Free"`), `source`
     (organiser's Instagram).
   - Optional: `stats` (pills under the hero; default is places / acts /
     price), `labelBy: "name"` + `namePrefix` (timeline labels use the event
     name with the prefix stripped instead of the stage genre).
   - `stages[]`: `n` (pin number, 1..), `place`, `short`, `lat`, `lng`,
     `genre`, `type`, `match` (lowercase venue keywords so duplicate sheet
     events at that venue are absorbed), optional `far: true` for an
     out-of-town venue (kept off the map's auto-zoom).
   - `stages[].events[]`: `name`, `date` (+ `endDate` if multi-day), `time`
     (display text like `"1 PM – 10 PM"`), `start`/`end` (decimal hours, e.g.
     `18.5`; leave out for untimed events), `lineup[]`, `link`, optional
     `price`, `star` / `starAt` / `starLabel` (headliner marker on the
     timeline), `also[]` (extra Instagram links for the same event, so their
     sheet copies are absorbed).
   - Give every event a `start` hour when the time is known. The day view
     sorts by it.
2. Add `<slug>/index.html`, a redirect page copied from `cityday/index.html`,
   with the title, `og:` tags and `?g=<slug>` updated.

### How bundles display (keep these choices)

**Colours and type:** the sunset gradient `--sunset` (apricot `#FFB15C` → pome
`#F04A5A` → plum `#7A1E5C`) with dark text `#1C0B12`; bundle titles in
italic *Cormorant Garamond* prefixed with `✦`; UI text in *Outfit*; section
headings in *Playfair Display* gold (`--gold`).

**Home page:** a sunset banner per bundle from 21 days before its first date
until it ends ("Coming up" / "Happening now"), with "Open the guide →".

**Calendar grid:** a bundle's events collapse into one sunset chip
(`✦ Title`) placed first in the day cell, so it doesn't bury other events.

**Day popup (tap a date):**
- Bundles come first, one block each, in `guides.json` order. Each bundle
  shows exactly once, even when two bundles share a day.
- Each block is framed (pome border, faint pome tint) and contains:
  1. the big orange `day-guide-head` box: `✦ Title`, then
     "N events · tap to open the map, timeline & lineups". Tapping it opens
     the bundle page on that day.
  2. a pill toggle, "▾ Hide these N events" / "▸ Show the N events", that
     folds the list. The choice is remembered per bundle while the page is
     open.
  3. the bundle's events, indented behind a pome left rule, **sorted by start
     time** (untimed last, then stage number).
- If the day has other events, a dashed gold bar at the very top reads
  "+ N more events outside the bundle(s) ↓" and scrolls to them.
- Other events follow under a gold "More events this day" heading with a
  rule and a count pill, also sorted by start time.

**Picture for the chat:** a button at the top of the day popup draws the day's
events as a PNG in the browser (canvas, no library): "Where are we going
tonight?" (or "on Saturday?"), then the events numbered in the popup's order. A
bundle is one line. The visitor picks a style (`PIC_DRAW`: Skyline, Programme,
Line-up, Receipt) and a colour (`PIC_COLOURS`: burgundy, gold, pink, rose); each
style opens in its own colour until one is picked. They can untick events;
unknown prices are left out. Phones get Share, other browsers Save. Every picture
shows the type as a tag (no emojis), the logo, `yerevent.club` and @yer.event
with the Instagram icon. Anna's own flat Canva style: Jost, Anton or DM Mono,
brand colours, no drawn or generated scenery. Photos come from Anna's Canva, one
per style: `picture-night.jpg`, `picture-square.jpg`, `picture-ball.jpg`,
`picture-ararat.jpg` (the last three are black and white, coloured in code).

**Bundle page (`?g=slug`):** sunset hero with mountain silhouette, stat
pills, a "Free only" filter when free and paid events are mixed (green = free,
apricot outline = ticket, dashed = invite only), a "What's on at the same time"
timeline with day tabs, one map with numbered pins per stage, then stage
cards with lineups.

**Copy tone:** short, plain, friendly. No marketing filler.

### Checking a change

Serve the folder (`python3 -m http.server`) and open a bundle day in a
phone-width browser (430px). In a cloud session use Playwright with
`executablePath: '/opt/pw-browsers/chromium'`; the Leaflet map won't load
there, which is expected.

## Exhibitions ("On view" page)

`?p=exhibitions` (redirect folder `exhibitions/`) lists every event of type
`exhibition` that hasn't closed: cards one by one (closing soonest first, then
opening soon), one map with a numbered pin per place, and the places with a
line about each. Rules, kept in the backend too:

- An exhibition's `Date` is its **opening day**; the sheet's `until` column is
  its **closing day** (yyyy-mm-dd). The calendar shows it once, on the opening
  day; the page and each day's popup ("N exhibitions on view this day") use
  the whole run. No `until`: listed for 30 days after opening, marked
  "closing date not announced".
- Places live in `venues.json` (`name`, `kind`, `match` keywords in lowercase,
  `address`, `lat`/`lng`, `about`, optional `far`). Add a venue there when a
  new gallery or museum turns up; any event at a known venue shows the venue
  box in its details. Don't invent opening hours: the "Directions & opening
  hours" link goes to Google Maps.
- Look: cream "gallery wall" (`--cream`) with framed pictures, so it reads
  apart from the sunset festival guides.


## Ski season page

Events of type `ski` (openings, parties, races at the ski resorts) are **kept
off the main calendar and list** and shown only on `?p=ski` (redirect folder
`ski/`): cards by month with resort filters, the resorts (venues.json entries
with `kind: "Ski resort"`, currently MyLer and Tsaghkadzor) on a map, a home
banner while any are upcoming, and a "❄ N ski events this day" line in the day
popup. The resorts' Instagram accounts (@mylermountainresort,
@tsaghkadzor_ropeway, @ropeway_tsaghkadzor) are Sources with the rule
type `ski`, so everything they post lands in this category.

## Holiday season page

Events of type `christmas` and `new year` stay **on the calendar** and are also
gathered on `?p=holidays` (redirect folder `holidays/`), split into Christmas
and New Year's. A market or fair keeps its last day in `until`. The banner, the
"Holidays" tab and the "🎄 N holiday events this day" line in the day popup
show only while there is something coming up. Look: fir green with gold and a
string of lights (classes `hol-*`).

## The vetting agent (backend, Apps Script, "auto tools.gs")

`vetRun` runs around 10:00, 14:00 and 18:00 and publishes from the Database without
Anna. `/agent off` and `/agent on` in Telegram stop and start it.

- It learns from the last three months: what Anna published against what she
  let pass, per venue and per type, plus examples of both in the prompt.
- Every new waiting event is scored once from 0 to 10 (tab `Picks`). Published:
  score 6+ (5+ for the holidays, 7+ when more than four weeks away), trusted sources from 4, up to
  4 events on a weekday and 7 on Friday/Saturday, more on the holidays.
- **No empty days:** for the next four weeks a day with nothing on it gets its
  best event, if one scores at least 3.
- **English only for events built on words** (stand-up, talks, films, plays,
  quizzes, clubs): others are never published by the agent and carry the flag
  `language: ...`. Music, parties, exhibitions, markets and sport are fine.
- Publishing comes first; then up to 4 weekly line-up posts are split into separate
  events, which are judged on the next run (keeps a run under the 6-minute limit).
- An event Anna deletes is never added again. Rows flagged `check`, `language`
  or `lineup`, and saved ones, are left for her.
- It replaced the GitHub "auto-approve" robot.

## Missing details, later posts and Telegram (backend, end of "auto tools.gs")

- `needs_(e)` decides what an event lacks (date, time, place, town, type, price,
  link, description; an exhibition needs its closing day, not an hour). "Check
  website" counts as no price. The admin and Telegram both use its answer
  (`missing` on every row): never work it out a second time elsewhere.
- Admin **🤖 Agent** tab: everything that went live without Anna (status
  `published` in `Picks`, trusted pages included). Incomplete ones first, in a
  solid red box with fields to fill. "Can't be found" and notes are kept in the
  sheet tab `Attention`. The Database shows a red tag and a "Missing details" filter.
- Live events are edited and deleted by name and day (`liveFind_`), never by row
  number alone: rows move whenever something is published.
- **Later posts complete earlier ones** (`bdMergeInto_`): same day and name, same
  day and venue (`bdSameVenue_`), a post that names the event but not its date
  (`bdFindUndated_`), line-ups, and waiting listings (`fillLive_`). Blanks are
  filled, unconfirmed details never copied. Names like "New Year's Eve Party"
  prove nothing, so the places must agree (`sameSpot_`). A different hour, or a
  doubtful match, becomes a note for Anna instead of a change.
- **Telegram:** only messages that need Anna make a sound ("🔴 NEEDS YOU",
  `needYou_`, after each checker run; each gap is told once, and again within two
  days of the event). Everything else is counted (`dayCount_`) and comes once, in
  the evening, silently (`tgDigest_`). Don't add other automatic messages.

## The checker (backend, `chk*` in "auto tools.gs")

A second reader that compares events with the posts they came from.

- `chkGate_` looks at the agent's picks **before** they go up: mistakes are
  corrected, doubtful ones stay in the Database with the flag `check: ...`.
- `checkRun` (about 11:00, 15:00, 19:00, an hour after the agent) reads every
  coming live event that is new or changed (`version` in the tab `Checks`),
  Anna's own and trusted pages included. It then sends the "NEEDS YOU" message
  and the evening summary, so those are about checked events.
- A correction needs all of: the quoted words are really in the post, a second
  reading that isn't told what was found gives the same answer, `ykUnsupported_`
  agrees, and the post is about the same day. Only events published without Anna
  are corrected (blanks are filled everywhere); for Anna's own it leaves a note.
- Never changed on its own: the date, the name, anything Anna typed (`by_hand`).
  Wrong dates and cancellations become a note.
- **Doubles are deleted without asking** (Anna's rule, 2026-12-25), but only when
  two separate comparisons of both listings (`chkPairs_`) say "yes" (or neither says "no" and both listings have the same post and hour); "unsure"
  becomes a note. The better one stays (`chkKeep_`: Anna's own first, then the
  one whose place and hour are right, then the fuller one) and takes over what it
  lacked. The gate does the same with a waiting double of a live event.
- **Everything it changes or deletes goes into the tab `Checker log`** with what
  is needed to put it back. Admin: 🤖 Agent > 📜 Log of changes, with Undo. An
  undone change is never made again (`by_hand`; `nodouble` for a pair).

## Privacy, cookies and terms

- Google Analytics loads **only after "Accept"** on the cookie bar
  (`consent.js`, choice in localStorage `yerevent_consent`; footer "Cookie
  settings" asks again). Never add the gtag snippet straight into a page.
- `privacy/` (privacy + cookies) and `terms/` are plain pages styled by
  `legal.css`. Keep them short, bland, standard-template wording: no
  explanations, no lists of every service, no friendly asides. If the site
  starts collecting a new kind of data, add a line in that style and change
  the date.
- Keep copy honest: no "every event", no reviews or ratings we didn't collect.
- Keyboard: tappable divs get tabindex/role and open with Enter (script at the
  end of `index.html`); give new icon-only buttons an `aria-label`.

## Reading posts (backend, Apps Script)

- `claudeExtract` uses the cheapest current model (`CLAUDE_MODEL`), low effort,
  with the instructions cached. Keep it cheap: Anna pays per post.
- Every answer is compared with the post by plain code (`ykUnsupported_`): a
  date, time or price that isn't in the text is read once more; a price still
  unconfirmed becomes "Check website", and an unconfirmed date or time gets the
  flag `check: ...`. Flagged events are never published automatically.
- No credits or Claude unreachable: posts stay `new` and are read later.
- Sources in the group `regional` are paused. `scanRegional` reads their last
  7 days, run by hand when Anna asks for it.

## Times

- The sheet's `Time` column is **plain text** ("8 PM", "8:30 PM – 11 PM"). Every
  write goes through `normalizeEventTime`, into a cell formatted as text:
  otherwise Google Sheets makes a clock cell of it, which arrives as
  `1899-12-30T20:02:00Z` and means 11 PM (Yerevan was 2 h 58 min ahead of UTC then).
- `readTime_` and its `clock*` helpers are the same code in `index.html`, the
  admin and the backend. Change all three together, and never parse a time elsewhere.
- `ykUnsupported_` wants the very hour in the post; "8 January" doesn't prove 8 PM.
- `fixAllTimes()` cleans the whole column again; `fixAllTimes(true)` only lists.
