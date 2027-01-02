import { LitElement, css, html } from 'lit';
import {
	ART_FILTER_PRESETS,
	CALENDAR_STYLE_PRESETS,
	CANVAS_PRESETS,
	QUICK_EMOJIS,
	VECTOR_ICONS,
	createEmojiLayer,
	createIconLayer,
	createTextLayer,
	getPresetById,
} from '../state/schema.js';
import { VIETNAMESE_FONTS, ensureFontLoaded, getFontByFamily, getFontById } from '../engine/font-loader.js';

export const ELEMENT_NAME = 'inspector-panel';

const COLOR_SWATCHES = '#ffffff; #0f172a; #f87171; #facc15; #38bdf8; #34d399; #fef3c7; #7f1d1d; #000000';

/**
 * Shoelace-powered inspector panel for Photo, Calendar, Overlays, and Export controls.
 * Works both as a desktop sidebar (with <sl-tab-group>) and inside a mobile <sl-drawer> (with hide-tabs).
 */
export class InspectorPanel extends LitElement {
	static properties = {
		store: { attribute: false },
		activeTab: { type: String, attribute: 'active-tab' },
		hideTabs: { type: Boolean, attribute: 'hide-tabs' },
		_exportFormat: { state: true },
		_exportQuality: { state: true },
		_exporting: { state: true },
	};

	static styles = css`
		:host {
			display: flex;
			flex-direction: column;
			height: 100%;
			background: var(--app-surface, #0f172a);
			color: var(--sl-color-neutral-900);
			font-family: var(--sl-font-sans);
			font-size: var(--sl-font-size-small);
			overflow: hidden;
		}

		sl-tab-group {
			height: 100%;
			display: flex;
			flex-direction: column;
		}

		sl-tab-group::part(base) {
			height: 100%;
			display: flex;
			flex-direction: column;
		}

		sl-tab-group::part(body) {
			flex: 1;
			overflow-y: auto;
			-webkit-overflow-scrolling: touch;
		}

		sl-tab::part(base) {
			padding: 0.7rem 0.6rem;
			font-size: 0.8rem;
		}

		sl-tab-panel::part(base) {
			padding: 1rem;
		}

		.drawer-scroll {
			flex: 1;
			overflow-y: auto;
			-webkit-overflow-scrolling: touch;
			padding: 0.25rem 0.5rem 1rem 0;
		}

		.stack {
			display: flex;
			flex-direction: column;
			gap: 1.15rem;
		}

		.section {
			display: flex;
			flex-direction: column;
			gap: 0.65rem;
		}

		.section-title {
			font-size: 0.72rem;
			font-weight: 700;
			text-transform: uppercase;
			letter-spacing: 0.06em;
			color: var(--sl-color-neutral-500);
			margin: 0;
		}

		.row {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			min-width: 0;
		}

		.row > * {
			min-width: 0;
		}

		.row-between {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
		}

		.chip-grid {
			display: grid;
			grid-template-columns: repeat(2, 1fr);
			gap: 0.45rem;
		}

		.emoji-grid {
			display: grid;
			grid-template-columns: repeat(6, 1fr);
			gap: 0.35rem;
		}

		.emoji-btn {
			background: var(--sl-color-neutral-100);
			border: 1px solid var(--sl-color-neutral-200);
			border-radius: var(--sl-border-radius-medium);
			padding: 0.4rem 0;
			font-size: 1.3rem;
			cursor: pointer;
			line-height: 1.2;
		}

		.emoji-btn:active {
			transform: scale(0.94);
		}

		.layer-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 0.5rem 0.65rem;
			border-radius: var(--sl-border-radius-medium);
			background: var(--sl-color-neutral-100);
			border: 1px solid transparent;
			cursor: pointer;
		}

		.layer-item.selected {
			border-color: var(--sl-color-primary-500);
			background: rgba(56, 189, 248, 0.12);
		}

		.muted {
			color: var(--sl-color-neutral-500);
			font-size: 0.78rem;
		}

		sl-range::part(form-control-label),
		sl-select::part(form-control-label),
		sl-input::part(form-control-label),
		sl-textarea::part(form-control-label) {
			font-size: 0.78rem;
			color: var(--sl-color-neutral-600);
		}
	`;

	constructor() {
		super();
		this.store = null;
		this.activeTab = 'photo';
		this.hideTabs = false;
		this._exportFormat = 'image/png';
		this._exportQuality = 0.92;
		this._exporting = false;
		this._onStoreChange = () => this.requestUpdate();
	}

	updated(changed) {
		if (changed.has('store')) {
			const prev = changed.get('store');
			if (prev) prev.removeEventListener('change', this._onStoreChange);
			if (this.store) this.store.addEventListener('change', this._onStoreChange);
		}
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		if (this.store) this.store.removeEventListener('change', this._onStoreChange);
	}

	get _calendarLayer() {
		return this.store?.doc.layers.find((l) => l.type === 'calendar') || null;
	}

	get _selectedLayer() {
		return this.store?.doc.layers.find((l) => l.id === this.store.selectedLayerId) || null;
	}

	_openFileDialog() {
		this.renderRoot.querySelector('#photo-file-input')?.click();
	}

	_onFileSelected(event) {
		const file = event.target.files?.[0];
		if (file) {
			this.dispatchEvent(
				new CustomEvent('photo-file-selected', { detail: { file }, bubbles: true, composed: true })
			);
		}
		event.target.value = '';
	}

	async _loadFontAndRedraw(fontFamily) {
		await ensureFontLoaded(fontFamily);
		this.dispatchEvent(new CustomEvent('font-loaded', { bubbles: true, composed: true }));
	}

	_renderPhotoTab() {
		const { canvas, photo } = this.store.doc;
		const t = photo.transform;
		const f = photo.filter;

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">Photo Source</h3>
					<input id="photo-file-input" type="file" accept="image/*" hidden @change=${this._onFileSelected} />
					<sl-button variant="primary" size="medium" @click=${this._openFileDialog}>
						<sl-icon slot="prefix" name="image"></sl-icon>
						${photo.assetId ? 'Replace Photo' : 'Choose Photo'}
					</sl-button>
					${photo.fileName ? html`<span class="muted">${photo.fileName}</span>` : ''}
				</div>

				<div class="section">
					<h3 class="section-title">Wallpaper Size</h3>
					<sl-select
						hoist
						size="small"
						.value=${canvas.presetId}
						@sl-change=${(e) => {
							const preset = getPresetById(CANVAS_PRESETS, e.target.value);
							this.store.update((draft) => {
								draft.canvas.presetId = preset.id;
								draft.canvas.width = preset.width;
								draft.canvas.height = preset.height;
							});
						}}
					>
						${CANVAS_PRESETS.map((p) => html`<sl-option value=${p.id}>${p.label}</sl-option>`)}
					</sl-select>
					<sl-switch
						size="small"
						.checked=${this.store.showSafeArea}
						@sl-change=${(e) => this.store.setShowSafeArea(e.target.checked)}
					>
						Show lock-screen / taskbar safe area
					</sl-switch>
				</div>

				<div class="section">
					<h3 class="section-title">Reframe</h3>
					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							variant=${t.fitMode === 'cover' ? 'primary' : 'default'}
							?outline=${t.fitMode !== 'cover'}
							@click=${() => this.store.update((d) => (d.photo.transform.fitMode = 'cover'))}
						>
							Fill (Cover)
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							variant=${t.fitMode === 'contain' ? 'primary' : 'default'}
							?outline=${t.fitMode !== 'contain'}
							@click=${() => this.store.update((d) => (d.photo.transform.fitMode = 'contain'))}
						>
							Fit (Contain)
						</sl-button>
					</div>
					<sl-range
						label="Zoom (${Math.round(t.scale * 100)}%)"
						min="0.4"
						max="2.5"
						step="0.02"
						.value=${t.scale}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.transform.scale = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
					<sl-range
						label="Rotation (${t.rotation}°)"
						min="-180"
						max="180"
						step="1"
						.value=${t.rotation}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.transform.rotation = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							@click=${() => this.store.update((d) => (d.photo.transform.flipX = !d.photo.transform.flipX))}
						>
							<sl-icon slot="prefix" name="symmetry-vertical"></sl-icon>
							Flip H
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							@click=${() =>
								this.store.update((d) => {
									d.photo.transform.scale = 1;
									d.photo.transform.offsetX = 0;
									d.photo.transform.offsetY = 0;
									d.photo.transform.rotation = 0;
									d.photo.transform.flipX = false;
									d.photo.transform.flipY = false;
								})}
						>
							<sl-icon slot="prefix" name="arrow-counterclockwise"></sl-icon>
							Reset
						</sl-button>
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">Art Filter</h3>
					<div class="chip-grid">
						${ART_FILTER_PRESETS.map(
							(preset) => html`
								<sl-button
									size="small"
									variant=${f.presetId === preset.id ? 'primary' : 'default'}
									?outline=${f.presetId !== preset.id}
									@click=${() => this.store.update((d) => (d.photo.filter.presetId = preset.id))}
								>
									${preset.label}
								</sl-button>
							`
						)}
					</div>
					<sl-range
						label="Brightness (${Math.round(f.adjustments.brightness * 100)}%)"
						min="0.5"
						max="1.5"
						step="0.02"
						.value=${f.adjustments.brightness}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.filter.adjustments.brightness = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
					<sl-range
						label="Background Blur (${f.adjustments.blur}px)"
						min="0"
						max="16"
						step="0.5"
						.value=${f.adjustments.blur}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.filter.adjustments.blur = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
					<sl-range
						label="Vignette (${Math.round(f.adjustments.vignette * 100)}%)"
						min="0"
						max="0.8"
						step="0.02"
						.value=${f.adjustments.vignette}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.filter.adjustments.vignette = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
				</div>
			</div>
		`;
	}

	_updateCalendar(mutator, recordHistory = true) {
		this.store.update(
			(draft) => {
				const cal = draft.layers.find((l) => l.type === 'calendar');
				if (cal) mutator(cal);
			},
			{ recordHistory }
		);
	}

	_renderCalendarTab() {
		const cal = this._calendarLayer;
		if (!cal) return html`<p class="muted">No calendar layer found.</p>`;
		const { config } = cal;
		const { style } = config;

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">Month & Lunisolar</h3>
					<div class="row">
						<sl-select
							hoist
							size="small"
							label="Month"
							style="flex:1"
							.value=${String(config.month)}
							@sl-change=${(e) => this._updateCalendar((c) => (c.config.month = Number(e.target.value)))}
						>
							${Array.from({ length: 12 }, (_, i) => i + 1).map(
								(m) => html`<sl-option value=${String(m)}>Tháng ${m}</sl-option>`
							)}
						</sl-select>
						<sl-input
							size="small"
							label="Year"
							type="number"
							min="1900"
							max="2100"
							style="flex: 0 0 5.5rem"
							.value=${String(config.year)}
							@sl-change=${(e) => this._updateCalendar((c) => (c.config.year = Number(e.target.value) || 2027))}
						></sl-input>
					</div>

					<sl-switch
						size="small"
						.checked=${config.showLunar}
						@sl-change=${(e) => this._updateCalendar((c) => (c.config.showLunar = e.target.checked))}
					>
						Lunisolar Calendar (Âm Lịch)
					</sl-switch>

					<sl-switch
						size="small"
						.checked=${config.showCanChi}
						?disabled=${!config.showLunar}
						@sl-change=${(e) => this._updateCalendar((c) => (c.config.showCanChi = e.target.checked))}
					>
						Can Chi Subtitle
					</sl-switch>

					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.weekStart === 'mon' ? 'primary' : 'default'}
							?outline=${config.weekStart !== 'mon'}
							@click=${() => this._updateCalendar((c) => (c.config.weekStart = 'mon'))}
						>
							Mon Start
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.weekStart === 'sun' ? 'primary' : 'default'}
							?outline=${config.weekStart !== 'sun'}
							@click=${() => this._updateCalendar((c) => (c.config.weekStart = 'sun'))}
						>
							Sun Start
						</sl-button>
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">Style Preset</h3>
					<div class="chip-grid">
						${CALENDAR_STYLE_PRESETS.map(
							(preset) => html`
								<sl-button
									size="small"
									variant=${config.stylePresetId === preset.id ? 'primary' : 'default'}
									?outline=${config.stylePresetId !== preset.id}
									@click=${() => {
										this._updateCalendar((c) => {
											c.config.stylePresetId = preset.id;
											c.config.style = { ...preset.style };
										});
										this._loadFontAndRedraw(preset.style.fontFamily);
									}}
								>
									${preset.label}
								</sl-button>
							`
						)}
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">Typography & Style</h3>
					<sl-select
						hoist
						size="small"
						label="Vietnamese Font (On-Demand)"
						.value=${getFontByFamily(style.fontFamily).id}
						@sl-change=${(e) => {
							const font = getFontById(e.target.value);
							this._updateCalendar((c) => (c.config.style.fontFamily = font.family));
							this._loadFontAndRedraw(font.family);
						}}
					>
						${VIETNAMESE_FONTS.map((f) => html`<sl-option value=${f.id}>${f.label}</sl-option>`)}
					</sl-select>

					<sl-range
						label="Calendar Size (${Math.round(cal.width * 100)}%)"
						min="0.24"
						max="0.9"
						step="0.01"
						.value=${cal.width}
						@sl-input=${(e) => this._updateCalendar((c) => (c.width = Number(e.target.value)), false)}
					></sl-range>

					<sl-range
						label="Card Background Opacity (${Math.round((style.surfaceOpacity ?? 0) * 100)}%)"
						min="0"
						max="1"
						step="0.02"
						.value=${style.surfaceOpacity ?? 0}
						@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.surfaceOpacity = Number(e.target.value)), false)}
					></sl-range>

					<sl-range
						label="Corner Radius (${style.borderRadius ?? 0}px)"
						min="0"
						max="48"
						step="1"
						.value=${style.borderRadius ?? 0}
						@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.borderRadius = Number(e.target.value)), false)}
					></sl-range>

					<div class="row-between">
						<span>Text Color</span>
						<sl-color-picker
							hoist
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.textColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.textColor = e.target.value), false)}
						></sl-color-picker>
					</div>
					<div class="row-between">
						<span>Accent Color (Sunday / Lunar)</span>
						<sl-color-picker
							hoist
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.accentColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.accentColor = e.target.value), false)}
						></sl-color-picker>
					</div>
					<div class="row-between">
						<span>Card Surface Color</span>
						<sl-color-picker
							hoist
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.surfaceColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.surfaceColor = e.target.value), false)}
						></sl-color-picker>
					</div>
				</div>
			</div>
		`;
	}

	_addLayer(layer) {
		this.store.update((draft) => {
			draft.layers.push(layer);
		});
		this.store.setSelectedLayer(layer.id);
	}

	_renderSelectedLayerControls(layer) {
		if (!layer || layer.type === 'calendar') return '';

		const updateLayer = (fn, recordHistory = true) => {
			this.store.update(
				(draft) => {
					const target = draft.layers.find((l) => l.id === layer.id);
					if (target) fn(target);
				},
				{ recordHistory }
			);
		};

		return html`
			<div class="section">
				<div class="row-between">
					<h3 class="section-title">Selected ${layer.type}</h3>
					<sl-button
						size="small"
						variant="danger"
						outline
						@click=${() => {
							this.store.update((draft) => {
								draft.layers = draft.layers.filter((l) => l.id !== layer.id);
							});
							this.store.setSelectedLayer(null);
						}}
					>
						<sl-icon slot="prefix" name="trash"></sl-icon>
						Delete
					</sl-button>
				</div>

				${
					layer.type === 'text'
						? html`
								<sl-textarea
									size="small"
									rows="2"
									.value=${layer.content}
									@sl-input=${(e) => updateLayer((l) => (l.content = e.target.value), false)}
								></sl-textarea>
								<sl-select
									hoist
									size="small"
									label="Font"
									.value=${getFontByFamily(layer.fontFamily).id}
									@sl-change=${(e) => {
										const font = getFontById(e.target.value);
										updateLayer((l) => (l.fontFamily = font.family));
										this._loadFontAndRedraw(font.family);
									}}
								>
									${VIETNAMESE_FONTS.map((f) => html`<sl-option value=${f.id}>${f.label}</sl-option>`)}
								</sl-select>
								<sl-range
									label="Font Size (${layer.fontSize}px)"
									min="24"
									max="180"
									.value=${layer.fontSize}
									@sl-input=${(e) => updateLayer((l) => (l.fontSize = Number(e.target.value)), false)}
								></sl-range>
								<div class="row-between">
									<span>Text Color</span>
									<sl-color-picker
										hoist
										size="small"
										swatches=${COLOR_SWATCHES}
										.value=${layer.color}
										@sl-input=${(e) => updateLayer((l) => (l.color = e.target.value), false)}
									></sl-color-picker>
								</div>
							`
						: ''
				}
				${
					layer.type === 'emoji'
						? html`
								<sl-range
									label="Emoji Size (${layer.size}px)"
									min="32"
									max="240"
									.value=${layer.size}
									@sl-input=${(e) => updateLayer((l) => (l.size = Number(e.target.value)), false)}
								></sl-range>
							`
						: ''
				}
				${
					layer.type === 'icon'
						? html`
								<sl-range
									label="Icon Size (${layer.size}px)"
									min="32"
									max="240"
									.value=${layer.size}
									@sl-input=${(e) => updateLayer((l) => (l.size = Number(e.target.value)), false)}
								></sl-range>
								<div class="row-between">
									<span>Icon Color</span>
									<sl-color-picker
										hoist
										size="small"
										swatches=${COLOR_SWATCHES}
										.value=${layer.color}
										@sl-input=${(e) => updateLayer((l) => (l.color = e.target.value), false)}
									></sl-color-picker>
								</div>
							`
						: ''
				}

				<sl-range
					label="Rotation (${layer.rotation}°)"
					min="-180"
					max="180"
					.value=${layer.rotation}
					@sl-input=${(e) => updateLayer((l) => (l.rotation = Number(e.target.value)), false)}
				></sl-range>
			</div>
		`;
	}

	_renderOverlaysTab() {
		const layers = this.store.doc.layers;
		const selected = this._selectedLayer;

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">Add Text</h3>
					<sl-button size="small" @click=${() => this._addLayer(createTextLayer('Chúc Mừng Năm Mới'))}>
						<sl-icon slot="prefix" name="fonts"></sl-icon>
						Add Text Overlay
					</sl-button>
				</div>

				<div class="section">
					<h3 class="section-title">Add Emoji</h3>
					<div class="emoji-grid">
						${QUICK_EMOJIS.map(
							(emoji) => html`
								<button class="emoji-btn" @click=${() => this._addLayer(createEmojiLayer(emoji))}>
									${emoji}
								</button>
							`
						)}
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">Add Vector Icon</h3>
					<div class="chip-grid">
						${VECTOR_ICONS.map(
							(icon) => html`
								<sl-button
									size="small"
									outline
									@click=${() => this._addLayer(createIconLayer(icon.id))}
								>
									<svg
										slot="prefix"
										viewBox=${icon.viewBox}
										width="15"
										height="15"
										aria-hidden="true"
										fill=${icon.strokeOnly ? 'none' : 'currentColor'}
										stroke=${icon.strokeOnly ? 'currentColor' : 'none'}
										stroke-width="1.8"
										stroke-linecap="round"
										stroke-linejoin="round"
									>
										<path d=${icon.path}></path>
									</svg>
									${icon.label}
								</sl-button>
							`
						)}
					</div>
				</div>

				${this._renderSelectedLayerControls(selected)}

				<div class="section">
					<h3 class="section-title">Layers (${layers.length})</h3>
					${layers.map(
						(layer) => html`
							<div
								class="layer-item ${layer.id === this.store.selectedLayerId ? 'selected' : ''}"
								@click=${() => this.store.setSelectedLayer(layer.id)}
							>
								<span>
									${
										layer.type === 'calendar'
											? '📅 Month Calendar'
											: layer.type === 'text'
												? `T ${layer.content.slice(0, 18)}`
												: layer.type === 'emoji'
													? `${layer.emoji} Emoji`
													: `✦ ${layer.iconId}`
									}
								</span>
								<sl-switch
									size="small"
									.checked=${layer.visible}
									@click=${(e) => e.stopPropagation()}
									@sl-change=${(e) =>
										this.store.update((draft) => {
											const t = draft.layers.find((l) => l.id === layer.id);
											if (t) t.visible = e.target.checked;
										})}
								></sl-switch>
							</div>
						`
					)}
				</div>
			</div>
		`;
	}

	_renderExportTab() {
		const { width, height } = this.store.doc.canvas;
		const canShare = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">Output Resolution</h3>
					<div class="muted">${width} × ${height} px (native resolution)</div>

					<sl-select
						hoist
						size="small"
						label="Format"
						.value=${this._exportFormat}
						@sl-change=${(e) => (this._exportFormat = e.target.value)}
					>
						<sl-option value="image/png">PNG (Lossless)</sl-option>
						<sl-option value="image/jpeg">JPEG (Smaller file)</sl-option>
						<sl-option value="image/webp">WebP (Modern)</sl-option>
					</sl-select>

					${
						this._exportFormat !== 'image/png'
							? html`
									<sl-range
										label="Quality (${Math.round(this._exportQuality * 100)}%)"
										min="0.6"
										max="1"
										step="0.02"
										.value=${this._exportQuality}
										@sl-input=${(e) => (this._exportQuality = Number(e.target.value))}
									></sl-range>
								`
							: ''
					}

					<sl-button
						variant="primary"
						?loading=${this._exporting}
						@click=${() =>
							this.dispatchEvent(
								new CustomEvent('export-requested', {
									detail: { format: this._exportFormat, quality: this._exportQuality, share: false },
									bubbles: true,
									composed: true,
								})
							)}
					>
						<sl-icon slot="prefix" name="download"></sl-icon>
						Download Wallpaper
					</sl-button>

					${
						canShare
							? html`
									<sl-button
										?loading=${this._exporting}
										@click=${() =>
											this.dispatchEvent(
												new CustomEvent('export-requested', {
													detail: {
														format: this._exportFormat,
														quality: this._exportQuality,
														share: true,
													},
													bubbles: true,
													composed: true,
												})
											)}
									>
										<sl-icon slot="prefix" name="share"></sl-icon>
										Share / Save to Photos
									</sl-button>
								`
							: ''
					}
				</div>
			</div>
		`;
	}

	_renderTabContent(tab) {
		switch (tab) {
			case 'calendar':
				return this._renderCalendarTab();
			case 'overlays':
				return this._renderOverlaysTab();
			case 'export':
				return this._renderExportTab();
			default:
				return this._renderPhotoTab();
		}
	}

	render() {
		if (!this.store) return '';

		if (this.hideTabs) {
			return html`<div class="drawer-scroll">${this._renderTabContent(this.activeTab)}</div>`;
		}

		return html`
			<sl-tab-group @sl-tab-show=${(e) => (this.activeTab = e.detail.name)}>
				<sl-tab slot="nav" panel="photo" ?active=${this.activeTab === 'photo'}>Photo</sl-tab>
				<sl-tab slot="nav" panel="calendar" ?active=${this.activeTab === 'calendar'}>Calendar</sl-tab>
				<sl-tab slot="nav" panel="overlays" ?active=${this.activeTab === 'overlays'}>Overlays</sl-tab>
				<sl-tab slot="nav" panel="export" ?active=${this.activeTab === 'export'}>Export</sl-tab>

				<sl-tab-panel name="photo">${this._renderPhotoTab()}</sl-tab-panel>
				<sl-tab-panel name="calendar">${this._renderCalendarTab()}</sl-tab-panel>
				<sl-tab-panel name="overlays">${this._renderOverlaysTab()}</sl-tab-panel>
				<sl-tab-panel name="export">${this._renderExportTab()}</sl-tab-panel>
			</sl-tab-group>
		`;
	}
}

customElements.define(ELEMENT_NAME, InspectorPanel);
