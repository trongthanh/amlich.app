import { LitElement, css, html } from 'lit';
import {
	ART_FILTER_PRESETS,
	CALENDAR_STYLE_PRESETS,
	CANVAS_PRESETS,
	FREQUENT_EMOJIS,
	HIGHLIGHT_EFFECTS,
	applyPaletteToCalendar,
	createEmojiLayer,
	createRandomBackdrop,
	createTextLayer,
	getPresetById,
} from '../state/schema.js';
import { VIETNAMESE_FONTS, ensureFontLoaded, getFontByFamily, getFontById } from '../engine/font-loader.js';
import { t } from '../i18n.js';

export const ELEMENT_NAME = 'inspector-panel';

const COLOR_SWATCHES = '#fafafa; #18181b; #f87171; #facc15; #a1a1aa; #34d399; #fef3c7; #7f1d1d; #000000';

/**
 * Shoelace-powered neutral shadcn-style inspector panel for Photo, Calendar, Overlays, and Export.
 */
export class InspectorPanel extends LitElement {
	static properties = {
		store: { attribute: false },
		lang: { type: String },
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
			background: var(--app-surface);
			color: var(--app-text);
			font-family: var(--sl-font-sans);
			font-size: var(--sl-font-size-small);
			overflow: hidden;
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

		sl-tab-group {
			height: 100%;
			display: flex;
			flex-direction: column;
			--indicator-color: var(--app-text);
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
			color: var(--app-muted);
		}

		sl-tab[active]::part(base) {
			color: var(--app-text);
			font-weight: 600;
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
			gap: 0.6rem;
		}

		.section-title {
			font-size: 0.72rem;
			font-weight: 600;
			text-transform: uppercase;
			letter-spacing: 0.06em;
			color: var(--app-muted);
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
			background: var(--app-elevated);
			border: 1px solid var(--app-border);
			border-radius: var(--sl-border-radius-medium);
			padding: 0.4rem 0;
			font-size: 1.25rem;
			cursor: pointer;
			line-height: 1.2;
		}

		.emoji-btn:hover {
			border-color: var(--app-muted);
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
			background: var(--app-elevated);
			border: 1px solid var(--app-border);
			cursor: pointer;
			gap: 0.5rem;
		}

		.layer-item.selected {
			border-color: var(--app-text);
		}

		.layer-label {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.muted {
			color: var(--app-muted);
			font-size: 0.78rem;
			line-height: 1.35;
		}

		.highlight-box {
			display: flex;
			flex-direction: column;
			gap: 0.6rem;
			padding: 0.65rem;
			border-radius: var(--sl-border-radius-medium);
			background: var(--app-elevated);
			border: 1px solid var(--app-border);
		}

		.mini-day-grid {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 0.25rem;
		}

		.mini-day-btn {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			height: 1.75rem;
			border-radius: 6px;
			border: 1px solid var(--app-border);
			background: var(--app-surface);
			color: var(--app-text);
			font: inherit;
			font-size: 0.72rem;
			font-weight: 600;
			cursor: pointer;
			padding: 0;
		}

		.mini-day-btn:hover {
			border-color: var(--app-muted);
		}

		.mini-day-btn.highlighted {
			border-width: 2px;
			font-weight: 700;
		}

		.mini-day-dot {
			position: absolute;
			bottom: 2px;
			width: 4px;
			height: 4px;
			border-radius: 999px;
		}

		sl-range::part(form-control-label),
		sl-select::part(form-control-label),
		sl-input::part(form-control-label),
		sl-textarea::part(form-control-label) {
			font-size: 0.78rem;
			color: var(--app-muted);
		}
	`;

	constructor() {
		super();
		this.store = null;
		this.lang = 'vi';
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

	_t(key, ...args) {
		return t(this.lang, key, ...args);
	}

	_openPhotoPicker() {
		this.renderRoot.querySelector('#photo-file-input')?.click();
	}

	_openOverlayImagePicker() {
		this.renderRoot.querySelector('#overlay-image-input')?.click();
	}

	_onPhotoFileSelected(event) {
		const file = event.target.files?.[0];
		if (file) {
			this.dispatchEvent(
				new CustomEvent('photo-file-selected', { detail: { file }, bubbles: true, composed: true })
			);
		}
		event.target.value = '';
	}

	_onOverlayImageSelected(event) {
		const file = event.target.files?.[0];
		if (file) {
			this.dispatchEvent(
				new CustomEvent('overlay-image-selected', { detail: { file }, bubbles: true, composed: true })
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
		const tr = photo.transform;
		const f = photo.filter;

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">${this._t('photoSource')}</h3>
					<input
						id="photo-file-input"
						type="file"
						accept="image/*"
						hidden
						@change=${this._onPhotoFileSelected}
					/>
					<sl-button variant="primary" size="medium" @click=${this._openPhotoPicker}>
						<sl-icon slot="prefix" name="image"></sl-icon>
						${photo.assetId ? this._t('replacePhoto') : this._t('choosePhoto')}
					</sl-button>
					${
						!photo.assetId
							? html`
									<sl-button
										size="small"
										outline
										@click=${() =>
											this.store.update((draft) => {
												draft.canvas.backdrop = createRandomBackdrop();
											})}
									>
										<sl-icon slot="prefix" name="shuffle"></sl-icon>
										${this._t('shuffleBackdrop')}
									</sl-button>
								`
							: ''
					}
					${photo.fileName ? html`<span class="muted">${photo.fileName}</span>` : ''}
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('wallpaperSize')}</h3>
					<sl-select
						hoist
						size="small"
						.value=${canvas.presetId}
						@sl-change=${(e) => {
							const preset = getPresetById(CANVAS_PRESETS, e.target.value);
							this.store.update((draft) => {
								const wasPortrait = draft.canvas.height > draft.canvas.width;
								const isPortrait = preset.height > preset.width;
								draft.canvas.presetId = preset.id;
								draft.canvas.width = preset.width;
								draft.canvas.height = preset.height;

								const cal = draft.layers.find((l) => l.type === 'calendar');
								if (cal && wasPortrait !== isPortrait) {
									if (cal.config.layout === 'horizontal') {
										cal.rotation = isPortrait ? 90 : 0;
										cal.x = isPortrait ? 0.84 : 0.5;
										cal.y = isPortrait ? 0.5 : 0.84;
										cal.width = isPortrait ? 0.84 : 0.88;
									} else {
										cal.rotation = 0;
										cal.width = isPortrait ? 0.86 : 0.36;
										cal.x = isPortrait ? 0.5 : 0.72;
										cal.y = isPortrait ? 0.64 : 0.5;
									}
								}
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
						${this._t('safeArea')}
					</sl-switch>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('reframe')}</h3>
					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							variant=${tr.fitMode === 'cover' ? 'primary' : 'default'}
							?outline=${tr.fitMode !== 'cover'}
							@click=${() => this.store.update((d) => (d.photo.transform.fitMode = 'cover'))}
						>
							${this._t('fillCover')}
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							variant=${tr.fitMode === 'contain' ? 'primary' : 'default'}
							?outline=${tr.fitMode !== 'contain'}
							@click=${() => this.store.update((d) => (d.photo.transform.fitMode = 'contain'))}
						>
							${this._t('fitContain')}
						</sl-button>
					</div>
					<sl-range
						label="${this._t('zoom')} (${Math.round(tr.scale * 100)}%)"
						min="0.4"
						max="2.5"
						step="0.02"
						.value=${tr.scale}
						@sl-input=${(e) =>
							this.store.update((d) => (d.photo.transform.scale = Number(e.target.value)), {
								recordHistory: false,
							})}
					></sl-range>
					<sl-range
						label="${this._t('rotation')} (${tr.rotation}°)"
						min="-180"
						max="180"
						step="1"
						.value=${tr.rotation}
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
							${this._t('flipH')}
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
							${this._t('reset')}
						</sl-button>
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('artFilter')}</h3>
					<div class="chip-grid">
						${ART_FILTER_PRESETS.map(
							(preset) => html`
								<sl-button
									size="small"
									variant=${f.presetId === preset.id ? 'primary' : 'default'}
									?outline=${f.presetId !== preset.id}
									@click=${() => this.store.update((d) => (d.photo.filter.presetId = preset.id))}
								>
									${this._t(preset.labelKey)}
								</sl-button>
							`
						)}
					</div>
					<sl-range
						label="${this._t('brightness')} (${Math.round(f.adjustments.brightness * 100)}%)"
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
						label="${this._t('backgroundBlur')} (${f.adjustments.blur}px)"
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
						label="${this._t('vignette')} (${Math.round(f.adjustments.vignette * 100)}%)"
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
				if (cal) mutator(cal, draft);
			},
			{ recordHistory }
		);
	}

	_applyCalendarLayout(layout) {
		this._updateCalendar((c, draft) => {
			c.config.layout = layout;
			const isPortrait = draft.canvas.height > draft.canvas.width;
			if (layout === 'horizontal') {
				if (isPortrait) {
					// On mobile portrait, rotate 90° clockwise to lay down the right vertical edge
					c.rotation = 90;
					c.x = 0.84;
					c.y = 0.5;
					c.width = 0.84;
				} else {
					c.rotation = 0;
					c.x = 0.5;
					c.y = 0.84;
					c.width = 0.88;
				}
			} else {
				c.rotation = 0;
				c.width = isPortrait ? 0.86 : 0.36;
				c.x = isPortrait ? 0.5 : 0.72;
				c.y = isPortrait ? 0.64 : 0.5;
			}
		});
	}

	_renderCalendarTab() {
		const cal = this._calendarLayer;
		if (!cal) return '';
		const { config } = cal;
		const { style } = config;
		const hasPalette = Boolean(this.store.doc.photo.palette);
		const highlights = config.highlights || {};
		const highlightCount = Object.keys(highlights).length;
		const isHighlightMode = Boolean(this.store.highlightEditMode);
		const brush = this.store.highlightBrush;
		const daysInMonth = new Date(config.year, config.month, 0).getDate();

		return html`
			<div class="stack">
				<div class="section">
					<h3 class="section-title">${this._t('monthAndLunar')}</h3>
					<div class="row">
						<sl-select
							hoist
							size="small"
							label=${this._t('month')}
							style="flex:1"
							.value=${String(config.month)}
							@sl-change=${(e) => this._updateCalendar((c) => (c.config.month = Number(e.target.value)))}
						>
							${Array.from({ length: 12 }, (_, i) => i + 1).map(
								(m) => html`<sl-option value=${String(m)}>${this._t('monthLabel', m)}</sl-option>`
							)}
						</sl-select>
						<sl-input
							size="small"
							label=${this._t('year')}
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
						.checked=${config.showTitle !== false}
						@sl-change=${(e) => this._updateCalendar((c) => (c.config.showTitle = e.target.checked))}
					>
						${this._t('showTitle')}
					</sl-switch>

					<sl-switch
						size="small"
						.checked=${config.showLunar}
						@sl-change=${(e) => this._updateCalendar((c) => (c.config.showLunar = e.target.checked))}
					>
						${this._t('showLunar')}
					</sl-switch>

					<sl-switch
						size="small"
						.checked=${config.showCanChi}
						?disabled=${!config.showLunar || config.showTitle === false}
						@sl-change=${(e) => this._updateCalendar((c) => (c.config.showCanChi = e.target.checked))}
					>
						${this._t('showCanChi')}
					</sl-switch>

					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.weekStart === 'mon' ? 'primary' : 'default'}
							?outline=${config.weekStart !== 'mon'}
							@click=${() => this._updateCalendar((c) => (c.config.weekStart = 'mon'))}
						>
							${this._t('monStart')}
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.weekStart === 'sun' ? 'primary' : 'default'}
							?outline=${config.weekStart !== 'sun'}
							@click=${() => this._updateCalendar((c) => (c.config.weekStart = 'sun'))}
						>
							${this._t('sunStart')}
						</sl-button>
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('dateHighlighter')}</h3>
					${
						!isHighlightMode
							? html`
									<div class="row">
										<sl-button
											size="small"
											style="flex:1"
											outline
											@click=${() => this.store.setHighlightEditMode(true)}
										>
											<sl-icon slot="prefix" name="highlighter"></sl-icon>
											${this._t('editHighlights')}
										</sl-button>
										${
											highlightCount > 0
												? html`
														<sl-button
															size="small"
															variant="danger"
															outline
															@click=${() => this.store.clearDateHighlights()}
														>
															${this._t('highlightClearAll')}
														</sl-button>
													`
												: ''
										}
									</div>
									${
										highlightCount > 0
											? html`<span class="muted"
													>${this._t('highlightCount', highlightCount)}</span
												>`
											: ''
									}
								`
							: html`
									<div class="highlight-box">
										<span class="muted">${this._t('highlightHint')}</span>

										<div class="section">
											<span class="muted">${this._t('highlightEffect')}</span>
											<div class="chip-grid">
												${HIGHLIGHT_EFFECTS.map(
													(eff) => html`
														<sl-button
															size="small"
															variant=${brush.effect === eff.id ? 'primary' : 'default'}
															?outline=${brush.effect !== eff.id}
															@click=${() => this.store.setHighlightBrush({ effect: eff.id })}
														>
															${this._t(eff.labelKey)}
														</sl-button>
													`
												)}
											</div>
										</div>

										<div class="row-between">
											<span>${this._t('highlightColor')}</span>
											<sl-color-picker
												hoist
												size="small"
												swatches=${COLOR_SWATCHES}
												.value=${brush.color}
												@sl-input=${(e) => this.store.setHighlightBrush({ color: e.target.value })}
											></sl-color-picker>
										</div>

										<div
											class="mini-day-grid"
											role="group"
											aria-label=${this._t('dateHighlighter')}
										>
											${Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
												const entry = highlights[String(day)];
												return html`
													<button
														type="button"
														class="mini-day-btn ${entry ? 'highlighted' : ''}"
														style=${entry ? `border-color: ${entry.color};` : ''}
														aria-pressed=${String(Boolean(entry))}
														@click=${() => this.store.toggleDateHighlight(day)}
													>
														${day}
														${
															entry
																? html`<span
																		class="mini-day-dot"
																		style="background: ${entry.color}"
																	></span>`
																: ''
														}
													</button>
												`;
											})}
										</div>

										<div class="row">
											<sl-button
												size="small"
												variant="primary"
												style="flex:1"
												@click=${() => this.store.setHighlightEditMode(false)}
											>
												${this._t('highlightSave')}
											</sl-button>
											${
												highlightCount > 0
													? html`
															<sl-button
																size="small"
																variant="danger"
																outline
																@click=${() => this.store.clearDateHighlights()}
															>
																${this._t('highlightClearAll')}
															</sl-button>
														`
													: ''
											}
										</div>
									</div>
								`
					}
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('calendarLayout')}</h3>
					<div class="row">
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.layout !== 'horizontal' ? 'primary' : 'default'}
							?outline=${config.layout === 'horizontal'}
							@click=${() => this._applyCalendarLayout('grid')}
						>
							${this._t('layoutGrid')}
						</sl-button>
						<sl-button
							size="small"
							style="flex:1"
							variant=${config.layout === 'horizontal' ? 'primary' : 'default'}
							?outline=${config.layout !== 'horizontal'}
							@click=${() => this._applyCalendarLayout('horizontal')}
						>
							${this._t('layoutHorizontal')}
						</sl-button>
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('stylePreset')}</h3>
					<div class="chip-grid">
						${CALENDAR_STYLE_PRESETS.map(
							(preset) => html`
								<sl-button
									size="small"
									variant=${config.stylePresetId === preset.id ? 'primary' : 'default'}
									?outline=${config.stylePresetId !== preset.id}
									@click=${() => {
										this._updateCalendar((c, draft) => {
											c.config.stylePresetId = preset.id;
											c.config.style = { ...preset.style };
											c.config.blendWithPhoto = preset.adaptiveColor;
											if (preset.adaptiveColor && draft.photo.palette) {
												applyPaletteToCalendar(c, draft.photo.palette);
											}
										});
										this._loadFontAndRedraw(preset.style.fontFamily);
									}}
								>
									${this._t(preset.labelKey)}
								</sl-button>
							`
						)}
					</div>
					<sl-switch
						size="small"
						.checked=${Boolean(config.blendWithPhoto)}
						@sl-change=${(e) => {
							const enabled = e.target.checked;
							this._updateCalendar((c, draft) => {
								c.config.blendWithPhoto = enabled;
								if (enabled && draft.photo.palette) {
									applyPaletteToCalendar(c, draft.photo.palette);
								} else if (!enabled) {
									const preset = getPresetById(CALENDAR_STYLE_PRESETS, c.config.stylePresetId);
									c.config.style = { ...preset.style };
								}
							});
						}}
					>
						${this._t('blendWithPhoto')}${hasPalette ? '' : ''}
					</sl-switch>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('typographyAndStyle')}</h3>
					<sl-select
						hoist
						size="small"
						label=${this._t('font')}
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
						label="${this._t('calendarSize')} (${Math.round(cal.width * 100)}%)"
						min="0.2"
						max="0.96"
						step="0.01"
						.value=${cal.width}
						@sl-input=${(e) => this._updateCalendar((c) => (c.width = Number(e.target.value)), false)}
					></sl-range>

					<sl-range
						label="${this._t('lunarFontSize')} (${Math.round((style.lunarFontScale ?? 1) * 100)}%)"
						min="0.6"
						max="1.6"
						step="0.05"
						?disabled=${!config.showLunar}
						.value=${style.lunarFontScale ?? 1}
						@sl-input=${(e) =>
							this._updateCalendar(
								(c) => (c.config.style.lunarFontScale = Number(e.target.value)),
								false
							)}
					></sl-range>

					<sl-range
						label="${this._t('cardOpacity')} (${Math.round((style.surfaceOpacity ?? 0) * 100)}%)"
						min="0"
						max="1"
						step="0.02"
						.value=${style.surfaceOpacity ?? 0}
						@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.surfaceOpacity = Number(e.target.value)), false)}
					></sl-range>

					<sl-range
						label="${this._t('cardBlur')} (${Math.round(style.backdropBlur ?? 0)}px)"
						min="0"
						max="40"
						step="1"
						.value=${style.backdropBlur ?? 0}
						@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.backdropBlur = Number(e.target.value)), false)}
					></sl-range>

					<sl-range
						label="${this._t('cornerRadius')} (${style.borderRadius ?? 0})"
						min="0"
						max="120"
						step="2"
						.value=${style.borderRadius ?? 0}
						@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.borderRadius = Number(e.target.value)), false)}
					></sl-range>

					<div class="row-between">
						<span>${this._t('textColor')}</span>
						<sl-color-picker
							hoist
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.textColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.textColor = e.target.value), false)}
						></sl-color-picker>
					</div>
					<div class="row-between">
						<span>${this._t('lunarColor')}</span>
						<sl-color-picker
							hoist
							opacity
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.lunarColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.lunarColor = e.target.value), false)}
						></sl-color-picker>
					</div>
					<div class="row-between">
						<span>${this._t('accentColor')}</span>
						<sl-color-picker
							hoist
							size="small"
							swatches=${COLOR_SWATCHES}
							.value=${style.accentColor}
							@sl-input=${(e) => this._updateCalendar((c) => (c.config.style.accentColor = e.target.value), false)}
						></sl-color-picker>
					</div>
					<div class="row-between">
						<span>${this._t('surfaceColor')}</span>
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
					<h3 class="section-title">${this._t('selectedLayer')} · ${layer.type}</h3>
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
						${this._t('delete')}
					</sl-button>
				</div>

				${
					layer.type === 'text'
						? html`
								<sl-textarea
									size="small"
									rows="2"
									placeholder=${this._t('textPlaceholder')}
									help-text=${this._t('textHint')}
									.value=${layer.content}
									@sl-input=${(e) => updateLayer((l) => (l.content = e.target.value), false)}
								></sl-textarea>
								<sl-select
									hoist
									size="small"
									label=${this._t('font')}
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
									label="${this._t('fontSize')} (${layer.fontSize}px)"
									min="16"
									max="240"
									.value=${layer.fontSize}
									@sl-input=${(e) => updateLayer((l) => (l.fontSize = Number(e.target.value)), false)}
								></sl-range>
								<div class="row-between">
									<span>${this._t('textColor')}</span>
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
									label="${this._t('size')} (${layer.size}px)"
									min="24"
									max="320"
									.value=${layer.size}
									@sl-input=${(e) => updateLayer((l) => (l.size = Number(e.target.value)), false)}
								></sl-range>
							`
						: ''
				}
				${
					layer.type === 'image'
						? html`
								<sl-range
									label="${this._t('imageWidth')} (${Math.round((layer.width ?? 0.22) * 100)}%)"
									min="0.06"
									max="0.95"
									step="0.01"
									.value=${layer.width ?? 0.22}
									@sl-input=${(e) => updateLayer((l) => (l.width = Number(e.target.value)), false)}
								></sl-range>
								<sl-range
									label="${this._t('opacity')} (${Math.round((layer.opacity ?? 1) * 100)}%)"
									min="0.1"
									max="1"
									step="0.02"
									.value=${layer.opacity ?? 1}
									@sl-input=${(e) => updateLayer((l) => (l.opacity = Number(e.target.value)), false)}
								></sl-range>
								<sl-switch
									size="small"
									.checked=${Boolean(layer.shadow)}
									@sl-change=${(e) => updateLayer((l) => (l.shadow = e.target.checked))}
								>
									${this._t('dropShadow')}
								</sl-switch>
							`
						: ''
				}

				<sl-range
					label="${this._t('rotation')} (${layer.rotation}°)"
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
					<h3 class="section-title">${this._t('addText')}</h3>
					<sl-button
						size="small"
						@click=${() => this._addLayer(createTextLayer(this.lang === 'en' ? 'Happy New Year 🌸' : 'Chúc Mừng Năm Mới 🌸'))}
					>
						<sl-icon slot="prefix" name="fonts"></sl-icon>
						${this._t('addTextBtn')}
					</sl-button>
					<span class="muted">${this._t('textHint')}</span>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('frequentEmoji')}</h3>
					<div class="emoji-grid">
						${FREQUENT_EMOJIS.map(
							(emoji) => html`
								<button class="emoji-btn" @click=${() => this._addLayer(createEmojiLayer(emoji))}>
									${emoji}
								</button>
							`
						)}
					</div>
				</div>

				<div class="section">
					<h3 class="section-title">${this._t('insertImage')}</h3>
					<input
						id="overlay-image-input"
						type="file"
						accept="image/png,image/webp,image/svg+xml,image/*"
						hidden
						@change=${this._onOverlayImageSelected}
					/>
					<sl-button size="small" outline @click=${this._openOverlayImagePicker}>
						<sl-icon slot="prefix" name="file-earmark-image"></sl-icon>
						${this._t('insertImageBtn')}
					</sl-button>
					<span class="muted">${this._t('insertImageHint')}</span>
				</div>

				${this._renderSelectedLayerControls(selected)}

				<div class="section">
					<h3 class="section-title">${this._t('layers')} (${layers.length})</h3>
					${layers.map(
						(layer) => html`
							<div
								class="layer-item ${layer.id === this.store.selectedLayerId ? 'selected' : ''}"
								@click=${() => this.store.setSelectedLayer(layer.id)}
							>
								<span class="layer-label">
									${
										layer.type === 'calendar'
											? `📅 ${this._t('layerCalendar')}`
											: layer.type === 'text'
												? `T ${layer.content.slice(0, 20)}`
												: layer.type === 'emoji'
													? `${layer.emoji} ${this._t('layerEmoji')}`
													: `🖼️ ${layer.fileName || this._t('layerImage')}`
									}
								</span>
								<sl-switch
									size="small"
									.checked=${layer.visible}
									@click=${(e) => e.stopPropagation()}
									@sl-change=${(e) =>
										this.store.update((draft) => {
											const target = draft.layers.find((l) => l.id === layer.id);
											if (target) target.visible = e.target.checked;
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
					<h3 class="section-title">${this._t('outputResolution')}</h3>
					<div class="muted">${width} × ${height} px (${this._t('nativeResolution')})</div>

					<sl-select
						hoist
						size="small"
						label=${this._t('format')}
						.value=${this._exportFormat}
						@sl-change=${(e) => (this._exportFormat = e.target.value)}
					>
						<sl-option value="image/png">${this._t('formatPng')}</sl-option>
						<sl-option value="image/jpeg">${this._t('formatJpeg')}</sl-option>
						<sl-option value="image/webp">${this._t('formatWebp')}</sl-option>
					</sl-select>

					${
						this._exportFormat !== 'image/png'
							? html`
									<sl-range
										label="${this._t('quality')} (${Math.round(this._exportQuality * 100)}%)"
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
						${this._t('downloadWallpaper')}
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
										${this._t('shareWallpaper')}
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
				<sl-tab slot="nav" panel="photo" ?active=${this.activeTab === 'photo'}>${this._t('tabPhoto')}</sl-tab>
				<sl-tab slot="nav" panel="calendar" ?active=${this.activeTab === 'calendar'}
					>${this._t('tabCalendar')}</sl-tab
				>
				<sl-tab slot="nav" panel="overlays" ?active=${this.activeTab === 'overlays'}
					>${this._t('tabOverlays')}</sl-tab
				>
				<sl-tab slot="nav" panel="export" ?active=${this.activeTab === 'export'}
					>${this._t('tabExport')}</sl-tab
				>

				<sl-tab-panel name="photo">${this._renderPhotoTab()}</sl-tab-panel>
				<sl-tab-panel name="calendar">${this._renderCalendarTab()}</sl-tab-panel>
				<sl-tab-panel name="overlays">${this._renderOverlaysTab()}</sl-tab-panel>
				<sl-tab-panel name="export">${this._renderExportTab()}</sl-tab-panel>
			</sl-tab-group>
		`;
	}
}

customElements.define(ELEMENT_NAME, InspectorPanel);
