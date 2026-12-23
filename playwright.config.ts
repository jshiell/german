import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
	testDir: 'e2e',
	// The worker caches the whole app on every load, and hides requests from `page.route`; only
	// offline.spec.ts allows it.
	use: { baseURL: `http://localhost:${port}`, serviceWorkers: 'block' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `npx sirv build --single 200.html --port ${port} --quiet`,
		url: `http://localhost:${port}`,
		reuseExistingServer: false
	}
});
