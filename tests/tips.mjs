import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require("../.tools/node_modules/playwright");
const baseURL = process.env.TEST_URL || "http://127.0.0.1:4173/";
const bankURL =
  "https://2tip.ru/pay?uid=4699d552-8b20-455d-86ea-3d3a73f957cd";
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
    await context.route("https://2tip.ru/**", (route) =>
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
    const glow = page.locator("#tips .tips-light-path").first();
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector("#tips .tips-light-path"))
          .animationPlayState === "running",
    );
    const geometry = await glow.evaluate((rect) => {
      const animation = rect.getAnimations()[0];
      const timing = animation.effect.getTiming();
      animation.pause();
      const total = rect.getTotalLength();
      const bbox = rect.getBBox();
      // Round rect begins on the top edge and runs clockwise. Sample side midpoints.
      const sides = [
        { x: bbox.x + bbox.width / 2, y: bbox.y },
        { x: bbox.x + bbox.width, y: bbox.y + bbox.height / 2 },
        { x: bbox.x + bbox.width / 2, y: bbox.y + bbox.height },
        { x: bbox.x, y: bbox.y + bbox.height / 2 },
      ].map((target) => {
        let closest = { distance: Infinity, fraction: 0 };
        for (let i = 0; i < 1000; i++) {
          const point = rect.getPointAtLength((total * i) / 1000);
          const distance = Math.hypot(point.x - target.x, point.y - target.y);
          if (distance < closest.distance)
            closest = { distance, fraction: i / 1000 };
        }
        return closest.fraction;
      });
      return {
        duration: timing.duration,
        iterations: timing.iterations,
        easing: timing.easing,
        sides,
        pointerEvents: getComputedStyle(rect.parentNode).pointerEvents,
      };
    });
    assert.equal(geometry.duration, 30000);
    assert.equal(geometry.iterations, Infinity);
    assert.equal(geometry.easing, "linear");
    assert.equal(geometry.pointerEvents, "none");
    assert.ok(
      geometry.sides.every(
        (value, i, array) => i === 0 || value > array[i - 1],
      ),
      "Clockwise order: top, right, bottom, left",
    );
    for (const [index, fraction] of geometry.sides.entries()) {
      const progress = (fraction - 0.125 + 1) % 1;
      const phase = await page
        .locator("#tips .tips-border-glow")
        .evaluate((svg, progress) => {
          const paths = [...svg.querySelectorAll(".tips-light-path")];
          for (const rect of paths) {
            const animation = rect.getAnimations()[0];
            animation.pause();
            animation.currentTime = progress * 30000;
          }
          return paths.map((rect) => {
            const style = getComputedStyle(rect);
            const dash = rect
              .getAttribute("stroke-dasharray")
              .split(" ")
              .map(Number);
            return {
              period: dash[0] + dash[1],
              center: dash[0] / 2 - parseFloat(style.strokeDashoffset),
            };
          });
        }, progress);
      for (const layer of phase) {
        assert.ok(
          Math.abs(layer.period - 50) < 0.001,
          "Two opposite highlights per 100-unit contour",
        );
        assert.ok(
          Math.abs(layer.center - (12.5 + progress * 100)) < 0.01,
          "Every taper layer moves continuously with the same phase",
        );
      }
      await tips.screenshot({
        path: `test-results/${name}-tips-glow-side-${index}.png`,
      });
      await page.screenshot({
        path: `test-results/${name}-bloom-ambient-${index}.png`,
      });
    }

    const boundary = await glow.evaluate((rect) => {
      const animation = rect.getAnimations()[0];
      const values = [0, 7500, 15000, 22500, 29999, 30000].map((time) => {
        animation.currentTime = time;
        return parseFloat(getComputedStyle(rect).strokeDashoffset);
      });
      return values;
    });
    assert.ok(Math.abs(boundary[1] - boundary[0] + 25) < 0.01);
    assert.ok(Math.abs(boundary[2] - boundary[0] + 50) < 0.01);
    assert.ok(Math.abs(boundary[3] - boundary[0] + 75) < 0.01);
    assert.ok(
      Math.abs(boundary[4] - boundary[5] + 100) < 0.01,
      "No visible seam at loop boundary",
    );
    const filters = await page
      .locator(".tips-border-glow filter")
      .evaluateAll((nodes) => nodes.map((el) => el.id));
    assert.equal(
      new Set(filters).size,
      filters.length,
      "Every dialog uses its own bloom filter",
    );
    await page.setViewportSize({ width: 390, height: 568 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector("#tips .tips-light-path"))
          .animationPlayState === "paused",
    );
    await tips.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector("#tips .tips-light-path"))
          .animationPlayState === "running",
    );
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
    assert.equal(
      await page.locator("#tips .tips-border-glow").isVisible(),
      false,
    );
    assert.equal(
      await glow.evaluate((rect) => getComputedStyle(rect).animationName),
      "none",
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
    await compact.screenshot({
      path: `test-results/${name}-tips-compact-320.png`,
    });
    await compact.locator(".tips-qr").screenshot({
      path: `test-results/${name}-2tip-qr-compact.png`,
    });
    assert.deepEqual(errors, []);
    results.push(
      `${name}: original counter intact; exact bank URL and one goal; navigation with blocked counter; 320–1440px; two opposite 30s bloom highlights, continuous phase and loop; offscreen pause; clicks unobstructed; reduced motion; compact dialog: PASS`,
    );
  } finally {
    await browser.close();
  }
}
await writeFile("test-results/tips-results.txt", results.join("\n") + "\n");
console.log(results.join("\n"));
