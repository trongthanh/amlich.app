import { describe, it, expect } from 'vitest';
import { createDefaultDoc } from './schema.js';
import {
	applyCalendarPreferences,
	extractCalendarPreferences,
	loadCalendarPreferences,
	saveCalendarPreferences,
} from './preferences.js';

function createMemoryStorage() {
	const map = new Map();
	return {
		getItem: (k) => (map.has(k) ? map.get(k) : null),
		setItem: (k, v) => map.set(k, String(v)),
	};
}

describe('calendar preferences persistence', () => {
	it('persists reusable calendar settings while excluding month, year, and date highlights', () => {
		const storage = createMemoryStorage();
		const doc = createDefaultDoc(new Date(2027, 4, 1), 'vi');
		const cal = doc.layers[0];
		cal.config.weekStart = 'sun';
		cal.config.showTitle = false;
		cal.config.style.lunarFontScale = 1.25;
		cal.config.highlights = { 15: { effect: 'circle', color: '#facc15' } };

		saveCalendarPreferences(doc, storage);
		const loaded = loadCalendarPreferences(storage);

		expect(loaded.weekStart).toBe('sun');
		expect(loaded.showTitle).toBe(false);
		expect(loaded.style.lunarFontScale).toBe(1.25);
		expect(loaded.year).toBeUndefined();
		expect(loaded.month).toBeUndefined();
		expect(loaded.highlights).toBeUndefined();

		const fresh = createDefaultDoc(new Date(2028, 0, 1), 'vi');
		applyCalendarPreferences(fresh, loaded);
		expect(fresh.layers[0].config.year).toBe(2028);
		expect(fresh.layers[0].config.month).toBe(1);
		expect(fresh.layers[0].config.weekStart).toBe('sun');
		expect(fresh.layers[0].config.showTitle).toBe(false);
		expect(fresh.layers[0].config.style.lunarFontScale).toBe(1.25);
		expect(fresh.layers[0].config.highlights).toEqual({});
	});

	it('handles corrupted storage JSON gracefully', () => {
		const brokenStorage = { getItem: () => '{bad json' };
		expect(loadCalendarPreferences(brokenStorage)).toBeNull();
		expect(extractCalendarPreferences(null)).toBeNull();
	});
});
