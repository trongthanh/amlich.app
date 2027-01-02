/**
 * Serializable PhotoDoc schema, device presets, art filter presets,
 * calendar style presets, and overlay icon/emoji catalogs for photo.amlich.app.
 */

export const CANVAS_PRESETS = [
	{ id: 'desktop-fhd', label: 'Desktop Full HD (16:9)', category: 'desktop', width: 1920, height: 1080 },
	{ id: 'desktop-4k', label: 'Desktop 4K UHD (16:9)', category: 'desktop', width: 3840, height: 2160 },
	{ id: 'desktop-mac', label: 'MacBook (16:10)', category: 'desktop', width: 3024, height: 1964 },
	{ id: 'desktop-ultrawide', label: 'Ultrawide (21:9)', category: 'desktop', width: 3440, height: 1440 },
	{ id: 'mobile-iphone', label: 'iPhone Lock Screen', category: 'mobile', width: 1290, height: 2796 },
	{ id: 'mobile-android', label: 'Android Wallpaper', category: 'mobile', width: 1440, height: 3200 },
	{ id: 'mobile-hd', label: 'Mobile Classic (9:16)', category: 'mobile', width: 1080, height: 1920 },
];

export const ART_FILTER_PRESETS = [
	{
		id: 'none',
		label: 'Original',
		cssFilter: 'none',
		tint: null,
		vignette: 0,
	},
	{
		id: 'film-warm',
		label: 'Film Warm',
		cssFilter: 'contrast(1.06) saturate(1.15) sepia(0.18)',
		tint: 'rgba(255, 200, 140, 0.08)',
		vignette: 0.22,
	},
	{
		id: 'noir-bw',
		label: 'Noir B&W',
		cssFilter: 'grayscale(1) contrast(1.22) brightness(0.96)',
		tint: null,
		vignette: 0.32,
	},
	{
		id: 'ink-wash',
		label: 'Thủy Mặc (Ink)',
		cssFilter: 'grayscale(0.85) contrast(1.15) brightness(1.05) sepia(0.12)',
		tint: 'rgba(226, 232, 240, 0.1)',
		vignette: 0.25,
	},
	{
		id: 'vintage',
		label: 'Vintage',
		cssFilter: 'sepia(0.38) contrast(0.95) brightness(1.02) saturate(0.88)',
		tint: 'rgba(180, 130, 80, 0.1)',
		vignette: 0.3,
	},
	{
		id: 'soft-matte',
		label: 'Soft Matte',
		cssFilter: 'contrast(0.88) brightness(1.06) saturate(0.82)',
		tint: 'rgba(30, 41, 59, 0.08)',
		vignette: 0.12,
	},
	{
		id: 'vivid',
		label: 'Vivid',
		cssFilter: 'contrast(1.12) saturate(1.32)',
		tint: null,
		vignette: 0.08,
	},
	{
		id: 'dream-blur',
		label: 'Dream Soft',
		cssFilter: 'blur(3px) brightness(0.95) saturate(1.1)',
		tint: 'rgba(15, 23, 42, 0.14)',
		vignette: 0.2,
	},
];

export const CALENDAR_STYLE_PRESETS = [
	{
		id: 'minimal-glass',
		label: 'Minimal Glass',
		style: {
			layout: 'card',
			fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
			textColor: '#ffffff',
			lunarColor: 'rgba(255, 255, 255, 0.72)',
			accentColor: '#f87171',
			surfaceColor: '#0f172a',
			surfaceOpacity: 0.45,
			borderColor: 'rgba(255, 255, 255, 0.18)',
			borderRadius: 24,
			fontScale: 1,
			textShadow: false,
		},
	},
	{
		id: 'floating-clean',
		label: 'Floating Clean',
		style: {
			layout: 'floating',
			fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
			textColor: '#ffffff',
			lunarColor: 'rgba(255, 255, 255, 0.78)',
			accentColor: '#fde047',
			surfaceColor: '#000000',
			surfaceOpacity: 0,
			borderColor: 'transparent',
			borderRadius: 0,
			fontScale: 1.05,
			textShadow: true,
		},
	},
	{
		id: 'traditional-tet',
		label: 'Traditional Tết',
		style: {
			layout: 'card',
			fontFamily: '"Noto Serif", Georgia, serif',
			textColor: '#fef3c7',
			lunarColor: 'rgba(254, 243, 199, 0.78)',
			accentColor: '#facc15',
			surfaceColor: '#7f1d1d',
			surfaceOpacity: 0.78,
			borderColor: 'rgba(250, 204, 21, 0.55)',
			borderRadius: 20,
			fontScale: 1,
			textShadow: false,
		},
	},
	{
		id: 'editorial-light',
		label: 'Editorial Light',
		style: {
			layout: 'card',
			fontFamily: '"Playfair Display", Georgia, serif',
			textColor: '#0f172a',
			lunarColor: 'rgba(15, 23, 42, 0.62)',
			accentColor: '#dc2626',
			surfaceColor: '#ffffff',
			surfaceOpacity: 0.86,
			borderColor: 'rgba(15, 23, 42, 0.1)',
			borderRadius: 16,
			fontScale: 1,
			textShadow: false,
		},
	},
	{
		id: 'compact-strip',
		label: 'Compact Dark',
		style: {
			layout: 'compact',
			fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
			textColor: '#f8fafc',
			lunarColor: 'rgba(203, 213, 225, 0.72)',
			accentColor: '#38bdf8',
			surfaceColor: '#020617',
			surfaceOpacity: 0.65,
			borderColor: 'rgba(148, 163, 184, 0.2)',
			borderRadius: 14,
			fontScale: 0.88,
			textShadow: false,
		},
	},
];

export const QUICK_EMOJIS = ['🌸', '🏮', '🌙', '🎋', '✨', '🐉', '☀️', '🌿', '🍀', '❤️', '☕', '🏔️'];

export const VECTOR_ICONS = [
	{
		id: 'crescent-moon',
		label: 'Crescent Moon',
		viewBox: '0 0 24 24',
		path: 'M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z',
	},
	{
		id: 'sparkle',
		label: 'Sparkle',
		viewBox: '0 0 24 24',
		path: 'M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z',
	},
	{
		id: 'sun',
		label: 'Sun',
		viewBox: '0 0 24 24',
		path: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5v2m0 16v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M2 12h2m16 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
		strokeOnly: true,
	},
	{
		id: 'lotus',
		label: 'Lotus',
		viewBox: '0 0 24 24',
		path: 'M12 3c2.5 3.2 3.5 6.4 3.5 9.2 0 2.5-1.5 4.8-3.5 5.8-2-1-3.5-3.3-3.5-5.8C8.5 9.4 9.5 6.2 12 3zm-6.5 5c2.2 1.5 3.6 3.8 4 6.5-2.6-.2-5-1.8-6-4.2.5-.9 1.2-1.7 2-2.3zm13 0c.8.6 1.5 1.4 2 2.3-1 2.4-3.4 4-6 4.2.4-2.7 1.8-5 4-6.5zM4 18.5c2.6 1.3 5.3 2 8 2s5.4-.7 8-2',
		strokeOnly: true,
	},
	{
		id: 'lantern',
		label: 'Lantern',
		viewBox: '0 0 24 24',
		path: 'M9 3h6m-3 0v2m-4 2h8c2.2 2 2.2 8 0 10H8c-2.2-2-2.2-8 0-10zm4 10v4m-2-1h4',
		strokeOnly: true,
	},
];

let _idCounter = 0;

export function createLayerId(prefix = 'layer') {
	_idCounter += 1;
	return `${prefix}-${Date.now().toString(36)}-${_idCounter}`;
}

export function getPresetById(list, id) {
	return list.find((item) => item.id === id) || list[0];
}

/**
 * Create a fresh PhotoDoc with sensible defaults for the current month.
 * @param {Date} [now]
 */
export function createDefaultDoc(now = new Date()) {
	const canvasPreset = CANVAS_PRESETS[0];
	const calPreset = CALENDAR_STYLE_PRESETS[0];

	return {
		version: 1,
		canvas: {
			presetId: canvasPreset.id,
			width: canvasPreset.width,
			height: canvasPreset.height,
			backgroundColor: '#0f172a',
		},
		photo: {
			assetId: null,
			fileName: '',
			naturalWidth: 0,
			naturalHeight: 0,
			transform: {
				fitMode: 'cover',
				scale: 1,
				offsetX: 0,
				offsetY: 0,
				rotation: 0,
				flipX: false,
				flipY: false,
			},
			filter: {
				presetId: 'none',
				adjustments: {
					brightness: 1,
					contrast: 1,
					saturate: 1,
					blur: 0,
					vignette: 0,
				},
			},
		},
		layers: [
			{
				id: 'calendar-main',
				type: 'calendar',
				visible: true,
				locked: false,
				x: 0.72,
				y: 0.5,
				width: 0.36,
				rotation: 0,
				opacity: 1,
				config: {
					year: now.getFullYear(),
					month: now.getMonth() + 1,
					weekStart: 'mon',
					showLunar: true,
					showCanChi: true,
					highlightHolidays: true,
					locale: 'vi',
					stylePresetId: calPreset.id,
					style: { ...calPreset.style },
				},
			},
		],
	};
}

export function createTextLayer(content = 'Chúc Mừng Năm Mới') {
	return {
		id: createLayerId('text'),
		type: 'text',
		visible: true,
		locked: false,
		x: 0.28,
		y: 0.24,
		rotation: 0,
		opacity: 1,
		content,
		fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
		fontSize: 64,
		fontWeight: 700,
		color: '#ffffff',
		shadow: true,
	};
}

export function createEmojiLayer(emoji = '🌸') {
	return {
		id: createLayerId('emoji'),
		type: 'emoji',
		visible: true,
		locked: false,
		x: 0.24,
		y: 0.72,
		rotation: 0,
		opacity: 1,
		emoji,
		size: 96,
		shadow: true,
	};
}

export function createIconLayer(iconId = 'crescent-moon') {
	return {
		id: createLayerId('icon'),
		type: 'icon',
		visible: true,
		locked: false,
		x: 0.18,
		y: 0.2,
		rotation: 0,
		opacity: 0.92,
		iconId,
		color: '#fde68a',
		size: 88,
	};
}
