import { describe, it, expect } from 'vitest';
import { extractPaletteFromPixels, relativeLuminance } from './color-extract.js';

describe('extractPaletteFromPixels', () => {
	it('produces light text and deep tinted surface for a dark purple/blue sunset photo', () => {
		// 4 pixels of dark indigo/violet (#2b2248) + 1 warm highlight (#e89b6c)
		const pixels = new Uint8ClampedArray([43, 34, 72, 255, 43, 34, 72, 255, 43, 34, 72, 255, 232, 155, 108, 255]);
		const palette = extractPaletteFromPixels(pixels);

		expect(palette.isDarkPhoto).toBe(true);
		expect(palette.textColor).toMatch(/^#[0-9a-f]{6}$/);
		expect(palette.surfaceColor).toMatch(/^#[0-9a-f]{6}$/);
		expect(palette.accentColor).toMatch(/^#[0-9a-f]{6}$/);
		// Light text should have high luminance
		const r = parseInt(palette.textColor.slice(1, 3), 16);
		const g = parseInt(palette.textColor.slice(3, 5), 16);
		const b = parseInt(palette.textColor.slice(5, 7), 16);
		expect(relativeLuminance(r, g, b)).toBeGreaterThan(0.8);
	});

	it('produces dark ink text and light tinted surface for a bright snow/sky photo', () => {
		const pixels = new Uint8ClampedArray([
			235, 240, 248, 255, 240, 245, 250, 255, 220, 232, 246, 255, 80, 140, 210, 255,
		]);
		const palette = extractPaletteFromPixels(pixels);

		expect(palette.isDarkPhoto).toBe(false);
		const r = parseInt(palette.textColor.slice(1, 3), 16);
		const g = parseInt(palette.textColor.slice(3, 5), 16);
		const b = parseInt(palette.textColor.slice(5, 7), 16);
		expect(relativeLuminance(r, g, b)).toBeLessThan(0.1);
	});
});
