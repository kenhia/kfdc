// The Order chart's DOM half (sprint 028). Depth, filters and chains are pinned
// in order.test.ts; this pins what only the component does — headings, nesting,
// badges, the pane click and hover — and deliberately not where edges land,
// which jsdom cannot measure (.scratch/028-layout.mjs measures that).
import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it } from 'vitest';
import { PaneState, paneContext } from '$lib/pane.svelte';
import type { OrderFilter, OrderGraph, OrderNode } from '$lib/order';
import OrderChart from './OrderChart.svelte';

const n = (id: number, over: Partial<OrderNode> = {}): OrderNode => ({
	id,
	kind: 'workitem',
	title: `item ${id}`,
	project: 'kfdc',
	status: 'open',
	wi_number: id,
	box: null,
	containers: [],
	span: [],
	awaiting: false,
	check_after: null,
	outside: [],
	start: 0,
	charted: true,
	...over
});

const graph: OrderGraph = {
	generated: '2026-12-05T22:00:00Z',
	programOrder: [500],
	proposalOrder: [10],
	nodes: [
		n(500, {
			kind: 'program',
			title: 'the program',
			wi_number: null,
			status: 'active',
			project: null
		}),
		n(10, {
			kind: 'proposal',
			title: 'the proposal',
			wi_number: null,
			box: 500,
			containers: [500],
			status: 'proposed'
		}),
		n(11, { box: 10, containers: [10], awaiting: true }),
		n(12, { box: 10, containers: [10], start: 1, check_after: '2026-12-09' }),
		n(13, {
			start: 1,
			project: 'korg',
			outside: [
				{ node_id: 99, kind: 'workitem', title: 'not yet', status: 'resolved', unmet: true }
			]
		}),
		n(14, { charted: false, start: 0, status: 'parked' })
	],
	edges: [{ rel_id: 1, from: 12, to: 11, provenance: 'unserved', origin: null, sequenced: false }]
};

function render(filter: OrderFilter = { program: null, project: null }) {
	const target = document.body.appendChild(document.createElement('div'));
	const pane = new PaneState('https://korg.example');
	const app = mount(OrderChart, { target, context: paneContext(pane), props: { graph, filter } });
	const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
	return { target, app, pane, text };
}

describe('OrderChart', () => {
	it('heads the columns Ready now → Wave 2 → Independent, in that order', () => {
		const v = render();
		expect([...v.target.querySelectorAll('.column h2')].map((h) => h.textContent)).toEqual([
			'Ready now',
			'Wave 2',
			'Independent — no edges'
		]);
		unmount(v.app);
	});

	it('nests items in their proposal and continues a box across columns', () => {
		const v = render();
		const [d0, d1] = v.target.querySelectorAll('.column');
		expect(d0.querySelector('.band [data-node="500"]')).not.toBeNull();
		expect(d0.querySelector('.box [data-node="10"]')).not.toBeNull();
		expect(d0.querySelector('.box [data-node="11"]')).not.toBeNull();
		// 12 sits in a continuation of 10, inside a continuation of 500.
		expect(v.text(d1.querySelector('.band > .cont'))).toContain('korg:500');
		expect(v.text(d1.querySelector('.box > .cont'))).toContain('korg:10');
		expect(d1.querySelector('[data-node="12"]')).not.toBeNull();
		unmount(v.app);
	});

	it('badges awaiting Ken, check_after, parked and an unmet off-chart blocker', () => {
		const v = render();
		const card = (id: number) => v.text(v.target.querySelector(`[data-node="${id}"]`));
		expect(card(11)).toContain('awaiting Ken');
		expect(card(12)).toContain('after 2026-12-09');
		expect(card(14)).toContain('parked');
		expect(card(13)).toContain('waits on korg:99');
		expect(v.target.querySelector('[data-node="13"] .outside.unmet')).not.toBeNull();
		// open is the quiet default and gets no chip
		expect(v.target.querySelector('[data-node="11"] .status')).toBeNull();
		unmount(v.app);
	});

	it('a plain click opens the node in the korg pane; the href stays real', () => {
		const v = render();
		const a = v.target.querySelector('[data-node="12"] a.node-link') as HTMLAnchorElement;
		expect(a.getAttribute('href')).toBe('https://korg.example/n/12');
		a.click();
		expect(v.pane.node).toBe(12);
		unmount(v.app);
	});

	it('hover lights the upstream chain and dims the rest', () => {
		const v = render();
		v.target.querySelector('[data-node="12"]')!.dispatchEvent(new MouseEvent('mouseenter'));
		flushSync();
		expect(v.target.querySelector('[data-node="12"]')!.classList.contains('focus')).toBe(true);
		expect(v.target.querySelector('[data-node="11"]')!.classList.contains('up')).toBe(true);
		expect(v.target.querySelector('[data-node="14"]')!.classList.contains('dim')).toBe(true);
		unmount(v.app);
	});

	it('a project filter keeps chain context, dimmed', () => {
		const v = render({ program: null, project: 'korg' });
		const ids = [...v.target.querySelectorAll('[data-node]')].map(
			(e) => (e as HTMLElement).dataset.node
		);
		expect(ids).toEqual(['13']);
		unmount(v.app);
	});
});
