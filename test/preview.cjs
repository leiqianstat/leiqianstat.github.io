// Optional browser checks for the double-clickable build, not part of the generator.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chromium'});
  const errors = [];
  try {
    const page = await browser.newPage({colorScheme: 'light'});
    page.setDefaultTimeout(4500);
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', r => errors.push(r.url()));
    await page.goto(pathToFileURL('_site/index.html').href);

    async function inspect(name, width) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.images, img => {
          img.loading = 'eager';
          return img.decode();
        }));
      });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.screenshot({path: 'output/playwright/' + name + '.png', fullPage: true, animations: 'disabled'});
      await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')});
      // CSS is already loaded. A second XHR for a file:// stylesheet is blocked by Chrome.
      const failures = await page.evaluate(async () => (await axe.run(document, {preload: false})).violations
        .filter(v => ['critical', 'serious'].includes(v.impact))
        .map(v => [v.id, v.nodes.map(n => n.target + ': ' + n.failureSummary)]));
      assert.deepEqual(failures, []);
    }

    await inspect('desktop', 1440);
    assert.equal(await page.locator('.brand img, .brand svg, #education').count(), 0);
    async function checkUnderline(target) {
      await page.waitForFunction(selector => {
        const current = document.querySelector('#nav [aria-current]');
        const line = getComputedStyle(current, '::after');
        const link = document.querySelector(selector).getBoundingClientRect();
        const left = current.getBoundingClientRect().left + parseFloat(line.left) + new DOMMatrix(line.transform).m41;
        return Math.abs(left + parseFloat(line.width) / 2 - (link.left + link.width / 2)) < 1.5;
      }, target);
    }
    await page.hover('#nav a[href*="publications"]');
    await checkUnderline('#nav a[href*="publications"]');
    await page.hover('.brand');
    await checkUnderline('#nav [aria-current]');
    assert.equal(await page.innerText('#nav [aria-current]'), 'About');
    await page.click('#theme');
    assert.equal(await page.getAttribute('#theme', 'aria-pressed'), 'true');
    await inspect('dark', 1024);
    await page.click('#theme');
    await inspect('phone', 390);
    await page.click('#toggle');
    await page.click('nav a:text("Publications")');
    await page.waitForSelector('#filter');
    await inspect('publications', 390);

    const entries = await page.locator('.paper').evaluateAll(rows =>
      rows.map(p => ({id: p.id, year: p.dataset.year, topic: p.dataset.topic})));
    async function checkGroups(key) {
      const headings = [...new Set(entries.map(entry => entry[key]))];
      assert.deepEqual(await page.locator('.paper-group h2').allTextContents(), headings);
      const groups = await page.locator('.paper-group').evaluateAll(sections =>
        sections.map(s => [...s.querySelectorAll('.paper')].map(p => p.id)));
      assert.deepEqual(groups, headings.map(h => entries.filter(p => p[key] === h).map(p => p.id)));
    }
    await checkGroups('year');
    await page.click('[data-group=topic]');
    await checkGroups('topic');
    await inspect('topics', 1280);
    if (entries.length) {
      await page.fill('#filter', entries[0].topic);
      assert.ok(await page.locator('.paper:visible').count());
    }
    await page.click('[data-group=year]');
    await checkGroups('year');
    await page.fill('#filter', '');
    await page.setViewportSize({width: 390, height: 900});
    const paper = page.locator('.paper').first();
    if (await paper.count()) {
      const title = await paper.locator('h3').innerText();
      await page.fill('#filter', 'zzzz-no-such-paper');
      await page.waitForSelector('#no-papers');
      await page.fill('#filter', title);
      await paper.waitFor();
      if (await paper.locator('[aria-controls^="abstract-"]').count()) {
        await paper.getByText('Abstract', {exact: true}).click();
        await paper.locator('p.panel').waitFor();
      }
      await paper.getByText('BibTeX', {exact: true}).click();
      await paper.locator('pre').waitFor();
      assert.match(await paper.locator('pre').textContent(), /^@/);
      assert.doesNotMatch(await paper.locator('pre').textContent(), /^\s*(topic|demo)\s*=/mi);
      await page.click('[data-group=topic]');
      assert.equal(await page.inputValue('#filter'), title);
      assert.ok(await paper.locator('pre').isVisible());
      assert.equal(await paper.locator('p.panel:visible').count(), 0);
      await page.keyboard.press('Control+k');
      await page.fill('#query', title);
      await page.press('#query', 'Enter');
      await page.waitForSelector('.paper:target');
    }
    await page.click('#toggle');
    await page.click('nav a:text("Teaching")');
    await page.waitForSelector('h1:text("Teaching")');
    await inspect('teaching', 1200);
    await page.click('nav a:text("Research")');
    await page.waitForSelector('#density path');
    await inspect('research', 1280);
    await inspect('research-phone', 390);

    const ridge = page.locator('#density path').last();
    const original = await ridge.getAttribute('d');
    await page.press('#noise', 'End');
    assert.notEqual(await ridge.getAttribute('d'), original);
    assert.equal(await page.inputValue('#noise'), '100');
    await page.click('#reverse');
    await page.waitForFunction(() => document.querySelector('#noise').valueAsNumber < 95);
    await page.click('#reverse');
    assert.equal(await page.innerText('#reverse'), 'Play in reverse');

    const points = () => page.locator('#scatter circle').first().getAttribute('cx');
    const firstX = await points();
    assert.equal(await page.locator('#scatter path').count(), 3);
    await page.check('#adjust');
    assert.equal(await points(), firstX);
    assert.equal(await page.locator('#scatter path').count(), 5);
    await page.click('#resample');
    assert.notEqual(await points(), firstX);

    const paths = () => page.locator('#chart path').evaluateAll(nodes => nodes.map(p => p.getAttribute('d')));
    const series = await paths();
    await page.press('#weight', 'End');
    const unsmoothed = await paths();
    assert.equal(unsmoothed.at(-1), series.at(-3)); // At weight 1, EWMA = raw series.
    await page.click('#redraw');
    assert.notEqual((await paths()).at(-1), unsmoothed.at(-1));
    assert.deepEqual(errors, []);
    console.log('Layout, navigation, search, grouping, citations, interactive figures and axe checks passed.');
  } finally {
    await browser.close();
  }
}

run().catch(err => { console.error(err); process.exitCode = 1; });
