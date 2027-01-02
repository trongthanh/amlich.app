import { describe, it, expect, vi } from 'vitest';
import {
	isBrowserRequest,
	isCurlRequest,
	isWgetRequest,
	isAiAgentRequest,
	acceptsMarkdown,
	prefersPlainText,
	isStaticFilePath,
	isPhotoHost,
	isWallpaperAliasHost,
	onRequest,
} from './[[path]].js';

function makeRequest(headers = {}) {
	return new Request('https://amlich.app/', { headers });
}

describe('isCurlRequest', () => {
	it('returns true for curl user-agent', () => {
		expect(isCurlRequest(makeRequest({ 'User-Agent': 'curl/8.7.1' }))).toBe(true);
	});

	it('returns true for older curl versions', () => {
		expect(isCurlRequest(makeRequest({ 'User-Agent': 'curl/7.68.0' }))).toBe(true);
	});

	it('returns false for wget', () => {
		expect(isCurlRequest(makeRequest({ 'User-Agent': 'Wget/1.21.3' }))).toBe(false);
	});

	it('returns false for browser', () => {
		expect(isCurlRequest(makeRequest({ 'User-Agent': 'Mozilla/5.0' }))).toBe(false);
	});

	it('returns false for empty user-agent', () => {
		expect(isCurlRequest(makeRequest({}))).toBe(false);
	});
});

describe('isWgetRequest', () => {
	it('returns true for wget user-agent', () => {
		expect(isWgetRequest(makeRequest({ 'User-Agent': 'Wget/1.21.3' }))).toBe(true);
	});

	it('returns true for wget on different platforms', () => {
		expect(isWgetRequest(makeRequest({ 'User-Agent': 'Wget/1.20.3 (linux-gnu)' }))).toBe(true);
	});

	it('returns true for wget -qO- (same user-agent as regular wget)', () => {
		// wget -qO- does not change the UA; this confirms the server cannot distinguish
		expect(isWgetRequest(makeRequest({ 'User-Agent': 'Wget/1.21.3' }))).toBe(true);
	});

	it('returns false for curl', () => {
		expect(isWgetRequest(makeRequest({ 'User-Agent': 'curl/8.7.1' }))).toBe(false);
	});

	it('returns false for browser', () => {
		expect(isWgetRequest(makeRequest({ 'User-Agent': 'Mozilla/5.0' }))).toBe(false);
	});

	it('returns false for empty user-agent', () => {
		expect(isWgetRequest(makeRequest({}))).toBe(false);
	});
});

describe('isBrowserRequest', () => {
	it('returns true when Sec-Fetch-Mode is present', () => {
		expect(isBrowserRequest(makeRequest({ 'Sec-Fetch-Mode': 'navigate' }))).toBe(true);
	});

	it('returns true when Accept includes text/html', () => {
		expect(isBrowserRequest(makeRequest({ 'Accept': 'text/html,application/xhtml+xml' }))).toBe(true);
	});

	it('returns false for curl even with Accept: text/html absent', () => {
		expect(isBrowserRequest(makeRequest({ 'User-Agent': 'curl/8.7.1' }))).toBe(false);
	});

	it('returns false for wget', () => {
		expect(isBrowserRequest(makeRequest({ 'User-Agent': 'Wget/1.21.3' }))).toBe(false);
	});

	it('returns false with no headers (programmatic/AI agent)', () => {
		expect(isBrowserRequest(makeRequest({}))).toBe(false);
	});
});

describe('isAiAgentRequest', () => {
	it('returns true for Claude-User Mozilla-style UA', () => {
		expect(isAiAgentRequest(makeRequest({
			'User-Agent': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
		}))).toBe(true);
	});

	it('returns true for Claude-User with claude-code version UA', () => {
		expect(isAiAgentRequest(makeRequest({
			'User-Agent': 'Claude-User (claude-code/2.1.98; +https://support.anthropic.com/)',
		}))).toBe(true);
	});

	it('returns true for axios', () => {
		expect(isAiAgentRequest(makeRequest({ 'User-Agent': 'axios/1.8.4' }))).toBe(true);
	});

	it('returns true for future axios versions', () => {
		expect(isAiAgentRequest(makeRequest({ 'User-Agent': 'axios/2.0.0' }))).toBe(true);
	});

	it('returns true for empty user-agent', () => {
		expect(isAiAgentRequest(makeRequest({}))).toBe(true);
	});

	it('returns true for missing User-Agent header', () => {
		expect(isAiAgentRequest(makeRequest({}))).toBe(true);
	});

	it('returns false for curl', () => {
		expect(isAiAgentRequest(makeRequest({ 'User-Agent': 'curl/8.7.1' }))).toBe(false);
	});

	it('returns false for wget', () => {
		expect(isAiAgentRequest(makeRequest({ 'User-Agent': 'Wget/1.21.3' }))).toBe(false);
	});

	it('returns false for a plain browser UA', () => {
		expect(isAiAgentRequest(makeRequest({
			'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
		}))).toBe(false);
	});
});

describe('prefersPlainText', () => {
	it('returns true when text/plain has higher q than text/markdown', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/plain;q=1.0, text/markdown;q=0.9, text/html;q=0.8, */*;q=0.1' }))).toBe(true);
	});

	it('returns true when text/plain is listed without q (defaults to 1.0) and markdown has lower q', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/plain, text/markdown;q=0.8' }))).toBe(true);
	});

	it('returns false when text/markdown has higher q than text/plain', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/markdown;q=1.0, text/plain;q=0.5' }))).toBe(false);
	});

	it('returns true when q values are equal (plain wins as fallback)', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/plain;q=0.9, text/markdown;q=0.9' }))).toBe(true);
	});

	it('returns false when only text/markdown is listed', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/markdown' }))).toBe(false);
	});

	it('returns false when Accept has no text/plain', () => {
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/markdown, text/html, */*' }))).toBe(false);
	});

	it('returns false for no Accept header', () => {
		expect(prefersPlainText(makeRequest({}))).toBe(false);
	});

	it('returns true for Claude Code UA Accept header (text/plain;q=1.0 > text/markdown;q=0.9)', () => {
		// simulates: Accept: text/plain;q=1.0, text/markdown;q=0.9, text/html;q=0.8, */*;q=0.1
		expect(prefersPlainText(makeRequest({ 'Accept': 'text/plain;q=1.0, text/markdown;q=0.9, text/html;q=0.8, */*;q=0.1' }))).toBe(true);
	});
});

describe('acceptsMarkdown', () => {
	it('returns true for Accept: text/markdown', () => {
		expect(acceptsMarkdown(makeRequest({ 'Accept': 'text/markdown' }))).toBe(true);
	});

	it('returns true for Accept: application/markdown', () => {
		expect(acceptsMarkdown(makeRequest({ 'Accept': 'application/markdown' }))).toBe(true);
	});

	it('returns false for Accept: text/plain', () => {
		expect(acceptsMarkdown(makeRequest({ 'Accept': 'text/plain' }))).toBe(false);
	});

	it('returns false for no Accept header', () => {
		expect(acceptsMarkdown(makeRequest({}))).toBe(false);
	});
});

describe('isStaticFilePath', () => {
	it('returns true for llms.txt', () => {
		expect(isStaticFilePath('llms.txt')).toBe(true);
	});

	it('returns true for assets/icon.png', () => {
		expect(isStaticFilePath('assets/icon.png')).toBe(true);
	});

	it('returns true for css/base.css', () => {
		expect(isStaticFilePath('css/base.css')).toBe(true);
	});

	it('returns false for a date path 2026-04-10', () => {
		expect(isStaticFilePath('2026-04-10')).toBe(false);
	});

	it('returns false for a lunar date path l2026-10-03', () => {
		expect(isStaticFilePath('l2026-10-03')).toBe(false);
	});

	it('returns false for empty string', () => {
		expect(isStaticFilePath('')).toBe(false);
	});
});

describe('photo.amlich.app and wallpaper.amlich.app routing', () => {
	it('identifies photo and wallpaper hostnames', () => {
		expect(isPhotoHost('photo.amlich.app')).toBe(true);
		expect(isPhotoHost('amlich.app')).toBe(false);
		expect(isWallpaperAliasHost('wallpaper.amlich.app')).toBe(true);
		expect(isWallpaperAliasHost('photo.amlich.app')).toBe(false);
	});

	it('301 redirects wallpaper.amlich.app to photo.amlich.app preserving path and query', async () => {
		const fetchSpy = vi.fn();
		const res = await onRequest({
			request: new Request('https://wallpaper.amlich.app/?month=2'),
			env: { ASSETS: { fetch: fetchSpy } },
			params: { path: [] },
		});

		expect(res.status).toBe(301);
		expect(res.headers.get('Location')).toBe('https://photo.amlich.app/?month=2');
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('rewrites photo.amlich.app root to /photo/index.html', async () => {
		const fetchSpy = vi.fn().mockResolvedValue(new Response('ok'));
		await onRequest({
			request: new Request('https://photo.amlich.app/'),
			env: { ASSETS: { fetch: fetchSpy } },
			params: { path: [] },
		});

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		const fetchedReq = fetchSpy.mock.calls[0][0];
		expect(new URL(fetchedReq.url).pathname).toBe('/photo/index.html');
	});

	it('serves static assets on photo.amlich.app without rewriting to /photo/index.html', async () => {
		const fetchSpy = vi.fn().mockResolvedValue(new Response('svg'));
		await onRequest({
			request: new Request('https://photo.amlich.app/app-icon.svg'),
			env: { ASSETS: { fetch: fetchSpy } },
			params: { path: ['app-icon.svg'] },
		});

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		const fetchedReq = fetchSpy.mock.calls[0][0];
		expect(new URL(fetchedReq.url).pathname).toBe('/app-icon.svg');
	});

	it('301 redirects legacy /wallpaper-maker/ to /photo/', async () => {
		const fetchSpy = vi.fn();
		const res = await onRequest({
			request: new Request('https://amlich.app/wallpaper-maker/'),
			env: { ASSETS: { fetch: fetchSpy } },
			params: { path: ['wallpaper-maker'] },
		});

		expect(res.status).toBe(301);
		expect(res.headers.get('Location')).toBe('https://amlich.app/photo/');
		expect(fetchSpy).not.toHaveBeenCalled();
	});
});
