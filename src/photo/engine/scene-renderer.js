import { applyPhotoPostEffects, buildCanvasFilterString } from './photo-filters.js';
import { renderCalendarLayer } from './calendar-renderer.js';
import { renderOverlayLayer } from './layer-renderer.js';

/**
 * Draw the background photo with fitMode (cover/contain), pan, zoom, rotation, flip, and art filter.
 */
function renderPhotoBackground(ctx, doc, image) {
	const { width, height, backgroundColor } = doc.canvas;
	ctx.fillStyle = backgroundColor || '#09090b';
	ctx.fillRect(0, 0, width, height);

	if (!image) {
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, '#18181b');
		grad.addColorStop(0.55, '#09090b');
		grad.addColorStop(1, '#27272a');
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
	ctx.strokeStyle = 'rgba(250, 250, 250, 0.55)';
	ctx.fillStyle = 'rgba(250, 250, 250, 0.08)';
	ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.002);
	ctx.setLineDash([12, 8]);

	if (isPortrait) {
		const clockH = height * 0.28;
		ctx.fillRect(width * 0.08, height * 0.06, width * 0.84, clockH);
		ctx.strokeRect(width * 0.08, height * 0.06, width * 0.84, clockH);
	} else {
		const dockH = height * 0.08;
		ctx.fillRect(0, height - dockH, width, dockH);
		ctx.strokeRect(0, height - dockH, width, dockH);
	}
	ctx.restore();
}

/**
 * Return the 4 corner resize handle coordinates for a layer's bounding box.
 */
export function getResizeHandles(bounds) {
	return [
		{ id: 'nw', x: bounds.x, y: bounds.y },
		{ id: 'ne', x: bounds.x + bounds.width, y: bounds.y },
		{ id: 'sw', x: bounds.x, y: bounds.y + bounds.height },
		{ id: 'se', x: bounds.x + bounds.width, y: bounds.y + bounds.height },
	];
}

/**
 * Draw selection outline and 4 corner resize anchors (editor-only, never drawn on export).
 */
function renderSelectionBox(ctx, bounds, canvasWidth, canvasHeight) {
	const minEdge = Math.min(canvasWidth, canvasHeight);
	const strokeW = Math.max(2, minEdge * 0.0022);
	const handleR = Math.max(9, minEdge * 0.011);

	ctx.save();
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
	ctx.lineWidth = strokeW;
	ctx.setLineDash([10, 6]);
	ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

	ctx.setLineDash([]);
	for (const h of getResizeHandles(bounds)) {
		ctx.beginPath();
		ctx.arc(h.x, h.y, handleR, 0, Math.PI * 2);
		ctx.fillStyle = '#ffffff';
		ctx.fill();
		ctx.lineWidth = Math.max(2, strokeW * 1.1);
		ctx.strokeStyle = '#18181b';
		ctx.stroke();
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
			bounds = renderOverlayLayer(ctx, layer, width, height, getAsset);
		}

		if (bounds) {
			layerBounds.set(layer.id, bounds);
		}
	}

	// 3. Editor-only guides & corner resize anchors (never drawn during export)
	if (options.showSafeArea) {
		renderSafeAreaGuide(ctx, doc.canvas);
	}

	if (options.selectedLayerId && layerBounds.has(options.selectedLayerId)) {
		renderSelectionBox(ctx, layerBounds.get(options.selectedLayerId), width, height);
	}

	ctx.restore();
	return layerBounds;
}
