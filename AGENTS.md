# AGENTS.md

This file provides guidance to coding agents (including Claude Code) when working with code in this repository. (`CLAUDE.md` is a symlink to this file.)

## Project Overview

**amlich.app** — A Vietnamese Lunisolar Calendar Progressive Web App hosted at https://amlich.app on Cloudflare Pages. Built with vanilla JS custom elements, Lit web components, Vite 8, Tailwind CSS v4, and a Cloudflare Pages Function for `curl`/AI-agent terminal & Markdown output.

## Toolchain & Commands

- **Node.js:** v24+ (see `.nvmrc` and `engines.node`)
- **Package manager:** `pnpm` v12+ (pinned via `packageManager` in `package.json`; build script approvals in `pnpm-workspace.yaml`)
- **Dev server:** `pnpm dev` (Vite dev server on port 8080)
- **Build:** `pnpm build` (production bundle → `dist/`)
- **Preview build:** `pnpm preview` (serves built `dist/` locally)
- **Tests:** `pnpm test` (Vitest 5 across `src/**/*.test.{js,ts}` and `functions/**/*.test.{js,ts}`)
- **Lint:** `pnpm lint` (`oxlint src/`, configured in `.oxlintrc.json`)
- **Format:** `pnpm format` / `pnpm format:check` (`oxfmt src/`, configured in `.oxfmtrc.json`)
- **CLI renderer check:** `./testcli.sh [--mode plain|markdown] [--date YYYY-MM-DD|lYYYY-MM-DD]`

## Cloudflare & Deployment (`cf` CLI)

When interacting with Cloudflare, always use the **`cf` CLI** (`pnpm exec cf ...` or global `cf`), not `wrangler`.

- **Hosting:** Cloudflare Pages project `amlich-app` (`https://amlich.app`, `amlich-app.pages.dev`)
- **Git CI/CD:** Pushes to `main` auto-build (`pnpm build`) and deploy `dist/` + `functions/`
- **Common `cf` commands:**
  - `pnpm exec cf pages get amlich-app` — inspect Pages project settings
  - `pnpm exec cf pages deployments list amlich-app` — list recent deployments
  - `pnpm exec cf pages deploy dist` — manual direct upload deployment
  - `pnpm exec cf cli search "<query>"` — discover Cloudflare CLI commands

## Architecture

### Entry Points (Vite 8 multi-page app)

- `src/index.html` — Main calendar page (uses `<lunar-cal>` custom element)
- `src/wallpaper-maker/index.html` — Calendar wallpaper maker tool (uses Lit components + Shoelace UI)

Vite root is `src/`, static assets live in `public/`, and builds output to `dist/`.

### Custom Elements

- **`<lunar-cal>`** (`src/ce/lunar-cal.js`) — Main calendar component. Vanilla JS custom element using `plain-tag` for tagged template syntax highlighting. Self-contained with shadow DOM styles. Accepts attributes: `details-visible`, `initial-date`, `timezone`, `theme` (`auto` | `light` | `dark`). Public holidays passed via `<datalist slot="public-holidays">`. Emits `date-selected` event when date changes. Public getter: `selectedDate`; method: `setSelectedDate(date)`. Component is pure (no URL manipulation).
- **`<cal-display>`** (`src/ce/cal-display.js`) — Lit-based calendar display for wallpaper maker. Attributes: `month`, `year`, `start-week-on`.
- **`<wallpaper-display>`** (`src/ce/wallpaper-display.js`) — Lit-based wallpaper canvas with image upload via `@github/file-attachment-element`.

### Core Library & Pages Function

- `src/lib/amlich.js` — Lunisolar calendar algorithm (by Ho Ngoc Duc). Handles solar-to-lunar date conversion using Julian day calculations. Exports `convertSolar2Lunar`, `convertLunar2Solar`, and `getLunarDayInfo`.
- `src/lib/cli-calendar.js` — Renders ANSI/plain-text and Markdown calendars for terminal clients and AI agents.
- `functions/[[path]].js` — Cloudflare Pages Function intercepting requests from `curl`, `wget`, and AI agents (or `Accept: text/markdown` / `text/plain`) to return terminal/Markdown calendar views; browser requests fall through to static assets via `env.ASSETS.fetch(request)`.

### Styling

- **Tailwind CSS v4** via `@tailwindcss/vite` (CSS-first config; no `tailwind.config.js` or `postcss.config.js`)
- **Main page:** `src/css/base.css` (wrapped in `@layer base` with `@reference './index.css'`) + `src/css/index.css` (`tailwindcss/theme.css` + `tailwindcss/utilities.css` without preflight, class-based dark mode via `@custom-variant dark`)
- **Wallpaper maker:** `src/wallpaper-maker/styles.css` (Tailwind v4 without preflight) + Shoelace component themes (`light.css`/`dark.css` copied to `public/css/shoelace/`)
- **Custom elements:** Scoped styles within shadow DOM (CSS-in-JS via tagged templates)

### Key Patterns

- Shoelace icon assets and themes are copied from `node_modules` to `public/` via `rollup-plugin-copy` at build time
- HTML/CSS template literals are minified with `rollup-plugin-minify-template-literals` v2 (`minifyTemplateLiterals({ exclude: /node_modules/ })`)
- PWA support via `vite-plugin-pwa` v2 with `registerType: 'autoUpdate'` and `navigateFallbackDenylist` for `.txt`/`.json`/`.xml`
- Theme toggle cycles `auto` → `light` → `dark`, toggling `.dark`/`.light` on `<html>` and propagating `theme` attribute to `<lunar-cal>`
- `plain-tag` is used in `lunar-cal.js` as a no-op tagged template for editor syntax highlighting (`html`` ` and `css`` ` tags); Lit components use Lit's own tagged templates

### URL Handling & Deep Linking

- **SPA routing:** `public/_redirects` (Cloudflare Pages) routes all paths to `index.html`
- **URL patterns:**
  - Solar date: `/YYYY-MM-DD` (e.g., `/2025-04-26`)
  - Lunar date: `/lYYYY-MM-DD` or `/LYYYY-MM-DD` (e.g., `/l2026-10-03` for lunar 10/3/2026)
- **Architecture:** URL logic lives in `src/index.html` wrapper script, not in the component
  - On load: Parses URL path (solar or lunar) → converts lunar to solar if needed → sets `initial-date` attribute on `<lunar-cal>`
  - On selection: Listens for `date-selected` event → updates history with `pushState`/`replaceState` (always uses solar format)
  - On navigation: Listens for `popstate` → parses URL (solar or lunar) → calls `setSelectedDate()` to update component
- **Component communication:** Component emits `date-selected` event with date details; wrapper reads `selectedDate` property
- **Conversion:** Uses `convertLunar2Solar` from `amlich.js` to convert lunar dates to solar dates with timezone support (UTC+7 for Vietnam)
