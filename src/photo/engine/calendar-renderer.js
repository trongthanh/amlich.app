import { buildMonthGrid } from './calendar-data.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
	const radius = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, radius);
}

/**
 * Compute pixel metrics and bounding box for a calendar layer.
 */
export function getCalendarBounds(layer, canvasWidth, canvasHeight) {
	const grid = buildMonthGrid(layer.config.year, layer.config.month, {
		weekStart: layer.config.weekStart,
		locale: layer.config.locale,
	});
	const width = Math.max(240, layer.width * canvasWidth);
	const cellHeight = layer.config.showLunar ? width * 0.135 : width * 0.105;
	const headerHeight = layer.config.showCanChi && layer.config.showLunar ? width * 0.2 : width * 0.14;
	const weekdayHeight = width * 0.075;
	const padding = width * 0.065;
	const height = padding * 2 + headerHeight + weekdayHeight + grid.rows * cellHeight;
	const cx = layer.x * canvasWidth;
	const cy = layer.y * canvasHeight;

	return {
		grid,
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

/**
 * Render a calendar overlay layer onto any Canvas 2D context.
 */
export function renderCalendarLayer(ctx, layer, canvasWidth, canvasHeight) {
	const bounds = getCalendarBounds(layer, canvasWidth, canvasHeight);
	const { grid, x, y, cx, cy, width, height, padding, headerHeight, weekdayHeight, cellHeight } = bounds;
	const { style, showLunar, showCanChi, highlightHolidays } = layer.config;
	const fontScale = style.fontScale ?? 1;

	ctx.save();
	ctx.globalAlpha = layer.opacity ?? 1;
	if (layer.rotation) {
		ctx.translate(cx, cy);
		ctx.rotate((layer.rotation * Math.PI) / 180);
		ctx.translate(-cx, -cy);
	}

	// Card surface
	if ((style.surfaceOpacity ?? 0) > 0) {
		ctx.save();
		ctx.globalAlpha = (layer.opacity ?? 1) * style.surfaceOpacity;
		ctx.fillStyle = style.surfaceColor || '#0f172a';
		drawRoundedRect(ctx, x, y, width, height, style.borderRadius ?? 20);
		ctx.fill();
		ctx.restore();

		if (style.borderColor && style.borderColor !== 'transparent') {
			ctx.save();
			ctx.strokeStyle = style.borderColor;
			ctx.lineWidth = Math.max(1, width * 0.003);
			drawRoundedRect(ctx, x, y, width, height, style.borderRadius ?? 20);
			ctx.stroke();
			ctx.restore();
		}
	}

	if (style.textShadow) {
		ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
		ctx.shadowBlur = width * 0.025;
		ctx.shadowOffsetY = width * 0.006;
	}

	const innerX = x + padding;
	const innerWidth = width - padding * 2;
	const colWidth = innerWidth / 7;

	// Month title
	const titleSize = Math.round(width * 0.072 * fontScale);
	ctx.fillStyle = style.textColor || '#ffffff';
	ctx.font = `700 ${titleSize}px ${style.fontFamily}`;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'top';
	ctx.fillText(grid.title, innerX, y + padding);

	// Lunar Can Chi subtitle
	if (showLunar && showCanChi) {
		const subSize = Math.round(width * 0.036 * fontScale);
		ctx.fillStyle = style.lunarColor || 'rgba(255,255,255,0.72)';
		ctx.font = `500 ${subSize}px ${style.fontFamily}`;
		ctx.fillText(grid.lunarSubtitle, innerX, y + padding + titleSize * 1.25);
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
		ctx.fillText(label, innerX + colWidth * (idx + 0.5), weekdayY + weekdayHeight * 0.45);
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

	ctx.restore();
	return bounds;
}
