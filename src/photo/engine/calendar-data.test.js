import { describe, it, expect } from 'vitest';
import { buildMonthGrid } from './calendar-data.js';

describe('buildMonthGrid', () => {
	it('builds a valid Monday-start grid for January 2027', () => {
		const grid = buildMonthGrid(2027, 1, { weekStart: 'mon', locale: 'vi' });

		expect(grid.title).toBe('Tháng 1 · 2027');
		expect(grid.weekdays[0]).toBe('T2');
		expect(grid.weekdays[6]).toBe('CN');
		expect(grid.cells.length % 7).toBe(0);

		const populated = grid.cells.filter(Boolean);
		expect(populated).toHaveLength(31);
		expect(populated[0].solarDay).toBe(1);
		expect(populated[30].solarDay).toBe(31);
		// Jan 1, 2027 is Friday -> index 4 when week starts on Monday
		expect(grid.cells[4].solarDay).toBe(1);
	});

	it('supports Sunday-start English locale', () => {
		const grid = buildMonthGrid(2027, 1, { weekStart: 'sun', locale: 'en' });

		expect(grid.title).toBe('January 2027');
		expect(grid.weekdays[0]).toBe('Sun');
		// Jan 1, 2027 is Friday -> index 5 when week starts on Sunday
		expect(grid.cells[5].solarDay).toBe(1);
	});

	it('marks Mùng 1 with day/month label and detects Tết Nguyên Đán', () => {
		// Feb 6, 2027 is Mùng 1 Tết Đinh Mùi (1/1 lunar)
		const grid = buildMonthGrid(2027, 2, { weekStart: 'mon', locale: 'vi' });
		const tetCell = grid.cells.find((c) => c && c.lunarDay === 1 && c.lunarMonth === 1);

		expect(tetCell).toBeDefined();
		expect(tetCell.lunarLabel).toBe('1/1');
		expect(tetCell.isLunarSpecial).toBe(true);
		expect(tetCell.hasHoliday).toBe(true);
		expect(grid.lunarSubtitle).toContain('Đinh Mùi');
	});
});
