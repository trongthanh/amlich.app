import { LitElement, css, html } from 'lit';
import { getResizeHandles, renderScene } from '../engine/scene-renderer.js';
import { t } from '../i18n.js';

export const ELEMENT_NAME = 'editor-canvas';

/**
 * Interactive wallpaper preview canvas (desktop & mobile touch friendly).
 * - Drag corner anchors of the selected layer to resize it smoothly.
 * - Single-pointer drag on a layer to reposition it, or on background to pan photo.
 * - Two-finger pinch (mobile) or mouse wheel (desktop) to zoom photo.
 * - Drag-and-drop image file directly onto the stage.
 */
/**
 * Compute vertical CSS shift (<= 0) needed to reveal an occluded overlay above a bottom drawer.
 */
export function computeViewportShiftY({ layerTopScreen, layerBottomScreen, visibleTop, visibleBottom }) {
	if (layerBottomScreen <= visibleBottom) return 0;
	const neededShift = visibleBottom - layerBottomScreen; // negative (shift up)
	const maxUpwardShift = visibleTop - layerTopScreen; // keep layer top visible if taller than viewport gap
	return Math.min(0, Math.max(neededShift, maxUpwardShift));
}

export class EditorCanvas extends LitElement {
	static properties = {
		store: { attribute: false },
		lang: { type: String },
		drawerOpen: { type: Boolean },
		drawerHeight: { type: Number },
		focusLayerId: { type: String },
		showCanvasHint: { type: Boolean },
		_isDragOver: { state: true },
		_cursor: { state: true },
		_viewportShiftY: { state: true },
	};

	static styles = css`
		:host {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 100%;
			height: 100%;
			min-height: 0;
			position: relative;
			overflow: hidden;
			user-select: none;
			-webkit-user-select: none;
			background: var(--app-canvas-bg, #09090b);
			padding: 0.75rem;
			box-sizing: border-box;
		}

		.stage {
			position: relative;
			display: flex;
			align-items: center;
			justify-content: center;
			max-width: 100%;
			max-height: 100%;
			height: 100%;
			width: 100%;
			overflow: hidden;
		}

		.stage-frame {
			position: relative;
			display: flex;
			align-items: center;
			justify-content: center;
			max-width: 100%;
			max-height: 100%;
			border-radius: 10px;
			box-shadow: var(--app-canvas-shadow, 0 18px 44px rgba(0, 0, 0, 0.45));
			overflow: hidden;
			outline: 1px solid var(--app-border);
			transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
			will-change: transform;
		}

		.stage.drag-over .stage-frame {
			outline: 2px dashed var(--sl-color-neutral-900);
			outline-offset: 4px;
		}

		canvas {
			display: block;
			max-width: 100%;
			max-height: calc(100dvh - 5rem);
			width: auto;
			height: auto;
			touch-action: none;
		}

		@media (max-width: 860px) {
			:host {
				padding: 4px;
			}

			.stage-frame {
				border-radius: 8px;
			}

			canvas {
				max-height: calc(100dvh - 6.75rem - env(safe-area-inset-bottom, 0px));
			}
		}

		.drop-hint {
			position: absolute;
			inset: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			background: rgba(9, 9, 11, 0.74);
			color: #fafafa;
			font-size: 0.95rem;
			font-weight: 600;
			pointer-events: none;
		}

		.floating-pill {
			position: absolute;
			left: 50%;
			transform: translateX(-50%);
			display: inline-flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.38rem 0.75rem;
			border-radius: 999px;
			background: rgba(9, 9, 11, 0.84);
			color: #fafafa;
			border: 1px solid rgba(255, 255, 255, 0.16);
			font-size: 0.76rem;
			font-weight: 500;
			white-space: nowrap;
			max-width: calc(100% - 1.5rem);
			overflow: hidden;
			text-overflow: ellipsis;
			backdrop-filter: blur(8px);
			z-index: 4;
		}

		.floating-pill.top {
			top: 0.65rem;
		}

		.floating-pill.bottom {
			bottom: 0.65rem;
			cursor: pointer;
		}

		.pill-btn {
			background: #fafafa;
			color: #09090b;
			border: none;
			border-radius: 999px;
			padding: 0.18rem 0.55rem;
			font: inherit;
			font-size: 0.72rem;
			font-weight: 600;
			cursor: pointer;
		}
	`;

	constructor() {
		super();
		this.store = null;
		this.lang = 'vi';
		this.drawerOpen = false;
		this.drawerHeight = 0;
		this.focusLayerId = null;
		this.showCanvasHint = false;
		this._isDragOver = false;
		this._cursor = 'grab';
		this._viewportShiftY = 0;
		this._layerBounds = new Map();
		this._dragState = null;
		/** @type {Map<number, { clientX: number, clientY: number }>} */
		this._activePointers = new Map();
		this._pinchStart = null;
		this._onStoreChange = () => {
			this.requestUpdate();
			this._scheduleRender();
		};
		this._rafId = 0;
	}

	updated(changed) {
		if (changed.has('store')) {
			const prev = changed.get('store');
			if (prev) prev.removeEventListener('change', this._onStoreChange);
			if (this.store) {
				this.store.addEventListener('change', this._onStoreChange);
				this._scheduleRender();
			}
		}
		if (changed.has('drawerOpen') || changed.has('drawerHeight') || changed.has('focusLayerId')) {
			this._updateViewportShift();
		}
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		if (this.store) this.store.removeEventListener('change', this._onStoreChange);
		if (this._rafId) cancelAnimationFrame(this._rafId);
	}

	requestRedraw() {
		this._scheduleRender();
	}

	_scheduleRender() {
		if (this._rafId) return;
		this._rafId = requestAnimationFrame(() => {
			this._rafId = 0;
			this._draw();
		});
	}

	_draw() {
		const canvas = this.renderRoot.querySelector('canvas');
		if (!canvas || !this.store) return;

		const { doc } = this.store;
		const maxPreviewEdge = 1440;
		const scale = Math.min(1, maxPreviewEdge / Math.max(doc.canvas.width, doc.canvas.height));
		const previewW = Math.round(doc.canvas.width * scale);
		const previewH = Math.round(doc.canvas.height * scale);

		if (canvas.width !== previewW || canvas.height !== previewH) {
			canvas.width = previewW;
			canvas.height = previewH;
		}

		const ctx = canvas.getContext('2d');
		ctx.save();
		ctx.scale(scale, scale);
		this._layerBounds = renderScene(ctx, doc, (id) => this.store.getAsset(id), {
			showSafeArea: this.store.showSafeArea,
			selectedLayerId: this.store.selectedLayerId,
		});
		ctx.restore();

		this._updateViewportShift();
	}

	_updateViewportShift() {
		if (!this.drawerOpen || !this.drawerHeight || !this.focusLayerId || !this.store) {
			if (this._viewportShiftY !== 0) this._viewportShiftY = 0;
			return;
		}

		const bounds = this._layerBounds.get(this.focusLayerId);
		const stage = this.renderRoot.querySelector('.stage');
		const canvas = this.renderRoot.querySelector('canvas');
		if (!bounds || !stage || !canvas) {
			if (this._viewportShiftY !== 0) this._viewportShiftY = 0;
			return;
		}

		const stageRect = stage.getBoundingClientRect();
		const canvasHeight = canvas.offsetHeight;
		if (!canvasHeight) return;

		// .stage never transforms and canvas.offsetHeight is layout height (immune to CSS translateY transitions)
		const unshiftedCanvasTop = stageRect.top + (stageRect.height - canvasHeight) / 2;
		const scaleY = canvasHeight / this.store.doc.canvas.height;
		const layerTopScreen = unshiftedCanvasTop + bounds.y * scaleY;
		const layerBottomScreen = unshiftedCanvasTop + (bounds.y + bounds.height) * scaleY;

		const visibleTop = stageRect.top + 8;
		const visibleBottom = window.innerHeight - this.drawerHeight - 12;

		const nextShift = Math.round(
			computeViewportShiftY({
				layerTopScreen,
				layerBottomScreen,
				visibleTop,
				visibleBottom,
			})
		);

		if (nextShift !== this._viewportShiftY) {
			this._viewportShiftY = nextShift;
		}
	}

	_pointerToCanvasCoords(event) {
		const canvas = this.renderRoot.querySelector('canvas');
		const rect = canvas.getBoundingClientRect();
		const { width, height } = this.store.doc.canvas;
		return {
			x: ((event.clientX - rect.left) / rect.width) * width,
			y: ((event.clientY - rect.top) / rect.height) * height,
		};
	}

	_hitTestResizeHandle(x, y) {
		const selectedId = this.store?.selectedLayerId;
		if (!selectedId) return null;
		const layer = this.store.doc.layers.find((l) => l.id === selectedId);
		if (!layer || !layer.visible || layer.locked) return null;

		const bounds = this._layerBounds.get(selectedId);
		if (!bounds) return null;

		const { width, height } = this.store.doc.canvas;
		const hitRadius = Math.max(30, Math.min(width, height) * 0.038);

		for (const handle of getResizeHandles(bounds)) {
			if (Math.hypot(x - handle.x, y - handle.y) <= hitRadius) {
				return { layer, bounds, handle };
			}
		}
		return null;
	}

	_hitTestLayer(x, y) {
		const layers = this.store.doc.layers;
		for (let i = layers.length - 1; i >= 0; i--) {
			const layer = layers[i];
			if (!layer.visible) continue;
			const b = this._layerBounds.get(layer.id);
			if (b && x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) {
				return layer;
			}
		}
		return null;
	}

	_hitTestCalendarDay(x, y) {
		const cal = this.store?.doc.layers.find((l) => l.type === 'calendar' && l.visible);
		if (!cal) return null;
		const bounds = this._layerBounds.get(cal.id);
		if (!bounds?.dayCells?.length) return null;
		for (const cell of bounds.dayCells) {
			if (Math.abs(x - cell.cx) <= cell.halfW && Math.abs(y - cell.cy) <= cell.halfH) {
				return cell.day;
			}
		}
		return null;
	}

	_dismissCanvasHint() {
		if (!this.showCanvasHint) return;
		this.dispatchEvent(new CustomEvent('dismiss-canvas-hint', { bubbles: true, composed: true }));
	}

	_getPinchDistance() {
		const pts = Array.from(this._activePointers.values());
		if (pts.length < 2) return 0;
		return Math.hypot(pts[0].clientX - pts[1].clientX, pts[0].clientY - pts[1].clientY);
	}

	_onPointerDown(event) {
		if (!this.store) return;
		this._dismissCanvasHint();
		event.currentTarget.setPointerCapture(event.pointerId);
		this._activePointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });

		// Two-finger pinch-to-zoom on touch screens
		if (this._activePointers.size === 2 && this.store.doc.photo.assetId) {
			this._dragState = null;
			this._pinchStart = {
				distance: this._getPinchDistance(),
				scale: this.store.doc.photo.transform.scale,
			};
			return;
		}

		const pt = this._pointerToCanvasCoords(event);

		// In Date Highlighter edit mode, clicking/tapping a day cell toggles its highlight
		if (this.store.highlightEditMode) {
			const day = this._hitTestCalendarDay(pt.x, pt.y);
			if (day != null) {
				this.store.toggleDateHighlight(day);
			}
			return;
		}

		// 1. Check corner resize handles of selected layer first
		const handleHit = this._hitTestResizeHandle(pt.x, pt.y);
		if (handleHit) {
			const { layer, bounds } = handleHit;
			const startDist = Math.max(12, Math.hypot(pt.x - bounds.cx, pt.y - bounds.cy));
			this._dragState = {
				mode: 'resize',
				layerId: layer.id,
				layerType: layer.type,
				cx: bounds.cx,
				cy: bounds.cy,
				startDist,
				initialWidth: layer.width ?? 0.36,
				initialFontSize: layer.fontSize ?? 64,
				initialSize: layer.size ?? 96,
				hasRecordedHistory: false,
			};
			return;
		}

		// 2. Check layer body hit for dragging
		const hit = this._hitTestLayer(pt.x, pt.y);
		if (hit && !hit.locked) {
			this.store.setSelectedLayer(hit.id);
			this._dragState = {
				mode: 'layer',
				layerId: hit.id,
				startX: pt.x,
				startY: pt.y,
				originX: hit.x,
				originY: hit.y,
				hasRecordedHistory: false,
			};
		} else {
			this.store.setSelectedLayer(null);
			if (this.store.doc.photo.assetId) {
				this._dragState = {
					mode: 'photo',
					startX: pt.x,
					startY: pt.y,
					originX: this.store.doc.photo.transform.offsetX,
					originY: this.store.doc.photo.transform.offsetY,
					hasRecordedHistory: false,
				};
			}
		}
	}

	_onPointerMove(event) {
		if (!this.store) return;
		if (this._activePointers.has(event.pointerId)) {
			this._activePointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });
		}

		if (this._pinchStart && this._activePointers.size >= 2) {
			const dist = this._getPinchDistance();
			if (this._pinchStart.distance > 0) {
				const ratio = dist / this._pinchStart.distance;
				const nextScale = Math.min(3, Math.max(0.4, this._pinchStart.scale * ratio));
				this.store.update(
					(draft) => {
						draft.photo.transform.scale = nextScale;
					},
					{ coalesceKey: 'photo.pinch-zoom' }
				);
			}
			return;
		}

		const pt = this._pointerToCanvasCoords(event);

		// Hover cursor feedback when not dragging
		if (!this._dragState) {
			if (this.store.highlightEditMode) {
				this._cursor = this._hitTestCalendarDay(pt.x, pt.y) != null ? 'pointer' : 'default';
				return;
			}
			const handleHit = this._hitTestResizeHandle(pt.x, pt.y);
			if (handleHit) {
				this._cursor =
					handleHit.handle.id === 'nw' || handleHit.handle.id === 'se' ? 'nwse-resize' : 'nesw-resize';
			} else if (this._hitTestLayer(pt.x, pt.y)) {
				this._cursor = 'move';
			} else {
				this._cursor = this.store.doc.photo.assetId ? 'grab' : 'default';
			}
			return;
		}

		const recordHistory = !this._dragState.hasRecordedHistory;
		this._dragState.hasRecordedHistory = true;

		if (this._dragState.mode === 'resize') {
			const dist = Math.max(8, Math.hypot(pt.x - this._dragState.cx, pt.y - this._dragState.cy));
			const ratio = dist / this._dragState.startDist;
			const layerId = this._dragState.layerId;

			this.store.update(
				(draft) => {
					const target = draft.layers.find((l) => l.id === layerId);
					if (!target) return;
					if (target.type === 'calendar') {
						target.width = Math.min(
							0.96,
							Math.max(0.2, Number((this._dragState.initialWidth * ratio).toFixed(3)))
						);
					} else if (target.type === 'image') {
						target.width = Math.min(
							0.95,
							Math.max(0.06, Number((this._dragState.initialWidth * ratio).toFixed(3)))
						);
					} else if (target.type === 'text') {
						target.fontSize = Math.min(
							240,
							Math.max(16, Math.round(this._dragState.initialFontSize * ratio))
						);
					} else if (target.type === 'emoji') {
						target.size = Math.min(320, Math.max(24, Math.round(this._dragState.initialSize * ratio)));
					}
				},
				{ recordHistory }
			);
			return;
		}

		const { width, height } = this.store.doc.canvas;
		const dx = (pt.x - this._dragState.startX) / width;
		const dy = (pt.y - this._dragState.startY) / height;

		if (this._dragState.mode === 'layer') {
			const layerId = this._dragState.layerId;
			this.store.update(
				(draft) => {
					const target = draft.layers.find((l) => l.id === layerId);
					if (target) {
						target.x = Math.min(0.98, Math.max(0.02, this._dragState.originX + dx));
						target.y = Math.min(0.98, Math.max(0.02, this._dragState.originY + dy));
					}
				},
				{ recordHistory }
			);
		} else if (this._dragState.mode === 'photo') {
			this.store.update(
				(draft) => {
					draft.photo.transform.offsetX = this._dragState.originX + dx;
					draft.photo.transform.offsetY = this._dragState.originY + dy;
				},
				{ recordHistory }
			);
		}
	}

	_onPointerUp(event) {
		this._activePointers.delete(event.pointerId);
		if (this._activePointers.size < 2 && this._pinchStart) {
			this._pinchStart = null;
			this.store?.endCoalesce();
		}
		if (this._activePointers.size === 0) {
			this._dragState = null;
		}
	}

	_onWheel(event) {
		if (!this.store?.doc.photo.assetId) return;
		event.preventDefault();
		const delta = event.deltaY < 0 ? 0.06 : -0.06;
		this.store.update(
			(draft) => {
				draft.photo.transform.scale = Math.min(3, Math.max(0.4, draft.photo.transform.scale + delta));
			},
			{ coalesceKey: 'photo.wheel-zoom' }
		);
	}

	_onDragOver(event) {
		event.preventDefault();
		this._isDragOver = true;
	}

	_onDragLeave() {
		this._isDragOver = false;
	}

	_onDrop(event) {
		event.preventDefault();
		this._isDragOver = false;
		const file = event.dataTransfer?.files?.[0];
		if (file && file.type.startsWith('image/')) {
			this.dispatchEvent(
				new CustomEvent('photo-file-selected', { detail: { file }, bubbles: true, composed: true })
			);
		}
	}

	render() {
		const isHighlightMode = Boolean(this.store?.highlightEditMode);
		return html`
			<div
				class="stage ${this._isDragOver ? 'drag-over' : ''}"
				@dragover=${this._onDragOver}
				@dragleave=${this._onDragLeave}
				@drop=${this._onDrop}
			>
				${
					isHighlightMode
						? html`
								<div class="floating-pill top" role="status">
									<span>${t(this.lang, 'highlightBanner')}</span>
									<button class="pill-btn" @click=${() => this.store.setHighlightEditMode(false)}>
										${t(this.lang, 'highlightSave')}
									</button>
								</div>
							`
						: ''
				}
				<div class="stage-frame" style="transform: translateY(${this._viewportShiftY}px)">
					<canvas
						aria-label="Wallpaper preview canvas"
						style="cursor: ${this._cursor}"
						@pointerdown=${this._onPointerDown}
						@pointermove=${this._onPointerMove}
						@pointerup=${this._onPointerUp}
						@pointercancel=${this._onPointerUp}
						@wheel=${this._onWheel}
					></canvas>
					${this._isDragOver ? html`<div class="drop-hint">${t(this.lang, 'dropHint')}</div>` : ''}
				</div>
				${
					!isHighlightMode && this.showCanvasHint
						? html`
								<div
									class="floating-pill bottom"
									role="status"
									style="cursor: pointer"
									@click=${this._dismissCanvasHint}
								>
									<span>${t(this.lang, 'canvasHint')}</span>
								</div>
							`
						: ''
				}
			</div>
		`;
	}
}

customElements.define(ELEMENT_NAME, EditorCanvas);
