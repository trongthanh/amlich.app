import { LitElement, css, html } from 'lit';
import { t } from '../i18n.js';

export const ELEMENT_NAME = 'onboarding-guide';

const STEPS = [
	{
		titleKey: 'onboardStep1Title',
		descKey: 'onboardStep1Desc',
		icon: html`<svg
			viewBox="0 0 24 24"
			width="26"
			height="26"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="3" y="3" width="18" height="18" rx="3"></rect>
			<circle cx="8.5" cy="8.5" r="1.5"></circle>
			<path d="m21 15-5-5L5 21"></path>
		</svg>`,
	},
	{
		titleKey: 'onboardStep2Title',
		descKey: 'onboardStep2Desc',
		icon: html`<svg
			viewBox="0 0 24 24"
			width="26"
			height="26"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="3" y="4" width="18" height="18" rx="3"></rect>
			<path d="M16 2v4M8 2v4M3 10h18"></path>
			<circle cx="12" cy="15.5" r="2.2"></circle>
		</svg>`,
	},
	{
		titleKey: 'onboardStep3Title',
		descKey: 'onboardStep3Desc',
		icon: html`<svg
			viewBox="0 0 24 24"
			width="26"
			height="26"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
			<polyline points="7 10 12 15 17 10"></polyline>
			<line x1="12" y1="15" x2="12" y2="3"></line>
		</svg>`,
	},
];

/**
 * First-time onboarding modal overlay guiding new users through photo.amlich.app.
 */
export class OnboardingGuide extends LitElement {
	static properties = {
		open: { type: Boolean, reflect: true },
		lang: { type: String },
		_step: { state: true },
	};

	static styles = css`
		:host {
			display: none;
		}

		:host([open]) {
			display: block;
			position: fixed;
			inset: 0;
			z-index: 1200;
		}

		.backdrop {
			position: fixed;
			inset: 0;
			background: rgba(0, 0, 0, 0.56);
			backdrop-filter: blur(6px);
			-webkit-backdrop-filter: blur(6px);
			display: grid;
			place-items: center;
			padding: 1rem;
		}

		.card {
			width: min(440px, 100%);
			background: var(--app-surface);
			color: var(--app-text);
			border: 1px solid var(--app-border);
			border-radius: 14px;
			box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
			padding: 1.35rem 1.35rem 1.15rem;
			display: flex;
			flex-direction: column;
			gap: 1rem;
			font-family: var(--sl-font-sans);
		}

		.header {
			display: flex;
			align-items: flex-start;
			justify-content: space-between;
			gap: 0.75rem;
		}

		.title {
			margin: 0;
			font-size: 1.05rem;
			font-weight: 700;
			letter-spacing: -0.015em;
			color: var(--app-text);
		}

		.subtitle {
			margin: 0.3rem 0 0;
			font-size: 0.82rem;
			line-height: 1.45;
			color: var(--app-muted);
		}

		.close-btn {
			background: transparent;
			border: 1px solid var(--app-border);
			color: var(--app-muted);
			border-radius: 7px;
			width: 1.8rem;
			height: 1.8rem;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			cursor: pointer;
			flex-shrink: 0;
			font-size: 1rem;
			line-height: 1;
		}

		.close-btn:hover {
			color: var(--app-text);
			border-color: var(--app-muted);
		}

		.step-card {
			background: var(--app-elevated);
			border: 1px solid var(--app-border);
			border-radius: 10px;
			padding: 1rem;
			display: flex;
			gap: 0.85rem;
			align-items: flex-start;
		}

		.step-icon {
			width: 2.6rem;
			height: 2.6rem;
			border-radius: 9px;
			background: var(--app-surface);
			border: 1px solid var(--app-border);
			display: flex;
			align-items: center;
			justify-content: center;
			color: var(--app-text);
			flex-shrink: 0;
		}

		.step-body {
			min-width: 0;
		}

		.step-title {
			margin: 0 0 0.25rem;
			font-size: 0.9rem;
			font-weight: 600;
			color: var(--app-text);
		}

		.step-desc {
			margin: 0;
			font-size: 0.82rem;
			line-height: 1.48;
			color: var(--app-muted);
		}

		.footer {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.75rem;
			padding-top: 0.15rem;
		}

		.dots {
			display: flex;
			align-items: center;
			gap: 0.4rem;
		}

		.dot {
			width: 8px;
			height: 8px;
			border-radius: 999px;
			border: none;
			padding: 0;
			background: var(--app-border);
			cursor: pointer;
			transition:
				width 160ms ease,
				background 160ms ease;
		}

		.dot.active {
			width: 22px;
			background: var(--app-text);
		}

		.actions {
			display: flex;
			align-items: center;
			gap: 0.45rem;
		}

		.btn {
			font: inherit;
			font-size: 0.8rem;
			font-weight: 600;
			border-radius: 8px;
			padding: 0.46rem 0.9rem;
			cursor: pointer;
			border: 1px solid var(--app-border);
			background: transparent;
			color: var(--app-muted);
		}

		.btn:hover {
			color: var(--app-text);
			border-color: var(--app-muted);
		}

		.btn.primary {
			background: var(--app-primary-bg);
			border-color: var(--app-primary-bg);
			color: var(--app-primary-fg);
		}

		.btn.primary:hover {
			background: var(--app-primary-hover);
			border-color: var(--app-primary-hover);
		}
	`;

	constructor() {
		super();
		this.open = false;
		this.lang = 'vi';
		this._step = 0;
		this._onKeyDown = (e) => {
			if (!this.open) return;
			if (e.key === 'Escape') {
				this._finish();
			}
		};
	}

	connectedCallback() {
		super.connectedCallback();
		window.addEventListener('keydown', this._onKeyDown);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		window.removeEventListener('keydown', this._onKeyDown);
	}

	updated(changed) {
		if (changed.has('open') && this.open) {
			this._step = 0;
		}
	}

	_t(key, ...args) {
		return t(this.lang, key, ...args);
	}

	_finish() {
		this.dispatchEvent(new CustomEvent('onboarding-done', { bubbles: true, composed: true }));
	}

	_next() {
		if (this._step < STEPS.length - 1) {
			this._step += 1;
		} else {
			this._finish();
		}
	}

	render() {
		if (!this.open) return '';
		const current = STEPS[this._step] || STEPS[0];
		const isLast = this._step === STEPS.length - 1;

		return html`
			<div
				class="backdrop"
				role="dialog"
				aria-modal="true"
				aria-labelledby="onboard-title"
				@click=${(e) => {
					if (e.target === e.currentTarget) this._finish();
				}}
			>
				<div class="card">
					<div class="header">
						<div>
							<h2 id="onboard-title" class="title">${this._t('onboardTitle')}</h2>
							<p class="subtitle">${this._t('onboardSubtitle')}</p>
						</div>
						<button
							type="button"
							class="close-btn"
							aria-label=${this._t('onboardSkip')}
							@click=${this._finish}
						>
							×
						</button>
					</div>

					<div class="step-card">
						<div class="step-icon">${current.icon}</div>
						<div class="step-body">
							<h3 class="step-title">${this._t(current.titleKey)}</h3>
							<p class="step-desc">${this._t(current.descKey)}</p>
						</div>
					</div>

					<div class="footer">
						<div class="dots" role="tablist" aria-label="Onboarding steps">
							${STEPS.map(
								(_, i) => html`
									<button
										type="button"
										class="dot ${i === this._step ? 'active' : ''}"
										aria-label="Step ${i + 1}"
										aria-selected=${String(i === this._step)}
										@click=${() => (this._step = i)}
									></button>
								`
							)}
						</div>

						<div class="actions">
							${
								!isLast
									? html`<button type="button" class="btn" @click=${this._finish}>
											${this._t('onboardSkip')}
										</button>`
									: ''
							}
							<button type="button" class="btn primary" @click=${this._next}>
								${isLast ? this._t('onboardStart') : this._t('onboardNext')}
							</button>
						</div>
					</div>
				</div>
			</div>
		`;
	}
}

customElements.define(ELEMENT_NAME, OnboardingGuide);
