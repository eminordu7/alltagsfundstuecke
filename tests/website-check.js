const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const failures = [];
const report = (label, error) => failures.push({ label, error: String(error?.message || error) });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);

  try {
    const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    assert(response && response.status() < 400, `Homepage HTTP status: ${response?.status()}`);
    await page.locator('.product').first().waitFor();

    const cards = page.locator('.product');
    const count = await cards.count();
    assert.equal(count, 70, `Expected 70 product cards, found ${count}`);

    // Every category filter must return at least one visible product.
    const filters = page.locator('.filter');
    for (let i = 0; i < await filters.count(); i++) {
      const filter = filters.nth(i);
      const category = await filter.getAttribute('data-filter');
      await filter.click();
      const visible = await page.locator('.product:visible').count();
      if (category !== 'all') assert(visible > 0, `Filter "${category}" returned no products`);
    }
    await page.locator('.filter[data-filter="all"]').click();

    // Search must narrow results and recover when cleared.
    const search = page.locator('#search');
    await search.fill('Dyson');
    assert(await page.locator('.product:visible').count() > 0, 'Search for Dyson returned no products');
    await search.fill('this-product-does-not-exist-123');
    assert.equal(await page.locator('.product:visible').count(), 0, 'Impossible search should return zero products');
    await search.fill('');
    assert.equal(await page.locator('.product:visible').count(), 70, 'Clearing search should restore all products');

    // Product links must resolve successfully and product images must really load.
    const hrefs = await cards.locator('.productFoot a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')).filter(Boolean));
    assert.equal(hrefs.length, 70, 'Every product needs exactly one detail link');
    for (const href of hrefs) {
      const detail = await page.request.get(new URL(href, baseURL).href);
      if (!detail.ok()) report(`Detail page ${href}`, `HTTP ${detail.status()}`);
      else {
        const detailPage = await browser.newPage();
        try {
          await detailPage.goto(new URL(href, baseURL).href, { waitUntil: 'domcontentloaded' });
          const detailImage = detailPage.locator('img').first();
          if (await detailImage.count()) {
            await detailImage.scrollIntoViewIfNeeded();
            await detailImage.evaluate(img => img.decode().catch(() => {}));
            const loaded = await detailImage.evaluate(img => img.complete && img.naturalWidth > 0);
            if (!loaded) report(`Detail image ${href}`, 'Image failed to load or has zero naturalWidth');
          } else report(`Detail image ${href}`, 'No image element found');
        } catch (error) { report(`Detail page browser check ${href}`, error); }
        finally { await detailPage.close(); }
      }
    }

    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      const name = (await card.locator('h3').innerText()).trim();
      const img = card.locator('.productVisual img');
      if (!(await img.count())) { report(`Overview image: ${name}`, 'No image element'); continue; }
      try {
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(el => el.decode().catch(() => {}));
        const state = await img.evaluate(el => ({ loaded: el.complete && el.naturalWidth > 0, alt: el.alt }));
        if (!state.loaded) report(`Overview image: ${name}`, 'Image failed to load or has zero naturalWidth');
        if (!state.alt.trim()) report(`Image alt: ${name}`, 'Missing alt text');
      } catch (error) { report(`Overview image: ${name}`, error); }
    }

    // Navigation and visible controls must be actionable.
    for (const selector of ['a[href="#produkte"]', 'a[href="#start"]']) {
      const link = page.locator(selector).first();
      assert(await link.count(), `Missing navigation link ${selector}`);
      assert(await link.isEnabled(), `Navigation link disabled: ${selector}`);
    }
    const submit = page.locator('.requestForm button[type="submit"]');
    assert.equal(await submit.count(), 1, 'Product request submit button missing');
    assert(await submit.isEnabled(), 'Product request submit button is disabled');
    const textarea = page.locator('.requestForm textarea[required]');
    assert.equal(await textarea.count(), 1, 'Required request textarea missing');
    assert.equal(await textarea.evaluate(el => el.checkValidity()), false, 'Empty required form should be invalid');

    console.log(JSON.stringify({ status: failures.length ? 'FAILED' : 'PASSED', products: count, detailPagesChecked: hrefs.length, failures }, null, 2));
    if (failures.length) process.exitCode = 1;
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
