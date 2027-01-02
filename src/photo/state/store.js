import { createDefaultDoc } from './schema.js';

const MAX_HISTORY = 40;

/**
 * Lightweight reactive store for PhotoDoc + runtime binary assets (ImageBitmap)
 * with snapshot-based Undo/Redo history.
 */
export class PhotoStore extends EventTarget {
	constructor(initialDoc = createDefaultDoc()) {
		super();
		this._doc = structuredClone(initialDoc);
		this._undoStack = [];
		this._redoStack = [];
		this._selectedLayerId = initialDoc.layers[0]?.id ?? null;
		this._showSafeArea = false;
		/** @type {Map<string, ImageBitmap | HTMLImageElement>} */
		this._assets = new Map();
	}

	get doc() {
		return this._doc;
	}

	get selectedLayerId() {
		return this._selectedLayerId;
	}

	get showSafeArea() {
		return this._showSafeArea;
	}

	get canUndo() {
		return this._undoStack.length > 0;
	}

	get canRedo() {
		return this._redoStack.length > 0;
	}

	getAsset(assetId) {
		return assetId ? (this._assets.get(assetId) ?? null) : null;
	}

	setAsset(assetId, image) {
		this._assets.set(assetId, image);
		this._emit('change');
	}

	setSelectedLayer(layerId) {
		if (this._selectedLayerId === layerId) return;
		this._selectedLayerId = layerId;
		this._emit('change');
	}

	setShowSafeArea(visible) {
		this._showSafeArea = Boolean(visible);
		this._emit('change');
	}

	/**
	 * Mutate a cloned copy of PhotoDoc and optionally push to undo history.
	 * @param {(draft: ReturnType<typeof createDefaultDoc>) => void} mutator
	 * @param {{ recordHistory?: boolean }} [options]
	 */
	update(mutator, { recordHistory = true } = {}) {
		if (recordHistory) {
			this._undoStack.push(structuredClone(this._doc));
			if (this._undoStack.length > MAX_HISTORY) {
				this._undoStack.shift();
			}
			this._redoStack = [];
		}
		const next = structuredClone(this._doc);
		mutator(next);
		this._doc = next;
		this._emit('change');
	}

	undo() {
		if (!this.canUndo) return;
		this._redoStack.push(structuredClone(this._doc));
		this._doc = this._undoStack.pop();
		this._ensureValidSelection();
		this._emit('change');
	}

	redo() {
		if (!this.canRedo) return;
		this._undoStack.push(structuredClone(this._doc));
		this._doc = this._redoStack.pop();
		this._ensureValidSelection();
		this._emit('change');
	}

	_ensureValidSelection() {
		if (!this._doc.layers.some((layer) => layer.id === this._selectedLayerId)) {
			this._selectedLayerId = this._doc.layers[0]?.id ?? null;
		}
	}

	_emit(type) {
		this.dispatchEvent(new CustomEvent(type, { detail: { doc: this._doc } }));
	}
}
