# 028 — the Order page: what has to happen before what

Proposal korg:5203, slice 4 of program korg:5204 ("Low-hanging fruit,
2026-12-05"), run as karc leg `kfdc-97edb1` on kai. Covers WI 5183, Ken's
idea, with both his calls made on 2026-12-05 (comment 5371).

## The goal

A page that answers **"what can start now, and what is it waiting on?"**
across open and parked work items, live proposals and live programs. It is
half view and half data. korg's live backlog has almost no `depends_on` edges;
the dependencies live in prose. So the curator writes those edges
(`origin: kfdc-curator`, directly, no per-edge review) and `/order` draws
them.

## Decisions

- **The columns are computed, not laid out. This is pushback on the brief.**
  The brief called for elkjs or dagre. Column 1 is "Ready now", a claim about
  the data. A layered-layout engine ranks by its own objective: dagre's
  network simplex slides a source rightward next to its successor, so a node
  with nothing upstream can land in column 2 under a heading that says
  otherwise. So depth is the longest path over a constraint graph, solved in
  one topological pass in `src/lib/order.ts` and unit-tested. Cycles get no
  number. The constraints:
  - start ≥ container's start;
  - start ≥ dependency's finish + 1;
  - start ≥ 1 for an unmet off-chart blocker;
  - finish ≥ every child's finish.

  CSS grid lays out the boxes, and an svg layer draws edges between measured
  cards. The library would have bought crossing minimisation and routing, for
  a graph with a handful of edges, at about 1.4 MB. Raised on the proposal
  (comment 5380) for the overseer's ruling.
- **Containers carry dependencies both ways.** An item inherits its
  proposal's (and program's) dependencies. "After X" means after all of X,
  contents included. A container with charted contents is charted itself.
  Without that, a proposal's card landed in Independent while its items were
  drawn as continuations of a box that was not on the chart. Found by the
  first column test.
- **Provenance is three-valued.** Origin is a string (korg's stamp), `null`
  (korg says unstamped, so not the curator, which always stamps), or **absent**
  (korg did not serve the field). Only `get_board.proposal_edges` serves
  origin, and only between two live proposals. Every edge touching a work item
  or a program therefore arrives without it today, and the chart draws it
  **dotted: provenance not served**, rather than guess. This is the Branch B
  gap: korg WI **5205** asks for `origin`/`created` on `Neighbor` rows. kfdc
  already copies the key when present (`dependsOn`, tested), so it lands with
  no kfdc edit.
- **"Sequenced" follows korg's rule, minus one case.** Both ends must be
  slices of one live program, as `blocked.sequenced_by` requires. Two items
  inside one proposal are never sequenced. korg's owner test does mark that
  case, because the dependent's row and the blocker's owner are the same
  proposal, but no slice order expresses it. Found in the browser: 3808 → 3807
  rendered faint. Negative-tested: with the owner check removed, the new
  assertion fails.
- **Filters draw chain context, dimmed; depth stays global.** Dropping an
  off-filter blocker would put its dependent under "Ready now". The URL holds
  the filter state (`?program=`, `?project=`), so a view is a link.
- **Reads are korg's existing ones.** `/api/board`; the survey twice;
  `/api/work-items/:n` per item (for `check_after` and `related`); `neighbors`
  per proposal and program. About 50 calls, six in flight, on kubsdb's
  loopback in production. Any failure throws (No Comms), because a chart
  missing one node's edges would mis-place it.
- **Curator bar, as briefed.** It writes an edge only where the text names the
  other item, by number or unambiguous title, with a dependency phrase. It
  never infers from topic. The dependent is always a work item. One
  `⟦curator⟧ order:` comment on it cites every edge, which is also the
  per-edge route back out. I added "X, then Y" (both named) to the phrase
  list, because 5154's *summary* is where the 5147/5151 order lives: "Build
  per-bunker health … then tune Twin Locks". Its notes, which the brief cited,
  do not give it.
- **Bulk removal** is documented in `docs/design.md` § Order page. Until
  korg 5205, it is one SQL statement on korg's Postgres, scoped by
  `origin = 'kfdc-curator'` and a dependent of kind `workitem`.

## Premise check (start of sprint)

- **3808 → 3807: holds.** 3810's overseer comment 3681 says 3808's details
  stay empty "until the overseer curates them from 3807's thread". It names
  3807 by number.
- **5147 after 5151: drifted.** The order is in 5154's summary, not its
  notes, and it is by title plus "then". Hence the phrase above.
- **3773: no edge.** Its text is "after Phase C's playtests", which names no
  item. The curator should leave it unlinked.
- **"A written `depends_on` shows on Deconfliction": drifted.** A work-item
  edge does enter `get_board.blocked` via `covered`. But the desk's
  Deconfliction draws `proposal_edges`, edges between two live proposals, and
  reads `blocked` only for its `sequenced_by` label. Item-level edges
  therefore change nothing on the desk board. They live on `/order`.
- **Live state on 2026-12-05:**
  - 7 live proposals, 2 live programs (3689 holding, 5204 active);
  - 25 open and 5 parked items;
  - **zero** in-set `depends_on` edges, so before the curator runs every node
    is Independent, which is correct.

## Measured (headless Chromium, `.scratch/028-layout.mjs`)

jsdom cannot see layout. I ran the chart against `.scratch/028-proxy.mjs`,
which passes production korg through but injects five edges:
- WI→WI (3808→3807, 5147→5151, 3773→3808);
- a curator proposal edge (4956→5203);
- a human sequenced slice edge (5200→5202 in program 5204).

Results at 2560 and 1600:
- **Columns:** Ready now / Wave 2 / Wave 3 / Independent.
- **Edges land on their cards:** each path starts at the dependency card's
  right edge and ends at the dependent card's left edge, at its vertical
  midpoint.
- **Provenance classes:** unserved for the three WI edges, curator for
  4956→5203, human + sequenced for 5200→5202.
- **Hover:** hovering 3808 lights 3807 upstream and 3773 downstream, with 2
  edges lit.
- **Pane:** a click on 3807 opens `/n/3807` in the pane and does not
  navigate.
- **Filter:** `?program=3689` shows 3689/3810/3807/3808, with 3773 as dimmed
  context.
- **Overflow:** `overflowX` 0 at both widths. The chart scrolls inside its own
  box when wider than the screen, as at 1600.
- **Independent list:** first measured as one 340px column three screens
  tall, so it now flows two-wide.

## What shipped

- `src/lib/order.ts` + `order.test.ts`: the derivation (graph, depth,
  provenance, sequenced, filters, chains, columns). 18 tests.
- `src/lib/server/order.ts` + `order.test.ts`: korg reads, and edge
  orientation with the absent-versus-null origin rule.
- `src/lib/OrderChart.svelte` + `.svelte.test.ts`: the chart, legend, svg
  edge layer and hover. 6 component tests.
- `src/routes/order/`: the page, with filter selects, a statline, the korg
  pane and the stored pane width.
- `Board.svelte`: an `order ⇢` link in the desk masthead (not on the wall).
- `curator/prompt.md`: § Order edges, plus vocabulary items 3 and 4,
  procedure step 5, and the widened ground rules.
- `docs/design.md` § Order page.

## Follow-ups

- **korg 5205**: serve `origin`/`created` on `neighbors`/`related`. That is
  korg's contract, and it is the decision kfdc cannot make.

## Deployed

2026-12-05, 14:55 PST, by `deploy-board` (sprint-ship Phase 7) from merged `main` `c5c3f51` (PR #38).

- **Published** `0.5.0-c5c3f51`; the store's `latest` moved to it.
- **`just update-unit 0.5.0-c5c3f51`:** checksum OK; the unit already matched, so nothing to do.
- **`just deploy 0.5.0-c5c3f51`:** knarr exit 0, status document asserted clean. sha256 `dc579e8f…2dfd`, **1972 ms total**. Per step:
  - stage 418 ms
  - backup 201 ms
  - install 216 ms
  - restart 255 ms
  - ready 287 ms (1 attempt)
  - confirm 204 ms, detail `0.5.0-c5c3f51`
  - cleanup 0 ms (pruned `0.5.0-10f9a24`)
- **Rollback target:** `0.5.0-58f331c`, still unpacked on kubsdb.
- **`just versions`:** store `latest`, `here:` top entry and `running:` all read `0.5.0-c5c3f51`.
- **Live, over the tailnet from kai:**
  - `/` returns 200 and renders Fire Missions. The masthead carries `order ⇢` (`href="./order"`).
  - `/order` returns 200 in 0.17 s.
  - In headless Chromium against production (`.scratch/028-prod-verify.mjs`), the masthead link lands on `/order`. A card click put `/n/3689` in the pane, korg resolved it to `/programs/3689` in the frame, and the page did not navigate.
- **Curator trigger** (the acceptance, fired after the deploy): `bin/update-fdc` in the foreground on kai, exit 0.
  - **Wrote exactly two order edges:**
    - **3808 depends_on 3807**, cited from 3810's comment 3681;
    - **5147 depends_on 5151**, cited from 5154's summary ("X, then Y").
  - Each has a `⟦curator⟧ order:` comment, korg 5391 and 5392.
  - **No edge for 3773** ("after Phase C's playtests" names no item).
  - It left the existing human edges 3833→3832 and 4041→4038 alone. Nothing was inferred from topic. 2 edges is well under the ~10 guard.
  - Verified in korg directly: `related` on 3808 and 5147 carries the `depends_on`, and 3773 carries none.
- **Live `/order` after the pass:**
  - Ready now: 3689, 3810, 3807, 5154, 5151.
  - Wave 2: 3808, 5147.
  - Both edges draw dotted, "provenance not served", as designed until korg serves `origin` (5205, now its own slice).
  - `?program=3689` shows 3689 → 3810 → 3807, then 3808.
  - `overflowX` 0 at 2560.
