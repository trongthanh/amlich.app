import { applyPhotoPostEffects, buildCanvasFilterString } from './photo-filters.js';
import { renderCalendarLayer } from './calendar-renderer.js';
import { renderOverlayLayer } from './layer-renderer.js';

/**
 * Draw the background photo with fitMode (cover/contain), pan, zoom, rotation, flip, and art filter.
 */
function renderPhotoBackground(ctx, doc, image) {
	const { width, height, backgroundColor } = doc.canvas;
	ctx.fillStyle = backgroundColor || '#0f172a';
	ctx.fillRect(0, 0, width, height);

	if (!image) {
		// Subtle ambient gradient placeholder when no photo is loaded yet
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, '#1e293b');
		grad.addColorStop(0.55, '#0f172a');
		grad.addColorStop(1, '#312e81');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		return;
	}

	const imgW = image.naturalWidth || image.width;
	const imgH = image.naturalHeight || image.height;
	if (!imgW || !imgH) return;

	const t = doc.photo.transform;
	const baseScale =
		t.fitMode === 'contain' ? Math.min(width / imgW, height / imgH) : Math.max(width / imgW, height / imgH);
	const finalScale = baseScale * (t.scale ?? 1);

	ctx.save();
	ctx.filter = buildCanvasFilterString(doc.photo.filter);
	ctx.translate(width / 2 + (t.offsetX || 0) * width, height / 2 + (t.offsetY || 0) * height);
	if (t.rotation) {
		ctx.rotate((t.rotation * Math.PI) / 180);
	}
	ctx.scale((t.flipX ? -1 : 1) * finalScale, (t.flipY ? -1 : 1) * finalScale);
	ctx.drawImage(image, -imgW / 2, -imgH / 2, imgW, imgH);
	ctx.restore();

	applyPhotoPostEffects(ctx, width, height, doc.photo.filter);
}

/**
 * Optional editor-only safe-area guide (mobile lock-screen clock zone or desktop taskbar).
 */
function renderSafeAreaGuide(ctx, canvas) {
	const { width, height } = canvas;
	const isPortrait = height > width;

	ctx.save();
	ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
	ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
	ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.002);
	ctx.setLineDash([12, 8]);

	if (isPortrait) {
		// Mobile lock-screen clock + status bar zone (top ~28%)
		const clockH = height * 0.28;
		ctx.fillRect(width * 0.08, height * 0.06, width * 0.84, clockH);
		ctx.strokeRect(width * 0.08, height * 0.06, width * 0.84, clockH);
	} else {
		// Desktop taskbar / dock zone (bottom ~8%)
		const dockH = height * 0.08;
		ctx.fillRect(0, height - dockH, width, dockH);
		ctx.strokeRect(0, height - dockH, width, dockH);
	}
	ctx.restore();
}

/**
 * Deterministic scene renderer shared by interactive preview and full-res export.
 *
 * @param {CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D} ctx
 * @param {object} doc - PhotoDoc state
 * @param {(assetId: string | null) => ImageBitmap | HTMLImageElement | null} getAsset
 * @param {{ showSafeArea?: boolean, selectedLayerId?: string | null }} [options]
 * @returns {Map<string, { x: number, y: number, cx: number, cy: number, width: number, height: number }>}
 */
export function renderScene(ctx, doc, getAsset, options = {}) {
	const { width, height } = doc.canvas;
	const layerBounds = new Map();

	ctx.save();
	ctx.clearRect(0, 0, width, height);

	// 1. Background photo + art filters
	const photoAsset = getAsset ? getAsset(doc.photo.assetId) : null;
	renderPhotoBackground(ctx, doc, photoAsset);

	// 2. Overlay layers in z-order
	for (const layer of doc.layers) {
		if (!layer.visible) continue;

		let bounds = null;
		if (layer.type === 'calendar') {
			bounds = renderCalendarLayer(ctx, layer, width, height);
		} else {
			bounds = renderOverlayLayer(ctx, layer, width, height);
		}

		if (bounds) {
			layerBounds.set(layer.id, bounds);
		}
	}

	// 3. Editor-only guides (never drawn during export)
	if (options.showSafeArea) {
		renderSafeAreaGuide(ctx, doc.canvas);
	}

	if (options.selectedLayerId && layerBounds.has(options.selectedLayerId)) {
		const b = layerBounds.get(options.selectedLayerId);
		ctx.save();
		ctx.strokeStyle = '#38bdf8';
		ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.0025);
		ctx.setLineDash([10, 6]);
		ctx.strokeRect(b.x, b.y, b.width, b.height);
		ctx.restore();
	}

	ctx.restore();
	return layerBounds;
}
