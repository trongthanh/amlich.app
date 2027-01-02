import { ART_FILTER_PRESETS, getPresetById } from '../state/schema.js';

/**
 * Combine the selected art filter preset with manual slider adjustments
 * into a CanvasRenderingContext2D `filter` string.
 */
export function buildCanvasFilterString(filterConfig) {
	const preset = getPresetById(ART_FILTER_PRESETS, filterConfig?.presetId);
	const adj = filterConfig?.adjustments || {};

	const parts = [];
	if (preset.cssFilter && preset.cssFilter !== 'none') {
		parts.push(preset.cssFilter);
	}
	if (adj.brightness != null && adj.brightness !== 1) {
		parts.push(`brightness(${adj.brightness})`);
	}
	if (adj.contrast != null && adj.contrast !== 1) {
		parts.push(`contrast(${adj.contrast})`);
	}
	if (adj.saturate != null && adj.saturate !== 1) {
		parts.push(`saturate(${adj.saturate})`);
	}
	if (adj.blur != null && adj.blur > 0) {
		parts.push(`blur(${adj.blur}px)`);
	}

	return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Apply non-CSS post-processing passes (color tint overlay + radial vignette)
 * on top of the drawn photo.
 */
export function applyPhotoPostEffects(ctx, width, height, filterConfig) {
	const preset = getPresetById(ART_FILTER_PRESETS, filterConfig?.presetId);
	const adj = filterConfig?.adjustments || {};

	if (preset.tint) {
		ctx.save();
		ctx.fillStyle = preset.tint;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}

	const vignetteStrength = Math.min(1, Math.max(0, (preset.vignette || 0) + (adj.vignette || 0)));
	if (vignetteStrength > 0.01) {
		ctx.save();
		const cx = width / 2;
		const cy = height / 2;
		const innerRadius = Math.min(width, height) * 0.35;
		const outerRadius = Math.hypot(cx, cy);
		const gradient = ctx.createRadialGradient(cx, cy, innerRadius, cx, cy, outerRadius);
		gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
		gradient.addColorStop(1, `rgba(0, 0, 0, ${(vignetteStrength * 0.78).toFixed(3)})`);
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
}
