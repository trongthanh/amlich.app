import { buildMonthGrid } from './calendar-data.js';
import { renderLiquidGlassSlab } from './liquid-glass.js';

const SHORT_DAY_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SHORT_DAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function drawRoundedRect(ctx, x, y, w, h, r) {
	const radius = Math.min(Math.max(0, r), w / 2, h / 2);
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, radius);
}

function computeEffectiveRadius(rawRadius, width, height) {
	if (!rawRadius || rawRadius <= 0) return 0;
	const scale = Math.min(width, height) / 360;
	return Math.min(width / 2, height / 2, (rawRadius + 8) * scale);
}

/**
 * Compute pixel metrics and bounding box for a calendar layer (grid or horizontal strip).
 */
export function getCalendarBounds(layer, canvasWidth, canvasHeight) {
	const grid = buildMonthGrid(layer.config.year, layer.config.month, {
		weekStart: layer.config.weekStart,
		locale: layer.config.locale,
	});
	const isHorizontal = layer.config.layout === 'horizontal';
	const cx = layer.x * canvasWidth;
	const cy = layer.y * canvasHeight;

	if (isHorizontal) {
		// Scale strip length against the canvas long edge so 90°-rotated portrait strips span the vertical edge cleanly
		const longEdge = Math.max(canvasWidth, canvasHeight);
		const width = Math.max(480, layer.width * longEdge);
		const paddingX = width * 0.028;
		const paddingY = width * 0.018;
		const headerHeight = width * 0.038;
		const rowHeight = layer.config.showLunar ? width * 0.068 : width * 0.048;
		const height = paddingY * 2 + headerHeight + rowHeight;

		return {
			grid,
			isHorizontal: true,
			x: cx - width / 2,
			y: cy - height / 2,
			cx,
			cy,
			width,
			height,
			paddingX,
			paddingY,
			headerHeight,
			rowHeight,
		};
	}

	const variant = layer.config.style?.variant || 'floating';
	const width = Math.max(240, layer.width * canvasWidth);
	const cellHeight = layer.config.showLunar ? width * 0.132 : width * 0.104;
	const headerBase = variant === 'editorial' ? width * 0.22 : width * 0.19;
	const headerHeight = layer.config.showCanChi && layer.config.showLunar ? headerBase : width * 0.145;
	const weekdayHeight = width * 0.075;
	const padding = width * 0.065;
	const height = padding * 2 + headerHeight + weekdayHeight + grid.rows * cellHeight;

	return {
		grid,
		isHorizontal: false,
		x: cx - width / 2,
		y: cy - height / 2,
		cx,
		cy,
		width,
		height,
		padding,
		headerHeight,
		weekdayHeight,
		cellHeight,
	};
}

let _blurScratch = null;

function getBlurredBackdropCanvas(sourceCanvas, blurPx, isLiquidGlass) {
	if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height || blurPx <= 0) return null;

	// Blurred pixels are low-frequency — downsampling to max 720px keeps 60fps smooth & export crisp
	const maxEdge = Math.max(sourceCanvas.width, sourceCanvas.height);
	const workScale = Math.min(1, 720 / maxEdge);
	const workW = Math.max(1, Math.round(sourceCanvas.width * workScale));
	const workH = Math.max(1, Math.round(sourceCanvas.height * workScale));

	if (!_blurScratch) {
		_blurScratch =
			typeof OffscreenCanvas !== 'undefined'
				? new OffscreenCanvas(workW, workH)
				: document.createElement('canvas');
	}
	if (_blurScratch.width !== workW || _blurScratch.height !== workH) {
		_blurScratch.width = workW;
		_blurScratch.height = workH;
	}

	const bctx = _blurScratch.getContext('2d');
	if (!bctx) return null;

	const scaledBlur = Math.max(0.5, blurPx * workScale * (maxEdge / 1080));
	bctx.save();
	bctx.clearRect(0, 0, workW, workH);
	bctx.filter = isLiquidGlass
		? `blur(${scaledBlur.toFixed(1)}px) saturate(1.55) brightness(1.07)`
		: `blur(${scaledBlur.toFixed(1)}px)`;
	// Slight 4% overscale prevents dark transparent edge bleeding when blurring
	const padX = workW * 0.04;
	const padY = workH * 0.04;
	bctx.drawImage(sourceCanvas, -padX, -padY, workW + padX * 2, workH + padY * 2);
	bctx.restore();
	return _blurScratch;
}

function renderCardBackdrop(ctx, bounds, layer, canvasWidth, canvasHeight, blurredBackdrop, liquidGlassSlab) {
	const { x, y, cx, cy, width, height } = bounds;
	const { style } = layer.config;
	const radius = computeEffectiveRadius(style.borderRadius ?? 20, width, height);
	const isGlass = style.variant === 'glass';
	const hasSurface = (style.surfaceOpacity ?? 0) > 0;
	const hasBlur = Boolean(blurredBackdrop);

	if (!hasSurface && !hasBlur && !isGlass) return;

	// 1. Soft outer ambient elevation shadow for Liquid Glass
	if (isGlass) {
		ctx.save();
		ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
		ctx.shadowBlur = Math.max(16, width * 0.048);
		ctx.shadowOffsetY = Math.max(5, width * 0.015);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.fill();
		ctx.restore();
	}

	// 2. Draw physics-based SDF Liquid Glass refracted slab (with bevel bending, dispersion, and Fresnel specular)
	if (isGlass && liquidGlassSlab) {
		ctx.save();
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.clip();
		ctx.drawImage(liquidGlassSlab, x, y, width, height);
		ctx.restore();
	} else if (hasBlur) {
		// Standard frosted backdrop blur for non-glass presets
		ctx.save();
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.clip();

		if (layer.rotation) {
			ctx.translate(cx, cy);
			ctx.rotate((-layer.rotation * Math.PI) / 180);
			ctx.translate(-cx, -cy);
		}

		ctx.drawImage(blurredBackdrop, 0, 0, canvasWidth, canvasHeight);
		ctx.restore();
	}

	// 3. Translucent tint wash
	if (hasSurface) {
		ctx.save();
		ctx.globalAlpha = (layer.opacity ?? 1) * style.surfaceOpacity;
		ctx.fillStyle = style.surfaceColor || '#18181b';
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.fill();
		ctx.restore();
	}

	// 4. Crisp outer hairline + subtle specular rim for Liquid Glass
	if (isGlass) {
		ctx.save();
		ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
		ctx.lineWidth = Math.max(1, width * 0.002);
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.stroke();

		const rimInset = Math.max(1, width * 0.0016);
		const rimGrad = ctx.createLinearGradient(x, y, x + width, y + height);
		rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
		rimGrad.addColorStop(0.35, 'rgba(220, 240, 255, 0.18)');
		rimGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.12)');
		rimGrad.addColorStop(1, 'rgba(255, 246, 232, 0.45)');
		ctx.strokeStyle = rimGrad;
		ctx.lineWidth = Math.max(1.25, width * 0.0026);
		drawRoundedRect(
			ctx,
			x + rimInset,
			y + rimInset,
			width - rimInset * 2,
			height - rimInset * 2,
			Math.max(0, radius - rimInset)
		);
		ctx.stroke();
		ctx.restore();
		return;
	}

	// 5. Standard border treatment for non-glass card presets
	if (hasSurface && style.borderColor && style.borderColor !== 'transparent') {
		ctx.save();
		ctx.strokeStyle = style.borderColor;
		ctx.lineWidth = Math.max(1, width * 0.0022);
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.stroke();

		// Traditional Tết double inner border frame
		if (style.variant === 'tet') {
			const inset = Math.max(5, Math.min(width, height) * 0.018);
			ctx.globalAlpha = 0.55;
			drawRoundedRect(
				ctx,
				x + inset,
				y + inset,
				width - inset * 2,
				height - inset * 2,
				Math.max(0, radius - inset)
			);
			ctx.stroke();
		}
		ctx.restore();
	}
}

/**
 * Render one-row full-month horizontal calendar strip (ideal for desktop wallpapers).
 */
function renderHorizontalStrip(ctx, bounds, layer) {
	const { grid, x, y, width, paddingX, paddingY, headerHeight, rowHeight } = bounds;
	const { style, showLunar, showCanChi, highlightHolidays, locale } = layer.config;
	const fontScale = style.fontScale ?? 1;

	const innerX = x + paddingX;
	const innerW = width - paddingX * 2;
	const days = grid.cells.filter(Boolean);
	const colW = innerW / days.length;

	// Header row: Month title left, Can Chi right
	const titleSize = Math.max(12, Math.round(width * 0.021 * fontScale));
	ctx.fillStyle = style.textColor || '#fafafa';
	ctx.font = `700 ${titleSize}px ${style.fontFamily}`;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	const headerMidY = y + paddingY + headerHeight * 0.42;
	ctx.fillText(grid.title, innerX, headerMidY);

	if (showLunar && showCanChi) {
		const subSize = Math.max(10, Math.round(width * 0.0125 * fontScale));
		ctx.fillStyle = style.lunarColor || 'rgba(250,250,250,0.7)';
		ctx.font = `500 ${subSize}px ${style.fontFamily}`;
		ctx.textAlign = 'right';
		ctx.fillText(grid.lunarSubtitle, innerX + innerW, headerMidY);
	}

	// Subtle hairline divider between header and day strip
	ctx.save();
	ctx.strokeStyle =
		style.borderColor && style.borderColor !== 'transparent' ? style.borderColor : 'rgba(255,255,255,0.22)';
	ctx.lineWidth = Math.max(1, width * 0.001);
	const ruleY = y + paddingY + headerHeight * 0.9;
	ctx.beginPath();
	ctx.moveTo(innerX, ruleY);
	ctx.lineTo(innerX + innerW, ruleY);
	ctx.stroke();
	ctx.restore();

	// Single horizontal row of all days in the month
	const stripTop = y + paddingY + headerHeight;
	const dayNames = locale === 'en' ? SHORT_DAY_EN : SHORT_DAY_VI;
	const dowSize = Math.max(8, Math.round(colW * 0.28 * fontScale));
	const solarSize = Math.max(11, Math.round(colW * 0.44 * fontScale));
	const lunarSize = Math.max(8, Math.round(colW * 0.25 * fontScale));

	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	days.forEach((cell, idx) => {
		const colCx = innerX + colW * (idx + 0.5);
		const isAccent = cell.dayOfWeek === 0 || (highlightHolidays && cell.hasHoliday);

		// Weekday label
		ctx.fillStyle = cell.dayOfWeek === 0 ? style.accentColor : style.lunarColor;
		ctx.font = `600 ${dowSize}px ${style.fontFamily}`;
		ctx.fillText(dayNames[cell.dayOfWeek], colCx, stripTop + rowHeight * 0.22);

		// Solar day
		ctx.fillStyle = isAccent ? style.accentColor : style.textColor;
		ctx.font = `600 ${solarSize}px ${style.fontFamily}`;
		const solarY = showLunar ? stripTop + rowHeight * 0.54 : stripTop + rowHeight * 0.65;
		ctx.fillText(String(cell.solarDay), colCx, solarY);

		// Lunar day
		if (showLunar) {
			ctx.fillStyle = cell.isLunarSpecial ? style.accentColor : style.lunarColor;
			ctx.font = `${cell.isLunarSpecial ? 600 : 400} ${lunarSize}px ${style.fontFamily}`;
			ctx.fillText(cell.lunarLabel, colCx, stripTop + rowHeight * 0.84);
		}
	});
}

/**
 * Render classic 7-column month grid with variant-specific editorial / film / floating styling.
 */
function renderMonthGrid(ctx, bounds, layer) {
	const { grid, x, y, width, padding, headerHeight, weekdayHeight, cellHeight } = bounds;
	const { style, showLunar, showCanChi, highlightHolidays } = layer.config;
	const fontScale = style.fontScale ?? 1;
	const variant = style.variant || 'floating';

	const innerX = x + padding;
	const innerWidth = width - padding * 2;
	const colWidth = innerWidth / 7;

	// Header layout per visual variant
	if (variant === 'editorial') {
		const bigNumSize = Math.round(width * 0.145 * fontScale);
		const monthNumStr = String(grid.month).padStart(2, '0');
		ctx.fillStyle = style.textColor || '#fafafa';
		ctx.font = `700 ${bigNumSize}px ${style.fontFamily}`;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.fillText(monthNumStr, innerX, y + padding * 0.85);

		const numW = ctx.measureText(monthNumStr).width + width * 0.04;
		const titleSize = Math.round(width * 0.052 * fontScale);
		ctx.font = `600 ${titleSize}px ${style.fontFamily}`;
		ctx.fillText(grid.title.toUpperCase(), innerX + numW, y + padding * 1.05);

		if (showLunar && showCanChi) {
			const subSize = Math.round(width * 0.032 * fontScale);
			ctx.fillStyle = style.lunarColor || 'rgba(250,250,250,0.7)';
			ctx.font = `400 ${subSize}px ${style.fontFamily}`;
			ctx.fillText(grid.lunarSubtitle, innerX + numW, y + padding * 1.05 + titleSize * 1.35);
		}
	} else if (variant === 'film') {
		const titleSize = Math.round(width * 0.056 * fontScale);
		ctx.fillStyle = style.textColor || '#18181b';
		ctx.font = `700 ${titleSize}px ${style.fontFamily}`;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.fillText(`${String(grid.month).padStart(2, '0')} · ${grid.title.toUpperCase()}`, innerX, y + padding);

		if (showLunar && showCanChi) {
			const subSize = Math.round(width * 0.033 * fontScale);
			ctx.fillStyle = style.lunarColor || 'rgba(24,24,27,0.6)';
			ctx.font = `500 ${subSize}px ${style.fontFamily}`;
			ctx.fillText(grid.lunarSubtitle, innerX, y + padding + titleSize * 1.32);
		}
	} else {
		const titleSize = Math.round(width * 0.072 * fontScale);
		ctx.fillStyle = style.textColor || '#fafafa';
		ctx.font = `700 ${titleSize}px ${style.fontFamily}`;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.fillText(grid.title, innerX, y + padding);

		if (showLunar && showCanChi) {
			const subSize = Math.round(width * 0.036 * fontScale);
			ctx.fillStyle = style.lunarColor || 'rgba(250,250,250,0.72)';
			ctx.font = `500 ${subSize}px ${style.fontFamily}`;
			ctx.fillText(grid.lunarSubtitle, innerX, y + padding + titleSize * 1.25);
		}
	}

	// Clean editorial / floating / film hairline rule beneath header
	if (variant === 'floating' || variant === 'editorial' || variant === 'film') {
		ctx.save();
		ctx.strokeStyle =
			style.borderColor && style.borderColor !== 'transparent' ? style.borderColor : 'rgba(255,255,255,0.24)';
		ctx.lineWidth = Math.max(1, width * 0.002);
		const ruleY = y + padding + headerHeight * 0.92;
		ctx.beginPath();
		ctx.moveTo(innerX, ruleY);
		ctx.lineTo(innerX + innerWidth, ruleY);
		ctx.stroke();
		ctx.restore();
	}

	// Weekday header row
	const weekdayY = y + padding + headerHeight;
	const weekdayFontSize = Math.round(width * 0.034 * fontScale);
	ctx.font = `600 ${weekdayFontSize}px ${style.fontFamily}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	grid.weekdays.forEach((label, idx) => {
		const isSunday = label === 'CN' || label === 'Sun';
		ctx.fillStyle = isSunday ? style.accentColor : style.lunarColor || style.textColor;
		ctx.fillText(label, innerX + colWidth * (idx + 0.5), weekdayY + weekdayHeight * 0.48);
	});

	// Date cells
	const gridStartY = weekdayY + weekdayHeight;
	const solarFontSize = Math.round(width * 0.048 * fontScale);
	const lunarFontSize = Math.round(width * 0.028 * fontScale);

	grid.cells.forEach((cell, index) => {
		if (!cell) return;
		const col = index % 7;
		const row = Math.floor(index / 7);
		const cellCx = innerX + colWidth * (col + 0.5);
		const cellTop = gridStartY + row * cellHeight;

		const isAccent = cell.dayOfWeek === 0 || (highlightHolidays && cell.hasHoliday);
		ctx.fillStyle = isAccent ? style.accentColor : style.textColor;
		ctx.font = `600 ${solarFontSize}px ${style.fontFamily}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';

		const solarY = showLunar ? cellTop + cellHeight * 0.36 : cellTop + cellHeight * 0.5;
		ctx.fillText(String(cell.solarDay), cellCx, solarY);

		if (showLunar) {
			ctx.fillStyle = cell.isLunarSpecial ? style.accentColor : style.lunarColor;
			ctx.font = `${cell.isLunarSpecial ? 600 : 400} ${lunarFontSize}px ${style.fontFamily}`;
			ctx.fillText(cell.lunarLabel, cellCx, cellTop + cellHeight * 0.74);
		}
	});
}

/**
 * Render a calendar overlay layer onto any Canvas 2D context.
 */
export function renderCalendarLayer(ctx, layer, canvasWidth, canvasHeight) {
	const bounds = getCalendarBounds(layer, canvasWidth, canvasHeight);
	const { cx, cy, width, height } = bounds;
	const { style } = layer.config;

	// Sample the already-drawn canvas background before rotating/drawing the calendar
	const blurPx = style.backdropBlur ?? 0;
	const isGlass = style.variant === 'glass';
	const effectiveRadius = computeEffectiveRadius(style.borderRadius ?? 20, width, height);
	const liquidGlassSlab = isGlass
		? renderLiquidGlassSlab(ctx.canvas, bounds, {
				canvasWidth,
				canvasHeight,
				rotation: layer.rotation || 0,
				radius: effectiveRadius,
				blurPx,
			})
		: null;
	const blurredBackdrop = !isGlass && blurPx > 0 ? getBlurredBackdropCanvas(ctx.canvas, blurPx, false) : null;

	ctx.save();
	ctx.globalAlpha = layer.opacity ?? 1;
	if (layer.rotation) {
		ctx.translate(cx, cy);
		ctx.rotate((layer.rotation * Math.PI) / 180);
		ctx.translate(-cx, -cy);
	}

	renderCardBackdrop(ctx, bounds, layer, canvasWidth, canvasHeight, blurredBackdrop, liquidGlassSlab);

	if (style.textShadow) {
		ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
		ctx.shadowBlur = Math.max(6, width * 0.02);
		ctx.shadowOffsetY = Math.max(2, width * 0.004);
	}

	if (bounds.isHorizontal) {
		renderHorizontalStrip(ctx, bounds, layer);
	} else {
		renderMonthGrid(ctx, bounds, layer);
	}

	ctx.restore();

	// Return axis-aligned bounding box in canvas coordinates for selection handles and pointer hit-testing
	if (layer.rotation) {
		const rad = (layer.rotation * Math.PI) / 180;
		const cos = Math.abs(Math.cos(rad));
		const sin = Math.abs(Math.sin(rad));
		const rotW = bounds.width * cos + bounds.height * sin;
		const rotH = bounds.width * sin + bounds.height * cos;
		return {
			...bounds,
			x: bounds.cx - rotW / 2,
			y: bounds.cy - rotH / 2,
			width: rotW,
			height: rotH,
		};
	}

	return bounds;
}
