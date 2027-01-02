/**
 * LocalStorage persistence for sensible, reusable calendar preferences.
 * Intentionally excludes session-specific data (photo, month/year, per-month highlights, overlays).
 */

const STORAGE_KEY = 'amlich-photo-cal-prefs-v1';

const ALLOWED_STYLE_KEYS = [
	'variant',
	'fontFamily',
	'textColor',
	'lunarColor',
	'accentColor',
	'surfaceColor',
	'surfaceOpacity',
	'backdropBlur',
	'borderColor',
	'borderRadius',
	'fontScale',
	'lunarFontScale',
	'textShadow',
];

/**
 * Extract only the reusable calendar preferences from a PhotoDoc.
 */
export function extractCalendarPreferences(doc) {
	const cal = doc?.layers?.find((l) => l.type === 'calendar');
	if (!cal?.config) return null;

	const c = cal.config;
	const style = {};
	for (const key of ALLOWED_STYLE_KEYS) {
		if (c.style && c.style[key] !== undefined) {
			style[key] = c.style[key];
		}
	}

	return {
		weekStart: c.weekStart,
		layout: c.layout,
		showLunar: c.showLunar,
		showCanChi: c.showCanChi,
		showTitle: c.showTitle,
		highlightHolidays: c.highlightHolidays,
		blendWithPhoto: c.blendWithPhoto,
		stylePresetId: c.stylePresetId,
		style,
	};
}

/**
 * Save calendar preferences to localStorage (safe no-op if unavailable).
 */
export function saveCalendarPreferences(doc, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
	if (!storage) return;
	const prefs = extractCalendarPreferences(doc);
	if (!prefs) return;
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(prefs));
	} catch {
		// Ignore quota / privacy mode errors
	}
}

/**
 * Load saved calendar preferences from localStorage.
 */
export function loadCalendarPreferences(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
	if (!storage) return null;
	try {
		const raw = storage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === 'object' ? parsed : null;
	} catch {
		return null;
	}
}

/**
 * Apply saved calendar preferences onto a freshly created PhotoDoc.
 */
export function applyCalendarPreferences(doc, prefs) {
	if (!doc || !prefs) return doc;
	const cal = doc.layers?.find((l) => l.type === 'calendar');
	if (!cal?.config) return doc;

	if (prefs.weekStart === 'mon' || prefs.weekStart === 'sun') cal.config.weekStart = prefs.weekStart;
	if (prefs.layout === 'grid' || prefs.layout === 'horizontal') cal.config.layout = prefs.layout;
	if (typeof prefs.showLunar === 'boolean') cal.config.showLunar = prefs.showLunar;
	if (typeof prefs.showCanChi === 'boolean') cal.config.showCanChi = prefs.showCanChi;
	if (typeof prefs.showTitle === 'boolean') cal.config.showTitle = prefs.showTitle;
	if (typeof prefs.highlightHolidays === 'boolean') cal.config.highlightHolidays = prefs.highlightHolidays;
	if (typeof prefs.blendWithPhoto === 'boolean') cal.config.blendWithPhoto = prefs.blendWithPhoto;
	if (typeof prefs.stylePresetId === 'string') cal.config.stylePresetId = prefs.stylePresetId;

	if (prefs.style && typeof prefs.style === 'object') {
		for (const key of ALLOWED_STYLE_KEYS) {
			if (prefs.style[key] !== undefined) {
				cal.config.style[key] = prefs.style[key];
			}
		}
	}

	return doc;
}
