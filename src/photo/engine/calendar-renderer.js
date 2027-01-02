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
	const showTitle = layer.config.showTitle !== false;
	const cx = layer.x * canvasWidth;
	const cy = layer.y * canvasHeight;

	if (isHorizontal) {
		// Scale strip length against the canvas long edge so 90°-rotated portrait strips span the vertical edge cleanly
		const longEdge = Math.max(canvasWidth, canvasHeight);
		const width = Math.max(480, layer.width * longEdge);
		const paddingX = width * 0.028;
		const paddingY = width * 0.018;
		const headerHeight = showTitle ? width * 0.038 : 0;
		const rowHeight = layer.config.showLunar ? width * 0.068 : width * 0.048;
		const height = paddingY * 2 + headerHeight + rowHeight;

		return {
			grid,
			isHorizontal: true,
			showTitle,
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
	const headerHeight = showTitle
		? layer.config.showCanChi && layer.config.showLunar
			? headerBase
			: width * 0.145
		: 0;
	const weekdayHeight = width * 0.075;
	const padding = width * 0.065;
	const height = padding * 2 + headerHeight + weekdayHeight + grid.rows * cellHeight;

	return {
		grid,
		isHorizontal: false,
		showTitle,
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

function renderCardBackdrop(ctx, bounds, layer, liquidGlassSlab) {
	const { x, y, width, height } = bounds;
	const { style } = layer.config;
	const radius = computeEffectiveRadius(style.borderRadius ?? 20, width, height);
	const hasGlass = Boolean(liquidGlassSlab);
	const hasSurface = (style.surfaceOpacity ?? 0) > 0;

	if (!hasSurface && !hasGlass) return;

	// 1. Soft outer ambient elevation shadow when Liquid Glass is active
	if (hasGlass) {
		ctx.save();
		ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
		ctx.shadowBlur = Math.max(16, width * 0.048);
		ctx.shadowOffsetY = Math.max(5, width * 0.015);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.fill();
		ctx.restore();

		// 2. Physics-based SDF Liquid Glass refracted slab (bevel bending, RGB dispersion, Fresnel specular)
		ctx.save();
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.clip();
		ctx.drawImage(liquidGlassSlab, x, y, width, height);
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

	// 4. Crisp outer hairline + specular rim for Liquid Glass (unless Traditional Tết draws its own ornamental frame)
	if (hasGlass && style.variant !== 'tet') {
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

	// 5. Standard border treatment for non-glass card presets (and Traditional Tết double frame)
	if (hasSurface && style.borderColor && style.borderColor !== 'transparent') {
		ctx.save();
		ctx.strokeStyle = style.borderColor;
		ctx.lineWidth = Math.max(1, width * 0.0022);
		drawRoundedRect(ctx, x, y, width, height, radius);
		ctx.stroke();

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
 * Draw per-date highlight mark behind/around a date cell (circle, rounded-square, solid-square, check).
 * 'text-color' is applied directly to the numeral fillStyle by the caller.
 */
function renderDateHighlight(ctx, cx, cy, cellW, cellH, highlight) {
	if (!highlight || highlight.effect === 'text-color') return;
	const color = highlight.color || '#facc15';
	const size = Math.min(cellW, cellH);

	ctx.save();
	ctx.shadowColor = 'transparent';
	ctx.shadowBlur = 0;
	ctx.shadowOffsetX = 0;
	ctx.shadowOffsetY = 0;

	if (highlight.effect === 'circle') {
		const r = size * 0.44;
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.strokeStyle = color;
		ctx.lineWidth = Math.max(2, size * 0.055);
		ctx.stroke();
	} else if (highlight.effect === 'rounded-square') {
		const boxW = cellW * 0.86;
		const boxH = cellH * 0.86;
		ctx.strokeStyle = color;
		ctx.lineWidth = Math.max(2, size * 0.055);
		drawRoundedRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, size * 0.22);
		ctx.stroke();
	} else if (highlight.effect === 'solid-square') {
		const boxW = cellW * 0.86;
		const boxH = cellH * 0.86;
		ctx.globalAlpha = 0.34;
		ctx.fillStyle = color;
		drawRoundedRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, size * 0.22);
		ctx.fill();
	} else if (highlight.effect === 'check') {
		const s = size * 0.3;
		ctx.strokeStyle = color;
		ctx.lineWidth = Math.max(2.5, size * 0.075);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.globalAlpha = 0.82;
		ctx.beginPath();
		ctx.moveTo(cx - s * 0.9, cy + s * 0.05);
		ctx.lineTo(cx - s * 0.2, cy + s * 0.72);
		ctx.lineTo(cx + s * 0.95, cy - s * 0.65);
		ctx.stroke();
	}

	ctx.restore();
}

/**
 * Render one-row full-month horizontal calendar strip (ideal for desktop wallpapers).
 * Returns local-space day cell hitboxes.
 */
function renderHorizontalStrip(ctx, bounds, layer) {
	const { grid, x, y, width, paddingX, paddingY, headerHeight, rowHeight, showTitle } = bounds;
	const { style, showLunar, showCanChi, highlightHolidays, locale, highlights = {} } = layer.config;
	const fontScale = style.fontScale ?? 1;
	const lunarScale = style.lunarFontScale ?? 1;

	const innerX = x + paddingX;
	const innerW = width - paddingX * 2;
	const days = grid.cells.filter(Boolean);
	const colW = innerW / days.length;

	if (showTitle) {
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
	}

	// Single horizontal row of all days in the month
	const stripTop = y + paddingY + headerHeight;
	const dayNames = locale === 'en' ? SHORT_DAY_EN : SHORT_DAY_VI;
	const dowSize = Math.max(8, Math.round(colW * 0.28 * fontScale));
	const solarSize = Math.max(11, Math.round(colW * 0.44 * fontScale));
	const lunarSize = Math.max(7, Math.round(colW * 0.25 * fontScale * lunarScale));

	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	const dayCells = [];

	days.forEach((cell, idx) => {
		const colCx = innerX + colW * (idx + 0.5);
		const cellMidY = stripTop + rowHeight * 0.64;
		const highlight = highlights[String(cell.solarDay)];
		const isAccent = cell.dayOfWeek === 0 || (highlightHolidays && cell.hasHoliday);

		dayCells.push({
			day: cell.solarDay,
			cx: colCx,
			cy: stripTop + rowHeight * 0.5,
			halfW: colW * 0.5,
			halfH: rowHeight * 0.5,
		});

		if (highlight) {
			renderDateHighlight(ctx, colCx, cellMidY, colW * 0.96, rowHeight * 0.68, highlight);
		}

		// Weekday label
		ctx.fillStyle = cell.dayOfWeek === 0 ? style.accentColor : style.lunarColor;
		ctx.font = `600 ${dowSize}px ${style.fontFamily}`;
		ctx.fillText(dayNames[cell.dayOfWeek], colCx, stripTop + rowHeight * 0.2);

		// Solar day
		const textOverride = highlight?.effect === 'text-color' ? highlight.color : null;
		ctx.fillStyle = textOverride || (isAccent ? style.accentColor : style.textColor);
		ctx.font = `600 ${solarSize}px ${style.fontFamily}`;
		const solarY = showLunar ? stripTop + rowHeight * 0.54 : stripTop + rowHeight * 0.65;
		ctx.fillText(String(cell.solarDay), colCx, solarY);

		// Lunar day
		if (showLunar) {
			ctx.fillStyle = textOverride || (cell.isLunarSpecial ? style.accentColor : style.lunarColor);
			ctx.font = `${cell.isLunarSpecial ? 600 : 400} ${lunarSize}px ${style.fontFamily}`;
			ctx.fillText(cell.lunarLabel, colCx, stripTop + rowHeight * 0.84);
		}
	});

	return dayCells;
}

/**
 * Render classic 7-column month grid with variant-specific editorial / film / floating styling.
 * Returns local-space day cell hitboxes.
 */
function renderMonthGrid(ctx, bounds, layer) {
	const { grid, x, y, width, padding, headerHeight, weekdayHeight, cellHeight, showTitle } = bounds;
	const { style, showLunar, showCanChi, highlightHolidays, highlights = {} } = layer.config;
	const fontScale = style.fontScale ?? 1;
	const lunarScale = style.lunarFontScale ?? 1;
	const variant = style.variant || 'floating';

	const innerX = x + padding;
	const innerWidth = width - padding * 2;
	const colWidth = innerWidth / 7;

	if (showTitle) {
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
	const lunarFontSize = Math.max(8, Math.round(width * 0.028 * fontScale * lunarScale));

	const dayCells = [];

	grid.cells.forEach((cell, index) => {
		if (!cell) return;
		const col = index % 7;
		const row = Math.floor(index / 7);
		const cellCx = innerX + colWidth * (col + 0.5);
		const cellTop = gridStartY + row * cellHeight;
		const cellCy = cellTop + cellHeight * 0.5;
		const highlight = highlights[String(cell.solarDay)];

		dayCells.push({
			day: cell.solarDay,
			cx: cellCx,
			cy: cellCy,
			halfW: colWidth * 0.5,
			halfH: cellHeight * 0.5,
		});

		if (highlight) {
			renderDateHighlight(ctx, cellCx, cellCy, colWidth, cellHeight, highlight);
		}

		const textOverride = highlight?.effect === 'text-color' ? highlight.color : null;
		const isAccent = cell.dayOfWeek === 0 || (highlightHolidays && cell.hasHoliday);
		ctx.fillStyle = textOverride || (isAccent ? style.accentColor : style.textColor);
		ctx.font = `600 ${solarFontSize}px ${style.fontFamily}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';

		const solarY = showLunar ? cellTop + cellHeight * 0.36 : cellTop + cellHeight * 0.5;
		ctx.fillText(String(cell.solarDay), cellCx, solarY);

		if (showLunar) {
			ctx.fillStyle = textOverride || (cell.isLunarSpecial ? style.accentColor : style.lunarColor);
			ctx.font = `${cell.isLunarSpecial ? 600 : 400} ${lunarFontSize}px ${style.fontFamily}`;
			ctx.fillText(cell.lunarLabel, cellCx, cellTop + cellHeight * 0.74);
		}
	});

	return dayCells;
}

/**
 * Render a calendar overlay layer onto any Canvas 2D context.
 */
export function renderCalendarLayer(ctx, layer, canvasWidth, canvasHeight, options = {}) {
	const bounds = getCalendarBounds(layer, canvasWidth, canvasHeight);
	const { cx, cy, width, height } = bounds;
	const { style } = layer.config;

	// Always use SDF Liquid Glass whenever Background Blur (Độ mờ nền lịch) > 0 or Kính mờ preset is active
	const blurPx = style.backdropBlur ?? 0;
	const useLiquidGlass = blurPx > 0 || style.variant === 'glass';
	const effectiveRadius = computeEffectiveRadius(style.borderRadius ?? 20, width, height);
	const liquidGlassSlab = useLiquidGlass
		? renderLiquidGlassSlab(ctx.canvas, bounds, {
				canvasWidth,
				canvasHeight,
				rotation: layer.rotation || 0,
				radius: effectiveRadius,
				blurPx,
				maxEdge: options.glassMaxEdge,
			})
		: null;

	ctx.save();
	ctx.globalAlpha = layer.opacity ?? 1;
	if (layer.rotation) {
		ctx.translate(cx, cy);
		ctx.rotate((layer.rotation * Math.PI) / 180);
		ctx.translate(-cx, -cy);
	}

	renderCardBackdrop(ctx, bounds, layer, liquidGlassSlab);

	// Crisp, tight drop shadow to isolate floating calendar typography from busy photo backgrounds
	if (style.textShadow) {
		ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
		ctx.shadowBlur = Math.max(2, width * 0.006);
		ctx.shadowOffsetX = 0;
		ctx.shadowOffsetY = Math.max(1, width * 0.003);
	}

	const localDayCells = bounds.isHorizontal
		? renderHorizontalStrip(ctx, bounds, layer)
		: renderMonthGrid(ctx, bounds, layer);

	ctx.restore();

	// Transform day cell centers into canvas coordinates when rotated so pointer hit-testing works at any angle
	const rad = ((layer.rotation || 0) * Math.PI) / 180;
	const cosR = Math.cos(rad);
	const sinR = Math.sin(rad);
	const dayCells = localDayCells.map((c) => {
		if (!layer.rotation) return c;
		const dx = c.cx - cx;
		const dy = c.cy - cy;
		const cosAbs = Math.abs(cosR);
		const sinAbs = Math.abs(sinR);
		return {
			day: c.day,
			cx: cx + dx * cosR - dy * sinR,
			cy: cy + dx * sinR + dy * cosR,
			halfW: c.halfW * cosAbs + c.halfH * sinAbs,
			halfH: c.halfW * sinAbs + c.halfH * cosAbs,
		};
	});

	// Return axis-aligned bounding box in canvas coordinates for selection handles and pointer hit-testing
	if (layer.rotation) {
		const cos = Math.abs(cosR);
		const sin = Math.abs(sinR);
		const rotW = bounds.width * cos + bounds.height * sin;
		const rotH = bounds.width * sin + bounds.height * cos;
		return {
			...bounds,
			x: bounds.cx - rotW / 2,
			y: bounds.cy - rotH / 2,
			width: rotW,
			height: rotH,
			dayCells,
		};
	}

	return { ...bounds, dayCells };
}
