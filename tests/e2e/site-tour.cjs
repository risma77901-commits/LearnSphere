// Walks the site the way a visitor does, with buttons only: forge the sample Passport, fail the
// tour's exam, get a second lesson, pass, and take the Passport to VerifyLab. Then it opens every
// page on a phone. No AI model needed. See README.md here for how to start the three sites.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { chromium } = require("playwright");

const LEARNSPHERE = process.env.LEARNSPHERE_URL ?? "http://localhost:3000";
const OPENLAB = process.env.OPENLAB_URL ?? "http://127.0.0.1:3001";
const VERIFYLAB = process.env.VERIFYLAB_URL ?? "http://127.0.0.1:3002";

const step = (text) => console.log(`ok   ${text}`);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(20_000);
  const problems = [];
  const visited = [];
  // VerifyLab's refusal below is an HTTP 400, which browsers report as an error too.
  page.on("console", (m) => m.type() === "error" && !m.location().url.endsWith("/api/agent") && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("request", (r) => visited.push(new URL(r.url()).origin));
  const passport = (check) => page.waitForSelector(`.pass[data-check="${check}"]`);

  // The home page: a sample that VerifyLab really signed, and a slider to forge it with.
  await page.goto(LEARNSPHERE, { waitUntil: "networkidle" });
  await passport("genuine");
  await page.locator('.hero input[type="range"]').fill("12");
  await passport("forged");
  step("the sample Passport is genuine until somebody changes the score");
  assert.ok(!visited.includes(new URL(OPENLAB).origin) && !visited.includes(new URL(VERIFYLAB).origin), "the home page contacted a partner site");
  step("opening the home page doesn't contact the partner sites");

  // The tour: a weak answer first.
  await page.getByRole("button", { name: "Quick tour, answers included" }).click();
  await page.waitForURL(/\/learn\//);
  const session = page.url().split("/learn/")[1].split("#")[0];
  const tour = page.locator(".tour");
  const learnAndAnswer = async (answer) => {
    await tour.getByRole("button", { name: "Fill in the practice for me" }).click();
    await tour.getByRole("button", { name: "Hand in to OpenLab" }).click();
    await page.waitForSelector("#exam");
    await tour.getByRole("button", { name: answer }).click();
    await tour.getByRole("button", { name: "Hand in to VerifyLab" }).click();
  };
  await learnAndAnswer("Skimmed it on the bus");
  await page.waitForSelector("#second", { timeout: 60_000 });
  step("a weak answer fails, and LearnSphere orders a second lesson by itself");
  await learnAndAnswer("Actually got it");
  await page.waitForSelector("#done", { timeout: 60_000 });
  step("a good answer passes");

  // The Passport, on LearnSphere, in the command line tool and at VerifyLab.
  await page.goto(`${LEARNSPHERE}/passport/${session}`, { waitUntil: "networkidle" });
  await passport("genuine");
  const file = `${LEARNSPHERE}/passport/${session}/passport.json`;
  const verdict = execFileSync(process.execPath, [path.join(__dirname, "../../scripts/verify-passport.mjs"), file, "--issuer", VERIFYLAB], { encoding: "utf8" });
  assert.match(verdict, /^Genuine\./);
  step("its file is genuine for verify-passport");
  await page.getByRole("link", { name: "Check it at VerifyLab" }).click();
  await page.waitForURL(`${VERIFYLAB}/**`);
  await passport("genuine");
  const desk = page.locator(".desk textarea");
  const text = await desk.inputValue();
  assert.equal(JSON.parse(text).result.status, "mastered", "VerifyLab shows the Passport the visitor brought");
  await page.getByText("It is in our register too.").waitFor();
  step("VerifyLab finds it genuine and in its register");
  await desk.fill(text.replace(/"score": [\d.]+/, '"score": 11.5'));
  await passport("forged");
  step("VerifyLab notices a changed score");
  await page.locator(".refusal button").click();
  await page.getByText("answerKey").last().waitFor();
  step("VerifyLab refuses a request with an answer key in it");

  // Nothing may be wider than a phone.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  phone.on("pageerror", (e) => problems.push(String(e)));
  const pages = [`${LEARNSPHERE}/`, `${LEARNSPHERE}/learn/${session}`, `${LEARNSPHERE}/passport/${session}`, `${LEARNSPHERE}/nowhere`, `${OPENLAB}/`, `${VERIFYLAB}/`];
  for (const sim of ["plates", "selection", "sampling"]) pages.push(`${OPENLAB}/sim/${sim}`);
  for (const url of pages) {
    await phone.goto(url, { waitUntil: "networkidle" });
    const width = await phone.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `${url} is ${width}px wide on a 390px phone`);
  }
  step(`${pages.length} pages fit on a phone`);

  assert.deepEqual(problems, []);
  step("no errors in the browser console");
  await browser.close();
})().catch((e) => {
  console.error(`FAIL ${e.message}`);
  process.exit(1);
});
