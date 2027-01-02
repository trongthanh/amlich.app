import { createDefaultDoc } from './schema.js';
import { saveCalendarPreferences } from './preferences.js';

const MAX_HISTORY = 40;

/**
 * Lightweight reactive store for PhotoDoc + runtime binary assets (ImageBitmap)
 * with snapshot-based Undo/Redo history, Date Highlighter edit mode, and localStorage persistence.
 */
export class PhotoStore extends EventTarget {
	constructor(initialDoc = createDefaultDoc()) {
		super();
		this._doc = structuredClone(initialDoc);
		this._undoStack = [];
		this._redoStack = [];
		this._selectedLayerId = initialDoc.layers[0]?.id ?? null;
		this._showSafeArea = false;
		this._highlightEditMode = false;
		this._highlightBrush = { effect: 'circle', color: '#facc15' };
		this._saveTimer = 0;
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

	get highlightEditMode() {
		return this._highlightEditMode;
	}

	get highlightBrush() {
		return this._highlightBrush;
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

	setHighlightEditMode(active) {
		const next = Boolean(active);
		if (this._highlightEditMode === next) return;
		this._highlightEditMode = next;
		if (next) {
			const cal = this._doc.layers.find((l) => l.type === 'calendar');
			if (cal) this._selectedLayerId = cal.id;
		}
		this._emit('change');
	}

	setHighlightBrush(partial) {
		this._highlightBrush = { ...this._highlightBrush, ...partial };
		this._emit('change');
	}

	toggleDateHighlight(day) {
		const key = String(day);
		const { effect, color } = this._highlightBrush;
		this.update((draft) => {
			const cal = draft.layers.find((l) => l.type === 'calendar');
			if (!cal) return;
			if (!cal.config.highlights) cal.config.highlights = {};
			const existing = cal.config.highlights[key];
			if (existing && existing.effect === effect && existing.color === color) {
				delete cal.config.highlights[key];
			} else {
				cal.config.highlights[key] = { effect, color };
			}
		});
	}

	clearDateHighlights() {
		this.update((draft) => {
			const cal = draft.layers.find((l) => l.type === 'calendar');
			if (cal) cal.config.highlights = {};
		});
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
		this._scheduleSavePreferences();
		this._emit('change');
	}

	undo() {
		if (!this.canUndo) return;
		this._redoStack.push(structuredClone(this._doc));
		this._doc = this._undoStack.pop();
		this._ensureValidSelection();
		this._scheduleSavePreferences();
		this._emit('change');
	}

	redo() {
		if (!this.canRedo) return;
		this._undoStack.push(structuredClone(this._doc));
		this._doc = this._redoStack.pop();
		this._ensureValidSelection();
		this._scheduleSavePreferences();
		this._emit('change');
	}

	_scheduleSavePreferences() {
		clearTimeout(this._saveTimer);
		this._saveTimer = setTimeout(() => {
			saveCalendarPreferences(this._doc);
		}, 250);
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
