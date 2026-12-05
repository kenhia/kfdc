# kfdc visual identity

Decided 2026-08-04 with the approved concept
([`design/kfdc-concept.html`](design/kfdc-concept.html) — self-contained,
open in a browser). The board is a **night-ops FDC plotting board**: dark
olive-charcoal ground, manila ink, grease-pencil accents. Single-theme dark
is a deliberate commitment, not an omission.

## Rules that outrank taste

- **Dense on purpose.** Widescreen, information-first, breaks
  whitespace-worship deliberately. Never "clean it up" into a marketing page.
- **The FDC vocabulary is load-bearing** (Ken is ex-11C): Fire Missions
  (active sprints) · On Deck / priorities of fire (ranked queue) ·
  Deconfliction (sequencing collisions) · Commander's Call (blocked on Ken) ·
  Operations (multi-project programs) · Sensor Net (health/risk) ·
  Net Log (radio traffic on the fires net — what changed since you last
  looked, observed times, panel codes FM/CC/OD/OP) · Ticker (korg's own
  transition log, footer strip) · Rate of Fire (work-item flow — are we
  gaining or losing ground).
- **A constant-height panel goes first in its column** (#1841, sprint 022).
  Every panel on this board grows with the corpus except one: Rate of Fire is
  a native-pixel svg of korg's flow window, drawn 1:1 and never stretched, so
  its height is the same on an empty board as on a full one. Placed last it
  was the panel that paid for everyone else's growth — Ken measured it, with
  four rows in Commander's Call a maximized board still had to be scrolled to
  reach it. Placed first it cannot be pushed off, and the panels that *can*
  absorb the overflow are the ones that do. The rule is about height
  constancy, not importance, and it is the column-ordering counterpart of
  *nothing renders past its box*.

- **Two transition feeds, and they must not converge** (kfdc #1186,
  sprint 008). The Net Log is *observer-relative* — what this board saw
  change, at observation time, in FDC verbs. The Ticker is
  *korg-authoritative* — what korg recorded, at korg's exact instant, in
  korg's own words (`proposed→active`, never translated to `firing`). They
  differ in **form** as well as content, which is how the division of labour
  reads without being explained: the Net Log is a vertical transcript, the
  Ticker a horizontal run. Measured, not assumed: on the live window only 4
  of 20 korg events had any Net Log counterpart, and the Net Log's own
  majority traffic (queue movement, splash, awaiting) is invisible to korg's
  log by construction.
- **The board renders the rollup; real korg renders the node** (kfdc
  #1203, sprint 016 — korg+ GP-1 at its sharpest). Every ref on the board is
  a link into korg, and on the desk it opens korg *in a pane beside the
  board* rather than navigating away. kfdc therefore never grows notes,
  comments, an edit form or a clear-awaiting button: the thing that owns
  those is on screen next to it. A future "just a small edit here" is a
  change to this contract, not a feature. See § Expanded mode.
- **Proposed/unbuilt things get dashed borders** (grease-pencil); live data
  gets solid. Never blur that line.
- Status is encoded in form + color, never color alone (chips carry text).
- Data and labels in mono (`ui-monospace`), prose in system sans;
  `tabular-nums` wherever digits align.
- **Say one thing once.** Where two panels would draw the same fact, one
  draws it and the other says who did. A program's declared order belongs to
  Operations; On Deck collapses its queued slices into a single roll-up row
  (`PROGRAM` tag in `--cyan`, span chips, `n of m slices`), and Deconfliction
  prints `n sequenced by <program> — drawn in Operations` in place of the
  cards (kfdc #1064/#1070, sprint 007).
- **A status literal with no treatment renders neutral, never the default's.**
  Every korg status the board paints states its own rule, and the base carries
  layout only. A predicate per state (`class:holding={…}`) silently makes the
  base a treatment for every literal nobody matched — which is how korg's
  `queued` arrived and read as in flight (kfdc #1444, sprint 012). korg owns
  the vocabulary and grows it between deploys, so the board *will* meet an
  unrendered literal in production; quiet is the only safe default. Program
  states: `queued` cyan, `active` amber, `holding` neutral, `done` dim,
  `parked` recessed slate (see § Parked work).
- **A filled chip means something is happening; the outline chip is rest.**
  `holding` is the board's only unfilled status chip — korg's resting state
  between slices, and the state a program spends most of its life in. It was
  red until kfdc #1196, on a semantic korg does not have (awaiting-Ken is a
  column set by `set_awaiting` and drawn by Commander's Call, never a status),
  so the alarm was near-permanent and led nowhere. **Red is for an ask, never
  for a resting state.** `parked` is the second unfilled chip and is *dashed*
  where `holding` is solid — the board's existing grease-pencil convention for
  a thing that is not settled, doing the work of separating two states that
  both mean nobody is working on this.
- **Nothing disappears silently.** A panel that hides rows names what it
  hid and where it went — the roll-up is expandable (`▸`/`▾`, the board's
  only interactive control), and the Deconfliction aside is a faint receipt
  for a card that is not there. An empty panel must never be the result of
  quiet omission.
- **Nothing renders past its box** (kfdc #1284, sprint 014). Density is
  spent on information, never on content the panel then clips or spills. The
  board is a table-heavy layout, and the trap is specific: a cell that cannot
  shrink makes an auto-layout table exceed its own declared `width` and take
  every row in the column with it. Two shapes cause it — adjacent inline
  chips with no whitespace to break on, and a flex item whose
  `text-overflow: ellipsis` can never fire because `min-width: auto` will not
  let it shrink. The remedies are a wrapping `.chips` group and
  `min-width: 0` on the item *plus* `max-width: 0` on the cell; `.aim` and
  `.slice-t` bound theirs with an em `max-width` instead, which works only
  where the box is content-sized rather than a table column. **Measure before
  choosing** — the screenshot shows the symptom, and the row that leaks is
  usually not the row at fault.

## Wall mode

`/wall` — the same board, on an unattended widescreen (kfdc #1204, sprint
014). It is a display **mode**, not a second layout: one `Board.svelte`
renders both, and a panel that behaves differently on the wall takes a
`wall` prop rather than growing a variant. Anything that needs a different
*layout* on the wall is a sign the desk board's density was wrong.

- **The wall draws no affordance it cannot honour.** Nobody is at the
  keyboard, so On Deck's roll-up — the board's only interactive control —
  renders as text: collapsed, no caret, `n of m slices` kept. That last part
  is the honest half; it says there is more behind the row without offering
  to open it, and #1064's argument is that the collapsed form is the
  informative one anyway. **This is a rule, not a one-off**: any future
  disclosure (korg+ GP-11's kfo summary bar above On Deck is the next one)
  needs a text form, not a disabled state.
- **Chrome here means prose, not data.** kfdc had almost none to drop, which
  is the point of having built it dense. What goes is the mission tagline —
  it explains the board to someone meeting it, and the wall has no first
  meeting. What **stays**: the crest and wordmark (identity matters more to a
  screen recognised from across a room than to a tab opened on purpose), and
  every scope claim — `omitted: n done`, `feed: korg transitions · newest 20`
  — because removing one makes a panel claim more than it knows.
- **A wall that cannot refresh says so.** The wall polls on the board's one
  cadence (`POLL_INTERVAL_MS`, imported, never restated — two clocks would
  disagree about how fresh the board is). When a refresh fails it **keeps the
  last good board** and prints `NO REFRESH <age>` in the statline beside
  `asOf`; it does not blank to No Comms. No Comms is right for a cold load —
  there is nothing to render — but once there is a board on screen, the last
  thing korg actually said beats an error page nobody is standing there to
  reload. Silence is the failure mode: a stale queue rendered as if current
  is exactly the wrong information the wall cannot be scrolled away from.
- **One client clock, and only there.** Every age kfdc prints is measured
  against korg's `generated`. The staleness age is not an age of korg's data
  — it is how long *this browser* has been unable to fetch any, which no korg
  timestamp can answer.

## Staying current — the board refreshes, it does not reload

Both routes hold their payload in one `$lib/feed.svelte.ts` `BoardFeed` and
replace it from `/api/page`. The wall does it on a timer (#1204, sprint 014);
the desk does it when Ken asks (#1496, sprint 018). It is one mechanism because
the guarantee is one guarantee, and the desk earned its half the moment it
stopped reloading.

- **A failed refresh keeps the last good board, on both routes.** No Comms is
  right for a cold load — there is nothing to render. Once there *is* a board,
  the last thing korg actually said beats an error page: on the wall because
  nobody is standing there to reload it, on the desk because a blip would
  otherwise throw away a board Ken was reading and the korg pane with it. The
  `NO REFRESH <age>` marker in the statline is the same marker on both.
- **The one thing the board DOES reload for is a new kfdc** (#2190, sprint
  022). Refreshing in place has a cost nothing else on this page pays: the tab
  goes on executing the client bundle it was *served* with, so after a deploy it
  draws the old board over new data indefinitely. Measured, not feared —
  minutes after sprint 020 deployed, Ken's board was still drawing the pre-020
  layout with both soaking programs under Operations while the server had been
  correct for two hours, and only relaunching it helped. **The wall is the worst
  case**: the one display nobody ever reloads, silently running old code after
  every deploy.

  So `/api/page` carries `build` — the published version label `0.5.0-<sha>`,
  read from the `VERSION` file the bundle ships (`$lib/server/build.ts`) rather
  than minted here, because a build id that could disagree with the deployed
  version would be worse than none. `BoardFeed` compares every successful load
  against the build the page was served with, and takes the new one: the wall at
  once, the desk after a `BOARD UPDATED reloading` notice, since a board that
  blanked under Ken's cursor with no explanation is indistinguishable from a
  crash. It is latched — one deploy, one reload.

  **Two nulls are not a change**, and that is the load-bearing half. `null`
  means the server cannot say which build it is, which is the *ordinary* answer
  under `npm run dev` (no stamp in the tree). A change requires both sides real
  and different, because the alternative is a dev board that reloads on every
  poll forever. That is korg+ GP-13's consumer half — where the answer is "I
  cannot say", do nothing rather than substitute — applied to a field of
  kfdc's own rather than one of korg's.

  What this does **not** reintroduce is the problem #1496 fixed. A build change
  happens once per deploy, so the pane is lost once per deploy instead of once
  per refresh, and it comes back from `sessionStorage`, which is exactly the
  floor that store was built to be.

- **A refresh that hangs is the worst failure, not the mildest**, so it is
  bounded (`REFRESH_TIMEOUT_MS`, 30s). `fetch` has no default timeout, and a
  socket that never answers leaves `misses` at zero forever — the board goes
  stale carrying *no* staleness marker, which is exactly the silence wall mode
  exists to prevent. The bound sits well inside the 3-minute poll so a hung
  refresh always resolves before the next is due.
- **The desk does not poll.** Somebody is at the keyboard. A board that
  re-sorted itself under the row being read would be the desk's version of the
  wall's problem — right data, wrong moment.
- **`Ctrl+R` and `F5` are claimed; `Ctrl+Shift+R` is not.** The reflex Ken
  already has becomes the in-place refresh, and a real hard reload stays one
  keystroke away for when the *app* is what needs re-fetching. Measured in a
  real browser: on the desk both are `defaultPrevented` and each fires exactly
  one `GET /api/page`; `Ctrl+Shift+R` and `Shift+F5` are left unclaimed and
  fire none; the wall claims nothing at all. (Whether Chromium then suppresses
  its own reload is not observable headlessly — there is no browser UI to
  service the shortcut, and a first pass that thought it had measured it was
  reading an artifact. The control that exposed it: the wall, which arms
  nothing, "survived" identically.)
- **This hotkey may be advertised where `close (Esc)` may not.** Both die the
  same way — focus inside korg's cross-origin frame, and the board's window
  sees no keydown at all. The difference is what happens next: Escape's failure
  mode was *nothing*, while Ctrl+R's is a real browser reload, which refreshes
  the board and restores the pane from sessionStorage. It degrades to the thing
  it replaced. *The board draws no affordance it cannot honour* is satisfied by
  a fallback, not only by a guarantee.
- **One name for the endpoint, in one place.** `payload.fetchPayload` is the
  only thing that spells `/api/page`, the same instinct as `korglink.nodeHref`
  (GP-16) turned on kfdc's own surface. It shipped as `/api/wall` and was never
  wall-specific — its own header said "the page payload" from day one — and a
  name that says *wall* on the desk board's only data path is a name that has
  stopped being true. Same reason `WallFeed` became `BoardFeed`.

## Expanded mode — the korg pane

`/` only (kfdc #1203, sprint 016; slice 2 of program korg:1471). Clicking any
ref on the desk board opens **real korg** in an iframe pane to the right of
the board, deep-linked to that node.

- **The pane is the whole node; the board is only the rollup.** This is what
  keeps kfdc edit-free *by construction* rather than by discipline — there is
  nothing to be tempted by, because the edit surface is real korg sitting
  next to the board.
- **One-way control, v1.** kfdc sets `iframe.src`. No `postMessage`, no
  handshake, no state sync, in either direction (korg+ GP-17). A channel
  between the two would be the first step toward a second korg UI.
- **Every ref is a real `<a href>` first.** The pane is an enhancement *on* a
  link, never a substitute for one: ⌘/ctrl/shift/alt-click and middle-click
  are left to the browser, and "copy link address" works. `$lib/NodeRef` is
  the one component that draws a ref, and it hijacks only the plain
  left-click.
- **One rule builds every korg URL** — `$lib/korglink.nodeHref`, which is
  `${base}/n/${node_id}` and takes no `kind`. korg resolves the kind
  server-side. A consumer-side kind → path map is forbidden (korg+ GP-16),
  and the one kfdc used to keep was wrong in production: `/work-items?wi=N`
  was a URL korg never served, so every Net Log work-item link quietly landed
  on the unfiltered list. Because korg now has a page for every kind, no ref
  degrades to plain text any more — kfdc #993's don't-fake-URLs rule stands,
  it simply has nothing left to catch.
- **Asking for the node already on show is a real request** (kfdc #1551,
  sprint 022). The pane is one-way, so `PaneState.node` is the node kfdc last
  *set* — never the page the reader is looking at, which is cross-origin and
  unknowable. It follows that a repeat click on the last ref means *go back to
  that node*, and the pane must honour it. It did not: the iframe was keyed on
  `node`, so the request that changed nothing the key watched created no new
  element and therefore did not navigate. Ken's report was exact — click a
  ref, navigate away inside korg, click the same ref, nothing — and his
  workaround (click a different ref and back) was the fix performed by hand. The
  key is now a **monotonic `frame` counter** bumped by every `show()`. Note what
  this rules out: the tempting `if (nodeId === this.node) return` guard IS the
  bug, and it looks like a saving precisely because the state it compares is the
  only state kfdc can see. The reason a new element rather than a re-pointed
  `src` is that reassigning `iframe.src` pushes onto **top-level** session
  history, handing the board a Back button that rewinds the pane instead of
  leaving the board.

- **The pane's capability surface is a knob, and it is not the channel GP-17
  forbids** (kfdc #1497, sprint 018). A cross-origin frame holds a
  Permissions-Policy feature only if the embedder delegates it with `allow`, and
  `clipboard-write` defaults to an allowlist of `self` — so korg's Copy Sprint
  Command failed in the pane and nowhere else, with a permissions-policy error
  that reads like korg's bug and is kfdc's. kfdc serves no `Permissions-Policy`
  header of its own, so the delegation was always ours to give. **The next
  report of "X does not work in the pane" goes to the `allow` list first**,
  rather than back to first principles about whether the pane is the right
  shape. Delegating a capability lets korg do its own job inside the frame; a
  `postMessage` handler would let the two round-trip state, and only the second
  is the road to a second korg UI. `clipboard-read` is deliberately *not*
  delegated: korg's image paste reads `ClipboardEvent.clipboardData`, the
  reader's own gesture, which needs no permission.
- **The pane survives a refresh because it is never unmounted.** That is a
  consequence of the desk refreshing in place, not a feature that was built —
  and it is strictly better than restoring, because the iframe keeps *exactly*
  what it was showing, including wherever Ken navigated to inside korg.
- **sessionStorage is the floor, not the mechanism.** Two reload paths can
  never be intercepted: the installed app window's own refresh control (browser
  chrome) and Ctrl+R while focus is inside korg's frame. So the open node is
  written to `kfdc.pane.v1` and reopened from an **effect** on mount — not from
  the constructor, because the server renders the pane closed and an `{#if}`
  that differs between the SSR'd HTML and the first client render is a
  hydration mismatch. Per-tab and dying with the window, so the board never
  resurrects a pane in a window opened days later; cleared on close, so a pane
  deliberately dismissed stays dismissed; hardened-parsed, so a corrupt value
  opens nothing rather than throwing. It restores only the node **kfdc** set —
  wherever Ken navigated to inside korg is cross-origin and unknowable, and
  `postMessage` is forbidden (GP-17). **That stays a gap.** The in-app refresh
  is the answer with full fidelity; this is the floor under the paths it cannot
  reach.
- **Storing which node was open does not breach GP-1.** The plan's 2026-08-20
  test is *would korg changing make the stored value wrong?* — and what is
  stored is which surface the reader last had open, named there as the
  consumer's own display chrome. Not one field of the node: the pane fetches
  live korg either way, and a node since archived simply renders korg's own
  answer for it.
- **The wall has no pane.** It is a display mode, not a workstation. Refs
  there stay the plain links they always were — the wall withdraws the pane,
  not the address — and `Board.svelte` hands the wall a *disabled* pane so no
  panel needs a `wall` prop just to decide whether a ref is clickable. Same
  rule as On Deck's roll-up: no affordance it cannot honour.
- **The board sheds a column rather than overflowing one.** `.deck-main` is a
  CSS container and the board's column count keys off *its* width, not the
  viewport's — the reason a pane taking a third of the screen does not
  reproduce #1284. Measured with a headless browser (jsdom cannot see
  layout): 3840→1200, pane closed and open, zero overflow; reverted to the
  old viewport media queries the pane-open board keeps three columns and
  spills 12px at 1920/1600/1366.
- **The pane's width is bounded by a floor under the board, never by a cap on
  the pane** (kfdc #1489, sprint 017). Sprint 016 shipped
  `clamp(420px, 38%, 900px)`; on a 3440px screen that pinned the pane at its
  cap and the intended 38% never once applied — korg cramped, board stretched,
  which is the report #1489 opened with. One fixed number cannot serve a laptop
  and a 34" ultrawide, so the invariant the cap was really protecting — *the
  board never becomes the sidebar of its own dashboard* — is expressed the
  other way up: `clamp(420px, var(--pane-w, 38%), calc(100% - 640px - 14px))`.
  Measured (deck 3404): unset renders the pane 1294px and the board 2096px,
  three columns; a stored 41.1% renders 1399/1991, three columns; zero overflow
  at 3440/2560/1920/1600/1366. Negative-tested both halves — with 016's cap
  back, a stored 41.1% still renders 900px, *a settings dialog whose value CSS
  silently discards*; with the floor removed, 80% on a 1920 screen crushes the
  board to 363px.
- **The pane is `box-sizing: border-box`, and that is load-bearing.** The board
  has no global border-box rule, so `flex-basis` sizes the content box and the
  pane's 1px borders land outside it — a reader who asks for 1400px gets
  1402px. Two pixels is small; a settings box whose number is not the number is
  not. Scoped to the pane: retrofitting border-box across a mature layout is a
  different sprint.
- **The reader's width lives in the browser, not in korg.** `localStorage`,
  per browser, `kfdc.settings.v1` — kfdc's first client-side preference. It
  does not breach GP-1: how wide one reader's pane is on one monitor is not
  korg's data, and putting it server-side would mean a settings endpoint, a
  store on kubsdb and a *deploy* to change a number. Pixels in, percent stored
  — Ken reasons against a monitor he can see, the board holds a proportion that
  survives a different window. The percent is of `.deck`'s content box, the box
  a `flex-basis: %` actually resolves against; `window.innerWidth` would be off
  by the body's 36px, which is small enough never to be noticed and never
  right. **`$lib/settings.svelte.ts` mirrors the CSS clamp** so the popover can
  print what will render rather than what was asked for — CSS owns the
  enforcement, because it has to hold at any window size with no JS.
- **Unset is not 38 — it is silence.** Nothing stored means no `--pane-w` and
  no inline style, so app.css stays the single home of the default and `reset`
  clears rather than writes. A corrupt, absent or foreign-shaped stored value
  falls back the same way; the alternative is a board that throws on load for
  the only person who has one.
- **The gear is a masthead control, and there is no gear on the wall.**
  `$lib/MastheadControl` owns everything about being a popover — open state,
  focus, dismissal — and knows nothing of its contents, so #1202's transmit
  drawer supplies contents and nothing else. It is not rendered on `/wall` at
  all: nobody is at the keyboard, and a settings gear there is exactly the
  affordance § Wall mode forbids.
- **Escape belongs to the popover, and is stopped there.** The bullet below is
  why this needs saying: a same-origin popover *can* honour Escape, but only
  while it holds focus, so it takes focus on open and that is what the tests
  assert. It also calls `stopPropagation`, because KorgPane listens for Escape
  on the window — without it one keystroke would close both, and dismissing a
  settings box would cost the reader the korg node they were reading. Verified
  in a real browser with the pane open and the frame loaded, which is the state
  that caught sprint 016 out.
- **The pane promises the ✕, not Escape.** Chromium hands focus to a
  cross-origin frame shortly after it loads, and that frame's keystrokes are
  korg's — the board's window sees none of them. `close (Esc)` shipped on the
  sprint-016 deploy and was measured false in production within the hour:
  `document.activeElement` became `IFRAME.pane-frame` and the window recorded
  **zero** keydowns from that moment. The Escape handler stays, because it works
  deterministically whenever the board holds focus, but it is **not advertised**
  — an affordance the board cannot honour must not be drawn, exactly as On Deck's
  roll-up renders a caret nobody can press as text instead.

  Measured, so a later sprint can argue with it rather than re-derive it:
  reclaiming focus on the frame's `load` is **too early** (focus is back in the
  frame within 1.2s and Escape is dead), while reclaiming at load+50ms holds,
  and so does load+250ms and load+1000ms. So a reliable Escape is available —
  at the price of a timing race whose failure mode is Escape silently dying,
  invisible to every gate `just check` runs. That price was judged too high for
  a control the ✕ already covers. `postMessage`, the only thing that could cross
  the boundary properly, is forbidden by GP-17.

- **korg must admit the origin, and only production is admitted.** korg
  serves `frame-ancestors` from `KORG_FRAME_ANCESTORS`, whose one entry is
  `https://kubsdb.encke-wahoo.ts.net:8100`. Verified live in both directions:
  from that origin the frame loads korg's real UI; from `127.0.0.1` it is
  refused with a CSP violation. **The consequence for local development is
  that the pane cannot render** — `npm run dev` serves 127.0.0.1, which the
  allowlist does not name. That is correct default-closed behaviour (GP-17:
  embedding is not authentication, and the allowlist is not an ACL), and the
  pane offers `open in korg ↗` regardless. kfdc does not try to detect the
  refusal: a cross-origin frame cannot be inspected, and guessing would mean
  claiming something the board does not know.

## Parked work — korg's word, and what the board does with it

korg gained `parked` for sprint proposals and programs in its sprint 072 (korg
#1534/#1535): **deferred until a condition fires, with no end date.** It is a
real gap in the vocabulary, not a synonym — `declined` asserts a decision *not*
to do the work, and a proposal blocked on hardware in for RMA is neither
declined nor honestly live. korg+ **GP-19** is the contract, and its division of
labour is the whole design:

> korg owns the distinction, emits the literal, and keeps parked rows visible in
> a de-prioritised order. A consumer may **filter** on that literal and may
> never **derive** dormancy for itself.

So kfdc reads korg's `status` and nothing else. Inferring parked-ness from a
stale `updated`, an empty slice list, a tag convention or prose in a comment is
the one thing the decision forbids outright — it is GP-13's state half in the
visibility register, and korg #1196 is the scar it comes from.

**The treatment** (kfdc #1536). `.op-parked` is the only program card that
recedes *below* the neutral base: every other card is built on `--panel` or
lighter and sits on the board, this one is built on `--ground` and reads as a
recess in it. That is the status made visual — still here, deliberately not in
play. The chip is unfilled like `holding`'s and dashed, which is what separates
them at 10px: holding rests between slices and resumes on its own, parked waits
on something outside korg. **No `--red`** — #1196's rule applies here with more
force, not less, because parked is long-lived by definition and an alarm the
reader cannot clear is exactly what made red wrong the first time.

**The setting** (kfdc #1540). "Include parked" is the second row of the settings
popover, **off by default** — the whole request was that dormant work stops
occupying the board, and shipping the control defaulted to *show* would ship the
switch and none of the benefit. It is display chrome, not korg's data, which is
what keeps it inside GP-1: korg changing cannot make the stored value wrong.

**One filter, one place.** Parked rows reach the board through several doors —
On Deck and its program-collapse path, Operations, the statline, per-project
depth — and a filter written at each door leaks at the one nobody listed.
`withoutParked` in `$lib/board.ts` filters the collection once and carries the
per-collection reasoning; every panel downstream renders what it is given and
does not know the setting exists. It filters exactly **`queue`** and
**`programs`**, and the things it deliberately leaves alone each have a reason
recorded beside them — notably `blocked` (a parked blocker is still an unmet
blocker, so hiding it would have Deconfliction call work ready when it is not),
`programs[].slices` (a program's plan, and its `remaining`/`total` counters —
dropping a parked step would report progress that came from putting work on
hold), and `awaiting` (a decision pending on a parked row is very often the
decision that would *unpark* it, so hiding it makes the setting self-sealing).

**A display toggle must not rewrite a measurement**, and here it structurally
cannot: Rate of Fire reads korg's work-item flow series, and the Net Log digest
is assembled server-side from the raw rollup. Neither is derived from the value
this filter returns, so neither moves when the checkbox does — by construction
rather than by discipline. It also means toggling the setting can never be
mistaken by the Net Log for korg activity.

**The wall's answer is fixed, and it is suppress.** `/wall` has no gear (§ Wall
mode — *the wall draws no affordance it cannot honour*), so a preference with no
control there must not be able to reach it. The wall is an at-a-glance display
of what is in motion, and parked is the definition of what is not. It is guarded
twice on purpose: the wall is handed no `localStorage` to read, and `Board.svelte`
writes the rule again as `!wall &&` at the point of use.

**And the hiding is named.** Suppressing parked is the largest piece of hiding
kfdc does, so it is the last place *nothing disappears silently* may be skipped:
On Deck and Operations print `· n parked, hidden by a board setting` on the same
line as korg's omitted counts. The count is kfdc's own — korg's `*_omitted` says
what *korg* withheld, and only the board knows what the board chose not to draw.
It wears `--slate` rather than `--faint` because of the two halves of that
sentence, this is the one the reader can undo from here.

## Soaking work — a clock, where Operations drew a demand

korg gained `soaking` for programs in its sprint 079 (korg #2151), and kfdc's
half is sprint 020. The problem was Ken's, stated exactly:

> With the current state of 2070, I will essentially be looking at an
> "almost done" program for a couple of days with not much that I can do
> immediately to drive it forward.

A program whose engineering is finished but whose acceptance can only be
satisfied by the **passage of days** had nowhere to sit. It stayed `active`,
Operations drew it, and **Operations means "wants your attention"** — so for two
or three days the board generated demand nobody could satisfy. The framing that
matters, and the reason this was a kfdc sprint at all: **korg was not wrong;
the rendering was.**

`soaking` means *all slice work is done; acceptance waits on extended tests that
only time can satisfy.* korg+ **GP-19**'s 2026-09-10 amendment is the contract,
and its point is that *declared vs derived is a spectrum*: `soaking` is declared
like `parked` (korg never sets it), but korg gates it on **entry** — every slice
terminal, at least one live soak — and lifts it on **exit** like the derived
`queued`, promoting the program back to `active` the moment a new slice starts.
Ask about a status's entry and its exit separately. As with `parked`, kfdc reads
korg's literal and chooses only whether to *draw* it; deriving "waiting on time"
from a slice list, a stale `updated` or prose in a comment is forbidden outright.

**Delayed Ops** renders them, below On Deck. **Its defining property is what it
does not draw: no slice chips.** Every slice of a soaking program is terminal by
korg's entry rule, so re-listing them would fill the panel with the one part of
the program nobody can act on — Operations' failure mode moved one panel down.
The soaks are the remainder, so the soaks are the content.

**Sprint 021 applied that rule a second time, to the panel itself** (#2193).
Sprint 020 drew every fact a soak carries — `#wi`, title, status, clock and
`invalidated_if`, a block per soak — and one day of Ken living with it measured
the result on a real board: a program nobody can advance was still drawing a
program's worth of card. So the card is **three lines at most**:

1. **the program** — title (a ref into korg), korg's status literal, one clock,
   and the span chips;
2. **one line of refs** — each soak as `#wi`, grouped by project, `,` within a
   project and `;` between them: `kmon #2180, #2181; kfo #2185`. Groups appear
   in **first-appearance order** and soaks keep korg's rank order within a
   group — korg ranks that array, and grouping may gather refs without
   re-ordering the projects;
3. **what it blocks** — and only when something is blocked.

The title, the status and the invalidation clause did not go anywhere: **the
`wi_number` is the link**, and korg holds all three one click away. That is GP-1
and GP-18 exactly — the board renders the rollup and **delegates** the node — and
it is why the compaction costs no information, only a click. What survives the
collapse is what a glance is for: which program, which tests, and how long is
left. `invalidated_if` is still a column in korg rather than prose in a body, for
kmon #2058's reason — a soak lives inside a live fleet and the reader it is
written for is the next agent about to touch the state it names — but that reader
now reaches it through the ref rather than off the board.

**Routed, not hidden**, and the distinction earns its own function. `withoutParked`
suppresses and must confess a count; `withoutSoaking` *moves* rows to a panel one
lower, so it has no `hidden` count to return — nothing was withheld. Operations
still says `· n soaking, in Delayed Ops`, because a program that was in that panel
yesterday is a question either way; it wears green rather than the `--slate` of a
hidden count, since this one is not undoable from here and is not a setting at all.

**GP-19's parked corollary does not bite here, and the reason is korg's not
kfdc's.** Filtering a parked *program* must never take its still-live slices with
it. A soaking program cannot have one: korg refuses entry unless every slice is
terminal, and promotes the program out the moment a slice starts. There is no
live slice to orphan — by korg's invariant, not by this board's care. If korg
ever relaxes that entry rule, the comment on `withoutSoaking` is the thing that
should stop being true first.

**"What does this block?"** was the sharpest thing in Ken's original framing and
nothing captured it. It derives from `board.blocked` — rows whose blocker is the
program, one of its slices, or one of its soak WIs — and it is the fact that
turns an anxious two-day wait into a shrug.

**Its rendering reversed in 021, and both readings were right for their card.**
Sprint 020 wrote *"blocks nothing — nothing is waiting on this"* out in words,
because on a card carrying an aim line and a block per soak an absent line would
have read as *not computed*. #2193 shrank the card to three lines, and Ken had by
then watched the panel answer the question — so the line now reads as the answer
it always was, and spending a line of a three-line card on it costs more than it
tells. **The derivation did not move.** `blocks` still
takes the **unfiltered** board on purpose: what a program blocks is korg's fact,
and a reader's parked setting must not be able to turn a real blocked row into a
false all-clear. It is the same reasoning that keeps `blocked` out of
`withoutParked`'s filter list.

**The clock** counts whole UTC days against the board's `generated` — Postgres's
clock, the rule `formatAge` already followed — never `Date.now()`, so the wall
and the desk cannot disagree about the same soak. Three states, three
treatments, the word carrying each: `3d` muted (the ordinary state, and
deliberately the quietest thing on the card — a soak with days left is not
asking), `due today` amber, `Nd overdue` red. Red is right *here* and wrong on
the card, and the test is #1196's: a reader looking at an overdue soak **can**
clear it, by judging the evidence.

Since #2193 there is **one clock per card**: the **soonest** `check_after` across
the program's soaks — the date the program next becomes judgeable, which is what
the panel's own subtitle promises. A soak korg carries with no date, or with one
it cannot parse, drops out of that comparison rather than winning it; and when
**no** soak has a date the card draws **no chip at all**. That is GP-13 in the
numeric register — render nothing where korg says it cannot say — and the same
trade the blocks line makes. Sprint 020's `no check date` wording was the right
answer on a card with a row per soak; on this one the ref is the place to ask.

**The treatment** keeps `done`'s green — the engineering *is* finished — in the
outlined chip form, because there is nothing here for the reader to do. Solid,
where `parked` is dashed: those two must not converge at a glance, since parked
waits on a condition with no end date and soaking waits on a clock already
running. The card stays on `--panel` rather than dropping to `--ground` like
parked: something is still running here. No `--red` on either, and the palette
gate now holds `soaking` to that alongside `holding` and `parked`.

**Sensor Net learned `reviewed`** in the same sprint (korg #2154). The mark is
korg's flag rendered and never written — marking a report read happens in real
korg, one click away in the pane (GP-18). Its setting is `include reviewed`,
phrased that way for the reason the parked row records — a ticked box means more
on screen — and it defaults **on**, which is the opposite of parked and
deliberately so: a reviewed report is not noise but the latest word from that
sensor, and Sensor Net asks *is the net reporting*, not *is there unread news*.
Defaulting to hide would let a diligent morning empty the panel down to
`net silent — no reports`, which is the panel's phrase for a fault. The wall
therefore fixes this one to **show** — the opposite of its parked answer, and
both are written as literals at the point of use.

## Scheduled work in flight — Standing Orders

korg gained `in_flight_schedules` on the board rollup in its sprint 076 (korg
#1644), and kfdc's half is sprint 023 (#1645). **Standing Orders** renders it,
in the first column between Fire Missions and Deconfliction.

**The failure is an invisibility, and it happened between two surfaces.** A
korg *schedule* is a work-item template plus a cadence — the restore drill, the
quarterly rotation, the thing a date makes appear. While it is due it sits in
`due_schedules`. The instant somebody materializes it, it stops being due —
correctly; that is korg's outstanding-item clause stopping a schedule competing
with the item it just produced — and the open work item it left behind landed
in **no board panel at all**: in no proposal, not blocked, not awaiting, and
korg's `events` carries status *changes*, so being created was never one.
Measured on korg WI #1635 (schedule 1112): the first-ever materialization made
its own work invisible, and its only surfaces were korg's Schedules page and
the find-by-ID box.

**It is a panel because it had no host.** Fire Missions is proposals; On Deck
is the ranked queue; Commander's Call is the awaiting-Ken column; Delayed Ops
is soaking programs. Work that recurs by standing order rather than by anyone
calling for it is none of those, and having nowhere to sit is precisely how it
came to be invisible. It follows Fire Missions, so the first column reads:
**what is firing, what a standing order put in flight, what collides.**

**The chip wears `--amber-dim`, not `--amber`.** This *is* firing — a standing
order fired and its work is being done — so it belongs to the amber family and
a cooler colour would have the palette disagree with the panel. It is dimmed
because Fire Missions sits directly above it in the same column, and on a 3440px
screen two stacks of full-amber cards read as one long list of missions. The
subordinate tone is what keeps the column legible as three panels.

**The row draws two refs, and it is the only compact line on the board that
does.** korg carries the schedule's `node_id` expressly "so a consumer can link
the schedule as well as the item", and the two are different destinations for
different questions: `#wi` is the work being done, `⟳ korg:<id>` is the standing
order that will fire again. Both refs live in `row1` and the title below is
plain text — a clickable title as well would put three links on two
destinations, and it would leave the id grey and clickable beside another grey
thing that was not.

The title drawn is **`wi_title`**, the substituted one. korg's `title` on this
row is the *template*, `{DATE}` and all; printing a placeholder where a reader
expects work would quote a form instead of naming the job. The template rides
in the schedule ref's tooltip.

**The parked filter does not reach this block, and that is the sharpest rule
here.** korg's predicate reads `WI_UNFINISHED_STATUSES` on purpose so a parked
materialized item *stays* in it — "parked scheduled work is deferred, not
finished, and dropping it would re-hide exactly the item a person deliberately
set aside" (korg #810/#1644). Suppressing it on this side would re-create
#1644's own bug behind a checkbox, so `withoutParked` leaves
`in_flight_schedules` alone and `Board.svelte` passes the **unfiltered** board,
on the desk and on the wall alike. The wall suppresses parked *proposals*
unconditionally; these are a different fact wearing the same word.

**First work-item statuses the board paints.** Every chip before this one wore
a proposal's or a program's literal. `open` is the quiet one — unfilled, muted
— and deliberately so: every row in the block is in flight by construction, so
the chip is not there to announce that, it is there to separate the three
states from each other, and making the commonest the loudest would spend the
panel's contrast on what the heading already says. `resolved` is green and
outlined (the done family, not yet `done` — `soaking`'s argument exactly), and
**not red**, because #1196's rule holds here with force: "wants Ken" is a
column set by `set_awaiting` and drawn by Commander's Call, never a status
value. `parked` reuses the chip `parked` already has: GP-19 is a rule about
every node kind, and one word must not grow a second treatment.

**The panel is empty most of the time**, because a schedule leaves the block the
moment its work finishes — so its nothing-here line has to read as an answer
rather than as a panel that failed to load.

**No due-schedules surface, whatever the record once said.** korg WI 1644's
decision comment, korg's `docs/api.md` §1644, `board.rs`'s doc comment and
korg+ `PLAN.md` all stated that kfdc and korg-dash "already render
`due_schedules`" and "inherit it for free". Neither did, as of 2026-09-22 —
verified by grep in both repos. All four were corrected on 2026-09-25 (korg
#3085, korg sprint 088). The claim was load-bearing for a decision that
is still right (an additive sibling field costs consumers nothing), but nothing
in kfdc has ever drawn a due schedule. Rendering one is a separate question and
nobody has filed it.

## Order page — what has to happen before what

`/order` (sprint 028, korg #5183) answers **"what can start now, and what is it
waiting on?"** across every open and parked work item, live proposal and live
program. It is its own page, per Ken's ruling, not a panel: the desk masthead
links to it (`order ⇢`) and the wall does not. It shares the desk's korg pane,
so clicking any card opens the node in real korg (GP-18), and it honours the
pane width stored on the desk.

**Shape.** Columns by dependency depth. Column 1, **Ready now**, holds work
with nothing unmet upstream; then Wave 2, Wave 3, and so on. Inside a column,
work items sit in their proposal's box and proposals in their program's band.
A box whose contents span several columns reappears as a `↳ korg:N`
continuation label rather than stretching across the chart. Two more columns
follow the depth columns:
- **Cycle** holds anything in or behind a loop. It is given no number it does
  not have.
- **Independent** holds everything with no edge at all. That is most of the
  backlog, flowed two-wide so it cannot bury the chains.

**Depth is computed, not laid out** (`src/lib/order.ts`). "Ready now" is a
claim about the data. A layered-layout library picks ranks by its own
objective: network simplex slides a source rightward next to its successor.
So the column is the longest path over a constraint graph, solved in one
topological pass and unit-tested. CSS lays out the boxes, and an svg layer
draws edges between the cards where they landed. The rules:
- **A container's dependency is its contents' dependency.** An item cannot
  start before its proposal may.
- **"After X" means after all of X,** contents included.
- **An unmet blocker korg names in `blocked` that is not on the chart** keeps
  its dependent out of Ready now and is drawn as a red "waits on" line.
- **Any other off-chart dependency** (usually a finished one) is drawn as a
  quiet "after korg:N · off chart" note and moves nothing.

**Edges:**
- **Solid:** a human edge.
- **Dashed:** curator-written (`origin: kfdc-curator`), Ken's ruling on 5183.
- **Dotted:** *provenance not served*. korg holds every edge's origin but
  serves it only on `get_board.proposal_edges`, between two live proposals.
  Any edge with a work item or a program at an end arrives without it, and the
  chart says so rather than guess which pen drew it (GP-13). korg #5205 asks
  for `origin` on `neighbors`/`related`. kfdc already reads the field when
  present, so that landing needs no edit here.
- **Faint:** *sequenced*. Both ends are slices of one live program, so the
  program's order already says it. This is korg's `sequenced_by` rule with one
  deliberate difference: two items inside **one** proposal are never
  sequenced. korg's owner test does mark that case, but no slice order
  expresses it. Measured on 3808 → 3807, which would otherwise have been
  drawn faint.

**Filters.** `?program=<id>` and `?project=<name>`, in the URL so a view is a
link. A filter draws its members plus every node on their upstream and
downstream chains, **dimmed**. Depth stays the whole graph's: dropping a
blocker that sits outside the filter would put its dependent under a "Ready
now" heading it is not entitled to. Hovering a card lights its upstream chain
(amber) and its downstream chain (cyan).

**Reads.** The page uses korg's existing reads:
- `/api/board`;
- the lean survey, twice (open, parked);
- one `/api/work-items/:n` per item, for `check_after` and its `related`
  edges;
- `neighbors?label=depends_on` per proposal and program.

That is about 50 calls on kubsdb's loopback, six in flight. The page throws
(No Comms) rather than draw a chart missing a node's edges.

**The curator writes the edges** (curator/prompt.md § Order edges). Its bar
is conservative, because nobody reviews them one at a time. It writes an edge
only where the text names the other item, by number or by unambiguous title,
with a dependency phrase. It never infers from topic similarity. Each
dependent item carries one `⟦curator⟧ order:` comment citing every edge.

**Removing the curator's edges in bulk.** Ken asked that this stay possible.
- **One at a time:** each dependent item's `⟦curator⟧ order:` comment names
  its edges. `get_work_item` gives each one's `rel_id` in `related`, and
  `unrelate(rel_id)` removes it.
- **All at once:** until korg #5205 serves origin on edge reads, there is no
  API that lists edges by origin across work items. So it is one statement on
  korg's Postgres (kubsdb), scoped by the stamp the curator always writes:
  `DELETE FROM relationship r USING node n WHERE n.id = r.left_id AND n.kind = 'workitem' AND r.relationship = 'depends_on' AND r.origin = 'kfdc-curator';`.
  That statement removes every order edge, because an order edge's dependent
  is always a work item. Drop the `node` join to remove the curator's
  proposal-level sequencing edges too.

**The desk board does not change with these edges.** A work-item
`depends_on` does enter `get_board.blocked` (via `covered`). But the desk's
Deconfliction draws `proposal_edges`, edges between two live proposals, and
reads `blocked` only for its `sequenced_by` label. An item-level edge
therefore lands on `/order` and nowhere else. Drawing covered-item blockers on
the desk is a separate decision, and nobody has asked for it.

## Tokens

| Token | Value | Role |
|---|---|---|
| `--ground` | `#15170f` | page ground (olive-charcoal) |
| `--panel` / `--panel-2` | `#1c1f15` / `#22261a` | surfaces |
| `--line` / `--line-soft` | `#383d2a` / `#2a2e1f` | rules, borders |
| `--ink` | `#e9e3cc` | primary text (manila) |
| `--muted` / `--faint` | `#a29d85` / `#757060` | secondary / tertiary |
| `--amber` | `#e2a63d` | active / firing / attention |
| `--red` | `#e0603f` | blocked / risk / awaiting-Ken — an ask, never a resting state |
| `--green` | `#97ba6b` | done / clear / healthy |
| `--splash` | `#b6f26b` | fire mission at work-complete — watch for impact |
| `--cyan` | `#8fb5ba` | project chips / queued info / the `queued` program state |
| `--slate` | `#8a97a0` | the `parked` state, and only that |

`--slate` is the board's only cool-neutral, and it exists for one status.
Everything else here is warm — olive ground, manila ink — so a desaturated
blue-grey is the one hue available that reads as *set aside* without reading as
an accent. korg's own pages reached the same conclusion independently and for
the same stated reason (`bg-slate-800`, korg #1535): parked sits nearest `done`,
but keeps a hue where done has none, because dormant is not finished and the two
must not converge at a glance. korg's `done` is neutral and kfdc's is warm, so
kfdc's parked is cool.

Semantic colors (red/green/amber lights) are reserved for state; `--cyan`
identifies projects everywhere. Panel headers: mono, uppercase,
letter-spaced, underlined by `--line-soft`.

`--splash` (kfdc #990) is deliberately brighter than `--green`: the
done-token stays muted, but splash is the moment Ken should be watching —
rounds complete, verification is the next event. Contrast on `--ground` is
~13.7:1 (the badge sets ground-colored text on a splash field, same ratio).

The Ticker carries exactly **one** accent, `--green` on a proposal reaching
`done` — a sprint shipping. Measured before it was written that narrowly: the
obvious rule, accent anything terminal, painted 12 of 20 rows green because
`resolved→closed` is Ken's routine verification sweep. An accent that fires on
half the rows is the background, not an accent.

Rate of Fire's series colors are validated, not intuited (sprint 010): the
obvious pair, `--amber` for added vs `--green` for closed, **fails** CVD
separation on the panel surface (ΔE 4.7 protan; the floor is 6) and the
normal-vision floor (11.1 < 15). `--red`/`--green` passes every perceptual
check (deutan 9.3, tritan 25.8, normal 22.9, contrast ≥3:1) and carries the
board's own state semantics — added is incoming load, closed is ground
gained — so the pair is legal under "semantic colors are reserved for state".
Direction (added up, closed down of a shared baseline) is the structural
identity channel; durable is solid, churn/not-yet-durable is a faded
`color-mix` step of the same hue.

Its totals line carries a rule the panel exists to enforce (sprint 011):
**no two figures may imply a comparison they do not support.** Numbers
covering the whole window go bare; one covering less names its span
(`durable in 6 oldest 3d of 10`) in `--faint`, loud enough to stop the
misreading and quiet enough that the figure stays the signal. The
qualifier is derived, not configured, so it appears and disappears with
the data. The same rule kills a figure outright when the input for it is
missing: a wrong delta reads as measurement, an absent one reads as
absence, and only one of those is honest.

## The installed app

kfdc is installed as an Edge web app on the desk, so the taskbar is a surface
the board has to dress (kfdc #1494, sprint 018). Before this it showed a
generated **K** tile: the tab was always right, but the *install* path was
starved — an SVG favicon and no manifest at all, so Chromium synthesised a
monogram from the title.

- **The mark is the reticle**, `src/lib/assets/favicon.svg`, rasterised to
  `static/` at 32 / 128 / 192 / 512 and committed. Four static files, not a
  build step; a one-off headless-Chromium pass renders the *actual* SVG, so
  what ships is the same mark the tab draws rather than a re-drawing of it.
  Colours land exact (`#15170f` ground, `#e2a63d` ring, `#e9e3cc` centre).
- **The crest is not a candidate**, and this is the second time that has been
  written down. The Brave Rifles mark has a silhouette floor far above icon
  size (see below, and sprint 008). Sprint 008 left *no purpose-drawn 16px
  glyph* open; the reticle answers the installed-app slot at 192/512, where it
  is plainly legible, without reopening the 16px question.
- **Head declarations split by job.** The manifest and the raster icons live in
  `src/app.html`, where `%sveltekit.assets%` paths stay static and un-hashed —
  an icon imported through Vite is served from a hashed `/_app/immutable/…` URL,
  fine for a tab and useless as a shortcut icon. The SVG `<link rel="icon">`
  stays in `+layout.svelte`, where a route can still override it, carrying
  `type="image/svg+xml"` and `sizes="any"` so Chromium prefers it for the tab.
  The install path is unaffected either way: it reads the manifest's `icons`,
  and those are PNG only.
- **Maskable as drawn.** The reticle sits on a full-bleed `#15170f` square, so
  the same files serve `any` and `maskable` and nothing is letterboxed. The ring
  (outer radius 10.25 of 32) is comfortably inside the 40% safe circle; only the
  outer ~2 units of each tick tip fall outside it, so the most aggressive
  circular mask shortens the ticks and never touches the ring or the centre.
- **The gate is a real one.** `src/app-icons.test.ts` reads the manifest, reads
  each PNG's own IHDR, and holds the two to each other — because what goes wrong
  here fails *silently*: Chromium skips an icon it cannot use and falls back to
  the monogram, no test imports these files, and the build copies `static/`
  without looking inside it.
- **Edge caches the shortcut icon at install time.** A correct fix reads as a
  failed one until the app is uninstalled and reinstalled. That belongs in the
  deploy notes, every time.

## The regimental crest

The masthead carries the **3d Cavalry Regiment Distinctive Unit Insignia** —
"the Bug", adopted 1922, Ken's regimental affiliation (kfdc #1183). A unit
crest belongs on the letterhead, and the masthead is this board's letterhead;
that is the placement where it reads as earned rather than applied.

- Asset: [`static/brave-rifles.png`](../static/brave-rifles.png), the 128px
  entry of the native 1.25:1 ladder in the pack at `/gratch/kIcons/kfdc-icons`
  (whose `README.md` is the authoritative record of provenance, palette and
  per-size guidance).
- Source: `File:3d Cavalry Regimental Insignia.png` on Wikimedia Commons.
  Author United States Army — **public domain** as a work of the U.S. federal
  government, confirmed via the Commons API rather than inferred. Nothing was
  redrawn or recoloured.
- Rendered in its own enamel green and gold rather than retinted to the board
  palette: it is heraldry, and it should look like itself. Seated at `0.88`
  opacity so it sits inside a night-ops palette instead of on top of it.
- Sized at **56px** against the pack's own measurements — above its 48px
  silhouette floor so the scrolls, bugle and 3 read; well below the ~96px
  where `BRAVE RIFLES` becomes legible, so the mark never pretends to be
  readable text. A favicon-sized slot wants a purpose-drawn glyph, not a
  downscale of this; the pack's README measures why.

> ⚠️ Public domain settles **copyright** only. U.S. Army insignia carry
> separate limits on *use* under AR 670-1 and 10 U.S.C. § 771. This is a
> personal, tailnet-only board displaying the wearer's own regimental
> affiliation, which those rules do not reach — but this repository is public,
> so the caveat is recorded rather than assumed away. It would matter for
> merchandise or anything implying Army endorsement.
