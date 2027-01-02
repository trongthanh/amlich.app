/**
 * On-demand Vietnamese web font loader.
 * Loads Google Fonts stylesheets only when a user selects a font, then waits for
 * the Vietnamese glyphs to become ready via FontFaceSet before re-rendering Canvas.
 */

export const VIETNAMESE_FONTS = [
	{
		id: 'system',
		label: 'System Sans (Instant)',
		family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
		googleQuery: null,
	},
	{
		id: 'be-vietnam-pro',
		label: 'Be Vietnam Pro',
		family: '"Be Vietnam Pro", system-ui, sans-serif',
		googleQuery: 'Be+Vietnam+Pro:wght@400;500;600;700',
	},
	{
		id: 'playfair-display',
		label: 'Playfair Display (Serif)',
		family: '"Playfair Display", Georgia, serif',
		googleQuery: 'Playfair+Display:wght@500;600;700',
	},
	{
		id: 'noto-serif',
		label: 'Noto Serif',
		family: '"Noto Serif", Georgia, serif',
		googleQuery: 'Noto+Serif:wght@400;600;700',
	},
	{
		id: 'dancing-script',
		label: 'Dancing Script (Calligraphy)',
		family: '"Dancing Script", cursive',
		googleQuery: 'Dancing+Script:wght@600;700',
	},
	{
		id: 'patrick-hand',
		label: 'Patrick Hand (Handwriting)',
		family: '"Patrick Hand", cursive',
		googleQuery: 'Patrick+Hand',
	},
];

const _loadedPromises = new Map();

export function getFontById(id) {
	return VIETNAMESE_FONTS.find((f) => f.id === id) || VIETNAMESE_FONTS[0];
}

export function getFontByFamily(family) {
	return VIETNAMESE_FONTS.find((f) => f.family === family) || VIETNAMESE_FONTS[0];
}

/**
 * Load a Vietnamese web font on demand if it requires a network stylesheet.
 * Safe to call multiple times — deduplicated per font ID.
 *
 * @param {string} fontFamily - CSS font-family string from VIETNAMESE_FONTS
 * @returns {Promise<boolean>} true if font is ready
 */
export async function ensureFontLoaded(fontFamily) {
	if (typeof document === 'undefined') return true;

	const entry = getFontByFamily(fontFamily);
	if (!entry.googleQuery) return true;

	if (_loadedPromises.has(entry.id)) {
		return _loadedPromises.get(entry.id);
	}

	const promise = (async () => {
		const linkId = `amlich-font-${entry.id}`;
		if (!document.getElementById(linkId)) {
			const link = document.createElement('link');
			link.id = linkId;
			link.rel = 'stylesheet';
			link.href = `https://fonts.googleapis.com/css2?family=${entry.googleQuery}&display=swap&subset=vietnamese`;
			document.head.appendChild(link);
			await new Promise((resolve) => {
				link.addEventListener('load', resolve, { once: true });
				link.addEventListener('error', resolve, { once: true });
			});
		}

		if (document.fonts?.load) {
			const primaryName = entry.family.split(',')[0].trim();
			// Request Vietnamese sample text so the vietnamese unicode-range subset is fetched immediately
			await Promise.allSettled([
				document.fonts.load(`400 24px ${primaryName}`, 'Tháng Âm Lịch Đinh Mùi 0123456789'),
				document.fonts.load(`700 24px ${primaryName}`, 'Tháng Âm Lịch Đinh Mùi 0123456789'),
			]);
		}
		return true;
	})();

	_loadedPromises.set(entry.id, promise);
	return promise;
}
