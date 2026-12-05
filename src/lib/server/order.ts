// The Order page's reads (#5183, sprint 028). Server-only, and it reads korg
// the way the proposal ruled: korg's existing reads wherever they suffice.
//
//   GET /api/board                       programs, slices, live proposals,
//                                        proposal_edges (the one read that
//                                        serves edge origin), blocked, awaiting
//   GET /api/work-items/survey ×2        open and parked items, lean
//   GET /api/work-items/:n   per item    check_after, and `related` — its edges
//   GET /api/nodes/:id/neighbors         depends_on for each proposal and
//                                        program, and for any item whose
//                                        `related` came back truncated
//
// Dozens of calls, all on kubsdb's loopback in production, bounded to a few in
// flight. There is no korg read returning every depends_on across the open
// set in one call; at this scale the per-node reads are fine, and if they stop
// being fine that is a korg read to ask for, not a cache to build (GP-1).
//
// It THROWS on any failure, like boardPayload: a chart missing one node's
// edges would put that node under "Ready now" when it is not, which is worse
// than No Comms.
import { env } from '$env/dynamic/private';
import { buildOrder, type OrderEdgeRow, type OrderGraph, type OrderWorkItem } from '$lib/order';
import { fetchBoard, korgBase } from './korg';

const IN_FLIGHT = 6;
const PAGE = 500;

interface RelatedRow {
	rel_id: number;
	node_id: number;
	kind: string;
	label: string;
	direction: 'out' | 'in';
	title?: string;
	// Not served today (korg #5205). Read when it is, so that landing needs no
	// kfdc edit.
	origin?: string | null;
}

export interface OrderPayload {
	graph: OrderGraph;
	korgBase: string;
}

async function getJson<T>(fetchFn: typeof fetch, path: string): Promise<T> {
	const headers: HeadersInit = env.KORG_TOKEN ? { authorization: `Bearer ${env.KORG_TOKEN}` } : {};
	const res = await fetchFn(`${korgBase()}${path}`, { headers });
	if (!res.ok) throw new Error(`korg GET ${path} failed: ${res.status} ${res.statusText}`);
	return (await res.json()) as T;
}

async function pool<T, R>(xs: T[], f: (x: T) => Promise<R>): Promise<R[]> {
	const out: R[] = new Array(xs.length);
	let next = 0;
	const worker = async () => {
		while (next < xs.length) {
			const i = next++;
			out[i] = await f(xs[i]);
		}
	};
	await Promise.all(Array.from({ length: Math.min(IN_FLIGHT, xs.length) }, worker));
	return out;
}

/** depends_on rows seen from `self`, oriented left (dependent) → right. */
export function dependsOn(self: number, rows: RelatedRow[]): OrderEdgeRow[] {
	return rows
		.filter((r) => r.label === 'depends_on')
		.map((r) => {
			const out = r.direction === 'out';
			const edge: OrderEdgeRow = {
				rel_id: r.rel_id,
				left: out ? self : r.node_id,
				right: out ? r.node_id : self,
				right_kind: out ? r.kind : undefined,
				right_title: out ? r.title : undefined
			};
			// Copy `origin` only when korg sent the key: absent and null are
			// different facts (see OrderEdgeRow).
			if ('origin' in r) edge.origin = r.origin ?? null;
			return edge;
		});
}

async function neighbors(fetchFn: typeof fetch, id: number): Promise<OrderEdgeRow[]> {
	const page = await getJson<{ items: RelatedRow[]; truncated: boolean }>(
		fetchFn,
		`/api/nodes/${id}/neighbors?label=depends_on&limit=${PAGE}`
	);
	if (page.truncated) throw new Error(`korg neighbors for ${id} truncated at ${PAGE}`);
	return dependsOn(id, page.items);
}

async function survey(fetchFn: typeof fetch, status: string) {
	const page = await getJson<{ items: OrderWorkItem[]; total: number }>(
		fetchFn,
		`/api/work-items/survey?wi_status=${status}&limit=${PAGE}`
	);
	if (page.total > page.items.length) {
		throw new Error(`korg survey (${status}) returned ${page.items.length} of ${page.total}`);
	}
	return page.items;
}

export async function orderPayload(fetchFn: typeof fetch = fetch): Promise<OrderPayload> {
	const [board, open, parked] = await Promise.all([
		fetchBoard(fetchFn),
		survey(fetchFn, 'open'),
		survey(fetchFn, 'parked')
	]);
	const lean = [...open, ...parked];

	const items = await pool(lean, async (w) => {
		const full = await getJson<{
			check_after: string | null;
			related: RelatedRow[];
			related_truncated: boolean;
		}>(fetchFn, `/api/work-items/${w.wi_number}`);
		const edges = full.related_truncated
			? await neighbors(fetchFn, w.node_id)
			: dependsOn(w.node_id, full.related);
		const item: OrderWorkItem = {
			node_id: w.node_id,
			wi_number: w.wi_number,
			title: w.title,
			project: w.project,
			wi_status: w.wi_status,
			proposal_node_id: w.proposal_node_id,
			check_after: full.check_after
		};
		return { item, edges };
	});

	const containers = [
		...board.active.map((p) => p.node_id),
		...board.queue.map((p) => p.node_id),
		...board.programs.map((p) => p.node_id)
	];
	const containerEdges = await pool(containers, (id) => neighbors(fetchFn, id));

	const graph = buildOrder({
		board,
		workItems: items.map((x) => x.item),
		edges: [...items.flatMap((x) => x.edges), ...containerEdges.flat()]
	});
	return { graph, korgBase: korgBase() };
}
