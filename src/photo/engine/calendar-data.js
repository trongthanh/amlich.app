import { convertSolar2Lunar, getLunarDayInfo, findEvents } from '../../lib/amlich.js';

const WEEKDAYS_VI_MON = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAYS_VI_SUN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAYS_EN_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_EN_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTHS_EN = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

const _gridCache = new Map();
const MAX_GRID_CACHE = 24;

/**
 * Build a pure, render-ready month calendar model with Vietnamese lunisolar data.
 * Results are memoized by (year, month, weekStart, locale, timeZone) to avoid recomputing
 * ~31 lunar conversions on every drag/resize frame.
 *
 * @param {number} year - 4-digit solar year
 * @param {number} month - 1-indexed solar month (1..12)
 * @param {{ weekStart?: 'mon' | 'sun', locale?: 'vi' | 'en', timeZone?: number }} [options]
 */
export function buildMonthGrid(year, month, { weekStart = 'mon', locale = 'vi', timeZone = 7 } = {}) {
	const cacheKey = `${year}-${month}-${weekStart}-${locale}-${timeZone}`;
	const cached = _gridCache.get(cacheKey);
	if (cached) return cached;

	const daysInMonth = new Date(year, month, 0).getDate();
	const firstDaySun0 = new Date(year, month - 1, 1).getDay(); // 0=Sun .. 6=Sat
	const leadingBlanks = weekStart === 'mon' ? (firstDaySun0 + 6) % 7 : firstDaySun0;

	const weekdays =
		locale === 'en'
			? weekStart === 'mon'
				? WEEKDAYS_EN_MON
				: WEEKDAYS_EN_SUN
			: weekStart === 'mon'
				? WEEKDAYS_VI_MON
				: WEEKDAYS_VI_SUN;

	const title = locale === 'en' ? `${MONTHS_EN[month - 1]} ${year}` : `Tháng ${month} · ${year}`;

	// Compute Can Chi subtitle from mid-month lunar date
	const midDay = Math.min(15, daysInMonth);
	const midLunarInfo = getLunarDayInfo(new Date(year, month - 1, midDay), timeZone);
	const lunarSubtitle = `${midLunarInfo.monthName} (${midLunarInfo.ccmonth}) · Năm ${midLunarInfo.year}`;

	/** @type {Array<null | {
	 *   solarDay: number,
	 *   dayOfWeek: number,
	 *   isWeekend: boolean,
	 *   lunarDay: number,
	 *   lunarMonth: number,
	 *   lunarLeap: boolean,
	 *   lunarLabel: string,
	 *   isLunarSpecial: boolean,
	 *   hasHoliday: boolean,
	 * }>} */
	const cells = [];

	for (let i = 0; i < leadingBlanks; i++) {
		cells.push(null);
	}

	for (let day = 1; day <= daysInMonth; day++) {
		const dayOfWeek = new Date(year, month - 1, day).getDay();
		const [lunarDay, lunarMonth, , lunarLeap] = convertSolar2Lunar(day, month, year, timeZone);
		const isFirstOfLunar = lunarDay === 1;
		const isFullMoon = lunarDay === 15;
		const lunarLabel = isFirstOfLunar ? `${lunarDay}/${lunarMonth}${lunarLeap ? 'N' : ''}` : String(lunarDay);
		const events = findEvents(lunarDay, lunarMonth);

		cells.push({
			solarDay: day,
			dayOfWeek,
			isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
			lunarDay,
			lunarMonth,
			lunarLeap: Boolean(lunarLeap),
			lunarLabel,
			isLunarSpecial: isFirstOfLunar || isFullMoon,
			hasHoliday: events.length > 0,
		});
	}

	while (cells.length % 7 !== 0) {
		cells.push(null);
	}

	const result = {
		year,
		month,
		weekStart,
		locale,
		title,
		lunarSubtitle,
		weekdays,
		cells,
		rows: cells.length / 7,
	};

	if (_gridCache.size >= MAX_GRID_CACHE) {
		const oldestKey = _gridCache.keys().next().value;
		_gridCache.delete(oldestKey);
	}
	_gridCache.set(cacheKey, result);
	return result;
}
