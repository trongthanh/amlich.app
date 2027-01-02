import { VECTOR_ICONS, getPresetById } from '../state/schema.js';

/**
 * Render text, emoji, or SVG vector icon overlay layers and return their bounding box.
 */
export function renderOverlayLayer(ctx, layer, canvasWidth, canvasHeight) {
	const cx = layer.x * canvasWidth;
	const cy = layer.y * canvasHeight;
	const scaleFactor = Math.min(canvasWidth, canvasHeight) / 1080;

	ctx.save();
	ctx.globalAlpha = layer.opacity ?? 1;
	ctx.translate(cx, cy);
	if (layer.rotation) {
		ctx.rotate((layer.rotation * Math.PI) / 180);
	}

	let width = 120;
	let height = 120;

	if (layer.type === 'text') {
		const fontSize = Math.round((layer.fontSize || 64) * scaleFactor);
		ctx.font = `${layer.fontWeight || 700} ${fontSize}px ${layer.fontFamily || 'Inter, system-ui, sans-serif'}`;
		ctx.fillStyle = layer.color || '#ffffff';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';

		if (layer.shadow) {
			ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
			ctx.shadowBlur = fontSize * 0.25;
			ctx.shadowOffsetY = fontSize * 0.08;
		}

		const lines = String(layer.content || '').split('\n');
		const lineHeight = fontSize * 1.25;
		const totalHeight = lines.length * lineHeight;
		let maxLineWidth = 80;

		lines.forEach((line, i) => {
			const metrics = ctx.measureText(line);
			maxLineWidth = Math.max(maxLineWidth, metrics.width);
			const ly = -totalHeight / 2 + lineHeight * (i + 0.5);
			ctx.fillText(line, 0, ly);
		});

		width = maxLineWidth + fontSize * 0.4;
		height = totalHeight + fontSize * 0.2;
	} else if (layer.type === 'emoji') {
		const size = Math.round((layer.size || 96) * scaleFactor);
		ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';

		if (layer.shadow) {
			ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
			ctx.shadowBlur = size * 0.2;
			ctx.shadowOffsetY = size * 0.06;
		}

		ctx.fillText(layer.emoji || '🌸', 0, 0);
		width = size * 1.2;
		height = size * 1.2;
	} else if (layer.type === 'icon') {
		const icon = getPresetById(VECTOR_ICONS, layer.iconId);
		const size = Math.round((layer.size || 88) * scaleFactor);
		const scale = size / 24;

		ctx.save();
		ctx.scale(scale, scale);
		ctx.translate(-12, -12);

		const path = new Path2D(icon.path);
		if (icon.strokeOnly) {
			ctx.strokeStyle = layer.color || '#fde68a';
			ctx.lineWidth = 1.8;
			ctx.lineCap = 'round';
			ctx.lineJoin = 'round';
			ctx.stroke(path);
		} else {
			ctx.fillStyle = layer.color || '#fde68a';
			ctx.fill(path);
		}
		ctx.restore();

		width = size * 1.15;
		height = size * 1.15;
	}

	ctx.restore();

	return {
		x: cx - width / 2,
		y: cy - height / 2,
		cx,
		cy,
		width,
		height,
	};
}
