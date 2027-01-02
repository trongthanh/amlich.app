import { renderScene } from './scene-renderer.js';

/**
 * Render PhotoDoc at full native resolution and return an image Blob.
 * Uses OffscreenCanvas when available, falling back to an off-DOM <canvas>.
 *
 * @param {object} doc
 * @param {(assetId: string | null) => ImageBitmap | HTMLImageElement | null} getAsset
 * @param {{ format?: 'image/png' | 'image/jpeg' | 'image/webp', quality?: number }} [options]
 * @returns {Promise<Blob>}
 */
export async function exportWallpaperBlob(doc, getAsset, { format = 'image/png', quality = 0.92 } = {}) {
	const { width, height } = doc.canvas;

	if (typeof OffscreenCanvas !== 'undefined') {
		const canvas = new OffscreenCanvas(width, height);
		const ctx = canvas.getContext('2d');
		renderScene(ctx, doc, getAsset, { showSafeArea: false, selectedLayerId: null, glassMaxEdge: 1440 });
		return canvas.convertToBlob({ type: format, quality });
	}

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	renderScene(ctx, doc, getAsset, { showSafeArea: false, selectedLayerId: null, glassMaxEdge: 1440 });

	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) resolve(blob);
				else reject(new Error('Failed to export canvas to Blob.'));
			},
			format,
			quality
		);
	});
}

/**
 * Build a clean filename for the exported wallpaper.
 */
export function buildExportFileName(doc, format = 'image/png') {
	const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
	const calLayer = doc.layers.find((l) => l.type === 'calendar');
	const suffix = calLayer
		? `${calLayer.config.year}-${String(calLayer.config.month).padStart(2, '0')}`
		: doc.canvas.presetId;
	return `amlich-wallpaper-${suffix}.${ext}`;
}

/**
 * Trigger a browser download or mobile Web Share for the exported wallpaper.
 */
export async function downloadWallpaper(doc, getAsset, { format = 'image/png', quality = 0.92, share = false } = {}) {
	const blob = await exportWallpaperBlob(doc, getAsset, { format, quality });
	const filename = buildExportFileName(doc, format);

	if (share && typeof navigator !== 'undefined' && navigator.canShare) {
		const file = new File([blob], filename, { type: format });
		if (navigator.canShare({ files: [file] })) {
			await navigator.share({ files: [file], title: 'Âm Lịch Wallpaper' });
			return { shared: true, filename };
		}
	}

	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	return { shared: false, filename };
}
