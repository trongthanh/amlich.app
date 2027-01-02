/**
 * Photo color palette extractor for blending neutral calendar presets with the user's photo.
 * Pure pixel math is separated from canvas sampling so it can be unit-tested and run anywhere.
 */

function clamp(v, min = 0, max = 255) {
	return Math.max(min, Math.min(max, v));
}

function toHex(r, g, b) {
	const hex = (n) => clamp(Math.round(n)).toString(16).padStart(2, '0');
	return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function rgbToHsl(r, g, b) {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	const l = (max + min) / 2;
	let h = 0;
	let s = 0;

	if (max !== min) {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
			case rn:
				h = (gn - bn) / d + (gn < bn ? 6 : 0);
				break;
			case gn:
				h = (bn - rn) / d + 2;
				break;
			default:
				h = (rn - gn) / d + 4;
				break;
		}
		h /= 6;
	}
	return [h, s, l];
}

function hslToRgb(h, s, l) {
	if (s === 0) {
		const v = Math.round(l * 255);
		return [v, v, v];
	}
	const hue2rgb = (p, q, t) => {
		let tt = t;
		if (tt < 0) tt += 1;
		if (tt > 1) tt -= 1;
		if (tt < 1 / 6) return p + (q - p) * 6 * tt;
		if (tt < 1 / 2) return q;
		if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
		return p;
	};
	const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
	const p = 2 * l - q;
	return [
		Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
		Math.round(hue2rgb(p, q, h) * 255),
		Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
	];
}

/**
 * Relative luminance (0 = black, 1 = white) per WCAG.
 */
export function relativeLuminance(r, g, b) {
	const toLinear = (c) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Derive a harmonious, contrast-safe calendar palette from raw RGBA pixel data.
 *
 * @param {Uint8ClampedArray | number[]} rgba
 * @returns {{
 *   averageHex: string,
 *   isDarkPhoto: boolean,
 *   textColor: string,
 *   lunarColor: string,
 *   accentColor: string,
 *   surfaceColor: string,
 *   borderColor: string,
 * }}
 */
export function extractPaletteFromPixels(rgba) {
	let rSum = 0;
	let gSum = 0;
	let bSum = 0;
	let count = 0;

	// Track the most vibrant harmonious pixel for accent color
	let bestSatScore = -1;
	let accentRgb = [248, 113, 113];

	for (let i = 0; i < rgba.length; i += 4) {
		const a = rgba[i + 3];
		if (a < 128) continue;
		const r = rgba[i];
		const g = rgba[i + 1];
		const b = rgba[i + 2];

		rSum += r;
		gSum += g;
		bSum += b;
		count += 1;

		const [, s, l] = rgbToHsl(r, g, b);
		// Prefer saturated mid-tone colors (avoid pure white/black)
		const score = s * (1 - Math.abs(l - 0.52) * 1.4);
		if (score > bestSatScore) {
			bestSatScore = score;
			accentRgb = [r, g, b];
		}
	}

	if (count === 0) {
		return {
			averageHex: '#18181b',
			isDarkPhoto: true,
			textColor: '#fafafa',
			lunarColor: 'rgba(250, 250, 250, 0.72)',
			accentColor: '#f87171',
			surfaceColor: '#18181b',
			borderColor: 'rgba(255, 255, 255, 0.16)',
		};
	}

	const avgR = rSum / count;
	const avgG = gSum / count;
	const avgB = bSum / count;
	const lum = relativeLuminance(avgR, avgG, avgB);
	const isDarkPhoto = lum < 0.42;

	const [avgH, avgS] = rgbToHsl(avgR, avgG, avgB);
	const [accH, accS] = rgbToHsl(accentRgb[0], accentRgb[1], accentRgb[2]);

	// Surface: deep photo-tinted charcoal on dark photos, or soft photo-tinted mist on bright photos
	const surfaceL = isDarkPhoto ? 0.14 : 0.94;
	const surfaceS = Math.min(0.32, avgS * 0.65);
	const [sr, sg, sb] = hslToRgb(avgH, surfaceS, surfaceL);

	// Text: guaranteed high-contrast off-white or deep ink slightly tinted by photo hue
	const textL = isDarkPhoto ? 0.97 : 0.12;
	const textS = Math.min(0.14, avgS * 0.3);
	const [tr, tg, tb] = hslToRgb(avgH, textS, textL);

	// Accent: harmonized with photo's vibrant tone, tuned for readability
	const accentL = isDarkPhoto ? 0.74 : 0.42;
	const accentSat = bestSatScore > 0.15 ? Math.max(0.45, Math.min(0.85, accS)) : 0.65;
	const accentHue = bestSatScore > 0.15 ? accH : avgH;
	const [ar, ag, ab] = hslToRgb(accentHue, accentSat, accentL);

	return {
		averageHex: toHex(avgR, avgG, avgB),
		isDarkPhoto,
		textColor: toHex(tr, tg, tb),
		lunarColor: isDarkPhoto ? `rgba(${tr}, ${tg}, ${tb}, 0.72)` : `rgba(${tr}, ${tg}, ${tb}, 0.62)`,
		accentColor: toHex(ar, ag, ab),
		surfaceColor: toHex(sr, sg, sb),
		borderColor: isDarkPhoto ? `rgba(${tr}, ${tg}, ${tb}, 0.2)` : `rgba(${tr}, ${tg}, ${tb}, 0.14)`,
	};
}

/**
 * Sample an ImageBitmap / HTMLImageElement on a tiny 32x32 canvas and extract its blended palette.
 *
 * @param {ImageBitmap | HTMLImageElement} image
 */
export function extractPaletteFromImage(image) {
	if (!image) return null;
	const size = 32;
	const canvas =
		typeof OffscreenCanvas !== 'undefined'
			? new OffscreenCanvas(size, size)
			: Object.assign(document.createElement('canvas'), { width: size, height: size });
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) return null;
	ctx.drawImage(image, 0, 0, size, size);
	const { data } = ctx.getImageData(0, 0, size, size);
	return extractPaletteFromPixels(data);
}
