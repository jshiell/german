import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
	testDir: 'e2e',
	use: { baseURL: `http://localhost:${port}` },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `npx sirv build --single 200.html --port ${port} --quiet`,
		url: `http://localhost:${port}`,
		reuseExistingServer: false
	}
});
