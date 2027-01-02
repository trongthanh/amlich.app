/**
 * Lightweight English / Vietnamese i18n catalog for photo.amlich.app.
 */

export const SUPPORTED_LANGS = ['vi', 'en'];

const STRINGS = {
	en: {
		appTitle: 'photo.amlich.app',
		undo: 'Undo',
		redo: 'Redo',
		export: 'Export',
		themeToggle: 'Toggle dark / light mode',
		langToggle: 'Switch language',

		// Tabs
		tabPhoto: 'Photo',
		tabCalendar: 'Calendar',
		tabOverlays: 'Overlays',
		tabExport: 'Export',

		// Photo tab
		photoSource: 'Photo Source',
		choosePhoto: 'Choose Photo',
		replacePhoto: 'Replace Photo',
		shuffleBackdrop: 'Shuffle Abstract Background',
		dropHint: 'Drop photo to load',
		wallpaperSize: 'Wallpaper Size',
		safeArea: 'Lock-screen / taskbar safe area',
		reframe: 'Reframe',
		fillCover: 'Fill',
		fitContain: 'Fit',
		zoom: 'Zoom',
		rotation: 'Rotation',
		flipH: 'Flip H',
		reset: 'Reset',
		artFilter: 'Art Filter',
		brightness: 'Brightness',
		backgroundBlur: 'Background Blur',
		vignette: 'Vignette',

		// Calendar tab
		monthAndLunar: 'Month & Lunisolar',
		month: 'Month',
		year: 'Year',
		showTitle: 'Show Month & Year Title',
		showLunar: 'Lunisolar Calendar (Âm Lịch)',
		showCanChi: 'Can Chi Subtitle',
		monStart: 'Mon Start',
		sunStart: 'Sun Start',
		calendarLayout: 'Layout',
		layoutGrid: 'Month Grid',
		layoutHorizontal: 'Linear Strip',
		stylePreset: 'Style Preset',
		blendWithPhoto: 'Match photo colors',
		typographyAndStyle: 'Typography & Style',
		font: 'Font',
		calendarSize: 'Calendar Size',
		lunarFontSize: 'Lunar Date Size',
		cardOpacity: 'Card Opacity',
		cardBlur: 'Background Blur',
		cornerRadius: 'Corner Radius',
		textColor: 'Text Color',
		lunarColor: 'Lunar Color',
		accentColor: 'Accent Color',
		surfaceColor: 'Background Color',

		// Date Highlighter
		dateHighlighter: 'Date Highlighter',
		editHighlights: 'Highlight Dates',
		highlightCount: (n) => `${n} date${n === 1 ? '' : 's'} highlighted`,
		highlightHint: 'Tap dates on the calendar preview or below to highlight them.',
		highlightEffect: 'Highlight Effect',
		highlightColor: 'Highlight Color',
		highlightCircle: 'Stroked Circle',
		highlightRoundedSquare: 'Rounded Square',
		highlightSolidSquare: 'Marker Fill',
		highlightCheck: 'Check Mark ✓',
		highlightTextColor: 'Text Color',
		highlightSave: 'Save & Exit',
		highlightClearAll: 'Clear All',
		highlightBanner: 'Tap dates on the calendar to highlight',

		// Onboarding & Help
		helpTitle: 'Quick Guide',
		canvasHint: 'Drag calendar to move · Drag corner dots to resize',
		onboardTitle: 'Welcome to photo.amlich.app',
		onboardSubtitle:
			'Turn any photo into a Vietnamese lunisolar calendar wallpaper — 100% private in your browser.',
		onboardStep1Title: '1. Pick & Frame Your Photo',
		onboardStep1Desc:
			'Choose, drop, or paste any photo (or shuffle the abstract gradient), then drag or pinch to reframe.',
		onboardStep2Title: '2. Style & Highlight the Calendar',
		onboardStep2Desc:
			'Drag the calendar anywhere, pull the 4 corner dots to resize, try Liquid Glass, or highlight special dates.',
		onboardStep3Title: '3. Add Overlays & Export',
		onboardStep3Desc:
			'Add custom text, emoji, or transparent images, then export full-resolution wallpaper for desktop or mobile.',
		onboardStart: 'Get Started',
		onboardSkip: 'Skip',
		onboardNext: 'Next',

		// Overlays tab
		addText: 'Text Overlay',
		addTextBtn: 'Add Text or Emoji',
		textPlaceholder: 'Type text or emoji… (e.g. Happy New Year 🌸)',
		textHint: 'Tip: You can mix text and emoji together.',
		frequentEmoji: 'Frequently Used Emoji',
		insertImage: 'Insert Image / Sticker',
		insertImageBtn: 'Add Image (PNG / WebP / SVG)',
		insertImageHint: 'Supports transparent PNG, WebP, or SVG icons.',
		selectedLayer: 'Selected',
		delete: 'Delete',
		fontSize: 'Font Size',
		size: 'Size',
		imageWidth: 'Image Width',
		opacity: 'Opacity',
		dropShadow: 'Drop Shadow',
		layers: 'Layers',
		layerCalendar: 'Month Calendar',
		layerEmoji: 'Emoji',
		layerImage: 'Image',

		// Export tab
		outputResolution: 'Output Resolution',
		nativeResolution: 'native resolution',
		format: 'Format',
		formatPng: 'PNG (Lossless)',
		formatJpeg: 'JPEG (Smaller file)',
		formatWebp: 'WebP (Modern)',
		quality: 'Quality',
		downloadWallpaper: 'Download Wallpaper',
		shareWallpaper: 'Share / Save to Photos',

		// Status messages
		statusLoaded: (name) => `Loaded ${name}`,
		statusImageAdded: (name) => `Added ${name}`,
		statusDecodeError: 'Could not decode image file.',
		statusRendering: 'Rendering full-resolution wallpaper…',
		statusShared: 'Shared wallpaper',
		statusSaved: (name) => `Saved ${name}`,
		statusExportFailed: 'Export failed.',

		// Presets
		presetFloatingClean: 'Floating Clean',
		presetMinimalGlass: 'Minimal Glass',
		presetEditorial: 'Editorial',
		presetFilmFrame: 'Film Frame',
		presetHorizontalStrip: 'Desktop Strip',
		presetTraditionalTet: 'Traditional Tết',

		// Filters
		filterNone: 'Original',
		filterFilmWarm: 'Film Warm',
		filterNoirBw: 'Noir B&W',
		filterInkWash: 'Ink Wash',
		filterVintage: 'Vintage',
		filterSoftMatte: 'Soft Matte',
		filterVivid: 'Vivid',
		filterDreamBlur: 'Dream Soft',

		monthLabel: (m) =>
			[
				'January',
				'February',
				'March',
				'April',
				'May',
				'June',
				'July',
				'August',
				'September',
				'October',
				'November',
				'December',
			][m - 1] || `Month ${m}`,
	},
	vi: {
		appTitle: 'photo.amlich.app',
		undo: 'Hoàn tác',
		redo: 'Làm lại',
		export: 'Xuất ảnh',
		themeToggle: 'Chuyển giao diện Sáng / Tối',
		langToggle: 'Đổi ngôn ngữ',

		// Tabs
		tabPhoto: 'Ảnh',
		tabCalendar: 'Lịch',
		tabOverlays: 'Chèn',
		tabExport: 'Xuất ảnh',

		// Photo tab
		photoSource: 'Ảnh nền',
		choosePhoto: 'Chọn ảnh',
		replacePhoto: 'Đổi ảnh khác',
		shuffleBackdrop: 'Đổi nền trừu tượng ngẫu nhiên',
		dropHint: 'Thả ảnh vào đây',
		wallpaperSize: 'Kích thước hình nền',
		safeArea: 'Vùng an toàn đồng hồ / thanh tác vụ',
		reframe: 'Cắt khung & xoay',
		fillCover: 'Lấp đầy',
		fitContain: 'Vừa khung',
		zoom: 'Thu phóng',
		rotation: 'Xoay',
		flipH: 'Lật ngang',
		reset: 'Đặt lại',
		artFilter: 'Bộ lọc nghệ thuật',
		brightness: 'Độ sáng',
		backgroundBlur: 'Làm mờ nền',
		vignette: 'Tối góc',

		// Calendar tab
		monthAndLunar: 'Tháng & Âm lịch',
		month: 'Tháng',
		year: 'Năm',
		showTitle: 'Hiện tiêu đề tháng & năm',
		showLunar: 'Hiện Âm lịch',
		showCanChi: 'Hiện Can Chi',
		monStart: 'Đầu tuần T2',
		sunStart: 'Đầu tuần CN',
		calendarLayout: 'Bố cục lịch',
		layoutGrid: 'Lưới tháng',
		layoutHorizontal: 'Dải ngang',
		stylePreset: 'Mẫu lịch',
		blendWithPhoto: 'Hòa màu theo ảnh nền',
		typographyAndStyle: 'Kiểu chữ & màu sắc',
		font: 'Phông chữ',
		calendarSize: 'Kích thước lịch',
		lunarFontSize: 'Cỡ chữ âm lịch',
		cardOpacity: 'Độ trong suốt nền lịch',
		cardBlur: 'Độ mờ nền lịch',
		cornerRadius: 'Bo góc',
		textColor: 'Màu chữ',
		lunarColor: 'Màu âm lịch',
		accentColor: 'Màu nhấn',
		surfaceColor: 'Màu nền',

		// Date Highlighter
		dateHighlighter: 'Đánh dấu ngày',
		editHighlights: 'Chọn ngày đánh dấu',
		highlightCount: (n) => `Đã đánh dấu ${n} ngày`,
		highlightHint: 'Chạm trực tiếp ngày trên lịch hoặc chọn bên dưới để đánh dấu.',
		highlightEffect: 'Kiểu đánh dấu',
		highlightColor: 'Màu đánh dấu',
		highlightCircle: 'Vòng tròn',
		highlightRoundedSquare: 'Khung bo góc',
		highlightSolidSquare: 'Bút nhớ dòng',
		highlightCheck: 'Dấu tích ✓',
		highlightTextColor: 'Màu chữ',
		highlightSave: 'Lưu & Thoát',
		highlightClearAll: 'Xóa hết',
		highlightBanner: 'Chạm vào ngày trên lịch để đánh dấu',

		// Onboarding & Help
		helpTitle: 'Hướng dẫn nhanh',
		canvasHint: 'Kéo lịch để di chuyển · Kéo 4 chấm góc để đổi kích thước',
		onboardTitle: 'Chào mừng đến photo.amlich.app',
		onboardSubtitle:
			'Tạo hình nền lịch Âm Dương từ ảnh cá nhân — xử lý 100% ngay trên trình duyệt, không tải ảnh lên máy chủ.',
		onboardStep1Title: '1. Chọn ảnh & cắt khung',
		onboardStep1Desc:
			'Tải lên, kéo thả hoặc dán ảnh (hoặc đổi nền trừu tượng), sau đó kéo / chụm tay để căn chỉnh.',
		onboardStep2Title: '2. Tùy chỉnh lịch & đánh dấu ngày',
		onboardStep2Desc:
			'Kéo lịch đến vị trí bất kỳ, kéo 4 chấm góc để phóng to/nhỏ, thử hiệu ứng Kính mờ hoặc đánh dấu ngày quan trọng.',
		onboardStep3Title: '3. Chèn chữ, emoji & xuất ảnh',
		onboardStep3Desc:
			'Chèn chữ, emoji hoặc ảnh nền trong suốt, rồi xuất hình nền sắc nét cho điện thoại hoặc máy tính.',
		onboardStart: 'Bắt đầu ngay',
		onboardSkip: 'Bỏ qua',
		onboardNext: 'Tiếp theo',

		// Overlays tab
		addText: 'Chèn chữ',
		addTextBtn: 'Thêm chữ hoặc emoji',
		textPlaceholder: 'Nhập chữ hoặc emoji… (vd: Chúc Mừng Năm Mới 🌸)',
		textHint: 'Mẹo: Bạn có thể nhập cả chữ và emoji cùng lúc.',
		frequentEmoji: 'Emoji thường dùng',
		insertImage: 'Chèn hình ảnh / nhãn dán',
		insertImageBtn: 'Thêm ảnh (PNG / WebP / SVG)',
		insertImageHint: 'Hỗ trợ ảnh PNG, WebP, SVG nền trong suốt.',
		selectedLayer: 'Đang chọn',
		delete: 'Xóa',
		fontSize: 'Cỡ chữ',
		size: 'Kích thước',
		imageWidth: 'Chiều rộng ảnh',
		opacity: 'Độ rõ',
		dropShadow: 'Đổ bóng',
		layers: 'Các lớp',
		layerCalendar: 'Lịch tháng',
		layerEmoji: 'Emoji',
		layerImage: 'Hình ảnh',

		// Export tab
		outputResolution: 'Độ phân giải xuất',
		nativeResolution: 'độ phân giải gốc',
		format: 'Định dạng',
		formatPng: 'PNG (Không nén)',
		formatJpeg: 'JPEG (Nhẹ hơn)',
		formatWebp: 'WebP (Hiện đại)',
		quality: 'Chất lượng',
		downloadWallpaper: 'Tải hình nền',
		shareWallpaper: 'Chia sẻ / Lưu vào Ảnh',

		// Status messages
		statusLoaded: (name) => `Đã tải ${name}`,
		statusImageAdded: (name) => `Đã chèn ${name}`,
		statusDecodeError: 'Không thể đọc tệp ảnh này.',
		statusRendering: 'Đang xuất hình nền độ phân giải cao…',
		statusShared: 'Đã chia sẻ hình nền',
		statusSaved: (name) => `Đã lưu ${name}`,
		statusExportFailed: 'Xuất ảnh thất bại.',

		// Presets
		presetFloatingClean: 'Trong suốt tinh giản',
		presetMinimalGlass: 'Kính mờ',
		presetEditorial: 'Tạp chí',
		presetFilmFrame: 'Khung phim',
		presetHorizontalStrip: 'Dải ngang Desktop',
		presetTraditionalTet: 'Tết truyền thống',

		// Filters
		filterNone: 'Gốc',
		filterFilmWarm: 'Phim ấm',
		filterNoirBw: 'Đen trắng',
		filterInkWash: 'Thủy mặc',
		filterVintage: 'Cổ điển',
		filterSoftMatte: 'Mờ dịu',
		filterVivid: 'Rực rỡ',
		filterDreamBlur: 'Mơ màng',

		monthLabel: (m) => `Tháng ${m}`,
	},
};

export function getInitialLang() {
	if (typeof window === 'undefined') return 'vi';
	try {
		const saved = window.localStorage?.getItem('amlich-photo-lang');
		if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
	} catch {
		// Ignore storage access errors in strict privacy mode
	}
	return 'vi';
}

export function t(lang, key, ...args) {
	const dict = STRINGS[lang] || STRINGS.en;
	const val = dict[key] ?? STRINGS.en[key] ?? key;
	return typeof val === 'function' ? val(...args) : val;
}
