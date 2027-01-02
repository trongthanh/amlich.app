import { describe, it, expect } from 'vitest';
import { computeBevelRefraction, roundedRectSdf } from './liquid-glass.js';

describe('liquid-glass SDF & refraction math', () => {
	it('computes negative distance inside and zero on the rounded rectangle border', () => {
		const center = roundedRectSdf(0, 0, 100, 60, 20);
		expect(center.dist).toBe(-60);

		const rightEdge = roundedRectSdf(100, 0, 100, 60, 20);
		expect(rightEdge.dist).toBeCloseTo(0, 5);
		expect(rightEdge.nx).toBe(1);
		expect(rightEdge.ny).toBe(0);

		const outsideCorner = roundedRectSdf(100, 60, 100, 60, 20);
		expect(outsideCorner.dist).toBeGreaterThan(0);
	});

	it('produces zero refraction in flat center and maximum bending at outer bevel edge', () => {
		expect(computeBevelRefraction(40, 20)).toBe(0);
		expect(computeBevelRefraction(20, 20)).toBe(0);

		const mid = computeBevelRefraction(10, 20);
		const nearEdge = computeBevelRefraction(1, 20);
		expect(mid).toBeGreaterThan(0);
		expect(nearEdge).toBeGreaterThan(mid);
		expect(nearEdge).toBeLessThanOrEqual(1);
	});
});
