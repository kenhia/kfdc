import { orderPayload } from '$lib/server/order';
import type { PageServerLoad } from './$types';

// The whole graph, every time: filtering happens in the browser, so changing
// `?program=` or `?project=` re-draws without re-reading korg. Depth is always
// the WHOLE graph's anyway (see `visible` in $lib/order) — a filter only
// chooses what is drawn.
export const load: PageServerLoad = async ({ fetch }) => orderPayload(fetch);
