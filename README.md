# amlich.app

Code for <a href="https://amlich.app">amlich.app</a> (Vietnamese Lunisolar Calendar PWA)

## Requirements

- **Node.js** 24+ (see `.nvmrc`)
- **pnpm** 12+ (`corepack enable` or `npm i -g pnpm`)

## Developing

### Web Calendar (`src/index.html`)

```bash
pnpm install      # Install dependencies
pnpm dev          # Start Vite dev server on port 8080
pnpm build        # Build for production → dist/
pnpm preview      # Preview the built site locally
pnpm test         # Run unit tests (Vitest)
pnpm lint         # Lint source files (oxlint)
pnpm format       # Format source files (oxfmt)
pnpm format:check # Check formatting without writing
```

**Deep Linking & URL Navigation**

The calendar supports bookmarkable URLs for specific solar and lunar dates:

```
https://amlich.app/                  # Today's date
https://amlich.app/2025-04-26        # Solar date: April 26, 2025
https://amlich.app/l2026-10-03       # Lunar date: 3 Tháng 10, 2026
```

- When you select a date in the calendar, the URL updates automatically
- Browser back/forward buttons navigate through previously viewed dates
- URLs are shareable and load the specific date on initial page load

### Curl/CLI Feature (`functions/[[path]].js`)

Test the calendar output locally:

```bash
# Run the rendering and routing tests
pnpm test

# Or simulate curl / markdown output directly:
./testcli.sh
./testcli.sh --date 2026-04-08
./testcli.sh --mode markdown --date l2026-10-03
```

### Deployment (Cloudflare Pages & `cf` CLI)

This project is deployed on Cloudflare Pages (`amlich-app`) and uses the unified **[Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/)** instead of `wrangler`:

```bash
git push origin main              # Cloudflare Pages auto-deploys; curl amlich.app works immediately

# Inspect project or deployments via cf CLI:
pnpm exec cf pages get amlich-app
pnpm exec cf pages deployments list amlich-app
pnpm exec cf pages deploy dist
```

**Test live:**

```bash
curl amlich.app                   # Current month + today
curl amlich.app/2026-04-08        # Specific solar date
curl amlich.app/l2026-10-03       # Specific lunar date (tháng 10, ngày 3, năm 2026)
curl -H 'Accept: text/markdown' https://amlich.app  # Markdown output for AI agents
wget -qO- https://amlich.app      # wget also gets ANSI colors
```

## `<lunar-cal>` Custom Element

Example:

```html
<lunar-cal timezone="07:00" initial-date="2024-09-02" details-visible>
	<h1>Âm Lịch Việt Nam</h1>
	<datalist slot="public-holidays">
		<!-- additional public holidays which are not fixed and dependant on the govement's decision -->
		<option value="LUNAR--12-29">🌸 29 Tháng Chạp 🌸</option>
		<option value="LUNAR--01-04">🌸 Mùng 4 Tết Nguyên Đán 🌸</option>
		<option value="LUNAR--01-05">🌸 Mùng 5 Tết Nguyên Đán 🌸</option>
		<option value="SOLAR--09-03">🇻🇳 Lễ Quốc Khánh 🇻🇳</option>
		<option value="SOLAR--12-25">🎄 Lễ Giáng Sinh 🎄</option>
	</datalist>
</lunar-cal>
```

### Customizable Attributes

These attributes are optional:

- `details-visible`: (Boolean attribute) If set, the today's details will be visible.
- `initial-date`: Initial date and month for the calendar. A `Date()` parsable string. (Eg: `2024-01-01`, `2025-12-25`)
- `timezone`: Timezone to calculate the lunar date. (Eg: `7`, `+08:00`, `-05:00`)
- `theme`: Color scheme mode (`auto`, `light`, or `dark`).

## Features and Road map

- [x] Monthly view Lunisolar calendar
- [x] Details view of today and selected date
- [x] `<lunar-cal>` custom element (Web component)
- [x] Installable PWA
- [x] `prefers-color-scheme` and manual toggle for dark and light mode
- [x] `curl amlich.app` — ANSI/markdown calendar in terminal (like wttr.in)
- [x] Deep linking & URL navigation — bookmark and share dates
- [ ] Customization demo
- [ ] npm package
- [ ] JS API documentation
- [x] Unit tests (vitest)

## Thanks

- Hồ Ngọc Đức for the original [Lunisolar calendar algorithm](https://web.archive.org/web/20241116025935/https://www.informatik.uni-leipzig.de/~duc/amlich/)
- Álvaro for the initial [grid-based calendar](https://codepen.io/alvarotrigo/pen/bGLpROa)
- Kev Quirk for [Simple CSS](https://github.com/kevquirk/simple.css)

---
© 2026 Trần Trọng Thanh (thanh.im). Apache 2.0 license.
