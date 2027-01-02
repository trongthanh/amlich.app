/**
 * Serializable PhotoDoc schema, device presets, art filter presets,
 * curated photo-calendar presets, and overlay helpers for photo.amlich.app.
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
		labelKey: 'filterNone',
		label: 'Original',
		cssFilter: 'none',
		tint: null,
		vignette: 0,
	},
	{
		id: 'film-warm',
		labelKey: 'filterFilmWarm',
		label: 'Film Warm',
		cssFilter: 'contrast(1.06) saturate(1.15) sepia(0.18)',
		tint: 'rgba(255, 200, 140, 0.08)',
		vignette: 0.22,
	},
	{
		id: 'noir-bw',
		labelKey: 'filterNoirBw',
		label: 'Noir B&W',
		cssFilter: 'grayscale(1) contrast(1.22) brightness(0.96)',
		tint: null,
		vignette: 0.32,
	},
	{
		id: 'ink-wash',
		labelKey: 'filterInkWash',
		label: 'Ink Wash',
		cssFilter: 'grayscale(0.85) contrast(1.15) brightness(1.05) sepia(0.12)',
		tint: 'rgba(226, 232, 240, 0.1)',
		vignette: 0.25,
	},
	{
		id: 'vintage',
		labelKey: 'filterVintage',
		label: 'Vintage',
		cssFilter: 'sepia(0.38) contrast(0.95) brightness(1.02) saturate(0.88)',
		tint: 'rgba(180, 130, 80, 0.1)',
		vignette: 0.3,
	},
	{
		id: 'soft-matte',
		labelKey: 'filterSoftMatte',
		label: 'Soft Matte',
		cssFilter: 'contrast(0.88) brightness(1.06) saturate(0.82)',
		tint: 'rgba(30, 41, 59, 0.08)',
		vignette: 0.12,
	},
	{
		id: 'vivid',
		labelKey: 'filterVivid',
		label: 'Vivid',
		cssFilter: 'contrast(1.12) saturate(1.32)',
		tint: null,
		vignette: 0.08,
	},
	{
		id: 'dream-blur',
		labelKey: 'filterDreamBlur',
		label: 'Dream Soft',
		cssFilter: 'blur(3px) brightness(0.95) saturate(1.1)',
		tint: 'rgba(15, 23, 42, 0.14)',
		vignette: 0.2,
	},
];

/**
 * Curated photo calendar style presets (pure visual treatment, independent of grid/strip layout).
 * - Floating Clean is the default.
 * - Presets with `adaptiveColor: true` automatically harmonize with the photo's average theme palette.
 */
export const CALENDAR_STYLE_PRESETS = [
	{
		id: 'floating-clean',
		labelKey: 'presetFloatingClean',
		label: 'Floating Clean',
		adaptiveColor: true,
		style: {
			variant: 'floating',
			fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
			textColor: '#fafafa',
			lunarColor: 'rgba(250, 250, 250, 0.74)',
			accentColor: '#f87171',
			surfaceColor: '#18181b',
			surfaceOpacity: 0,
			backdropBlur: 0,
			borderColor: 'rgba(255, 255, 255, 0.22)',
			borderRadius: 0,
			fontScale: 1.04,
			lunarFontScale: 1,
			textShadow: true,
		},
	},
	{
		id: 'minimal-glass',
		labelKey: 'presetMinimalGlass',
		label: 'Minimal Glass',
		adaptiveColor: true,
		style: {
			variant: 'glass',
			fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
			textColor: '#fafafa',
			lunarColor: 'rgba(250, 250, 250, 0.78)',
			accentColor: '#f87171',
			surfaceColor: '#ffffff',
			surfaceOpacity: 0.12,
			backdropBlur: 10,
			borderColor: 'rgba(255, 255, 255, 0.42)',
			borderRadius: 28,
			fontScale: 1,
			lunarFontScale: 1,
			textShadow: true,
		},
	},
	{
		id: 'editorial',
		labelKey: 'presetEditorial',
		label: 'Editorial',
		adaptiveColor: true,
		style: {
			variant: 'editorial',
			fontFamily: '"Playfair Display", Georgia, serif',
			textColor: '#fafafa',
			lunarColor: 'rgba(250, 250, 250, 0.7)',
			accentColor: '#fbbf24',
			surfaceColor: '#18181b',
			surfaceOpacity: 0.22,
			backdropBlur: 8,
			borderColor: 'rgba(255, 255, 255, 0.28)',
			borderRadius: 6,
			fontScale: 1,
			lunarFontScale: 1,
			textShadow: true,
		},
	},
	{
		id: 'film-frame',
		labelKey: 'presetFilmFrame',
		label: 'Film Frame',
		adaptiveColor: true,
		style: {
			variant: 'film',
			fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
			textColor: '#18181b',
			lunarColor: 'rgba(24, 24, 27, 0.58)',
			accentColor: '#dc2626',
			surfaceColor: '#fafaf9',
			surfaceOpacity: 0.88,
			backdropBlur: 0,
			borderColor: 'rgba(24, 24, 27, 0.14)',
			borderRadius: 10,
			fontScale: 0.96,
			lunarFontScale: 1,
			textShadow: false,
		},
	},
	{
		id: 'traditional-tet',
		labelKey: 'presetTraditionalTet',
		label: 'Traditional Tết',
		adaptiveColor: false,
		style: {
			variant: 'tet',
			fontFamily: '"Noto Serif", Georgia, serif',
			textColor: '#fef3c7',
			lunarColor: 'rgba(254, 243, 199, 0.78)',
			accentColor: '#facc15',
			surfaceColor: '#7f1d1d',
			surfaceOpacity: 0.82,
			backdropBlur: 0,
			borderColor: 'rgba(250, 204, 21, 0.58)',
			borderRadius: 16,
			fontScale: 1,
			lunarFontScale: 1,
			textShadow: false,
		},
	},
];

export const HIGHLIGHT_EFFECTS = [
	{ id: 'circle', labelKey: 'highlightCircle' },
	{ id: 'rounded-square', labelKey: 'highlightRoundedSquare' },
	{ id: 'solid-square', labelKey: 'highlightSolidSquare' },
	{ id: 'check', labelKey: 'highlightCheck' },
	{ id: 'text-color', labelKey: 'highlightTextColor' },
];

// Curated initial list of frequently used emojis (extensible with usage tracking beacon later)
export const FREQUENT_EMOJIS = ['🌸', '🏮', '🌙', '🎋', '✨', '🐉', '☀️', '🌿', '🍀', '❤️', '☕', '🏔️'];

let _idCounter = 0;

export function createLayerId(prefix = 'layer') {
	_idCounter += 1;
	return `${prefix}-${Date.now().toString(36)}-${_idCounter}`;
}

export function getPresetById(list, id) {
	return list.find((item) => item.id === id) || list[0];
}

/**
 * Compute default calendar layer position, width, and rotation for a given layout & canvas orientation.
 * On portrait canvases, horizontal strip rotates 90° clockwise along the right vertical edge.
 *
 * @param {'grid' | 'horizontal'} layout
 * @param {boolean} isPortrait
 * @returns {{ x: number, y: number, width: number, rotation: number }}
 */
export function getDefaultCalendarPlacement(layout, isPortrait) {
	if (layout === 'horizontal') {
		return isPortrait
			? { rotation: 90, x: 0.84, y: 0.5, width: 0.84 }
			: { rotation: 0, x: 0.5, y: 0.84, width: 0.88 };
	}
	return isPortrait ? { rotation: 0, x: 0.5, y: 0.64, width: 0.86 } : { rotation: 0, x: 0.72, y: 0.5, width: 0.36 };
}

/**
 * Apply extracted photo theme palette to a calendar layer when blendWithPhoto is enabled.
 */
export function applyPaletteToCalendar(calLayer, palette) {
	if (!calLayer || !palette || !calLayer.config.blendWithPhoto) return;
	const { style } = calLayer.config;
	style.textColor = palette.textColor;
	style.lunarColor = palette.lunarColor;
	style.accentColor = palette.accentColor;
	style.surfaceColor = palette.surfaceColor;
	style.borderColor = palette.borderColor;
	// Soft shadow only when text is light on a transparent/low-opacity floating surface
	if ((style.surfaceOpacity ?? 0) < 0.25) {
		style.textShadow = palette.isDarkPhoto;
	}
}

const ABSTRACT_BACKDROP_MOODS = [
	{ baseH: 252, baseS: 44, orbs: [326, 218, 26, 268] }, // Twilight Violet
	{ baseH: 18, baseS: 52, orbs: [350, 38, 282, 12] }, // Saigon Sunset
	{ baseH: 206, baseS: 50, orbs: [182, 236, 162, 214] }, // Deep Ocean
	{ baseH: 164, baseS: 46, orbs: [144, 192, 46, 172] }, // Jade Aurora
	{ baseH: 282, baseS: 42, orbs: [316, 240, 348, 266] }, // Midnight Plum
	{ baseH: 218, baseS: 38, orbs: [200, 262, 34, 224] }, // Nordic Mist
	{ baseH: 350, baseS: 48, orbs: [16, 42, 328, 358] }, // Crimson Lacquer
	{ baseH: 148, baseS: 40, orbs: [116, 182, 44, 156] }, // Forest Moss
];

function wrapHue(h) {
	return ((Math.round(h) % 360) + 360) % 360;
}

/**
 * Generate a unique, serializable abstract mesh gradient backdrop descriptor.
 * Randomized per session so every user gets a fresh, harmonious default canvas.
 */
export function createRandomBackdrop(rng = Math.random) {
	const mood = ABSTRACT_BACKDROP_MOODS[Math.floor(rng() * ABSTRACT_BACKDROP_MOODS.length)];
	const hueJitter = (rng() - 0.5) * 28; // ±14° subtle personalization
	const baseH = wrapHue(mood.baseH + hueJitter);
	const baseS = mood.baseS;
	const angle = Math.round(rng() * 360);

	// 4 organic, widely spaced anchor regions with random jitter
	const anchors = [
		[0.18, 0.22],
		[0.84, 0.24],
		[0.24, 0.8],
		[0.8, 0.76],
	];

	const orbs = mood.orbs.map((orbH, idx) => {
		const [ax, ay] = anchors[idx % anchors.length];
		const h = wrapHue(orbH + hueJitter + (rng() - 0.5) * 16);
		const s = Math.round(56 + rng() * 22);
		const l = Math.round(40 + rng() * 18);
		return {
			x: Number(Math.min(0.95, Math.max(0.05, ax + (rng() - 0.5) * 0.26)).toFixed(3)),
			y: Number(Math.min(0.95, Math.max(0.05, ay + (rng() - 0.5) * 0.26)).toFixed(3)),
			r: Number((0.48 + rng() * 0.34).toFixed(3)),
			color: `hsl(${h} ${s}% ${l}%)`,
			alpha: Number((0.38 + rng() * 0.24).toFixed(2)),
		};
	});

	return {
		angle,
		baseStops: [
			`hsl(${baseH} ${baseS}% 14%)`,
			`hsl(${wrapHue(baseH + 18)} ${Math.max(24, baseS - 6)}% 10%)`,
			`hsl(${wrapHue(baseH - 16)} ${baseS}% 16%)`,
		],
		orbs,
	};
}

/**
 * Create a fresh PhotoDoc with Floating Clean as the default preset.
 * @param {Date} [now]
 * @param {'vi' | 'en'} [locale]
 */
export function createDefaultDoc(now = new Date(), locale = 'vi') {
	const canvasPreset = CANVAS_PRESETS[0];
	const calPreset = CALENDAR_STYLE_PRESETS[0]; // Floating Clean

	return {
		version: 1,
		canvas: {
			presetId: canvasPreset.id,
			width: canvasPreset.width,
			height: canvasPreset.height,
			backgroundColor: '#09090b',
			backdrop: createRandomBackdrop(),
		},
		photo: {
			assetId: null,
			fileName: '',
			naturalWidth: 0,
			naturalHeight: 0,
			palette: null,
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
					layout: 'grid',
					showTitle: true,
					showLunar: true,
					showCanChi: true,
					highlightHolidays: true,
					blendWithPhoto: calPreset.adaptiveColor,
					locale,
					stylePresetId: calPreset.id,
					style: { ...calPreset.style },
					highlights: {},
				},
			},
		],
	};
}

export function createTextLayer(content = 'Chúc Mừng Năm Mới 🌸') {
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
		fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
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

export function createImageLayer(assetId, fileName, naturalWidth, naturalHeight) {
	const aspectRatio = naturalHeight > 0 ? naturalWidth / naturalHeight : 1;
	return {
		id: createLayerId('image'),
		type: 'image',
		visible: true,
		locked: false,
		x: 0.25,
		y: 0.5,
		width: 0.22,
		aspectRatio,
		rotation: 0,
		opacity: 1,
		assetId,
		fileName: fileName || 'image',
		shadow: false,
	};
}
