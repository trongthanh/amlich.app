/**
 * Physics-inspired Apple iOS 26/27 Liquid Glass renderer for Canvas 2D.
 *
 * Implements:
 * 1. Analytical Rounded-Rectangle Signed Distance Field (SDF) + outward edge normal
 * 2. Curved bevel lens refraction (quarter-circle profile: 1 - sqrt(1 - u^2))
 * 3. RGB chromatic dispersion along the curved glass rim
 * 4. Directional bevel specular + Fresnel grazing rim reflections
 */

/**
 * Signed distance to a centered rounded rectangle (negative inside, 0 on border).
 * Also returns the normalized outward gradient (nx, ny) pointing toward the nearest edge.
 */
export function roundedRectSdf(px, py, halfW, halfH, radius) {
	const r = Math.min(radius, halfW, halfH);
	const ax = Math.abs(px);
	const ay = Math.abs(py);
	const qx = ax - (halfW - r);
	const qy = ay - (halfH - r);
	const sx = px < 0 ? -1 : 1;
	const sy = py < 0 ? -1 : 1;

	if (qx > 0 && qy > 0) {
		const len = Math.hypot(qx, qy) || 1;
		return {
			dist: len - r,
			nx: (sx * qx) / len,
			ny: (sy * qy) / len,
		};
	}

	if (qx > qy) {
		return { dist: qx - r, nx: sx, ny: 0 };
	}
	return { dist: qy - r, nx: 0, ny: sy };
}

/**
 * Compute bevel refraction magnitude (0 in flat center → 1 at outer curved glass edge)
 * using a quarter-circle lens profile: 1 - sqrt(1 - u^2).
 */
export function computeBevelRefraction(distInside, bevelWidth) {
	if (distInside <= 0 || distInside >= bevelWidth || bevelWidth <= 0) return 0;
	const u = 1 - distInside / bevelWidth; // 0 at inner bevel edge, 1 at outer border
	return 1 - Math.sqrt(Math.max(0, 1 - u * u));
}

function sampleBilinear(data, width, height, x, y, channelOffset) {
	const cx = Math.max(0, Math.min(width - 1.001, x));
	const cy = Math.max(0, Math.min(height - 1.001, y));
	const x0 = cx | 0;
	const y0 = cy | 0;
	const x1 = Math.min(width - 1, x0 + 1);
	const y1 = Math.min(height - 1, y0 + 1);
	const fx = cx - x0;
	const fy = cy - y0;

	const i00 = (y0 * width + x0) * 4 + channelOffset;
	const i10 = (y0 * width + x1) * 4 + channelOffset;
	const i01 = (y1 * width + x0) * 4 + channelOffset;
	const i11 = (y1 * width + x1) * 4 + channelOffset;

	const top = data[i00] + (data[i10] - data[i00]) * fx;
	const bot = data[i01] + (data[i11] - data[i01]) * fx;
	return top + (bot - top) * fy;
}

let _srcScratch = null;
let _outScratch = null;

function ensureScratch(existing, w, h) {
	const canvas =
		existing ||
		(typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'));
	if (canvas.width !== w || canvas.height !== h) {
		canvas.width = w;
		canvas.height = h;
	}
	return canvas;
}

/**
 * Render an iOS Liquid Glass refracted slab into a scratch canvas for the given calendar bounds.
 * Samples the underlying canvas with light frost blur, applies curved-bevel Snell refraction,
 * subtle RGB chromatic dispersion at the rim, and Fresnel specular highlights.
 *
 * @param {HTMLCanvasElement | OffscreenCanvas} sourceCanvas
 * @param {{ x: number, y: number, cx: number, cy: number, width: number, height: number }} bounds
 * @param {{ canvasWidth: number, canvasHeight: number, rotation?: number, radius: number, blurPx: number }} opts
 */
export function renderLiquidGlassSlab(sourceCanvas, bounds, opts) {
	if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) return null;

	const { canvasWidth, canvasHeight, rotation = 0, radius, blurPx = 10, maxEdge = 480 } = opts;
	const { width, height, cx, cy } = bounds;

	// Work at a crisp capped resolution (default 480px for interactive preview; higher for 4K exports)
	const maxCardEdge = Math.max(width, height);
	const workScale = Math.min(1, maxEdge / maxCardEdge);
	const w = Math.max(24, Math.round(width * workScale));
	const h = Math.max(24, Math.round(height * workScale));
	// Exact per-axis scale guarantees 1:1 pixel alignment between glass interior and underlying photo
	const scaleX = w / width;
	const scaleY = h / height;

	// Extra margin around the card in source buffer so refraction can sample outside-edge pixels cleanly
	const pad = Math.max(8, Math.round(Math.min(w, h) * 0.08));
	const sw = w + pad * 2;
	const sh = h + pad * 2;

	_srcScratch = ensureScratch(_srcScratch, sw, sh);
	_outScratch = ensureScratch(_outScratch, w, h);

	const sctx = _srcScratch.getContext('2d', { willReadFrequently: true });
	const octx = _outScratch.getContext('2d');
	if (!sctx || !octx) return null;

	// 1. Capture the local background behind the card (accounting for card rotation & frost blur)
	sctx.save();
	sctx.clearRect(0, 0, sw, sh);
	const scaledBlur = Math.max(0, blurPx * workScale * (maxCardEdge / 900));
	sctx.filter =
		scaledBlur > 0.2
			? `blur(${scaledBlur.toFixed(1)}px) saturate(1.32) brightness(1.03)`
			: 'saturate(1.24) brightness(1.02)';

	// Map canvas space -> local card-aligned scratch space centered at (sw/2, sh/2)
	sctx.translate(sw / 2, sh / 2);
	sctx.scale(scaleX, scaleY);
	if (rotation) {
		sctx.rotate((-rotation * Math.PI) / 180);
	}
	sctx.translate(-cx, -cy);
	sctx.drawImage(sourceCanvas, 0, 0, canvasWidth, canvasHeight);
	sctx.restore();

	// 2. Per-pixel SDF bevel refraction + subtle RGB dispersion + Fresnel specular rim
	const srcData = sctx.getImageData(0, 0, sw, sh).data;
	const outImg = octx.createImageData(w, h);
	const out = outImg.data;

	const halfW = w / 2;
	const halfH = h / 2;
	const minDim = Math.min(w, h);
	const r = Math.min(radius * Math.min(scaleX, scaleY), halfW, halfH);
	// Tight macOS-style edge bevel so background stays aligned across the glass interior
	const bevelWidth = Math.max(3, Math.min(14, minDim * 0.08));
	const refractStrength = Math.max(1.2, Math.min(4.5, minDim * 0.025));
	const dispersion = Math.max(0.4, Math.min(1.4, minDim * 0.005));

	// Light direction from top-left (-0.707, -0.707)
	const lx = -0.7071;
	const ly = -0.7071;

	for (let py = 0; py < h; py++) {
		const dy = py + 0.5 - halfH;
		for (let px = 0; px < w; px++) {
			const dx = px + 0.5 - halfW;
			const { dist, nx, ny } = roundedRectSdf(dx, dy, halfW, halfH, r);
			const idx = (py * w + px) * 4;

			if (dist > 0.75) {
				out[idx + 3] = 0;
				continue;
			}

			// Anti-aliased outer edge alpha
			const edgeAlpha = dist > -0.75 ? Math.max(0, Math.min(1, 0.5 - dist)) : 1;
			const distInside = Math.max(0, -dist);
			const refract = computeBevelRefraction(distInside, bevelWidth);

			// Pull pixels inward along edge normal (real convex glass rim lens bending)
			const baseSx = px + pad - nx * refract * refractStrength;
			const baseSy = py + pad - ny * refract * refractStrength;

			let red;
			let green;
			let blue;

			if (refract > 0.01) {
				// Subtle RGB chromatic dispersion at the curved rim
				const dispShift = refract * dispersion;
				red = sampleBilinear(srcData, sw, sh, baseSx - nx * dispShift, baseSy - ny * dispShift, 0);
				green = sampleBilinear(srcData, sw, sh, baseSx, baseSy, 1);
				blue = sampleBilinear(srcData, sw, sh, baseSx + nx * dispShift, baseSy + ny * dispShift, 2);
			} else {
				const sx = Math.max(0, Math.min(sw - 1, Math.round(baseSx)));
				const sy = Math.max(0, Math.min(sh - 1, Math.round(baseSy)));
				const si = (sy * sw + sx) * 4;
				red = srcData[si];
				green = srcData[si + 1];
				blue = srcData[si + 2];
			}

			// Fresnel grazing rim highlight + directional top-left / bottom-right specular reflection
			if (distInside < bevelWidth) {
				const u = 1 - distInside / bevelWidth;
				const fresnel = u * u * u;
				const nDotL = nx * lx + ny * ly;
				// Bright specular catchlight on top-left rim, softer bounce catchlight on bottom-right rim
				const topSpec = Math.max(0, nDotL) * fresnel * 0.55;
				const botSpec = Math.max(0, -nDotL) * fresnel * 0.24;
				const rimGlow = Math.pow(u, 6) * 0.22;
				const spec = Math.min(0.85, topSpec + botSpec + rimGlow);

				red = red + (255 - red) * spec;
				green = green + (255 - green) * spec;
				blue = blue + (255 - blue) * spec;
			}

			out[idx] = Math.min(255, Math.max(0, red));
			out[idx + 1] = Math.min(255, Math.max(0, green));
			out[idx + 2] = Math.min(255, Math.max(0, blue));
			out[idx + 3] = Math.round(edgeAlpha * 255);
		}
	}

	octx.putImageData(outImg, 0, 0);
	return _outScratch;
}
