import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium } from 'playwright';
import { preview } from 'vite';

let server;
let browser;
let origin;
setDefaultTimeout(120_000);

BeforeAll(async function () {
  server = await preview({ build: { outDir: '.test-results/site' }, preview: { host: '127.0.0.1', port: 0 } });
  origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
});

Before(async function ({ pickle }) {
  const tags = new Set(pickle.tags.map(tag => tag.name));
  const mobile = tags.has('@mobile');
  this.context = await browser.newContext({
    baseURL: origin,
    viewport: mobile ? { width: 390, height: 740 } : { width: 480, height: 320 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  this.page = await this.context.newPage();
  await this.page.addInitScript((rendered) => {
    window.__E2E_DRAW_SCENE = rendered;
  }, tags.has('@rendered'));
});

After(async function ({ result }) {
  try {
    if (result?.status === Status.FAILED && this.page && !this.page.isClosed()) {
      try {
        await this.attach(await this.page.screenshot({ timeout: 5_000 }), 'image/png');
      } catch {
        // An unavailable screenshot must not hide the scenario failure.
      }
    }
  } finally {
    await this.context?.close();
  }
});

AfterAll(async function () {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
});
