<script lang="ts">
	// /order (#5183, sprint 028): what has to happen before what. Its own page,
	// per Ken's ruling — not a panel on the desk board, and not on the wall.
	//
	// It shares the desk's korg pane (sprint 016) and the reader's stored pane
	// width (sprint 017), and nothing else: no Net Log, no ticker, no refresh
	// loop. A plain reload re-reads korg.
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import KorgPane from '$lib/KorgPane.svelte';
	import OrderChart from '$lib/OrderChart.svelte';
	import { parseFilter } from '$lib/order';
	import { PaneState, providePane } from '$lib/pane.svelte';
	import { BoardSettings } from '$lib/settings.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally
	const pane = providePane(
		new PaneState(data.korgBase, true, browser ? window.sessionStorage : null)
	);
	$effect(() => pane.restore());
	const settings = new BoardSettings(browser ? window.localStorage : null);

	const filter = $derived(parseFilter(page.url.searchParams));
	const graph = $derived(data.graph);

	const projects = $derived(
		[
			...new Set(
				graph.nodes.flatMap((n) => (n.kind === 'program' ? n.span : n.project ? [n.project] : []))
			)
		].sort()
	);
	const programs = $derived(graph.nodes.filter((n) => n.kind === 'program'));

	const counts = $derived({
		charted: graph.nodes.filter((n) => n.charted).length,
		independent: graph.nodes.filter((n) => !n.charted).length,
		edges: graph.edges.length,
		ready: graph.nodes.filter((n) => n.charted && n.start === 0).length
	});
	const asOf = $derived(graph.generated.slice(0, 16).replace('T', ' ') + 'Z');

	// The URL is the filter's only state, so a filtered view is a link Ken can
	// keep — `?program=3689` was the item's first ask. replaceState: flipping a
	// filter is not a place the Back button should have to walk through.
	function setFilter(key: 'program' | 'project', value: string) {
		const q = new SvelteURLSearchParams(page.url.searchParams);
		if (value) q.set(key, value);
		else q.delete(key);
		const s = q.toString();
		// The path IS resolve()d; the rule cannot see through the appended query.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(resolve('/order') + (s ? `?${s}` : ''), {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	}
</script>

<svelte:head>
	<title>K·F·D·C — order</title>
</svelte:head>

<header class="masthead">
	<div class="wordmark">
		K<span class="dot">·</span>F<span class="dot">·</span>D<span class="dot">·</span>C
	</div>
	<div class="mission">Order — what can start now, and what is it waiting on?</div>
	<div class="statline">
		<span><b>{counts.ready}</b> ready now</span>
		<span><b>{counts.charted}</b> on chains</span>
		<span><b>{counts.edges}</b> edges</span>
		<span><b>{counts.independent}</b> independent</span>
		<span>{asOf}</span>
		<a class="mast-btn back" href={resolve('/')}>board ↩</a>
	</div>
</header>

<div class="filters">
	<label>
		program
		<select
			value={filter.program ?? ''}
			onchange={(e) => setFilter('program', e.currentTarget.value)}
		>
			<option value="">all</option>
			{#each programs as p (p.id)}
				<option value={String(p.id)}>korg:{p.id} — {p.title}</option>
			{/each}
			{#if filter.program !== null && !programs.some((p) => p.id === filter.program)}
				<!-- A program that is not live (done, archived, mistyped) is still
				     the filter in force; saying so beats silently showing nothing. -->
				<option value={String(filter.program)}>korg:{filter.program} — not a live program</option>
			{/if}
		</select>
	</label>
	<label>
		project
		<select
			value={filter.project ?? ''}
			onchange={(e) => setFilter('project', e.currentTarget.value)}
		>
			<option value="">all</option>
			{#each projects as p (p)}
				<option value={p}>{p}</option>
			{/each}
		</select>
	</label>
	{#if filter.program !== null || filter.project !== null}
		<a href={resolve('/order')}>clear</a>
		<span class="note">dimmed cards are outside the filter but on one of its chains</span>
	{/if}
</div>

<div class="deck" class:paned={pane.open} style={settings.deckStyle}>
	<div class="deck-main">
		<OrderChart {graph} {filter} />
	</div>
	<KorgPane />
</div>

<style>
	.back {
		align-self: center;
		font-family: var(--mono);
		font-size: 11px;
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
		align-items: baseline;
		font-size: 12px;
		color: var(--muted);
		margin: 0 0 10px;
	}
	.filters select {
		background: var(--panel);
		color: var(--ink);
		border: 1px solid var(--line);
		font: inherit;
		padding: 2px 4px;
		max-width: 420px;
	}
	.note {
		color: var(--faint);
		font-size: 11px;
	}
</style>
