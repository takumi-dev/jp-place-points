const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 820 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('External request');
    });
    await page.goto(pathToFileURL('docs/index.html').href);
    await page.waitForFunction(
      () => document.querySelector('#code').value.length > 60,
    );
    const first = await page.locator('#code').inputValue();
    assert.match(await page.locator('#result').innerText(), /東京都/);
    await page.locator('#sea').click();
    assert.match(await page.locator('#result').innerText(), /なし/);
    await page.locator('#mode').selectOption('name');
    assert.match(await page.locator('#result').innerText(), /2 件/);
    assert.notEqual(await page.locator('#code').inputValue(), first);
    await page.locator('#copy').click();
    await page.waitForFunction(
      () => document.getElementById('msg').textContent.length > 0,
    );
    await page.locator('#reset').click();
    await page.waitForFunction(
      (first) => document.getElementById('code').value === first,
      first,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await page.setViewportSize({ width: 1120, height: 880 });
    await page.screenshot({ path: 'jp-place-points-demo.png', fullPage: true });
    // Test the browser bundle and permission path without reading the device's actual position.
    await page.addInitScript(() => {
      globalThis.gpsCalls = 0;
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        getCurrentPosition(success, failure) {
          if (++globalThis.gpsCalls === 1) success({ coords: { latitude: 35.6812, longitude: 139.7671 } });
          else failure({ code: 1 });
        }
      }});
    });
    await page.goto(pathToFileURL('docs/browser.html').href);
    assert.match(await page.locator('#message').innerText(), /東京都/);
    assert.equal(await page.evaluate(() => globalThis.gpsCalls), 0);
    await page.locator('#lat').fill('20');
    await page.locator('#lng').fill('150');
    await page.getByRole('button', { name: '都道府県を推定' }).click();
    assert.match(await page.locator('#message').innerText(), /該当なし/);
    await page.locator('#location').click();
    assert.match(await page.locator('#message').innerText(), /東京都/);
    await page.locator('#location').click();
    assert.match(await page.locator('#message').innerText(), /拒否/);
    assert.equal(await page.evaluate(() => globalThis.gpsCalls), 2);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
