import './ui/shoelace.js';
import './ui/photo-editor-app.js';

const app = document.querySelector('photo-editor-app');

// Global keyboard shortcuts (Undo / Redo / Delete selected overlay)
window.addEventListener('keydown', (event) => {
	if (!app?.store) return;

	// Use composedPath() so inputs/textareas inside nested Shadow DOMs (e.g. <sl-textarea>) are detected accurately
	const isTyping = event
		.composedPath()
		.some(
			(node) =>
				node instanceof HTMLInputElement ||
				node instanceof HTMLTextAreaElement ||
				node instanceof HTMLSelectElement ||
				node?.tagName?.startsWith('SL-') ||
				node?.isContentEditable
		);
	if (isTyping) return;

	const mod = event.metaKey || event.ctrlKey;
	if (mod && event.key.toLowerCase() === 'z') {
		event.preventDefault();
		if (event.shiftKey) {
			app.store.redo();
		} else {
			app.store.undo();
		}
		return;
	}

	if ((event.key === 'Delete' || event.key === 'Backspace') && app.store.selectedLayerId) {
		const selected = app.store.doc.layers.find((l) => l.id === app.store.selectedLayerId);
		if (selected && selected.type !== 'calendar') {
			event.preventDefault();
			app.store.update((draft) => {
				draft.layers = draft.layers.filter((l) => l.id !== selected.id);
			});
			app.store.setSelectedLayer(null);
		}
		return;
	}

	// Arrow-key nudging for the selected layer (Shift for larger step)
	if (
		!app.store.highlightEditMode &&
		app.store.selectedLayerId &&
		(event.key === 'ArrowUp' ||
			event.key === 'ArrowDown' ||
			event.key === 'ArrowLeft' ||
			event.key === 'ArrowRight')
	) {
		const selected = app.store.doc.layers.find((l) => l.id === app.store.selectedLayerId);
		if (selected && !selected.locked) {
			event.preventDefault();
			const step = event.shiftKey ? 0.02 : 0.004;
			const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
			const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
			app.store.update(
				(draft) => {
					const target = draft.layers.find((l) => l.id === selected.id);
					if (target) {
						target.x = Math.min(0.98, Math.max(0.02, target.x + dx));
						target.y = Math.min(0.98, Math.max(0.02, target.y + dy));
					}
				},
				{ coalesceKey: `layer.${selected.id}.nudge` }
			);
		}
	}
});

// Allow pasting an image from the clipboard directly into the editor
window.addEventListener('paste', (event) => {
	const item = Array.from(event.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
	const file = item?.getAsFile();
	if (file && app) {
		app.loadPhotoFile(file);
	}
});
