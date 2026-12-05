import { describe, expect, it } from 'vitest';
import { dependsOn } from './order';

const row = (over: Record<string, unknown>) => ({
	rel_id: 1,
	node_id: 3807,
	kind: 'workitem',
	label: 'depends_on',
	direction: 'out' as const,
	title: 'The playtest',
	...over
});

describe('dependsOn', () => {
	it('orients both directions as dependent → dependency', () => {
		expect(dependsOn(3808, [row({})])[0]).toMatchObject({
			left: 3808,
			right: 3807,
			right_title: 'The playtest'
		});
		expect(dependsOn(3807, [row({ node_id: 3808, direction: 'in' })])[0]).toMatchObject({
			left: 3808,
			right: 3807
		});
	});

	it('keeps only depends_on', () => {
		expect(dependsOn(1, [row({ label: 'covers' }), row({ label: 'related-to' })])).toEqual([]);
	});

	// korg #5205: absent means "not served", null means "served, unstamped".
	it('copies origin only when korg sent the key', () => {
		expect('origin' in dependsOn(1, [row({})])[0]).toBe(false);
		expect(dependsOn(1, [row({ origin: null })])[0].origin).toBeNull();
		expect(dependsOn(1, [row({ origin: 'kfdc-curator' })])[0].origin).toBe('kfdc-curator');
	});
});
