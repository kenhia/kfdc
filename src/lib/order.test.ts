import { describe, expect, it } from 'vitest';
import type { Board, BlockedRow, ProgramRow, ProposalRow } from './board';
import {
	buildOrder,
	chains,
	columnLabel,
	columns,
	CURATOR_ORIGIN,
	parseFilter,
	visible,
	type OrderEdgeRow,
	type OrderGraph,
	type OrderWorkItem
} from './order';

const proposal = (node_id: number, over: Partial<ProposalRow> = {}): ProposalRow => ({
	node_id,
	title: `proposal ${node_id}`,
	summary: '',
	project: 'kfdc',
	status: 'proposed',
	rank: String(node_id),
	pinned: false,
	comment_count: 0,
	covered_count: 0,
	open: 0,
	resolved: 0,
	done: 0,
	closed: 0,
	cut: 0,
	updated: '2026-12-05T00:00:00Z',
	synopsis: null,
	...over
});

const program = (node_id: number, slices: number[], span = ['kfdc']): ProgramRow => ({
	node_id,
	title: `program ${node_id}`,
	aim: '',
	status: 'active',
	span,
	slice_count: slices.length,
	slices: slices.map((s, i) => ({
		node_id: s,
		title: `proposal ${s}`,
		project: 'kfdc',
		status: 'proposed',
		rank: String(i),
		open: 0,
		resolved: 0,
		done: 0,
		closed: 0,
		cut: 0,
		covered_count: 0
	})),
	soaks: []
});

const board = (over: Partial<Board> = {}): Board => ({
	generated: '2026-12-05T22:00:00Z',
	active: [],
	queue: [],
	proposals_omitted: { done: 0, declined: 0, archived: 0 },
	proposal_edges: [],
	blocked: [],
	programs: [],
	programs_omitted: { done: 0, archived: 0 },
	awaiting: [],
	depth: [],
	reports: [],
	events: [],
	in_flight_schedules: [],
	...over
});

const wi = (n: number, over: Partial<OrderWorkItem> = {}): OrderWorkItem => ({
	node_id: n,
	wi_number: n,
	title: `item ${n}`,
	project: 'kfdc',
	wi_status: 'open',
	proposal_node_id: null,
	check_after: null,
	...over
});

let rel = 1;
const dep = (left: number, right: number, over: Partial<OrderEdgeRow> = {}): OrderEdgeRow => ({
	rel_id: rel++,
	left,
	right,
	...over
});

const node = (g: OrderGraph, id: number) => {
	const n = g.nodes.find((x) => x.id === id);
	if (!n) throw new Error(`no node ${id}`);
	return n;
};

describe('buildOrder — depth', () => {
	it('puts a dependency in "ready now" and its dependent one column right; edgeless work is independent', () => {
		const g = buildOrder({
			board: board(),
			workItems: [wi(1), wi(2), wi(3)],
			edges: [dep(2, 1)]
		});
		expect(node(g, 1)).toMatchObject({ start: 0, charted: true });
		expect(node(g, 2)).toMatchObject({ start: 1, charted: true });
		expect(node(g, 3).charted).toBe(false);
	});

	it('uses the LONGEST path, so a source with a long sibling chain still starts in column 1', () => {
		// 4 waits on 1 directly and on 3, which waits on 2. A layout engine
		// shortening edges would pull 1 rightward next to 4; the column says
		// "ready now" and must not.
		const g = buildOrder({
			board: board(),
			workItems: [wi(1), wi(2), wi(3), wi(4)],
			edges: [dep(4, 1), dep(4, 3), dep(3, 2)]
		});
		expect(node(g, 1).start).toBe(0);
		expect(node(g, 2).start).toBe(0);
		expect(node(g, 3).start).toBe(1);
		expect(node(g, 4).start).toBe(2);
	});

	it("inherits a container's dependency, and waits for ALL of a dependency's contents", () => {
		// Proposal 20 depends on proposal 10. Inside 10, item 12 waits on 11.
		// So 10 finishes in column 2, and 20 and its item 21 start in column 3.
		const g = buildOrder({
			board: board({ queue: [proposal(10), proposal(20)] }),
			workItems: [
				wi(11, { proposal_node_id: 10 }),
				wi(12, { proposal_node_id: 10 }),
				wi(21, { proposal_node_id: 20 })
			],
			edges: [dep(20, 10), dep(12, 11)]
		});
		expect(node(g, 10).start).toBe(0);
		expect(node(g, 12).start).toBe(1);
		expect(node(g, 20).start).toBe(2);
		expect(node(g, 21).start).toBe(2);
		expect(node(g, 21).charted).toBe(true);
	});

	it('gives a cycle no column number, and everything behind it none either', () => {
		const g = buildOrder({
			board: board(),
			workItems: [wi(1), wi(2), wi(3), wi(4)],
			edges: [dep(1, 2), dep(2, 1), dep(3, 1)]
		});
		expect(node(g, 1).start).toBeNull();
		expect(node(g, 2).start).toBeNull();
		expect(node(g, 3).start).toBeNull();
		expect(node(g, 4).charted).toBe(false);
	});

	it('an item waiting on its own proposal is a cycle, not a number', () => {
		const g = buildOrder({
			board: board({ queue: [proposal(10)] }),
			workItems: [wi(11, { proposal_node_id: 10 })],
			edges: [dep(11, 10)]
		});
		expect(node(g, 11).start).toBeNull();
	});

	it('an unmet off-chart blocker (korg blocked) keeps a node out of "ready now"', () => {
		const blocked: BlockedRow = {
			proposal: 10,
			via: 'covered',
			dependent: 11,
			dependent_wi_number: 11,
			blocker: 99,
			blocker_kind: 'workitem',
			blocker_wi_number: 99,
			blocker_title: 'resolved, awaiting test',
			blocker_project: 'kfdc',
			blocker_status: 'resolved',
			sequenced_by: null
		};
		const g = buildOrder({
			board: board({ queue: [proposal(10)], blocked: [blocked] }),
			workItems: [wi(11, { proposal_node_id: 10 })],
			edges: [dep(11, 99, { right_kind: 'workitem', right_title: 'x' })]
		});
		expect(node(g, 11)).toMatchObject({ start: 1, charted: true });
		expect(node(g, 11).outside).toEqual([
			{
				node_id: 99,
				kind: 'workitem',
				title: 'resolved, awaiting test',
				status: 'resolved',
				unmet: true
			}
		]);
	});

	it('an off-chart dependency korg does NOT call unmet is shown but does not move the node', () => {
		const g = buildOrder({
			board: board(),
			workItems: [wi(11)],
			edges: [dep(11, 99, { right_kind: 'sprint_proposal', right_title: 'shipped' })]
		});
		expect(node(g, 11)).toMatchObject({ charted: false });
		expect(node(g, 11).outside[0]).toMatchObject({ node_id: 99, unmet: false, status: null });
	});
});

describe('buildOrder — edges', () => {
	it('reads provenance from proposal_edges where korg serves it, and says "unserved" where it does not', () => {
		const g = buildOrder({
			board: board({
				queue: [proposal(10), proposal(20), proposal(30)],
				proposal_edges: [
					{
						left: 20,
						right: 10,
						label: 'depends_on',
						directed: true,
						origin: CURATOR_ORIGIN,
						created: ''
					},
					{ left: 30, right: 10, label: 'depends_on', directed: true, origin: null, created: '' }
				]
			}),
			workItems: [wi(1), wi(2), wi(3), wi(4)],
			edges: [
				dep(20, 10, { rel_id: 100 }),
				dep(30, 10, { rel_id: 101 }),
				dep(2, 1, { rel_id: 102 }),
				dep(4, 3, { rel_id: 103, origin: CURATOR_ORIGIN })
			]
		});
		const p = (id: number) => g.edges.find((e) => e.rel_id === id)?.provenance;
		expect(p(100)).toBe('curator');
		expect(p(101)).toBe('human'); // null = korg says "no stamp", which the curator never leaves
		expect(p(102)).toBe('unserved'); // korg #5205 not landed: the field is absent
		expect(p(103)).toBe('curator'); // ...and the day it lands, no kfdc edit
	});

	it('dedups by rel_id — both ends of one edge report it', () => {
		const g = buildOrder({
			board: board(),
			workItems: [wi(1), wi(2)],
			edges: [dep(2, 1, { rel_id: 7 }), dep(2, 1, { rel_id: 7 })]
		});
		expect(g.edges).toHaveLength(1);
	});

	it("marks sequenced as korg's sequenced_by does: both ends slices of one live program", () => {
		const g = buildOrder({
			board: board({
				queue: [proposal(10), proposal(20), proposal(30)],
				programs: [program(500, [10, 20])]
			}),
			workItems: [
				wi(11, { proposal_node_id: 10 }),
				wi(12, { proposal_node_id: 10 }),
				wi(21, { proposal_node_id: 20 })
			],
			edges: [
				dep(20, 10, { rel_id: 1 }),
				dep(21, 11, { rel_id: 2 }),
				dep(30, 10, { rel_id: 3 }),
				dep(12, 11, { rel_id: 4 })
			]
		});
		const s = (id: number) => g.edges.find((e) => e.rel_id === id)?.sequenced;
		expect(s(1)).toBe(true);
		expect(s(2)).toBe(true);
		expect(s(3)).toBe(false);
		// ...but NOT two items of one proposal, which korg's owner test does mark:
		// no slice order says anything about them (measured on 3808 → 3807).
		expect(s(4)).toBe(false);
	});

	it('badges awaiting from korg, and carries check_after through', () => {
		const g = buildOrder({
			board: board({
				awaiting: [
					{
						node_id: 1,
						kind: 'workitem',
						wi_number: 1,
						title: '',
						project: 'kfdc',
						status: 'open',
						archived: false,
						awaiting_note: null,
						awaiting_since: ''
					}
				]
			}),
			workItems: [wi(1), wi(2, { check_after: '2026-12-09', wi_status: 'parked' })],
			edges: []
		});
		expect(node(g, 1).awaiting).toBe(true);
		expect(node(g, 2)).toMatchObject({
			check_after: '2026-12-09',
			status: 'parked',
			awaiting: false
		});
	});
});

describe('filters', () => {
	const g = buildOrder({
		board: board({
			queue: [proposal(10), proposal(20, { project: 'korg' }), proposal(30)],
			programs: [program(500, [10])]
		}),
		workItems: [
			wi(11, { proposal_node_id: 10 }),
			wi(21, { proposal_node_id: 20, project: 'korg' }),
			wi(31, { proposal_node_id: 30 })
		],
		edges: [dep(11, 21)]
	});

	it('a program view shows its members, plus their chains as context', () => {
		const v = visible(g, { program: 500, project: null });
		expect([...v.shown].sort()).toEqual([10, 11, 21, 500]);
		expect([...v.context]).toEqual([21]);
	});

	it('a project view keeps a cross-project blocker in view, dimmed', () => {
		const v = visible(g, { program: null, project: 'korg' });
		expect(v.shown.has(20)).toBe(true);
		expect(v.shown.has(11)).toBe(true);
		expect(v.context.has(11)).toBe(true);
		expect(v.shown.has(31)).toBe(false);
	});

	it('no filter shows everything and dims nothing', () => {
		const v = visible(g, { program: null, project: null });
		expect(v.shown.size).toBe(g.nodes.length);
		expect(v.context.size).toBe(0);
	});

	it('parses ?program= and ?project= leniently', () => {
		expect(parseFilter(new URLSearchParams('program=3689'))).toEqual({
			program: 3689,
			project: null
		});
		expect(parseFilter(new URLSearchParams('program=abc&project=%20'))).toEqual({
			program: null,
			project: null
		});
		expect(parseFilter(new URLSearchParams('program=-4&project=kfdc'))).toEqual({
			program: null,
			project: 'kfdc'
		});
	});

	it('chains walk both directions through containers', () => {
		const c = chains(g, 11);
		expect([...c.up]).toEqual([21]);
		const d = chains(g, 21);
		expect([...d.down]).toEqual([11]);
		// hovering the PROPOSAL lights what its contents wait on? No — a
		// container's own edges are inherited downward, not its children's
		// upward; 10 itself carries none.
		expect(chains(g, 10).all.size).toBe(0);
	});
});

describe('columns', () => {
	it('nests program → proposal → items, continues a container across columns, and orders ready-now first', () => {
		const g = buildOrder({
			board: board({ queue: [proposal(10), proposal(30)], programs: [program(500, [10])] }),
			workItems: [
				wi(11, { proposal_node_id: 10 }),
				wi(12, { proposal_node_id: 10 }),
				wi(31, { proposal_node_id: 30 }),
				wi(41, { project: 'korg' })
			],
			edges: [dep(12, 11)]
		});
		const cols = columns(g, new Set(g.nodes.map((n) => n.id)));
		expect(cols.map((c) => c.key)).toEqual(['d0', 'd1', 'independent']);
		expect(cols.map(columnLabel)).toEqual(['Ready now', 'Wave 2', 'Independent — no edges']);

		const [d0, d1, ind] = cols;
		expect(d0.bands).toEqual([
			{ program: 500, own: true, boxes: [{ proposal: 10, project: null, own: true, items: [11] }] }
		]);
		// 12 sits in a continuation of 10's box inside a continuation of 500's band.
		expect(d1.bands).toEqual([
			{
				program: 500,
				own: false,
				boxes: [{ proposal: 10, project: null, own: false, items: [12] }]
			}
		]);
		expect(ind.bands).toEqual([
			{
				program: null,
				own: false,
				boxes: [
					{ proposal: 30, project: null, own: true, items: [31] },
					{ proposal: null, project: 'korg', own: false, items: [41] }
				]
			}
		]);
	});

	it('puts a cycle after the depth columns and before the independent list', () => {
		const g = buildOrder({
			board: board(),
			workItems: [wi(1), wi(2), wi(3), wi(4), wi(5)],
			edges: [dep(1, 2), dep(2, 1), dep(4, 3)]
		});
		expect(columns(g, new Set(g.nodes.map((n) => n.id))).map((c) => c.key)).toEqual([
			'd0',
			'd1',
			'cycle',
			'independent'
		]);
	});
});
