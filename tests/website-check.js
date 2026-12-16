const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const productionURL = 'https://xn--alltagsfundstcke-vzb.ch/';
const failures = [];
const report = (label, error) => failures.push({ label, error: String(error?.message || error) });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const verifyRemoteImages = new URL(baseURL).hostname === 'xn--alltagsfundstcke-vzb.ch';
  const cacheBust = verifyRemoteImages ? `?quality-check=${Date.now()}` : '';

  async function checkImage(img, label) {
    if (!(await img.count())) { report(label, 'No image element'); return; }
    try {
      await img.evaluate(el => { el.loading = 'eager'; });
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(el => new Promise(resolve => {
        if (el.complete) return resolve();
        const done = () => resolve();
        el.addEventListener('load', done, { once: true });
        el.addEventListener('error', done, { once: true });
        setTimeout(done, 12000);
      }));
      const state = await img.evaluate(el => ({
        loaded: el.complete && el.naturalWidth > 0,
        alt: el.alt,
        src: el.currentSrc || el.src
      }));
      if (!state.loaded) report(label, `Image unavailable (naturalWidth=0): ${state.src}`);
      if (!state.alt.trim()) report(`Image alt: ${label}`, 'Missing alt text');
    } catch (error) { report(label, error); }
  }

  try {
    const response = await page.goto(baseURL + cacheBust, { waitUntil: 'domcontentloaded', referer: productionURL });
    assert(response && response.status() < 400, `Homepage HTTP status: ${response?.status()}`);
    await page.locator('.product').first().waitFor();

    const cards = page.locator('.product');
    const count = await cards.count();
    assert.equal(count, 70, `Expected 70 product cards, found ${count}`);
    assert.equal(await page.locator('footer .product').count(), 0, 'Product cards must never be nested inside the footer');

    const filters = page.locator('.filter');
    for (let i = 0; i < await filters.count(); i++) {
      const filter = filters.nth(i);
      const category = await filter.getAttribute('data-filter');
      await filter.click();
      const visible = await page.locator('.product:visible').count();
      if (category !== 'all') assert(visible > 0, `Filter "${category}" returned no products`);
    }
    await page.locator('.filter[data-filter="all"]').click();

    const search = page.locator('#search');
    await search.fill('Dyson');
    assert(await page.locator('.product:visible').count() > 0, 'Search for Dyson returned no products');
    await search.fill('this-product-does-not-exist-123');
    assert.equal(await page.locator('.product:visible').count(), 0, 'Impossible search should return zero products');
    await search.fill('');
    assert.equal(await page.locator('.product:visible').count(), 70, 'Clearing search should restore all products');

    const hrefs = await cards.locator('.productFoot a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')).filter(Boolean));
    assert.equal(hrefs.length, 70, 'Every product needs exactly one detail link');
    const uniqueHrefs = [...new Set(hrefs)];
    assert.equal(uniqueHrefs.length, 70, 'Product detail links must be unique');

    // Verify every detail URL, then inspect its primary image in one reusable tab.
    for (const href of uniqueHrefs) {
      const detailURL = new URL(href, baseURL);
      if (verifyRemoteImages) detailURL.searchParams.set('quality-check', String(Date.now()));
      const url = detailURL.href;
      const detail = await page.request.get(url, { headers: { referer: productionURL, 'Cache-Control': 'no-cache' } });
      if (!detail.ok()) { report(`Detail page ${href}`, `HTTP ${detail.status()}`); continue; }
      try {
        const detailResponse = await page.goto(url, { waitUntil: 'domcontentloaded', referer: productionURL });
        if (!detailResponse || detailResponse.status() >= 400) {
          report(`Detail page browser load ${href}`, `HTTP ${detailResponse?.status()}`);
          continue;
        }
        const detailImage = page.locator('main img, .productHeroImage img, .hero img').first();
        if (verifyRemoteImages) await checkImage(detailImage, `Detail image ${href}`);
        else {
          const src = await detailImage.getAttribute('src');
          const alt = await detailImage.getAttribute('alt');
          assert(src && /^https:\/\//.test(src), `Invalid detail image URL on ${href}`);
          assert(alt && alt.trim(), `Missing detail image alt text on ${href}`);
        }
      } catch (error) { report(`Detail page browser check ${href}`, error); }
    }

    await page.goto(baseURL, { waitUntil: 'domcontentloaded', referer: productionURL });
    const overviewCards = page.locator('.product');
    for (let i = 0; i < await overviewCards.count(); i++) {
      const card = overviewCards.nth(i);
      const name = (await card.locator('h3').innerText()).trim();
      const image = card.locator('.productVisual img');
      if (verifyRemoteImages) await checkImage(image, `Overview image: ${name}`);
      else {
        const src = await image.getAttribute('src');
        const alt = await image.getAttribute('alt');
        assert(src && /^https:\/\//.test(src), `Invalid overview image URL: ${name}`);
        assert(alt && alt.trim(), `Missing overview image alt text: ${name}`);
      }
    }

    for (const selector of ['a[href="#produkte"]', 'a[href="#start"]']) {
      const link = page.locator(selector).first();
      assert(await link.count(), `Missing navigation link ${selector}`);
      await link.click();
      assert(await link.isVisible(), `Navigation link not visible: ${selector}`);
    }
    const submit = page.locator('.requestForm button[type="submit"]');
    assert.equal(await submit.count(), 1, 'Product request submit button missing');
    assert(await submit.isEnabled(), 'Product request submit button is disabled');
    const form = page.locator('.requestForm');
    assert.equal(await form.getAttribute('method'), 'POST', 'Product request form must submit using POST');
    assert((await form.getAttribute('action')).startsWith('https://formsubmit.co/'), 'Product request form action is missing');
    const textarea = form.locator('textarea[required]');
    assert.equal(await textarea.count(), 1, 'Required request textarea missing');
    assert.equal(await textarea.evaluate(el => el.checkValidity()), false, 'Empty required form should be invalid');

    console.log(JSON.stringify({ status: failures.length ? 'FAILED' : 'PASSED', products: count, detailPagesChecked: uniqueHrefs.length, overviewImagesChecked: count, failures }, null, 2));
    if (failures.length) process.exitCode = 1;
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await context.close();
    await browser.close();
  }
})();
