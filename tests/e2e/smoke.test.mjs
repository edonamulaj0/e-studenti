/**
 * Browser smoke tests against the production build, served like Cloudflare
 * Pages with the real public/_headers (scripts/serve-static.mjs) and the stub
 * API. They catch what unit tests cannot: a page that no longer hydrates, a
 * script the CSP blocks, a navbar that wraps, horizontal scroll on phones.
 *
 *   node --test tests/e2e/*.test.mjs   (E2E_URL defaults to http://127.0.0.1:4180;
 *   CHROMIUM_PATH names a browser when Playwright's own is not installed)
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { chromium } from "playwright";

const BASE = process.env.E2E_URL || "http://127.0.0.1:4180";
const PAGES = [
  "/",
  "/materialet",
  "/materialet/anatomia-1-med",
  "/lenda/anatomi-med",
  "/kerkesat",
  "/universitetet",
  "/universitetet/universiteti-i-prishtines-hasan-prishtina",
  "/universitetet/universiteti-i-prishtines-hasan-prishtina/fiek",
  "/universitetet/universiteti-i-prishtines-hasan-prishtina/fiek/elektroenergjetike-bsc-prishtine",
  "/universitetet/kolegji-ubt/shendetesi-mjekesi",
  "/universitetet/kolegji-ubt/shendetesi-mjekesi/estetike-dhe-kozmetologji-bsc-prishtine",
  "/llogaria/hyr",
  "/privatesia",
  "/informacione",
  "/pranimi",
  "/komuniteti",
  "/testi",
  "/profesionet",
  "/profesionet/infermier",
  "/banimi-dhe-mensa",
  "/ambasadoret",
  "/erasmus",
  "/nuk-ekziston",
];

let browser;
before(async () => {
  // CI installs the browser that matches this Playwright; elsewhere one can be named.
  browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );
});
after(async () => {
  await browser?.close();
});

/** Opens a page and collects everything that went wrong while it loaded. */
async function open(path, viewport = { width: 1280, height: 900 }) {
  const page = await browser.newPage({ viewport });
  const problems = [];
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    const text = message.text();
    // The stub's materials point at files that do not exist, so their previews fail by design.
    if (message.type() === "error" && !/Failed to load resource|PDF render error/.test(text)) {
      problems.push(`console: ${text.slice(0, 200)}`);
    }
  });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  return { page, problems };
}

describe("every page", () => {
  for (const path of PAGES) {
    it(`${path} loads, hydrates and breaks no CSP rule`, async () => {
      const { page, problems } = await open(path);
      // Only a hydrated page switches language.
      await page.click('button:has-text("EN")');
      await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 5000 });
      assert.deepEqual(problems, []);
      await page.close();
    });
  }
});

describe("security headers", () => {
  it("an inline script injected at runtime is refused", async () => {
    const { page } = await open("/");
    const ran = await page.evaluate(async () => {
      const script = document.createElement("script");
      script.textContent = "window.__injected = true";
      document.body.append(script);
      await new Promise((resolve) => setTimeout(resolve, 50));
      return window.__injected === true;
    });
    assert.equal(ran, false);
    await page.close();
  });

  it("link previews point at PNG images that are served as images", async () => {
    const { page } = await open("/materialet/anatomia-1-med");
    const image = await page.getAttribute('meta[property="og:image"]', "content");
    assert.match(image, /\/opengraph-image\.png\?/);
    const response = await page.request.get(BASE + new URL(image).pathname);
    assert.equal(response.headers()["content-type"], "image/png");
    await page.close();
  });
});

describe("layout", () => {
  for (const width of [390, 768, 1024, 1280, 1440]) {
    it(`navbar and pages fit at ${width}px`, async () => {
      const { page } = await open("/", { width, height: 900 });
      const layout = await page.evaluate(() => {
        const bar = document.querySelector("div.relative.mx-auto.flex");
        const wrapped = [...bar.querySelectorAll("a, button")].filter(
          (el) => el.offsetParent && el.getBoundingClientRect().height > 52
        );
        return {
          barOverflows: bar.scrollWidth > bar.clientWidth,
          wrapped: wrapped.map((el) => el.textContent.trim()),
          pageScrollsSideways: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      assert.deepEqual(layout, { barOverflows: false, wrapped: [], pageScrollsSideways: false });
      await page.close();
    });
  }
});

describe("materials", () => {
  it("can be marked useful from their page", async () => {
    const { page, problems } = await open("/materialet/anatomia-1-med");
    const useful = page.locator('button[aria-label="Po, më ndihmoi"]');
    await useful.waitFor({ timeout: 10000 });
    assert.equal((await useful.textContent()).trim(), "2");
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("filters", () => {
  it("apply at once, narrow the other lists and show removable chips", async () => {
    const { page, problems } = await open("/materialet");
    const bar = page.locator("#filters-bar");
    await bar.getByRole("button", { name: /^Fakulteti$/ }).click();
    await page.locator("#filters-bar-faculties").getByRole("button", { name: /^Fakulteti i Mjekësisë/ }).click();
    // A single-choice filter closes its panel once picked.
    assert.equal(await page.locator("#filters-bar-faculties").count(), 0);
    const chip = page.locator('ul[aria-label="Filtrat aktivë"] button', { hasText: "Fakulteti i Mjekësisë" });
    await chip.waitFor({ timeout: 10000 });
    await page.getByText("1 materiale", { exact: true }).waitFor({ timeout: 10000 });
    assert.match(page.url(), /faculty=MED/);
    // A UP faculty leaves only UP among the universities.
    await bar.getByRole("button", { name: /^Universiteti/ }).click();
    const universities = page.locator("#filters-bar-universities");
    assert.equal(await universities.getByText("UHZ Pejë").count(), 0);
    await page.keyboard.press("Escape");
    assert.equal(await universities.count(), 0);
    await chip.click();
    await page.getByText("2 materiale", { exact: true }).waitFor({ timeout: 10000 });
    await bar.getByRole("button", { name: /^Universiteti/ }).click();
    assert.equal(await universities.getByText("UHZ Pejë").count(), 1);
    assert.deepEqual(problems, []);
    await page.close();
  });

  it("on phones, open on a full screen, say how many materials match and close", async () => {
    const { page, problems } = await open("/materialet", { width: 390, height: 844 });
    await page.getByRole("button", { name: /^Filtrat/ }).click();
    const screen = page.locator("#filters-screen");
    await screen.getByRole("button", { name: /^Fakulteti$/ }).click();
    await screen.getByRole("button", { name: /^Fakulteti i Mjekësisë/ }).click();
    const done = screen.getByRole("button", { name: "Shiko 1 materiale" });
    await done.waitFor({ timeout: 10000 });
    await done.click();
    assert.equal(await screen.count(), 0);
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("sections", () => {
  it("a section name in the bar opens its own page, and its arrow opens the panel", async () => {
    const { page, problems } = await open("/");
    await page.getByRole("button", { name: "Hap Pranimi" }).click();
    await page.locator("#menu-pranimi").getByRole("link", { name: /Testi i interesave/ }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("navigation", { name: "Kryesore" }).getByRole("link", { name: "Pranimi", exact: true }).click();
    await page.waitForURL(/\/pranimi$/);
    await page.getByRole("heading", { level: 1, name: "Pranimi" }).waitFor();
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("interest test", () => {
  it("walks through six pages of questions and shows matching professions", async () => {
    const { page, problems } = await open("/testi");
    await page.getByRole("button", { name: "Fillo testin" }).click();
    for (let step = 0; step < 6; step += 1) {
      const next = page.getByRole("button", { name: step === 5 ? "Shiko rezultatin" : "Vazhdo" });
      assert.equal(await next.isDisabled(), true);
      const groups = page.locator("fieldset");
      for (let i = 0; i < 6; i += 1) {
        // Like the social questions most, so the result is predictable.
        const label = i === step % 6 ? "Më pëlqen" : "Ndoshta";
        await groups.nth(i).getByText(label, { exact: true }).click();
      }
      await next.click();
      if (step === 0) {
        // Leaving and coming back keeps the answers and the page.
        await page.reload();
        await page.getByText("Hapi 2 nga 6").waitFor();
        await page.getByText("6 / 36").waitFor();
      }
    }
    await page.getByText("Rezultati yt").waitFor();
    assert.ok((await page.locator('a[href^="/profesionet/"]').count()) >= 6);
    await page.reload();
    await page.getByText("Rezultati yt").waitFor();
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("search", () => {
  it("a search with no results offers to request the material", async () => {
    const { page, problems } = await open("/materialet");
    await page.fill('input[type="search"], input[placeholder*="Kërko"]', "kimi organike");
    const cta = page.locator('a:has-text("Kërkojeni")');
    await cta.waitFor({ timeout: 10000 });
    assert.equal(await cta.getAttribute("href"), "/kerkesat?kerko=kimi%20organike");
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("programme search", () => {
  it("shows where a programme is taught, typos and places included", async () => {
    const { page, problems } = await open("/universitetet");
    const box = page.getByRole("searchbox");
    await box.fill("infermjeri");
    await page.getByRole("heading", { name: "Infermieri", exact: true }).waitFor({ timeout: 5000 });
    assert.match(await page.getByRole("status").first().textContent(), /4 universitete/);
    assert.match(page.url(), /\?kerko=infermjeri$/);
    await box.fill("psikologji peja");
    await page.getByText("Nuk ofrohet në «peja»").waitFor({ timeout: 5000 });
    await box.fill("stommatollogjji");
    await page.getByRole("button", { name: "Stomatologji", exact: true }).click();
    assert.equal(await box.inputValue(), "Stomatologji");
    await page.getByRole("button", { name: "Pastro kërkimin" }).click();
    assert.equal(await page.getByRole("link", { name: /Kolegji AAB/ }).count(), 1);
    assert.deepEqual(problems, []);
    await page.close();
  });
});

describe("erasmus", () => {
  it("groups calls by university, marks expired ones, and lists Mundus programmes", async () => {
    const { page, problems } = await open("/erasmus");
    await page.getByRole("heading", { name: "Universiteti i Prishtinës Hasan Prishtina" }).waitFor({ timeout: 10000 });
    assert.equal(await page.getByRole("heading", { name: "Universiteti Isa Boletini, Mitrovicë" }).count(), 1);
    // The expired call is shown, after the open ones, and marked.
    await page.getByText("University of Graz").waitFor({ timeout: 5000 });
    assert.equal(await page.getByText(/^E skaduar më/).count(), 1);
    await page.getByRole("tab", { name: "Bursat Erasmus Mundus" }).click();
    await page.getByText("European Master's in Sexology").waitFor({ timeout: 5000 });
    assert.match(page.url(), /#mundus$/);
    assert.deepEqual(problems, []);
    await page.close();
  });
});
