import { LitElement, css, html } from 'lit';
import { renderScene } from '../engine/scene-renderer.js';

export const ELEMENT_NAME = 'editor-canvas';

/**
 * Interactive wallpaper preview canvas (desktop & mobile touch friendly).
 * - Single-pointer drag: move hit overlay layer or pan background photo.
 * - Two-finger pinch (mobile) or mouse wheel (desktop): zoom photo.
 * - Drag-and-drop image file directly onto the stage.
 */
export class EditorCanvas extends LitElement {
	static properties = {
		store: { attribute: false },
		_isDragOver: { state: true },
	};

	static styles = css`
		:host {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 100%;
			height: 100%;
			position: relative;
			overflow: hidden;
			user-select: none;
			-webkit-user-select: none;
			background: radial-gradient(circle at center, #1e293b 0%, #070b14 100%);
			padding: 1rem;
			box-sizing: border-box;
		}

		.stage {
			position: relative;
			display: flex;
			align-items: center;
			justify-content: center;
			max-width: 100%;
			max-height: 100%;
			border-radius: 12px;
			box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
			overflow: hidden;
			outline: 1px solid rgba(148, 163, 184, 0.24);
		}

		.stage.drag-over {
			outline: 2px dashed var(--sl-color-primary-400);
			outline-offset: 6px;
		}

		canvas {
			display: block;
			max-width: 100%;
			max-height: calc(100dvh - 8.5rem);
			width: auto;
			height: auto;
			cursor: grab;
			touch-action: none;
		}

		canvas:active {
			cursor: grabbing;
		}

		@media (max-width: 860px) {
			:host {
				padding: 0.65rem;
			}

			canvas {
				max-height: calc(100dvh - 9.5rem - env(safe-area-inset-bottom, 0px));
			}
		}

		.drop-hint {
			position: absolute;
			inset: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			background: rgba(15, 23, 42, 0.78);
			color: var(--sl-color-primary-200);
			font-size: 1rem;
			font-weight: 600;
			pointer-events: none;
		}
	`;

	constructor() {
		super();
		this.store = null;
		this._isDragOver = false;
		this._layerBounds = new Map();
		this._dragState = null;
		/** @type {Map<number, { clientX: number, clientY: number }>} */
		this._activePointers = new Map();
		this._pinchStart = null;
		this._onStoreChange = () => this._scheduleRender();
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

	_getPinchDistance() {
		const pts = Array.from(this._activePointers.values());
		if (pts.length < 2) return 0;
		return Math.hypot(pts[0].clientX - pts[1].clientX, pts[0].clientY - pts[1].clientY);
	}

	_onPointerDown(event) {
		if (!this.store) return;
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
					{ recordHistory: false }
				);
			}
			return;
		}

		if (!this._dragState) return;
		const pt = this._pointerToCanvasCoords(event);
		const { width, height } = this.store.doc.canvas;
		const dx = (pt.x - this._dragState.startX) / width;
		const dy = (pt.y - this._dragState.startY) / height;

		const recordHistory = !this._dragState.hasRecordedHistory;
		this._dragState.hasRecordedHistory = true;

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
		if (this._activePointers.size < 2) {
			this._pinchStart = null;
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
			{ recordHistory: false }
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
		return html`
			<div
				class="stage ${this._isDragOver ? 'drag-over' : ''}"
				@dragover=${this._onDragOver}
				@dragleave=${this._onDragLeave}
				@drop=${this._onDrop}
			>
				<canvas
					aria-label="Wallpaper preview canvas"
					@pointerdown=${this._onPointerDown}
					@pointermove=${this._onPointerMove}
					@pointerup=${this._onPointerUp}
					@pointercancel=${this._onPointerUp}
					@wheel=${this._onWheel}
				></canvas>
				${this._isDragOver ? html`<div class="drop-hint">Drop photo to load</div>` : ''}
			</div>
		`;
	}
}

customElements.define(ELEMENT_NAME, EditorCanvas);
