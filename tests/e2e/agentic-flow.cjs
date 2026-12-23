const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
  const shot = (n) => page.screenshot({ path: `${process.env.SHOTS ?? "/tmp"}/learnsphere-${n}.png` });
  const chatText = () => page.locator("#ns-msgs").innerText();
  async function send(msg) {
    const before = (await chatText()).split("RESULT(").length;
    await page.fill("#ns-input", msg);
    await page.press("#ns-input", "Enter");
    return before;
  }
  async function waitResult(before, timeout = 60000) {
    await page.waitForFunction((b) => document.querySelector("#ns-msgs").innerText.split("RESULT(").length > b, before, { timeout });
  }
  await page.goto("http://localhost:3000/");
  await page.click(".assistant-launcher");
  await page.waitForFunction(() => /connected|needs/i.test(document.querySelector("#assistant-status").textContent), null, { timeout: 30000 });
  console.log("status:", await page.textContent("#assistant-status"));
  await shot("01-open");

  let b = await send("Please start the lesson");
  await page.waitForURL(/\/learn\//, { timeout: 60000 });
  await waitResult(b);
  console.log("started:", page.url());
  await shot("02-started");

  b = await send("submit practice q1 convergent, q2 deep, q3 transform");
  await page.waitForSelector("dialog.assistant-review", { timeout: 30000 });
  await shot("03-practice-dialog");
  console.log("dialog:", (await page.innerText("dialog.assistant-review")).slice(0, 300).replace(/\n/g, " | "));
  await page.locator("dialog.assistant-review button").first().click();
  await waitResult(b);
  await page.waitForSelector("text=Transfer assessment", { timeout: 30000 });
  await shot("04-assessment");

  b = await send("submit my essay good");
  await page.waitForSelector("dialog.assistant-review", { timeout: 30000 });
  await page.locator("dialog.assistant-review button").first().click();
  await waitResult(b, 90000);
  await page.waitForTimeout(1500);
  await shot("05-graded");
  console.log("after essays:", (await chatText()).split("RESULT(").pop().slice(0, 300));

  b = await send("Ask VerifyLab: is my passport genuine? verify");
  await page.waitForSelector("#ns-msgs .ns-consent", { timeout: 30000 });
  await shot("06-consent");
  console.log("consent:", (await page.innerText("#ns-msgs .ns-consent")).replace(/\n/g, " | "));
  await page.locator("#ns-msgs .ns-consent-actions button").first().click();
  await waitResult(b, 90000);
  await page.waitForTimeout(1000);
  await shot("07-verified");
  console.log("verify:", (await chatText()).split("RESULT(").pop().slice(0, 600));

  b = await send("explain via openlab");
  await page.waitForSelector("#ns-msgs .ns-consent-actions button", { timeout: 30000 });
  await page.locator("#ns-msgs .ns-consent-actions button").first().click();
  await waitResult(b, 90000);
  console.log("openlab:", (await chatText()).split("RESULT(").pop().slice(0, 300));
  await shot("08-openlab");
  if ((await chatText()).includes("Error from tool")) errors.push("A tool call failed. Look for 'Error from tool' above.");
  console.log("Errors:", errors.length ? errors.slice(0, 10) : "none");
  if (errors.length) process.exitCode = 1;
  await browser.close();
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
