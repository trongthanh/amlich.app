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
	}
});

// Allow pasting an image from the clipboard directly into the editor
window.addEventListener('paste', (event) => {
	const item = Array.from(event.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
	const file = item?.getAsFile();
	if (file && app) {
		app._loadPhotoFile(file);
	}
});
