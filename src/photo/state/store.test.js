import { describe, expect, it, vi } from 'vitest';
import { PhotoStore } from './store.js';
import { createDefaultDoc, createTextLayer } from './schema.js';

describe('PhotoStore', () => {
	it('records undo/redo history and enforces MAX_HISTORY cap (40)', () => {
		const store = new PhotoStore(createDefaultDoc(new Date(2027, 0, 2), 'vi'));
		expect(store.canUndo).toBe(false);
		expect(store.canRedo).toBe(false);

		for (let i = 1; i <= 45; i++) {
			store.update((draft) => {
				draft.photo.transform.rotation = i;
			});
		}

		expect(store.doc.photo.transform.rotation).toBe(45);
		let undoCount = 0;
		while (store.canUndo) {
			store.undo();
			undoCount += 1;
		}
		expect(undoCount).toBe(40);
		expect(store.doc.photo.transform.rotation).toBe(5);

		store.redo();
		expect(store.doc.photo.transform.rotation).toBe(6);
	});

	it('coalesces continuous gesture edits under the same coalesceKey into one undo step', () => {
		const store = new PhotoStore(createDefaultDoc(new Date(2027, 0, 2), 'vi'));
		const initialWidth = store.doc.layers[0].width;

		store.update((d) => (d.layers[0].width = 0.45), { coalesceKey: 'cal.width' });
		store.update((d) => (d.layers[0].width = 0.55), { coalesceKey: 'cal.width' });
		store.update((d) => (d.layers[0].width = 0.65), { coalesceKey: 'cal.width' });

		expect(store.doc.layers[0].width).toBe(0.65);
		store.undo();
		expect(store.doc.layers[0].width).toBe(initialWidth);
		expect(store.canUndo).toBe(false);

		// Different coalesceKey or endCoalesce starts a separate undo snapshot
		store.update((d) => (d.layers[0].width = 0.5), { coalesceKey: 'cal.width' });
		store.endCoalesce();
		store.update((d) => (d.layers[0].width = 0.7), { coalesceKey: 'cal.width' });
		store.undo();
		expect(store.doc.layers[0].width).toBe(0.5);
		store.undo();
		expect(store.doc.layers[0].width).toBe(initialWidth);
	});

	it('recovers selectedLayerId to calendar when a newly added layer is undone', () => {
		const store = new PhotoStore(createDefaultDoc(new Date(2027, 0, 2), 'vi'));
		const calId = store.doc.layers[0].id;
		const text = createTextLayer('Xin chào');

		store.update((d) => d.layers.push(text));
		store.setSelectedLayer(text.id);
		expect(store.selectedLayerId).toBe(text.id);

		store.undo();
		expect(store.selectedLayerId).toBe(calId);
	});

	it('toggles, updates, and clears Date Highlighter entries', () => {
		const store = new PhotoStore(createDefaultDoc(new Date(2027, 0, 2), 'vi'));
		store.setHighlightBrush({ effect: 'circle', color: '#facc15' });

		// Add day 15
		store.toggleDateHighlight(15);
		expect(store.doc.layers[0].config.highlights['15']).toEqual({ effect: 'circle', color: '#facc15' });

		// Same brush toggles it off
		store.toggleDateHighlight(15);
		expect(store.doc.layers[0].config.highlights['15']).toBeUndefined();

		// Different brush updates existing entry
		store.toggleDateHighlight(10);
		store.setHighlightBrush({ effect: 'check', color: '#34d399' });
		store.toggleDateHighlight(10);
		expect(store.doc.layers[0].config.highlights['10']).toEqual({ effect: 'check', color: '#34d399' });

		store.clearDateHighlights();
		expect(store.doc.layers[0].config.highlights).toEqual({});
	});

	it('garbage-collects and closes unreferenced ImageBitmaps once dropped from undo/redo stacks', () => {
		const store = new PhotoStore(createDefaultDoc(new Date(2027, 0, 2), 'vi'));
		const bitmap1 = { width: 100, height: 100, close: vi.fn() };
		const bitmap2 = { width: 200, height: 200, close: vi.fn() };

		store.setAsset('photo-1', bitmap1);
		store.update((d) => (d.photo.assetId = 'photo-1'));
		expect(store.assetCount).toBe(1);

		// Replace photo with photo-2 — photo-1 is still referenced in undoStack, so must stay alive
		store.setAsset('photo-2', bitmap2);
		store.update((d) => (d.photo.assetId = 'photo-2'));
		expect(bitmap1.close).not.toHaveBeenCalled();
		expect(store.assetCount).toBe(2);

		// Push 40 more edits so photo-1 falls off the 40-entry undo cap
		for (let i = 0; i < 41; i++) {
			store.update((d) => (d.photo.transform.rotation = i));
		}

		expect(bitmap1.close).toHaveBeenCalledTimes(1);
		expect(store.getAsset('photo-1')).toBeNull();
		expect(store.getAsset('photo-2')).toBe(bitmap2);
		expect(store.assetCount).toBe(1);
	});
});
