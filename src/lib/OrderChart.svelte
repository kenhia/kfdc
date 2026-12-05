<script lang="ts">
	// The Order page's chart (#5183, sprint 028). Columns by dependency depth,
	// program bands holding proposal boxes holding work items, and an svg layer
	// drawing the depends_on edges between the cards the browser laid out.
	//
	// Every derivation is in $lib/order — the columns, the filter, the chains —
	// so the component only draws and measures. Nothing here decides depth.
	import NodeRef from '$lib/NodeRef.svelte';
	import {
		chains,
		columnLabel,
		columns,
		visible,
		type OrderFilter,
		type OrderGraph,
		type OrderNode
	} from '$lib/order';

	let {
		graph,
		filter
	}: {
		graph: OrderGraph;
		filter: OrderFilter;
	} = $props();

	const byId = $derived(
		Object.fromEntries(graph.nodes.map((n) => [n.id, n])) as Record<number, OrderNode>
	);
	const vis = $derived(visible(graph, filter));
	const cols = $derived(columns(graph, vis.shown));
	const shownEdges = $derived(
		graph.edges.filter((e) => vis.shown.has(e.from) && vis.shown.has(e.to))
	);

	// Hover lights the upstream chain (what it waits on) and the downstream
	// chain (what it unblocks). Display state only; nothing is stored.
	let hovered = $state<number | null>(null);
	const lit = $derived(hovered === null ? null : chains(graph, hovered));
	const litClass = (id: number): string => {
		if (!lit || hovered === null) return '';
		if (id === hovered) return 'focus';
		if (lit.up.has(id)) return 'up';
		if (lit.down.has(id)) return 'down';
		return 'dim';
	};

	// --- the edge layer --------------------------------------------------
	// Measured, not computed: CSS lays the cards out and the svg reads where
	// they landed. Re-measured whenever what is drawn changes or the chart's
	// box does — jsdom measures zeros, so this is the half a headless browser
	// checks and vitest cannot.
	let chart = $state<HTMLDivElement | null>(null);
	let paths = $state<{ rel_id: number; d: string }[]>([]);
	let size = $state({ w: 0, h: 0 });

	function measure() {
		if (!chart) return;
		const box = chart.getBoundingClientRect();
		const at = (id: number) =>
			chart?.querySelector<HTMLElement>(`[data-node="${id}"]`)?.getBoundingClientRect() ?? null;
		const out: { rel_id: number; d: string }[] = [];
		for (const e of shownEdges) {
			const a = at(e.to);
			const b = at(e.from);
			if (!a || !b) continue;
			const x1 = a.right - box.left;
			const y1 = a.top + a.height / 2 - box.top;
			const x2 = b.left - box.left;
			const y2 = b.top + b.height / 2 - box.top;
			const dx = Math.max(24, Math.abs(x2 - x1) / 2);
			out.push({
				rel_id: e.rel_id,
				d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
			});
		}
		paths = out;
		size = { w: chart.scrollWidth, h: chart.scrollHeight };
	}

	$effect(() => {
		// Read what the layout depends on, so a filter change re-measures.
		void cols;
		void shownEdges;
		if (!chart) return;
		const raf = requestAnimationFrame(measure);
		const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
		ro?.observe(chart);
		return () => {
			cancelAnimationFrame(raf);
			ro?.disconnect();
		};
	});

	const edgeOf = $derived(Object.fromEntries(graph.edges.map((e) => [e.rel_id, e])));
	const edgeClass = (rel: number): string => {
		const e = edgeOf[rel];
		if (!e) return '';
		const parts = ['edge', e.provenance];
		if (e.sequenced) parts.push('sequenced');
		if (lit) parts.push(lit.edges.has(rel) ? 'lit' : 'dim');
		return parts.join(' ');
	};

	const ref = (n: OrderNode) => (n.kind === 'workitem' ? `WI-${n.wi_number}` : `korg:${n.id}`);
</script>

{#snippet card(n: OrderNode)}
	<div
		class="node {n.kind} {litClass(n.id)}"
		class:context={vis.context.has(n.id)}
		data-node={n.id}
		role="listitem"
		onmouseenter={() => (hovered = n.id)}
		onmouseleave={() => (hovered = null)}
	>
		<NodeRef nodeId={n.id} class="node-link" title={n.title}>
			<span class="id">{ref(n)}</span>
			<span class="t">{n.title}</span>
		</NodeRef>
		<span class="badges">
			{#if n.kind !== 'workitem' || n.status !== 'open'}
				<span class="status {n.status}">{n.status}</span>
			{/if}
			{#if n.awaiting}<span class="badge awaiting">awaiting Ken</span>{/if}
			{#if n.check_after}<span class="badge clock">after {n.check_after}</span>{/if}
			{#if n.kind === 'workitem' && n.box === null && n.project}<span class="proj">{n.project}</span
				>{/if}
		</span>
		{#each n.outside as o (o.node_id)}
			<span class="outside" class:unmet={o.unmet}>
				{o.unmet ? 'waits on' : 'after'}
				<NodeRef nodeId={o.node_id} title={o.title}>korg:{o.node_id}</NodeRef>
				<span class="o-t">{o.title}</span>
				{#if o.status}<span class="o-s">{o.status}</span>{/if}
				{#if !o.unmet}<span class="o-s">off chart</span>{/if}
			</span>
		{/each}
	</div>
{/snippet}

{#snippet cont(id: number | null, label: string)}
	<div class="cont" title="continued from an earlier column">
		↳ {#if id !== null}<span class="id">korg:{id}</span>{/if}
		{label}
	</div>
{/snippet}

<div class="legend" aria-label="legend">
	<span><svg width="34" height="8"><path class="edge human" d="M1,4 H33" /></svg> depends_on</span>
	<span
		><svg width="34" height="8"><path class="edge curator" d="M1,4 H33" /></svg> curator-written</span
	>
	<span
		><svg width="34" height="8"><path class="edge unserved" d="M1,4 H33" /></svg> provenance not
		served
		<span class="faint">(korg #5205)</span></span
	>
	<span
		><svg width="34" height="8"><path class="edge human sequenced" d="M1,4 H33" /></svg> sequenced by
		its program</span
	>
	<span class="faint">hover a card for its chains · click to open it in korg</span>
</div>

<div class="chart-scroll">
	<div class="chart" bind:this={chart} role="list">
		<svg class="edges" width={size.w} height={size.h} aria-hidden="true">
			<defs>
				<marker
					id="arrow"
					viewBox="0 0 8 8"
					refX="7"
					refY="4"
					markerWidth="7"
					markerHeight="7"
					orient="auto"
				>
					<path d="M0,0 L8,4 L0,8 z" class="arrowhead" />
				</marker>
			</defs>
			{#each paths as p (p.rel_id)}
				<path class={edgeClass(p.rel_id)} d={p.d} marker-end="url(#arrow)" />
			{/each}
		</svg>

		{#each cols as c (c.key)}
			<section class="column {c.key}" aria-label={columnLabel(c)}>
				<h2>{columnLabel(c)}</h2>
				{#each c.bands as b (b.program ?? 'none')}
					<div class="band" class:loose={b.program === null}>
						{#if b.program !== null}
							{#if b.own}
								{@render card(byId[b.program])}
							{:else}
								{@render cont(b.program, byId[b.program]?.title ?? '')}
							{/if}
						{/if}
						{#each b.boxes as x (x.proposal ?? `u:${x.project}`)}
							<div class="box" class:uncovered={x.proposal === null}>
								{#if x.proposal !== null}
									{#if x.own}
										{@render card(byId[x.proposal])}
									{:else}
										{@render cont(x.proposal, byId[x.proposal]?.title ?? '')}
									{/if}
								{:else}
									<div class="cont">
										no proposal · <span class="proj">{x.project ?? 'unassigned'}</span>
									</div>
								{/if}
								{#each x.items as id (id)}
									{@render card(byId[id])}
								{/each}
							</div>
						{/each}
					</div>
				{/each}
			</section>
		{:else}
			<p class="empty">Nothing matches this filter.</p>
		{/each}
	</div>
</div>

<style>
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 18px;
		align-items: center;
		font-size: 11px;
		color: var(--muted);
		margin: 0 0 10px;
	}
	.legend svg {
		vertical-align: middle;
	}
	.faint {
		color: var(--faint);
	}
	.chart-scroll {
		overflow-x: auto;
		padding-bottom: 8px;
	}
	.chart {
		position: relative;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(270px, 340px);
		gap: 0 56px;
		align-items: start;
		width: max-content;
		min-width: 100%;
	}
	.edges {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: visible;
	}
	.edges :global(.arrowhead) {
		fill: var(--amber-dim);
	}
	.edge {
		fill: none;
		stroke: var(--amber);
		stroke-width: 1.6;
	}
	/* Ken's ruling on #5183: curator edges dashed, human edges solid. */
	.edge.curator {
		stroke-dasharray: 6 4;
	}
	/* korg holds this edge's origin but does not serve it on the read it came
	   from (#5205). Dotted and quieter, so it reads as neither of the two
	   claims the chart is able to make. */
	.edge.unserved {
		stroke: var(--muted);
		stroke-dasharray: 1.5 3.5;
	}
	/* The program already orders these two slices; the edge says it again. */
	.edge.sequenced {
		stroke-opacity: 0.4;
		stroke-width: 1.1;
	}
	.edge.lit {
		stroke-width: 2.4;
		stroke-opacity: 1;
	}
	.edge.dim {
		stroke-opacity: 0.12;
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.column h2 {
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		margin: 0;
		padding: 0 0 6px;
		border-bottom: 2px solid var(--line);
		color: var(--ink);
	}
	.column.d0 h2 {
		color: var(--splash);
		border-color: color-mix(in oklab, var(--splash) 50%, var(--line));
	}
	.column.cycle h2 {
		color: var(--red);
	}
	.column.independent h2 {
		color: var(--muted);
	}
	/* Most of the backlog lands here, and one 340px column of it ran to three
	   screens (measured at 2560, .scratch/028-layout.mjs). Two columns wide,
	   flowed, with no box split across the break. */
	.column.independent {
		grid-column: span 2;
		display: block;
		columns: 2;
		column-gap: 14px;
	}
	.column.independent h2 {
		column-span: all;
		margin-bottom: 10px;
	}
	.column.independent > .band:not(.loose) {
		break-inside: avoid;
	}
	.column.independent > .band.loose {
		display: block;
	}
	.column.independent .box {
		break-inside: avoid;
		margin-bottom: 8px;
	}
	.band {
		border: 1px solid var(--line);
		background: var(--panel);
		padding: 6px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.band.loose {
		border-color: transparent;
		background: none;
		padding: 0;
	}
	.box {
		border: 1px solid var(--line-soft);
		background: var(--panel-2);
		padding: 5px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.box.uncovered {
		border-style: dashed;
	}
	.cont {
		font-size: 11px;
		color: var(--faint);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.node {
		background: var(--ground);
		border: 1px solid var(--line-soft);
		border-left: 3px solid var(--line);
		padding: 4px 6px;
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
		transition: opacity 80ms;
	}
	.node.program {
		border-left-color: var(--cyan);
	}
	.node.proposal {
		border-left-color: var(--amber-dim);
	}
	.node :global(.node-link) {
		display: flex;
		gap: 6px;
		align-items: baseline;
		min-width: 0;
	}
	.node .id {
		white-space: nowrap;
	}
	.node .t {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 12.5px;
	}
	.node.program .t,
	.node.proposal .t {
		font-weight: 600;
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.badge {
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		padding: 1px 6px;
		white-space: nowrap;
	}
	.badge.awaiting {
		color: var(--ground);
		background: var(--amber);
		font-weight: 700;
	}
	.badge.clock {
		color: var(--cyan);
		border: 1px solid color-mix(in oklab, var(--cyan) 40%, transparent);
	}
	.outside {
		font-size: 11px;
		color: var(--faint);
		display: flex;
		gap: 5px;
		align-items: baseline;
		min-width: 0;
	}
	.outside.unmet {
		color: var(--red);
	}
	.o-t {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.o-s {
		font-family: var(--mono);
		font-size: 10px;
		white-space: nowrap;
	}
	.node.context {
		opacity: 0.55;
	}
	.node.focus {
		border-color: var(--amber);
	}
	.node.up {
		border-color: var(--amber-dim);
	}
	.node.down {
		border-color: var(--cyan);
	}
	.node.dim {
		opacity: 0.35;
	}
	.empty {
		color: var(--faint);
	}
</style>
