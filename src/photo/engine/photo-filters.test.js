import { describe, expect, it } from 'vitest';
import { buildCanvasFilterString } from './photo-filters.js';
import { applyPaletteToCalendar, createDefaultDoc, getDefaultCalendarPlacement } from '../state/schema.js';

describe('buildCanvasFilterString', () => {
	it('returns "none" for default filter with neutral adjustments', () => {
		expect(
			buildCanvasFilterString({
				presetId: 'none',
				adjustments: { brightness: 1, contrast: 1, saturate: 1, blur: 0 },
			})
		).toBe('none');
	});

	it('combines preset cssFilter with manual adjustments', () => {
		const filter = buildCanvasFilterString({
			presetId: 'noir-bw',
			adjustments: { brightness: 1.1, contrast: 1.2, saturate: 1, blur: 4 },
		});
		expect(filter).toContain('grayscale(1)');
		expect(filter).toContain('brightness(1.1)');
		expect(filter).toContain('contrast(1.2)');
		expect(filter).toContain('blur(4px)');
		expect(filter).not.toContain('saturate(');
	});
});

describe('applyPaletteToCalendar & getDefaultCalendarPlacement', () => {
	it('applies extracted palette only when blendWithPhoto is enabled', () => {
		const doc = createDefaultDoc(new Date(2027, 0, 2), 'vi');
		const cal = doc.layers[0];
		const palette = {
			isDark: true,
			textColor: '#f4f4f5',
			lunarColor: 'rgba(244, 244, 245, 0.72)',
			accentColor: '#fb7185',
			surfaceColor: '#1e293b',
			borderColor: 'rgba(255, 255, 255, 0.2)',
		};

		cal.config.blendWithPhoto = false;
		const beforeColor = cal.config.style.textColor;
		applyPaletteToCalendar(cal, palette);
		expect(cal.config.style.textColor).toBe(beforeColor);

		cal.config.blendWithPhoto = true;
		applyPaletteToCalendar(cal, palette);
		expect(cal.config.style.textColor).toBe('#f4f4f5');
		expect(cal.config.style.accentColor).toBe('#fb7185');
		expect(cal.config.style.surfaceColor).toBe('#1e293b');
	});

	it('computes portrait and landscape placements for grid and horizontal layouts', () => {
		expect(getDefaultCalendarPlacement('horizontal', true)).toEqual({
			rotation: 90,
			x: 0.84,
			y: 0.5,
			width: 0.84,
		});
		expect(getDefaultCalendarPlacement('horizontal', false)).toEqual({
			rotation: 0,
			x: 0.5,
			y: 0.84,
			width: 0.88,
		});
		expect(getDefaultCalendarPlacement('grid', true)).toEqual({
			rotation: 0,
			x: 0.5,
			y: 0.64,
			width: 0.86,
		});
		expect(getDefaultCalendarPlacement('grid', false)).toEqual({
			rotation: 0,
			x: 0.72,
			y: 0.5,
			width: 0.36,
		});
	});
});
