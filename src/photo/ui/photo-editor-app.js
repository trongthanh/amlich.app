import { LitElement, css, html } from 'lit';
import { PhotoStore } from '../state/store.js';
import { CANVAS_PRESETS, createDefaultDoc, createLayerId, getPresetById } from '../state/schema.js';
import { downloadWallpaper } from '../engine/exporter.js';
import './editor-canvas.js';
import './inspector-panel.js';

export const ELEMENT_NAME = 'photo-editor-app';

const MOBILE_TABS = [
	{ id: 'photo', label: 'Photo', icon: 'image' },
	{ id: 'calendar', label: 'Calendar', icon: 'calendar3' },
	{ id: 'overlays', label: 'Overlays', icon: 'stars' },
	{ id: 'export', label: 'Export', icon: 'download' },
];

/**
 * Top-level responsive application shell for photo.amlich.app.
 * - Desktop (> 860px): Canvas stage + persistent right inspector sidebar.
 * - Mobile (<= 860px): Full-screen canvas + sticky bottom bar opening a Shoelace bottom drawer.
 */
export class PhotoEditorApp extends LitElement {
	static properties = {
		_statusMessage: { state: true },
		_mobileTab: { state: true },
	};

	static styles = css`
		:host {
			display: grid;
			grid-template-rows: 3.25rem 1fr;
			height: 100dvh;
			width: 100%;
			background: var(--app-bg, #070b14);
			color: var(--sl-color-neutral-900);
			font-family: var(--sl-font-sans);
		}

		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 0 0.85rem;
			background: #0b1120;
			border-bottom: 1px solid var(--app-border);
			gap: 0.5rem;
		}

		.brand {
			display: flex;
			align-items: center;
			gap: 0.55rem;
			text-decoration: none;
			color: var(--sl-color-neutral-950);
			font-weight: 700;
			font-size: 0.92rem;
			min-width: 0;
		}

		.brand img {
			width: 1.5rem;
			height: 1.5rem;
			flex-shrink: 0;
		}

		.brand-name {
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.toolbar {
			display: flex;
			align-items: center;
			gap: 0.35rem;
			flex-shrink: 0;
		}

		.status {
			font-size: 0.78rem;
			color: var(--sl-color-primary-300);
			margin-right: 0.35rem;
		}

		.workspace {
			display: grid;
			grid-template-columns: 1fr 350px;
			min-height: 0;
			position: relative;
		}

		.desktop-inspector {
			border-left: 1px solid var(--app-border);
			min-height: 0;
		}

		.mobile-bar {
			display: none;
		}

		sl-drawer.mobile-sheet::part(panel) {
			background: var(--app-surface, #0f172a);
			border-top: 1px solid var(--app-border);
			border-top-left-radius: 16px;
			border-top-right-radius: 16px;
			max-height: 72dvh;
		}

		sl-drawer.mobile-sheet::part(header) {
			padding: 0.75rem 1rem 0.25rem;
		}

		sl-drawer.mobile-sheet::part(title) {
			font-size: 0.95rem;
			text-transform: capitalize;
		}

		sl-drawer.mobile-sheet::part(body) {
			padding: 0.25rem 1rem calc(1rem + env(safe-area-inset-bottom, 0px));
		}

		@media (max-width: 860px) {
			:host {
				grid-template-rows: 3rem 1fr auto;
			}

			.status {
				display: none;
			}

			.workspace {
				grid-template-columns: 1fr;
			}

			.desktop-inspector {
				display: none;
			}

			.mobile-bar {
				display: grid;
				grid-template-columns: repeat(4, 1fr);
				background: #0b1120;
				border-top: 1px solid var(--app-border);
				padding: 0.35rem 0.25rem calc(0.35rem + env(safe-area-inset-bottom, 0px));
			}

			.mobile-tab-btn {
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 0.2rem;
				background: transparent;
				border: none;
				color: var(--sl-color-neutral-600);
				font: inherit;
				font-size: 0.72rem;
				font-weight: 600;
				padding: 0.35rem 0.25rem;
				cursor: pointer;
				border-radius: 8px;
			}

			.mobile-tab-btn sl-icon {
				font-size: 1.15rem;
			}

			.mobile-tab-btn:active {
				background: rgba(56, 189, 248, 0.14);
				color: var(--sl-color-primary-400);
			}
		}
	`;

	constructor() {
		super();
		const initialDoc = createDefaultDoc();
		// Default to mobile wallpaper aspect ratio when opened on a phone viewport
		if (typeof window !== 'undefined' && window.innerWidth <= 860) {
			const mobilePreset = getPresetById(CANVAS_PRESETS, 'mobile-iphone');
			initialDoc.canvas.presetId = mobilePreset.id;
			initialDoc.canvas.width = mobilePreset.width;
			initialDoc.canvas.height = mobilePreset.height;
			// Center calendar below mobile lock-screen clock zone
			const cal = initialDoc.layers.find((l) => l.type === 'calendar');
			if (cal) {
				cal.x = 0.5;
				cal.y = 0.62;
				cal.width = 0.84;
			}
		}

		this.store = new PhotoStore(initialDoc);
		this._statusMessage = '';
		this._mobileTab = 'photo';
		this._onStoreChange = () => this.requestUpdate();
		this.store.addEventListener('change', this._onStoreChange);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.store.removeEventListener('change', this._onStoreChange);
	}

	async _loadPhotoFile(file) {
		try {
			const bitmap = await createImageBitmap(file);
			const assetId = createLayerId('photo');
			this.store.setAsset(assetId, bitmap);
			this.store.update((draft) => {
				draft.photo.assetId = assetId;
				draft.photo.fileName = file.name;
				draft.photo.naturalWidth = bitmap.width;
				draft.photo.naturalHeight = bitmap.height;
				draft.photo.transform.scale = 1;
				draft.photo.transform.offsetX = 0;
				draft.photo.transform.offsetY = 0;
				draft.photo.transform.rotation = 0;
			});
			this._flashStatus(`Loaded ${file.name}`);
		} catch (err) {
			console.error('Failed to load image:', err);
			this._flashStatus('Could not decode image file.');
		}
	}

	async _handleExport({ format = 'image/png', quality = 0.92, share = false } = {}) {
		this._flashStatus('Rendering full-resolution wallpaper...');
		try {
			const result = await downloadWallpaper(this.store.doc, (id) => this.store.getAsset(id), {
				format,
				quality,
				share,
			});
			this._flashStatus(result.shared ? 'Shared wallpaper' : `Saved ${result.filename}`);
		} catch (err) {
			console.error('Export failed:', err);
			this._flashStatus('Export failed.');
		}
	}

	_openMobileSheet(tabId) {
		this._mobileTab = tabId;
		this.renderRoot.querySelector('#mobile-drawer')?.show();
	}

	_handleFontLoaded() {
		this.renderRoot.querySelector('editor-canvas')?.requestRedraw();
	}

	_flashStatus(message) {
		this._statusMessage = message;
		clearTimeout(this._statusTimer);
		this._statusTimer = setTimeout(() => {
			this._statusMessage = '';
		}, 3500);
	}

	render() {
		return html`
			<header>
				<a class="brand" href="https://amlich.app">
					<img src="/app-icon.svg" alt="Âm Lịch" />
					<span class="brand-name">photo.amlich.app</span>
				</a>

				<div class="toolbar">
					${this._statusMessage ? html`<span class="status">${this._statusMessage}</span>` : ''}
					<sl-tooltip content="Undo">
						<sl-icon-button
							name="arrow-counterclockwise"
							label="Undo"
							?disabled=${!this.store.canUndo}
							@click=${() => this.store.undo()}
						></sl-icon-button>
					</sl-tooltip>
					<sl-tooltip content="Redo">
						<sl-icon-button
							name="arrow-clockwise"
							label="Redo"
							?disabled=${!this.store.canRedo}
							@click=${() => this.store.redo()}
						></sl-icon-button>
					</sl-tooltip>
					<sl-button variant="primary" size="small" @click=${() => this._handleExport()}>
						<sl-icon slot="prefix" name="download"></sl-icon>
						Export
					</sl-button>
				</div>
			</header>

			<div
				class="workspace"
				@photo-file-selected=${(e) => this._loadPhotoFile(e.detail.file)}
				@export-requested=${(e) => this._handleExport(e.detail)}
				@font-loaded=${this._handleFontLoaded}
			>
				<editor-canvas .store=${this.store}></editor-canvas>
				<inspector-panel class="desktop-inspector" .store=${this.store}></inspector-panel>
			</div>

			<nav class="mobile-bar" aria-label="Editor tools">
				${MOBILE_TABS.map(
					(tab) => html`
						<button class="mobile-tab-btn" @click=${() => this._openMobileSheet(tab.id)}>
							<sl-icon name=${tab.icon}></sl-icon>
							<span>${tab.label}</span>
						</button>
					`
				)}
			</nav>

			<sl-drawer
				id="mobile-drawer"
				class="mobile-sheet"
				placement="bottom"
				label=${this._mobileTab}
				@photo-file-selected=${(e) => {
					this._loadPhotoFile(e.detail.file);
					this.renderRoot.querySelector('#mobile-drawer')?.hide();
				}}
				@export-requested=${(e) => this._handleExport(e.detail)}
				@font-loaded=${this._handleFontLoaded}
			>
				<inspector-panel .store=${this.store} .activeTab=${this._mobileTab} hide-tabs></inspector-panel>
			</sl-drawer>
		`;
	}
}

customElements.define(ELEMENT_NAME, PhotoEditorApp);
