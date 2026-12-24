import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { predictions } from "../src/data/predictions.ts";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require("../.tools/node_modules/playwright");
const baseURL = process.env.TEST_URL || "http://127.0.0.1:5173/";
const engines = process.env.TEST_BROWSER
  ? [process.env.TEST_BROWSER]
  : ["chromium", "webkit"];
const results = [];
await mkdir("test-results", { recursive: true });
const record = (day, text = predictions[0].text) => ({
  id: predictions[0].id,
  text,
  collection: "winter-2027",
  day,
  receivedAt: `${day}T08:30:00Z`,
});

for (const name of engines) {
  const browser = await { chromium, webkit }[name].launch({
    headless: true,
    ...(name === "chromium" ? { channel: "chromium" } : {}),
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    timezoneId: "America/Los_Angeles",
  });
  await context.route("https://mc.yandex.ru/**", (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: new Date("2026-12-31T20:59:00Z") });
  await page.goto(baseURL);
  await page
    .getByRole("button", { name: "Открыть шар", exact: true })
    .waitFor();
  assert.equal(
    await page.locator(".countdown").count(),
    0,
    "No limit/countdown before first opening",
  );
  assert.equal(
    await page.getByRole("button", { name: "Перейти к чаевым" }).count(),
    0,
  );
  await page.screenshot({
    path: `test-results/${name}-mobile-home.png`,
    fullPage: true,
  });

  await page.getByRole("button", { name: "Открыть шар", exact: true }).click();
  assert.equal(
    await page.getByRole("button", { name: "Волшебство близко…" }).isDisabled(),
    true,
  );
  assert.equal(
    await page.getByRole("button", { name: "Перейти к чаевым" }).count(),
    0,
  );
  await page.clock.runFor(2700);
  await page.locator(".prediction-text").waitFor();
  const firstText = await page.locator(".prediction-text").innerText();
  let saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("coffemen.predictions.v1")),
  );
  assert.equal(saved.predictions.length, 1);
  assert.equal(saved.predictions[0].day, "2026-12-31");
  assert.equal(
    await page
      .getByRole("button", { name: "Открыть шар", exact: true })
      .count(),
    0,
  );
  await page.clock.runFor(600);
  await page.getByRole("button", { name: "Перейти к чаевым" }).waitFor();
  await page.evaluate(() => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options) {
      if (this.id === "tips") window.__tipsScroll = options;
      return original.call(this, options);
    };
  });
  const beforeScrollURL = page.url();
  await page.getByRole("button", { name: "Перейти к чаевым" }).click();
  assert.equal(
    (await page.evaluate(() => window.__tipsScroll)).behavior,
    "smooth",
  );
  await page.waitForFunction(() => {
    const bounds = document.querySelector("#tips").getBoundingClientRect();
    return bounds.top >= 0 && bounds.top < innerHeight / 2;
  });
  assert.equal(page.url(), beforeScrollURL);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  const qr = page.locator("#tips .tips-qr img");
  await qr.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () => document.querySelector("#tips .tips-qr img")?.naturalWidth > 0,
  );
  const qrDimensions = await qr.evaluate((img) => ({
    width: img.naturalWidth,
    height: img.naturalHeight,
    fit: getComputedStyle(img).objectFit,
  }));
  assert.deepEqual(qrDimensions, { width: 1147, height: 1155, fit: "contain" });
  await page
    .locator("#tips .tips-qr")
    .screenshot({ path: `test-results/${name}-qr-rendered.png` });
  await page
    .locator("#tips")
    .screenshot({ path: `test-results/${name}-mobile-tips.png` });
  await page.reload();
  assert.equal(
    await page.locator(".prediction-text").innerText(),
    firstText,
    "Daily result survives reload",
  );
  await page.clock.runFor(1000);
  await page.getByRole("button", { name: "Перейти к чаевым" }).waitFor();
  results.push(
    `${name}: arrow appears after reveal and reload, smooth scroll to tips, original QR loaded: PASS`,
  );
  await page
    .getByRole("button", { name: "Мои предсказания", exact: true })
    .last()
    .click();
  assert.equal(await page.locator("dialog[open] .history-list li").count(), 1);
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  assert.equal(await page.locator("dialog[open]").count(), 0);

  await page.clock.fastForward(70_000);
  await page
    .getByRole("button", { name: "Открыть шар", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Открыть шар", exact: true }).click();
  await page.clock.runFor(2700);
  await page.locator(".prediction-text").waitFor();
  saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("coffemen.predictions.v1")),
  );
  assert.equal(saved.predictions.length, 2);
  assert.equal(saved.predictions[0].day, "2027-01-01");
  assert.notEqual(saved.predictions[0].text, firstText);
  results.push(
    `${name}: opening, reload, history, New Year Moscow rollover, no repeat: PASS`,
  );

  // Layout assertions should measure the final card, not an intermediate animation frame.
  await page.emulateMedia({ reducedMotion: "reduce" });

  const longest = [...predictions].sort(
    (a, b) => b.text.length - a.text.length,
  )[0].text;
  await page.evaluate(
    (item) =>
      localStorage.setItem(
        "coffemen.predictions.v1",
        JSON.stringify({ version: 1, predictions: [item] }),
      ),
    record("2027-01-01", longest),
  );
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(1000);
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => {
      const card = document.querySelector(".prediction-card");
      const paper = card.getBoundingClientRect();
      const content = [...card.children].map((element) =>
        element.getBoundingClientRect(),
      );
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        fits: content.every((r) => r.bottom <= paper.bottom + 5),
        scrollOverflow: card.scrollHeight > card.clientHeight + 1,
      };
    });
    assert.equal(
      layout.overflow,
      false,
      `${name}: horizontal overflow at ${width}`,
    );
    assert.equal(
      layout.scrollOverflow,
      false,
      `${name}: paper content overflow at ${width}`,
    );
    assert.ok(layout.fits, `${name}: all text fits on the paper at ${width}`);
    await page.screenshot({
      path: `test-results/${name}-${width}-prediction.png`,
      fullPage: true,
      animations: "disabled",
    });
  }
  results.push(
    `${name}: longest prediction, eight viewport widths (320–1440): PASS`,
  );

  // Every collection entry should fit inside the glass on the narrowest screen.
  await page.setViewportSize({ width: 320, height: 900 });
  for (const prediction of predictions) {
    await page.evaluate(
      (item) => {
        localStorage.setItem(
          "coffemen.predictions.v1",
          JSON.stringify({ version: 1, predictions: [item] }),
        );
      },
      record("2027-01-01", prediction.text),
    );
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(1000);
    const fits = await page.evaluate(() => {
      const card = document
        .querySelector(".prediction-card")
        .getBoundingClientRect();
      const globe = document
        .querySelector(".globe-object")
        .getBoundingClientRect();
      return card.bottom <= globe.top + globe.height * 0.73;
    });
    assert.ok(fits, `${name}: ${prediction.id} leaves the glass at 320px`);
  }
  results.push(
    `${name}: all ${predictions.length} paper cards stay inside the globe at 320px: PASS`,
  );

  // Clipboard and native share are stubbed only in the isolated test context.
  await page.evaluate(() => {
    window.__copied = "";
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value) => {
          window.__copied = value;
        },
      },
    });
  });
  for (const [label, expected] of [
    ["Скопировать номер", "+79064995714"],
    ["Скопировать «Чаевые»", "Чаевые"],
  ]) {
    const button = page
      .locator("#tips")
      .getByRole("button", { name: label, exact: true });
    await button.click();
    assert.equal(await page.evaluate(() => window.__copied), expected);
    await button.getByText("Скопировано", { exact: true }).waitFor();
    await page.clock.runFor(3100);
    assert.equal(await button.innerText(), label);
  }
  await page.getByRole("button", { name: "Поделиться", exact: true }).click();
  assert.match(
    await page.evaluate(() => window.__copied),
    /Моё предсказание на 2027 год/,
  );
  results.push(
    `${name}: exact phone/comment copy, feedback resets, share fallback: PASS`,
  );

  const reduced = await browser.newContext({
    viewport: { width: 320, height: 568 },
    reducedMotion: "reduce",
  });
  await reduced.route("https://mc.yandex.ru/**", (route) => route.abort());
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(baseURL);
  const started = Date.now();
  await reducedPage
    .getByRole("button", { name: "Открыть шар", exact: true })
    .click();
  await reducedPage.locator(".prediction-text").waitFor();
  assert.ok(
    Date.now() - started < 2000,
    "Reduced motion skips the long animation",
  );
  assert.equal(
    await reducedPage
      .locator(".snow-effect i")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await reducedPage.waitForFunction(() => {
    const card = document.querySelector(".prediction-card");
    if (!card) return false;
    const bounds = card.getBoundingClientRect();
    return bounds.top >= 0 && bounds.bottom <= innerHeight;
  });
  const visibleCard = await reducedPage
    .locator(".prediction-card")
    .evaluate((card) => {
      const bounds = card.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= innerHeight;
    });
  assert.ok(
    visibleCard,
    "The revealed card stays visible on a short phone screen",
  );
  const reducedArrow = reducedPage.getByRole("button", {
    name: "Перейти к чаевым",
  });
  await reducedArrow.waitFor();
  assert.equal(
    await reducedArrow
      .locator("svg")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await reducedPage.evaluate(() => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options) {
      if (this.id === "tips") window.__tipsScroll = options;
      return original.call(this, options);
    };
  });
  await reducedArrow.click();
  assert.equal(
    (await reducedPage.evaluate(() => window.__tipsScroll)).behavior,
    "auto",
  );
  results.push(
    `${name}: reduced motion, static arrow, instant scroll and card visibility on a short screen: PASS`,
  );

  const broken = await browser.newContext();
  await broken.route("https://mc.yandex.ru/**", (route) => route.abort());
  await broken.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("Storage blocked");
    };
    Storage.prototype.setItem = () => {
      throw new Error("Storage blocked");
    };
  });
  const brokenPage = await broken.newPage();
  await brokenPage.emulateMedia({ reducedMotion: "reduce" });
  await brokenPage.route("**/images/tips-qr.png", (route) => route.abort());
  await brokenPage.goto(baseURL);
  await brokenPage
    .getByRole("button", { name: "Открыть шар", exact: true })
    .click();
  await brokenPage.locator(".prediction-text").waitFor();
  await brokenPage.locator(".storage-warning").waitFor();
  await brokenPage.locator("main .qr-placeholder").scrollIntoViewIfNeeded();
  await brokenPage.locator("main .qr-placeholder").waitFor();
  results.push(`${name}: blocked LocalStorage and missing QR fallback: PASS`);
  assert.deepEqual(errors, [], `${name}: browser errors`);
  await browser.close();
  const engineResults = results
    .filter((line) => line.startsWith(name))
    .join("\n");
  await writeFile(
    `test-results/browser-results-${name}.txt`,
    engineResults + "\n",
  );
  console.log(engineResults);
}
await writeFile("test-results/browser-results.txt", results.join("\n") + "\n");
