import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require("../.tools/node_modules/playwright");
const baseURL = process.env.TEST_URL || "http://127.0.0.1:4173/";
const bankURL = "https://pay.cloudtips.ru/p/2855ec3d";
const engines = process.env.TEST_BROWSER
  ? [process.env.TEST_BROWSER]
  : ["chromium", "webkit"];
const results = [];
await mkdir("test-results", { recursive: true });

for (const name of engines) {
  const browser = await { chromium, webkit }[name].launch({
    headless: true,
    ...(name === "chromium" ? { channel: "chromium" } : {}),
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    // Keep tests out of real visitor statistics and never contact the payment site.
    await context.route("https://mc.yandex.ru/**", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: "/* Test stub: no network tracking. */",
      }),
    );
    await context.route("https://pay.cloudtips.ru/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Bank link test</title>Navigation intercepted by test.",
      }),
    );
    await context.addInitScript(() => {
      window.__metrikaCalls = [];
      window.ym = (...args) => window.__metrikaCalls.push(args);
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(baseURL);
    await page.evaluate(() => document.fonts.ready);
    const tips = page.locator("#tips .tips-section");
    const bank = tips.getByRole("link", {
      name: "Оставить чаевые онлайн",
      exact: true,
    });
    assert.equal(await bank.getAttribute("href"), bankURL);
    assert.equal(await bank.getAttribute("target"), "_blank");
    assert.equal(await bank.getAttribute("rel"), "noopener noreferrer");
    assert.equal(await tips.getByText("42301810400092801814").count(), 0);
    assert.equal(
      await tips.getByRole("button", { name: "Скопировать счёт" }).count(),
      0,
    );
    assert.equal(
      await tips
        .getByRole("button", { name: "Скопировать номер", exact: true })
        .count(),
      1,
    );
    assert.equal(
      await tips
        .getByRole("button", { name: "Скопировать «Чаевые»", exact: true })
        .count(),
      1,
    );
    assert.equal(
      await tips.locator(".tips-qr img").getAttribute("src"),
      "./images/tips-qr.png?v=2tip-20261225",
    );
    const init = await page.evaluate(() =>
      window.__metrikaCalls.filter((call) => call[1] === "init"),
    );
    assert.deepEqual(init, [
      [
        115399223,
        "init",
        {
          ssr: true,
          clickmap: true,
          ecommerce: "dataLayer",
          referrer: "",
          url: baseURL,
          accurateTrackBounce: true,
          trackLinks: true,
        },
      ],
    ]);
    assert.equal(
      await page
        .locator(
          'script[src="https://mc.yandex.ru/metrika/tag.js?id=115399223"]',
        )
        .count(),
      1,
    );

    for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await tips.scrollIntoViewIfNeeded();
      const bounds = await bank.boundingBox();
      assert.ok(bounds.width >= 160 && bounds.height >= 44);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `${name}: overflow at ${width}`,
      );
      assert.equal(
        await bank.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          );
        }),
        true,
        `${name}: glow must not intercept clicks`,
      );
      await tips.screenshot({
        path: `test-results/${name}-tips-updated-${width}.png`,
      });
      await tips.locator(".tips-qr").screenshot({
        path: `test-results/${name}-2tip-qr-${width}.png`,
      });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await tips.scrollIntoViewIfNeeded();
    const glow = page.locator("#tips .tips-border-glow");
    await page.waitForSelector('#tips .tips-border-glow[data-ready="true"][data-state="running"]');
    assert.equal(await glow.locator(".tips-glow-band").count(), 4);
    assert.equal(await glow.locator(".tips-glow-beam").count(), 8);
    assert.equal(await glow.locator("svg, filter").count(), 0);
    const setup = await glow.evaluate((root) => {
      const beams = [...root.querySelectorAll(".tips-glow-beam")];
      return {
        pointerEvents: getComputedStyle(root).pointerEvents,
        masks: [...root.querySelectorAll(".tips-glow-band")].map(el => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage),
        animations: beams.map(beam => {
          const animation = beam.getAnimations()[0];
          const timing = animation.effect.getTiming();
          return {duration: timing.duration, easing: timing.easing, iterations: timing.iterations, keys: Object.keys(animation.effect.getKeyframes()[0])};
        }),
      };
    });
    assert.equal(setup.pointerEvents, "none");
    assert.ok(setup.masks.every(mask => mask.includes("data:image/png;base64,")));
    for (const animation of setup.animations) {
      assert.equal(animation.duration, 30000);
      assert.equal(animation.easing, "linear");
      assert.equal(animation.iterations, Infinity);
      assert.ok(animation.keys.includes("transform"));
      assert.ok(!animation.keys.some(key => /filter|stroke|background|width|height|left|top/.test(key)));
    }
    for (const [index, time] of [0, 3750, 7500, 14999, 15000, 22500, 29999, 30000].entries()) {
      const geometry = await glow.evaluate((root, time) => {
        const beams = [...root.querySelectorAll(".tips-glow-beam")];
        beams.forEach((beam, i) => {
          const animation = beam.getAnimations()[0];
          animation.pause();
          animation.currentTime = time + (i % 2) * 15000;
        });
        const radius = parseFloat(getComputedStyle(root).getPropertyValue("--glow-diameter")) / 2;
        return {
          width: root.clientWidth, height: root.clientHeight,
          points: beams.map(beam => {
            const matrix = new DOMMatrixReadOnly(getComputedStyle(beam).transform);
            return {x: matrix.m41 + radius - 56, y: matrix.m42 + radius - 56};
          }),
        };
      }, time);
      for (let i = 0; i < 8; i += 2) {
        const a = geometry.points[i], b = geometry.points[i + 1];
        assert.ok(Math.abs(a.x + b.x - geometry.width) < 1);
        assert.ok(Math.abs(a.y + b.y - geometry.height) < 1);
        assert.ok(Math.hypot(a.x - geometry.points[0].x, a.y - geometry.points[0].y) < 0.01, "All bloom layers move together");
      }
      if ([0, 2, 4, 5].includes(index)) await page.screenshot({path:`test-results/${name}-compositor-phase-${index}.png`});
    }
    await page.setViewportSize({ width: 390, height: 568 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForSelector('#tips .tips-border-glow[data-state="paused"]');
    assert.ok(await glow.evaluate(root => [...root.querySelectorAll(".tips-glow-beam")].every(el => el.getAnimations()[0].playState === "paused")));
    await tips.scrollIntoViewIfNeeded();
    await page.waitForSelector('#tips .tips-border-glow[data-state="running"]');
    await page.setViewportSize({ width: 390, height: 844 });

    const popupPromise = page.waitForEvent("popup");
    await bank.click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    assert.equal(popup.url(), bankURL);
    assert.equal(await popup.evaluate(() => window.opener), null);
    assert.deepEqual(
      await page.evaluate(() =>
        window.__metrikaCalls.filter((call) => call[1] === "reachGoal"),
      ),
      [[115399223, "reachGoal", "tips_bank_click"]],
    );
    await popup.close();
    for (const mode of ["absent", "throws"]) {
      await page.evaluate((mode) => {
        window.ym =
          mode === "absent"
            ? undefined
            : () => {
                throw new Error("Counter unavailable");
              };
      }, mode);
      const navigation = page.waitForEvent("popup");
      await bank.click();
      const tab = await navigation;
      await tab.waitForLoadState();
      assert.equal(tab.url(), bankURL);
      await tab.close();
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector('#tips .tips-border-glow')?.dataset.state === 'reduced');
    assert.equal(
      await page.locator("#tips .tips-border-glow").isVisible(),
      false,
    );
    assert.equal(
      await glow.evaluate(root => [...root.querySelectorAll(".tips-glow-beam")].every(el => el.getAnimations().every(animation => animation.playState === "paused"))),
      true,
    );
    await page.setViewportSize({ width: 320, height: 568 });
    await page
      .getByRole("button", { name: "Как работает снежный шар" })
      .click();
    const compact = page.locator("dialog[open] .tips-section");
    await compact.scrollIntoViewIfNeeded();
    assert.equal(
      await page
        .locator("dialog[open]")
        .evaluate((el) => el.scrollWidth > el.clientWidth),
      false,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForSelector('dialog[open] .tips-border-glow[data-ready="true"][data-state="running"]');
    assert.equal(await glow.getAttribute("data-state"), "paused");
    await compact.screenshot({
      path: `test-results/${name}-tips-compact-320.png`,
    });
    await compact.locator(".tips-qr").screenshot({
      path: `test-results/${name}-2tip-qr-compact.png`,
    });
    assert.deepEqual(errors, []);
    results.push(
      `${name}: original counter intact; exact bank URL and one goal; navigation with blocked counter; 320–1440px; two opposite 30s transform-only bloom highlights, synchronized layers and continuous loop; offscreen pause; clicks unobstructed; reduced motion; compact dialog: PASS`,
    );
  } finally {
    await browser.close();
  }
}
await writeFile("test-results/tips-results.txt", results.join("\n") + "\n");
console.log(results.join("\n"));
