import { LitElement, css, html } from 'lit';
import { PhotoStore } from '../state/store.js';
import {
	CANVAS_PRESETS,
	applyPaletteToCalendar,
	createDefaultDoc,
	createImageLayer,
	createLayerId,
	getDefaultCalendarPlacement,
	getPresetById,
} from '../state/schema.js';
import { applyCalendarPreferences, loadCalendarPreferences } from '../state/preferences.js';
import { downloadWallpaper } from '../engine/exporter.js';
import { extractPaletteFromImage } from '../engine/color-extract.js';
import { ensureFontLoaded } from '../engine/font-loader.js';
import { getInitialLang, t } from '../i18n.js';
import './editor-canvas.js';
import './inspector-panel.js';
import './onboarding-guide.js';

export const ELEMENT_NAME = 'photo-editor-app';

const ONBOARDING_STORAGE_KEY = 'amlich-photo-onboarded';
const CANVAS_HINT_STORAGE_KEY = 'amlich-photo-hint-seen';

const MOBILE_TABS = [
	{ id: 'photo', labelKey: 'tabPhoto', icon: 'image' },
	{ id: 'calendar', labelKey: 'tabCalendar', icon: 'calendar3' },
	{ id: 'overlays', labelKey: 'tabOverlays', icon: 'layers' },
	{ id: 'export', labelKey: 'tabExport', icon: 'download' },
];

/**
 * Top-level responsive application shell for photo.amlich.app.
 * - Neutral Vercel/shadcn-inspired theme with Dark & Light mode toggle.
 * - Multi-language UI (Vietnamese & English).
 * - Mobile bottom drawer includes a direct 4-tool switcher so users switch tools without closing first.
 */
export class PhotoEditorApp extends LitElement {
	static properties = {
		_statusMessage: { state: true },
		_mobileTab: { state: true },
		_mobileDrawerOpen: { state: true },
		_mobileDrawerHeight: { state: true },
		_lang: { state: true },
		_theme: { state: true },
		_showOnboarding: { state: true },
		_showCanvasHint: { state: true },
		_exporting: { state: true },
	};

	static styles = css`
		:host {
			display: grid;
			grid-template-rows: 3rem 1fr;
			height: 100dvh;
			width: 100%;
			max-width: 100vw;
			overflow: hidden;
			background: var(--app-bg);
			color: var(--app-text);
			font-family: var(--sl-font-sans);
		}

		sl-button[variant='primary']:not([outline])::part(base) {
			background-color: var(--app-primary-bg);
			border-color: var(--app-primary-bg);
			color: var(--app-primary-fg);
		}

		sl-button[variant='primary']:not([outline])::part(base):hover {
			background-color: var(--app-primary-hover);
			border-color: var(--app-primary-hover);
		}

		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 0 0.75rem;
			background: var(--app-header-bg);
			border-bottom: 1px solid var(--app-border);
			gap: 0.4rem;
			min-width: 0;
			overflow: hidden;
		}

		.brand {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			text-decoration: none;
			color: var(--app-text);
			font-weight: 600;
			font-size: 0.9rem;
			letter-spacing: -0.01em;
			min-width: 0;
			flex-shrink: 1;
		}

		.brand img {
			width: 1.4rem;
			height: 1.4rem;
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
			gap: 0.25rem;
			flex-shrink: 0;
		}

		.lang-btn,
		.icon-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			background: transparent;
			color: var(--app-muted);
			border: 1px solid var(--app-border);
			border-radius: 6px;
			height: 1.85rem;
			padding: 0 0.45rem;
			font: inherit;
			font-size: 0.72rem;
			font-weight: 600;
			cursor: pointer;
			letter-spacing: 0.03em;
		}

		.icon-btn {
			width: 1.85rem;
			padding: 0;
		}

		.lang-btn:hover,
		.icon-btn:hover {
			color: var(--app-text);
			border-color: var(--app-muted);
		}

		.status {
			font-size: 0.76rem;
			color: var(--app-muted);
			margin-right: 0.35rem;
		}

		.workspace {
			display: grid;
			grid-template-columns: 1fr 350px;
			min-height: 0;
			min-width: 0;
			position: relative;
			overflow: hidden;
		}

		.desktop-inspector {
			border-left: 1px solid var(--app-border);
			min-height: 0;
		}

		.mobile-bar {
			display: none;
		}

		.drawer-tool-switcher {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 0.2rem;
			width: 100%;
			min-width: 0;
		}

		.drawer-switch-btn {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0.12rem;
			background: transparent;
			border: 1px solid transparent;
			border-radius: 7px;
			padding: 0.3rem 0.15rem;
			color: var(--app-muted);
			font: inherit;
			font-size: 0.68rem;
			font-weight: 600;
			cursor: pointer;
			min-width: 0;
			overflow: hidden;
		}

		.drawer-switch-btn span {
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.drawer-switch-btn sl-icon {
			font-size: 0.95rem;
		}

		.drawer-switch-btn.active {
			background: var(--app-elevated);
			border-color: var(--app-border);
			color: var(--app-text);
		}

		sl-drawer.mobile-sheet::part(overlay) {
			background: transparent;
		}

		sl-drawer.mobile-sheet::part(panel) {
			background: var(--app-surface);
			border-top: 1px solid var(--app-border);
			border-top-left-radius: 14px;
			border-top-right-radius: 14px;
			max-height: 70dvh;
			max-width: 100vw;
			overflow-x: hidden;
		}

		sl-drawer.mobile-sheet::part(header) {
			padding: 0.45rem 0.5rem 0.35rem;
			border-bottom: 1px solid var(--app-border);
			align-items: center;
			gap: 0.25rem;
		}

		sl-drawer.mobile-sheet::part(title) {
			flex: 1;
			min-width: 0;
			padding: 0;
		}

		sl-drawer.mobile-sheet::part(body) {
			padding: 0.5rem 0.75rem calc(0.85rem + env(safe-area-inset-bottom, 0px));
			overflow-x: hidden;
		}

		@media (max-width: 860px) {
			:host {
				grid-template-rows: 2.85rem 1fr auto;
			}

			header {
				padding: 0 0.5rem;
			}

			.brand-name {
				font-size: 0.82rem;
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
				grid-template-columns: repeat(4, minmax(0, 1fr));
				background: var(--app-header-bg);
				border-top: 1px solid var(--app-border);
				padding: 0.25rem 0.25rem calc(0.25rem + env(safe-area-inset-bottom, 0px));
			}

			.mobile-tab-btn {
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 0.15rem;
				background: transparent;
				border: none;
				color: var(--app-muted);
				font: inherit;
				font-size: 0.7rem;
				font-weight: 600;
				padding: 0.3rem 0.2rem;
				cursor: pointer;
				border-radius: 7px;
			}

			.mobile-tab-btn sl-icon {
				font-size: 1.1rem;
			}

			.mobile-tab-btn:active {
				background: var(--app-elevated);
				color: var(--app-text);
			}
		}

		@media (max-width: 440px) {
			.brand-name {
				display: none;
			}
		}
	`;

	constructor() {
		super();
		this._lang = getInitialLang();
		this._theme =
			typeof document !== 'undefined' && document.documentElement.classList.contains('sl-theme-light')
				? 'light'
				: 'dark';

		const initialDoc = applyCalendarPreferences(
			createDefaultDoc(new Date(), this._lang),
			loadCalendarPreferences()
		);
		// Default to mobile wallpaper aspect ratio when opened on a phone viewport
		if (typeof window !== 'undefined' && window.innerWidth <= 860) {
			const mobilePreset = getPresetById(CANVAS_PRESETS, 'mobile-iphone');
			initialDoc.canvas.presetId = mobilePreset.id;
			initialDoc.canvas.width = mobilePreset.width;
			initialDoc.canvas.height = mobilePreset.height;
			const cal = initialDoc.layers.find((l) => l.type === 'calendar');
			if (cal) {
				Object.assign(cal, getDefaultCalendarPlacement(cal.config.layout, true));
			}
		}

		this.store = new PhotoStore(initialDoc);
		this._statusMessage = '';
		this._mobileTab = 'photo';
		this._mobileDrawerOpen = false;
		this._mobileDrawerHeight = 0;
		this._exporting = false;
		try {
			this._showOnboarding = !localStorage.getItem(ONBOARDING_STORAGE_KEY);
			this._showCanvasHint = !localStorage.getItem(CANVAS_HINT_STORAGE_KEY);
		} catch {
			this._showOnboarding = false;
			this._showCanvasHint = false;
		}
		this._onStoreChange = () => this.requestUpdate();
		this.store.addEventListener('change', this._onStoreChange);
	}

	firstUpdated() {
		// Ensure any persisted Vietnamese Google Font is loaded on initial startup
		const cal = this.store?.doc.layers.find((l) => l.type === 'calendar');
		if (cal?.config?.style?.fontFamily) {
			ensureFontLoaded(cal.config.style.fontFamily).then(() => this._handleFontLoaded());
		}
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.store.removeEventListener('change', this._onStoreChange);
	}

	_t(key, ...args) {
		return t(this._lang, key, ...args);
	}

	_toggleTheme() {
		this._theme = this._theme === 'dark' ? 'light' : 'dark';
		const isDark = this._theme === 'dark';
		document.documentElement.classList.toggle('sl-theme-dark', isDark);
		document.documentElement.classList.toggle('sl-theme-light', !isDark);
		try {
			localStorage.setItem('amlich-photo-theme', this._theme);
		} catch {
			// Ignore storage errors in strict privacy mode
		}
		const themeMeta = document.querySelector('meta[name="theme-color"]');
		if (themeMeta) themeMeta.setAttribute('content', isDark ? '#09090b' : '#ffffff');
	}

	_toggleLang() {
		this._lang = this._lang === 'vi' ? 'en' : 'vi';
		try {
			localStorage.setItem('amlich-photo-lang', this._lang);
		} catch {
			// Ignore storage errors in strict privacy mode
		}
		document.documentElement.lang = this._lang;
		this.store.update(
			(draft) => {
				const cal = draft.layers.find((l) => l.type === 'calendar');
				if (cal) cal.config.locale = this._lang;
			},
			{ recordHistory: false }
		);
	}

	async loadPhotoFile(file) {
		try {
			const bitmap = await createImageBitmap(file);
			const palette = extractPaletteFromImage(bitmap);
			const assetId = createLayerId('photo');
			this.store.setAsset(assetId, bitmap);
			this.store.update((draft) => {
				draft.photo.assetId = assetId;
				draft.photo.fileName = file.name;
				draft.photo.naturalWidth = bitmap.width;
				draft.photo.naturalHeight = bitmap.height;
				draft.photo.palette = palette;
				draft.photo.transform.scale = 1;
				draft.photo.transform.offsetX = 0;
				draft.photo.transform.offsetY = 0;
				draft.photo.transform.rotation = 0;

				// Auto-blend neutral calendar presets with the photo's average theme palette
				const cal = draft.layers.find((l) => l.type === 'calendar');
				if (cal && palette && cal.config.blendWithPhoto) {
					applyPaletteToCalendar(cal, palette);
				}
			});
			this._flashStatus(this._t('statusLoaded', file.name));
		} catch (err) {
			console.error('Failed to load image:', err);
			this._flashStatus(this._t('statusDecodeError'));
		}
	}

	async _loadOverlayImageFile(file) {
		try {
			const bitmap = await createImageBitmap(file);
			const assetId = createLayerId('sticker');
			this.store.setAsset(assetId, bitmap);
			const layer = createImageLayer(assetId, file.name, bitmap.width, bitmap.height);
			this.store.update((draft) => {
				draft.layers.push(layer);
			});
			this.store.setSelectedLayer(layer.id);
			this._flashStatus(this._t('statusImageAdded', file.name));
		} catch (err) {
			console.error('Failed to load overlay image:', err);
			this._flashStatus(this._t('statusDecodeError'));
		}
	}

	async _handleExport({ format = 'image/png', quality = 0.92, share = false } = {}) {
		if (this._exporting) return;
		this._exporting = true;
		this._flashStatus(this._t('statusRendering'));
		try {
			const result = await downloadWallpaper(this.store.doc, (id) => this.store.getAsset(id), {
				format,
				quality,
				share,
			});
			this._flashStatus(result.shared ? this._t('statusShared') : this._t('statusSaved', result.filename));
		} catch (err) {
			console.error('Export failed:', err);
			this._flashStatus(this._t('statusExportFailed'));
		} finally {
			this._exporting = false;
		}
	}

	_openMobileSheet(tabId) {
		this._mobileTab = tabId;
		this._mobileDrawerOpen = true;
		const drawer = this.renderRoot.querySelector('#mobile-drawer');
		drawer?.show();
		this._measureDrawerHeight();
	}

	_selectMobileTab(tabId) {
		this._mobileTab = tabId;
		requestAnimationFrame(() => this._measureDrawerHeight());
	}

	_measureDrawerHeight() {
		const drawer = this.renderRoot.querySelector('#mobile-drawer');
		const panel = drawer?.shadowRoot?.querySelector('[part="panel"]');
		const rect = panel?.getBoundingClientRect();
		if (rect && rect.height > 40) {
			this._mobileDrawerHeight = Math.round(rect.height);
		} else if (this._mobileDrawerOpen && typeof window !== 'undefined') {
			this._mobileDrawerHeight = Math.round(window.innerHeight * 0.56);
		}
	}

	_getMobileFocusLayerId() {
		if (!this._mobileDrawerOpen || !this.store) return null;
		const layers = this.store.doc.layers;
		if (this.store.highlightEditMode || this._mobileTab === 'calendar') {
			return layers.find((l) => l.type === 'calendar' && l.visible)?.id ?? null;
		}
		if (this._mobileTab === 'overlays') {
			const selected = layers.find((l) => l.id === this.store.selectedLayerId && l.visible);
			if (selected) return selected.id;
			for (let i = layers.length - 1; i >= 0; i--) {
				if (layers[i].visible && layers[i].type !== 'calendar') return layers[i].id;
			}
			return null;
		}
		return null;
	}

	_openOnboarding() {
		this._showOnboarding = true;
	}

	_dismissOnboarding() {
		this._showOnboarding = false;
		try {
			localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
		} catch {
			// Ignore storage errors in private mode
		}
	}

	_dismissCanvasHint() {
		if (!this._showCanvasHint) return;
		this._showCanvasHint = false;
		try {
			localStorage.setItem(CANVAS_HINT_STORAGE_KEY, '1');
		} catch {
			// Ignore storage errors in private mode
		}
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
					<span class="brand-name">${this._t('appTitle')}</span>
				</a>

				<div class="toolbar">
					${this._statusMessage ? html`<span class="status">${this._statusMessage}</span>` : ''}
					<button
						class="icon-btn"
						title=${this._t('helpTitle')}
						aria-label=${this._t('helpTitle')}
						@click=${this._openOnboarding}
					>
						?
					</button>
					<button class="lang-btn" title=${this._t('langToggle')} @click=${this._toggleLang}>
						${this._lang.toUpperCase()}
					</button>
					<button
						class="icon-btn"
						title=${this._t('themeToggle')}
						aria-label=${this._t('themeToggle')}
						@click=${this._toggleTheme}
					>
						${
							this._theme === 'dark'
								? html`<svg
										viewBox="0 0 24 24"
										width="15"
										height="15"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<circle cx="12" cy="12" r="4"></circle>
										<path
											d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"
										></path>
									</svg>`
								: html`<svg
										viewBox="0 0 24 24"
										width="15"
										height="15"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"></path>
									</svg>`
						}
					</button>
					<sl-tooltip content=${this._t('undo')}>
						<sl-icon-button
							name="arrow-counterclockwise"
							label=${this._t('undo')}
							?disabled=${!this.store.canUndo}
							@click=${() => this.store.undo()}
						></sl-icon-button>
					</sl-tooltip>
					<sl-tooltip content=${this._t('redo')}>
						<sl-icon-button
							name="arrow-clockwise"
							label=${this._t('redo')}
							?disabled=${!this.store.canRedo}
							@click=${() => this.store.redo()}
						></sl-icon-button>
					</sl-tooltip>
					<sl-button
						variant="primary"
						size="small"
						?loading=${this._exporting}
						@click=${() => this._handleExport()}
					>
						<sl-icon slot="prefix" name="download"></sl-icon>
						${this._t('export')}
					</sl-button>
				</div>
			</header>

			<div
				class="workspace"
				@photo-file-selected=${(e) => this.loadPhotoFile(e.detail.file)}
				@overlay-image-selected=${(e) => this._loadOverlayImageFile(e.detail.file)}
				@export-requested=${(e) => this._handleExport(e.detail)}
				@font-loaded=${this._handleFontLoaded}
				@dismiss-canvas-hint=${this._dismissCanvasHint}
			>
				<editor-canvas
					.store=${this.store}
					.lang=${this._lang}
					.drawerOpen=${this._mobileDrawerOpen}
					.drawerHeight=${this._mobileDrawerHeight}
					.focusLayerId=${this._getMobileFocusLayerId()}
					.showCanvasHint=${this._showCanvasHint && !this._showOnboarding}
				></editor-canvas>
				<inspector-panel
					class="desktop-inspector"
					.store=${this.store}
					.lang=${this._lang}
					.exporting=${this._exporting}
				></inspector-panel>
			</div>

			<nav class="mobile-bar" aria-label="Editor tools">
				${MOBILE_TABS.map(
					(tab) => html`
						<button class="mobile-tab-btn" @click=${() => this._openMobileSheet(tab.id)}>
							<sl-icon name=${tab.icon}></sl-icon>
							<span>${this._t(tab.labelKey)}</span>
						</button>
					`
				)}
			</nav>

			<sl-drawer
				id="mobile-drawer"
				class="mobile-sheet"
				placement="bottom"
				@sl-show=${(e) => {
					if (e.target !== e.currentTarget) return;
					this._mobileDrawerOpen = true;
					requestAnimationFrame(() => this._measureDrawerHeight());
				}}
				@sl-after-show=${(e) => {
					if (e.target !== e.currentTarget) return;
					this._measureDrawerHeight();
				}}
				@sl-hide=${(e) => {
					if (e.target !== e.currentTarget) return;
					this._mobileDrawerOpen = false;
					this._mobileDrawerHeight = 0;
				}}
				@photo-file-selected=${(e) => {
					this.loadPhotoFile(e.detail.file);
					this.renderRoot.querySelector('#mobile-drawer')?.hide();
				}}
				@overlay-image-selected=${(e) => {
					this._loadOverlayImageFile(e.detail.file);
				}}
				@export-requested=${(e) => this._handleExport(e.detail)}
				@font-loaded=${this._handleFontLoaded}
			>
				<div slot="label" class="drawer-tool-switcher" role="tablist">
					${MOBILE_TABS.map(
						(tab) => html`
							<button
								class="drawer-switch-btn ${this._mobileTab === tab.id ? 'active' : ''}"
								role="tab"
								aria-selected=${String(this._mobileTab === tab.id)}
								@click=${() => this._selectMobileTab(tab.id)}
							>
								<sl-icon name=${tab.icon}></sl-icon>
								<span>${this._t(tab.labelKey)}</span>
							</button>
						`
					)}
				</div>

				<inspector-panel
					.store=${this.store}
					.lang=${this._lang}
					.activeTab=${this._mobileTab}
					.exporting=${this._exporting}
					hide-tabs
				></inspector-panel>
			</sl-drawer>

			<onboarding-guide
				.open=${this._showOnboarding}
				.lang=${this._lang}
				@onboarding-done=${this._dismissOnboarding}
			></onboarding-guide>
		`;
	}
}

customElements.define(ELEMENT_NAME, PhotoEditorApp);
