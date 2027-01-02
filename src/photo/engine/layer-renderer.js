/**
 * Render text, emoji, or transparent bitmap image overlay layers and return their bounding box.
 */
export function renderOverlayLayer(ctx, layer, canvasWidth, canvasHeight, getAsset) {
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
		ctx.font = `${layer.fontWeight || 700} ${fontSize}px ${layer.fontFamily || 'system-ui, sans-serif'}`;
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
	} else if (layer.type === 'image') {
		const bitmap = getAsset ? getAsset(layer.assetId) : null;
		const aspect = layer.aspectRatio || 1;
		width = Math.max(40, (layer.width || 0.22) * canvasWidth);
		height = width / aspect;

		if (layer.shadow) {
			ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
			ctx.shadowBlur = Math.max(8, width * 0.06);
			ctx.shadowOffsetY = Math.max(3, width * 0.02);
		}

		if (bitmap) {
			ctx.drawImage(bitmap, -width / 2, -height / 2, width, height);
		} else {
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
			ctx.setLineDash([6, 4]);
			ctx.strokeRect(-width / 2, -height / 2, width, height);
		}
	}

	ctx.restore();

	if (layer.rotation) {
		const rad = (layer.rotation * Math.PI) / 180;
		const cos = Math.abs(Math.cos(rad));
		const sin = Math.abs(Math.sin(rad));
		const rotW = width * cos + height * sin;
		const rotH = width * sin + height * cos;
		return {
			x: cx - rotW / 2,
			y: cy - rotH / 2,
			cx,
			cy,
			width: rotW,
			height: rotH,
		};
	}

	return {
		x: cx - width / 2,
		y: cy - height / 2,
		cx,
		cy,
		width,
		height,
	};
}
