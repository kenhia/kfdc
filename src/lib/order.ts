// The Order page's derivation (#5183, sprint 028): "what can start now, and
// what is it waiting on?" across open and parked work items, live proposals
// and live programs.
//
// Pure, like board.ts: one function over korg's reads, no I/O, no DOM. The
// server assembles the input (src/lib/server/order.ts) and ships the RESULT,
// so the browser receives the graph, never the crawl.
//
// THE COLUMNS ARE COMPUTED HERE, NOT BY A LAYOUT LIBRARY, and that is a
// correctness choice rather than a size one. Column 1 is "ready now" — a claim
// about the data that must be exact. A layered-layout engine picks ranks by its
// own objective (dagre's network simplex shortens edges by sliding a source
// rightward next to its successor; ELK's layerers trade width against edge
// length), so a node with nothing upstream can land in column 2 and the
// heading above it would lie. What a library would add on top of that is
// crossing minimisation and edge routing, for a graph with a handful of edges.
// The pushback is on the proposal (korg:5203, comment 5380).
//
// DEPTH, precisely. Every node has a START (the column it sits in) and a FINISH
// (the latest column anything it contains sits in):
//
//   start(n)  ≥ start(p)         for each container p of n — an item cannot
//                                start before its proposal may, nor a proposal
//                                before its program may
//   start(n)  ≥ finish(d) + 1    for each depends_on d of n — "after d" means
//                                after all of d, its contents included
//   start(n)  ≥ 1                when korg reports an UNMET blocker of n that
//                                is not on the chart (board.blocked)
//   finish(n) ≥ start(n), finish(c) for each child c
//
// That is a longest-path problem over a constraint graph, solved by one
// topological pass. A variable the pass never reaches is in a cycle or behind
// one, and goes to its own column rather than being given a number it does not
// have.
import type { Board, ProposalRow } from './board';

/** The curator's provenance stamp (curator/prompt.md, korg+ GP-1). */
export const CURATOR_ORIGIN = 'kfdc-curator';

/** One open or parked work item, as the server read it from korg. */
export interface OrderWorkItem {
	node_id: number;
	wi_number: number;
	title: string;
	project: string | null;
	wi_status: string;
	/** The live proposal covering it, per korg's lean row (WI #824). */
	proposal_node_id: number | null;
	/** `YYYY-MM-DD`, or null on ordinary work. */
	check_after: string | null;
}

/**
 * One `depends_on` relationship as korg's `neighbors`/`related` rows carry it:
 * `left` must land after `right`.
 *
 * `origin` is THREE-valued on purpose (GP-15's absent-versus-empty rule):
 * a string is korg's stamp; `null` is korg saying the edge carries no stamp
 * (written before provenance, or by a writer that sent none); `undefined` is
 * korg not serving the field on this read at all. Today only
 * `get_board.proposal_edges` serves it, so most edges arrive `undefined` until
 * korg #5205 lands, and the chart says "provenance not served" rather than
 * guessing which pen drew them.
 */
export interface OrderEdgeRow {
	rel_id: number;
	left: number;
	right: number;
	origin?: string | null;
	/** The far end's kind and title, as korg reported them — for an end that is
	 *  not on the chart, which is then all we know about it. */
	right_kind?: string;
	right_title?: string;
}

export interface OrderInput {
	board: Board;
	workItems: OrderWorkItem[];
	edges: OrderEdgeRow[];
}

export type OrderKind = 'program' | 'proposal' | 'workitem';

/** A dependency that is not on the chart. */
export interface OutsideDep {
	node_id: number;
	kind: string;
	title: string;
	/** korg's status for it, when korg said (board.blocked); null when it did not. */
	status: string | null;
	/** True only when korg's `blocked` names it as an UNMET blocker of this node. */
	unmet: boolean;
}

export interface OrderNode {
	id: number;
	kind: OrderKind;
	title: string;
	/** Null for a program (no project of its own) or an unassigned item. */
	project: string | null;
	status: string;
	wi_number: number | null;
	/** Where it is drawn: an item's proposal, a proposal's first program. */
	box: number | null;
	/** Every container it inherits from (a proposal can sit in two programs). */
	containers: number[];
	/** A program's span, for the project filter. Empty otherwise. */
	span: string[];
	awaiting: boolean;
	check_after: string | null;
	outside: OutsideDep[];
	/** 0-based column, or null when the node is in or behind a cycle. */
	start: number | null;
	/** On the chart at all, as opposed to the independent list. */
	charted: boolean;
}

export type EdgeProvenance = 'curator' | 'human' | 'unserved';

export interface OrderEdge {
	rel_id: number;
	/** The dependent — drawn on the right. */
	from: number;
	/** The dependency — drawn on the left. */
	to: number;
	provenance: EdgeProvenance;
	origin: string | null;
	/**
	 * Both ends belong to slices of one live program — the rule korg applies to
	 * `blocked.sequenced_by` (board.rs: the blocker's owning proposal and the
	 * dependent's are slices of a common program). Drawn lighter: the program's
	 * slice order is already saying it.
	 */
	sequenced: boolean;
}

export interface OrderGraph {
	generated: string;
	nodes: OrderNode[];
	edges: OrderEdge[];
	/** Program node ids in the board's order, and proposal ids likewise — the
	 *  in-column ordering, so a re-render never reshuffles. */
	programOrder: number[];
	proposalOrder: number[];
}

function provenanceOf(origin: string | null | undefined): EdgeProvenance {
	if (origin === undefined) return 'unserved';
	return origin === CURATOR_ORIGIN ? 'curator' : 'human';
}

/** Build the chart's graph from korg's reads. Deterministic in its input. */
export function buildOrder(input: OrderInput): OrderGraph {
	const { board } = input;
	const nodes = new Map<number, OrderNode>();
	const awaiting = new Set(board.awaiting.map((a) => a.node_id));
	const base = (id: number) => ({
		awaiting: awaiting.has(id),
		outside: [] as OutsideDep[],
		start: null,
		charted: false
	});

	const programOrder = board.programs.map((p) => p.node_id);
	for (const p of board.programs) {
		nodes.set(p.node_id, {
			id: p.node_id,
			kind: 'program',
			title: p.title,
			project: null,
			status: p.status,
			wi_number: null,
			box: null,
			containers: [],
			span: p.span,
			check_after: null,
			...base(p.node_id)
		});
	}

	const proposals: ProposalRow[] = [...board.active, ...board.queue];
	const proposalOrder = proposals.map((p) => p.node_id);
	for (const r of proposals) {
		const programs = board.programs
			.filter((p) => p.slices.some((s) => s.node_id === r.node_id))
			.map((p) => p.node_id);
		nodes.set(r.node_id, {
			id: r.node_id,
			kind: 'proposal',
			title: r.title,
			project: r.project,
			status: r.status,
			wi_number: null,
			box: programs[0] ?? null,
			containers: programs,
			span: [],
			check_after: null,
			...base(r.node_id)
		});
	}

	for (const w of input.workItems) {
		// An item whose covering proposal is not live (or not on the board) has
		// no box to sit in; it is drawn among its project's uncovered items.
		const box =
			w.proposal_node_id !== null && nodes.has(w.proposal_node_id) ? w.proposal_node_id : null;
		nodes.set(w.node_id, {
			id: w.node_id,
			kind: 'workitem',
			title: w.title,
			project: w.project,
			status: w.wi_status,
			wi_number: w.wi_number,
			box,
			containers: box === null ? [] : [box],
			span: [],
			check_after: w.check_after,
			...base(w.node_id)
		});
	}

	// --- edges -------------------------------------------------------------
	// Provenance from the one read that serves it, keyed by the edge's ends.
	const served = new Map<string, string | null>();
	for (const e of board.proposal_edges) {
		if (e.label === 'depends_on') served.set(`${e.left}>${e.right}`, e.origin);
	}

	// The program(s) each proposal is a slice of, for the sequenced rule.
	const programsOf = (id: number): number[] => {
		const n = nodes.get(id);
		if (!n) return [];
		if (n.kind === 'proposal') return n.containers;
		if (n.kind === 'workitem' && n.box !== null) return nodes.get(n.box)?.containers ?? [];
		return [];
	};
	// The proposal that owns a node: itself, or an item's box. Two items in ONE
	// proposal are not ordered by any program's slice order, so they are never
	// "sequenced" — korg's `sequenced_by` (board.rs) does mark that case, because
	// its owner test compares the dependent's row with the blocker's owner and
	// those are the same proposal. The program's ranks say nothing about it, and
	// drawing it faint would hide the one edge the chart exists to show.
	const ownerOf = (id: number): number | null => {
		const n = nodes.get(id);
		if (!n) return null;
		return n.kind === 'proposal' ? n.id : n.kind === 'workitem' ? n.box : null;
	};

	// korg's unmet blockers, for an end the chart does not hold.
	const unmet = new Map<string, { status: string; title: string; kind: string }>();
	for (const b of board.blocked) {
		unmet.set(`${b.dependent}>${b.blocker}`, {
			status: b.blocker_status,
			title: b.blocker_title,
			kind: b.blocker_kind
		});
	}

	const edges: OrderEdge[] = [];
	const seen = new Set<number>();
	for (const e of input.edges) {
		if (seen.has(e.rel_id)) continue;
		seen.add(e.rel_id);
		const from = nodes.get(e.left);
		if (!from || e.left === e.right) continue;
		if (!nodes.has(e.right)) {
			// The dependency is off the chart: finished, resolved, or simply not
			// one of the kinds drawn here. Only korg's `blocked` may call it unmet.
			const u = unmet.get(`${e.left}>${e.right}`);
			from.outside.push({
				node_id: e.right,
				kind: u?.kind ?? e.right_kind ?? 'node',
				title: u?.title ?? e.right_title ?? '',
				status: u?.status ?? null,
				unmet: u !== undefined
			});
			continue;
		}
		const key = `${e.left}>${e.right}`;
		const origin = served.has(key) ? (served.get(key) ?? null) : e.origin;
		const mine = programsOf(e.left);
		edges.push({
			rel_id: e.rel_id,
			from: e.left,
			to: e.right,
			provenance: provenanceOf(origin),
			origin: origin ?? null,
			sequenced:
				ownerOf(e.left) !== ownerOf(e.right) &&
				mine.length > 0 &&
				programsOf(e.right).some((p) => mine.includes(p))
		});
	}
	// korg's `blocked` also names unmet blockers of COVERED items that no edge
	// row above reached (one hop through a proposal). Fold those in too, so an
	// off-chart blocker is never silently absent from the node it holds up.
	for (const b of board.blocked) {
		if (nodes.has(b.blocker)) continue;
		const n = nodes.get(b.dependent);
		if (!n || n.outside.some((o) => o.node_id === b.blocker)) continue;
		n.outside.push({
			node_id: b.blocker,
			kind: b.blocker_kind,
			title: b.blocker_title,
			status: b.blocker_status,
			unmet: true
		});
	}

	// --- charted ----------------------------------------------------------
	// A node with an edge of its own, or an unmet off-chart blocker, is on the
	// chart; so is everything inside it, because it inherits the constraint (a
	// container's dependency is its contents' dependency, and what waits on a
	// container waits on its contents). Everything else is independent.
	const own = new Set<number>();
	for (const e of edges) {
		own.add(e.from);
		own.add(e.to);
	}
	for (const n of nodes.values()) if (n.outside.some((o) => o.unmet)) own.add(n.id);
	const ancestorsOf = (n: OrderNode): number[] => {
		const out: number[] = [];
		const stack = [...n.containers];
		while (stack.length) {
			const id = stack.pop()!;
			if (out.includes(id)) continue;
			out.push(id);
			stack.push(...(nodes.get(id)?.containers ?? []));
		}
		return out;
	};
	for (const n of nodes.values()) {
		n.charted = own.has(n.id) || ancestorsOf(n).some((a) => own.has(a));
	}
	// ...and a container whose contents are charted is charted itself, so its
	// card heads the chain rather than sitting in the independent list while
	// its items are drawn as continuations of a box that is not on the chart.
	for (const n of nodes.values()) {
		if (n.charted) for (const a of ancestorsOf(n)) nodes.get(a)!.charted = true;
	}

	// --- depth: longest path over the constraint graph ----------------------
	// Variables: S(n) = 2i, F(n) = 2i+1. An arc (u → v, w) reads value(v) ≥
	// value(u) + w.
	const ids = [...nodes.keys()];
	const idx = new Map(ids.map((id, i) => [id, i]));
	const V = ids.length * 2;
	const arcs: { to: number; w: number }[][] = Array.from({ length: V }, () => []);
	const indeg = new Array<number>(V).fill(0);
	const arc = (u: number, v: number, w: number) => {
		arcs[u].push({ to: v, w });
		indeg[v]++;
	};
	const S = (id: number) => 2 * idx.get(id)!;
	const F = (id: number) => 2 * idx.get(id)! + 1;
	for (const n of nodes.values()) {
		arc(S(n.id), F(n.id), 0);
		for (const c of n.containers) {
			if (!nodes.has(c)) continue;
			arc(S(c), S(n.id), 0);
			arc(F(n.id), F(c), 0);
		}
	}
	for (const e of edges) arc(F(e.to), S(e.from), 1);

	const value = new Array<number>(V).fill(0);
	for (const n of nodes.values()) if (n.outside.some((o) => o.unmet)) value[S(n.id)] = 1;
	const queue: number[] = [];
	for (let v = 0; v < V; v++) if (indeg[v] === 0) queue.push(v);
	const done = new Array<boolean>(V).fill(false);
	while (queue.length) {
		const u = queue.shift()!;
		done[u] = true;
		for (const { to, w } of arcs[u]) {
			value[to] = Math.max(value[to], value[u] + w);
			if (--indeg[to] === 0) queue.push(to);
		}
	}
	for (const n of nodes.values()) n.start = done[S(n.id)] ? value[S(n.id)] : null;

	return {
		generated: board.generated,
		nodes: [...nodes.values()],
		edges,
		programOrder,
		proposalOrder
	};
}

// --- filtering ------------------------------------------------------------

export interface OrderFilter {
	program: number | null;
	project: string | null;
}

/** Parse `?program=` and `?project=` leniently: anything malformed is no filter. */
export function parseFilter(params: URLSearchParams): OrderFilter {
	const raw = params.get('program');
	const n = raw === null ? NaN : Number(raw);
	const project = params.get('project');
	return {
		program: Number.isInteger(n) && n > 0 ? n : null,
		project: project && project.trim() ? project.trim() : null
	};
}

/**
 * Which nodes a filter shows, and which of them are only CONTEXT.
 *
 * The members of the filter, plus every node on an upstream or downstream
 * chain of a member — drawn dimmed. Dropping those would make a filtered
 * column lie: an item whose blocker is outside the filter would sit under a
 * "ready now" heading it is not entitled to. Depth is always the WHOLE graph's
 * (computed once, in buildOrder); a filter only chooses what is drawn.
 */
export function visible(
	g: OrderGraph,
	f: OrderFilter
): { shown: Set<number>; context: Set<number> } {
	const byId = new Map(g.nodes.map((n) => [n.id, n]));
	const inProgram = (n: OrderNode, p: number): boolean => {
		if (n.id === p) return true;
		if (n.kind === 'proposal') return n.containers.includes(p);
		if (n.kind === 'workitem' && n.box !== null)
			return byId.get(n.box)?.containers.includes(p) ?? false;
		return false;
	};
	const inProject = (n: OrderNode, p: string): boolean =>
		n.kind === 'program' ? n.span.includes(p) : n.project === p;

	const members = new Set<number>();
	for (const n of g.nodes) {
		if (f.program !== null && !inProgram(n, f.program)) continue;
		if (f.project !== null && !inProject(n, f.project)) continue;
		members.add(n.id);
	}
	if (f.program === null && f.project === null) return { shown: members, context: new Set() };

	const shown = new Set(members);
	for (const id of members) {
		for (const c of chains(g, id).all) shown.add(c);
	}
	const context = new Set([...shown].filter((id) => !members.has(id)));
	return { shown, context };
}

/**
 * The upstream chain (what `id` waits on) and the downstream chain (what waits
 * on it), transitively, for hover. A container's edges count as its contents'
 * — the same inheritance the depth rule uses — so hovering an item lights the
 * program-level dependency it is really held by.
 */
export function chains(
	g: OrderGraph,
	id: number
): { up: Set<number>; down: Set<number>; all: Set<number>; edges: Set<number> } {
	const byId = new Map(g.nodes.map((n) => [n.id, n]));
	const lineage = (nid: number): number[] => {
		const out = [nid];
		for (let i = 0; i < out.length; i++) {
			for (const c of byId.get(out[i])?.containers ?? []) if (!out.includes(c)) out.push(c);
		}
		return out;
	};
	const edgeIds = new Set<number>();
	const walk = (dir: 'up' | 'down'): Set<number> => {
		const seen = new Set<number>();
		const stack = [id];
		while (stack.length) {
			const cur = stack.pop()!;
			for (const anc of lineage(cur)) {
				for (const e of g.edges) {
					const [here, there] = dir === 'up' ? [e.from, e.to] : [e.to, e.from];
					if (here !== anc) continue;
					edgeIds.add(e.rel_id);
					if (!seen.has(there) && there !== id) {
						seen.add(there);
						stack.push(there);
					}
				}
			}
		}
		return seen;
	};
	const up = walk('up');
	const down = walk('down');
	return { up, down, all: new Set([...up, ...down]), edges: edgeIds };
}

// --- layout: columns, bands, boxes ------------------------------------------

export interface OrderBox {
	/** The proposal, or null for a project's uncovered items. */
	proposal: number | null;
	/** For an uncovered box: whose items these are. */
	project: string | null;
	/** The proposal's own card is in this column (vs. a continuation label). */
	own: boolean;
	items: number[];
}

export interface OrderBand {
	/** The program, or null for proposals in no program. */
	program: number | null;
	own: boolean;
	boxes: OrderBox[];
}

export interface OrderColumn {
	/** `d0`, `d1`, …, `cycle`, `independent`. */
	key: string;
	depth: number | null;
	bands: OrderBand[];
}

/**
 * Lay the shown nodes into columns → program bands → proposal boxes → items.
 *
 * A container whose contents span several columns appears as a continuation
 * label in each later one, so nesting survives without a box having to
 * stretch across the chart. Empty depth columns are dropped; their numbers
 * are kept, so a gap still reads as one.
 */
export function columns(g: OrderGraph, shown: Set<number>): OrderColumn[] {
	const byId = new Map(g.nodes.map((n) => [n.id, n]));
	const colKey = (n: OrderNode) =>
		!n.charted ? 'independent' : n.start === null ? 'cycle' : `d${n.start}`;

	const cols = new Map<string, OrderColumn>();
	const colOf = (key: string): OrderColumn => {
		let c = cols.get(key);
		if (!c) {
			const depth = key.startsWith('d') ? Number(key.slice(1)) : null;
			c = { key, depth, bands: [] };
			cols.set(key, c);
		}
		return c;
	};
	const bandOf = (c: OrderColumn, program: number | null): OrderBand => {
		let b = c.bands.find((x) => x.program === program);
		if (!b) {
			b = { program, own: false, boxes: [] };
			c.bands.push(b);
		}
		return b;
	};
	const boxOf = (b: OrderBand, proposal: number | null, project: string | null): OrderBox => {
		let x = b.boxes.find(
			(y) => y.proposal === proposal && (proposal !== null || y.project === project)
		);
		if (!x) {
			x = { proposal, project: proposal === null ? project : null, own: false, items: [] };
			b.boxes.push(x);
		}
		return x;
	};

	for (const n of g.nodes) {
		if (!shown.has(n.id)) continue;
		const c = colOf(colKey(n));
		if (n.kind === 'program') {
			bandOf(c, n.id).own = true;
		} else if (n.kind === 'proposal') {
			boxOf(bandOf(c, n.box), n.id, n.project).own = true;
		} else {
			const prop = n.box === null ? null : byId.get(n.box);
			boxOf(bandOf(c, prop?.box ?? null), n.box, n.project).items.push(n.id);
		}
	}

	const prog = (id: number | null) => (id === null ? Infinity : g.programOrder.indexOf(id));
	const propRank = (x: OrderBox) =>
		x.proposal === null ? Infinity : g.proposalOrder.indexOf(x.proposal);
	const wi = (id: number) => byId.get(id)?.wi_number ?? id;
	for (const c of cols.values()) {
		c.bands.sort((a, b) => prog(a.program) - prog(b.program));
		for (const b of c.bands) {
			b.boxes.sort(
				(x, y) => propRank(x) - propRank(y) || (x.project ?? '').localeCompare(y.project ?? '')
			);
			for (const x of b.boxes) x.items.sort((p, q) => wi(p) - wi(q));
		}
	}

	const rank = (c: OrderColumn) =>
		c.depth !== null
			? c.depth
			: c.key === 'cycle'
				? Number.MAX_SAFE_INTEGER - 1
				: Number.MAX_SAFE_INTEGER;
	return [...cols.values()].sort((a, b) => rank(a) - rank(b));
}

/** The heading over a column. Column 1 is the page's whole question. */
export function columnLabel(c: OrderColumn): string {
	if (c.key === 'independent') return 'Independent — no edges';
	if (c.key === 'cycle') return 'Cycle — in or behind a loop';
	return c.depth === 0 ? 'Ready now' : `Wave ${(c.depth ?? 0) + 1}`;
}
