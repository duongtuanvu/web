/* Local only, uses a disposable D1/R2 fixture. Uses real forms and restores
 * temporary records, without printing bootstrap secrets. */
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright";
const root = fileURLToPath(new URL("../../../../", import.meta.url)),
  origin = process.env.REALTY_TEST_ORIGIN || "http://localhost:3000";
assert.ok(
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname),
);
const credentials = JSON.parse(
    readFileSync(
      process.env.REALTY_TEST_CREDENTIALS ||
        resolve(root, "apps/api/.local-admin.json"),
      "utf8",
    ),
  ),
  dest = process.env.TEST_OUTPUT || resolve(root, "test-results/admin");
mkdirSync(dest, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : existsSync("/usr/lib/chromium/chromium")
      ? { executablePath: "/usr/bin/chromium" }
      : {}),
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const ctx = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    locale: "vi-VN",
  }),
  page = await ctx.newPage(),
  q = Date.now().toString(36),
  originHeaders = { Origin: origin },
  created = [],
  done = [],
  errors = [],
  logs = [];
let oldSettings;
page.setDefaultTimeout(45000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") logs.push(m.text());
});
const url = (p) => origin + "/api/admin/" + p,
  read = async (p) => {
    const r = await ctx.request.get(url(p));
    assert.ok(r.ok(), p + " " + r.status());
    return r.json();
  };
async function show(p) {
  await page.goto(origin + "/admin" + p, { waitUntil: "domcontentloaded" });
}
const createdForm = async (r, label, n, fill) => {
  await show("/" + r);
  await page
    .getByRole("button", { name: "Thêm " + label, exact: true })
    .click();
  const d = page.getByRole("dialog");
  await fill(d);
  await d.getByRole("button", { name: "Lưu thay đổi" }).click();
  await d.waitFor({ state: "hidden" });
  const row = (await read(r + "?q=" + encodeURIComponent(n))).items.find(
    (x) => x.title === n || x.name === n,
  );
  assert.ok(row, "Not saved: " + r);
  created.push([r, row.id]);
  return row;
};
try {
  await show("");
  await page.getByLabel("Email đăng nhập").fill(credentials.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.locator(".ra-metrics").waitFor();
  const agentName = "Môi giới QA " + q,
    agent = await createdForm("agents", "môi giới", agentName, async (d) => {
      await d.getByLabel(/^Họ tên/).fill(agentName);
      await d.getByLabel(/^Số điện thoại/).fill("0900000123");
    });
  done.push("Create agency profile");
  const cat = "Bản tin " + q,
    category = await createdForm("categories", "danh mục", cat, async (d) => {
      await d.getByLabel(/^Tên danh mục/).fill(cat);
    });
  const newsName = "Tin dự án " + q,
    article = await createdForm("articles", "bài viết", newsName, async (d) => {
      await d.getByLabel(/^Tiêu đề/).fill(newsName);
      await d.getByLabel(/^Danh mục bài viết/).selectOption(cat);
      await d
        .getByLabel(/^Nội dung/)
        .fill("Bài viết minh họa để kiểm thử lưu và tham chiếu danh mục.");
    });
  assert.equal(article.category, cat);
  done.push("Create category and article using live category selector");
  await show("/categories?edit=" + category.id);
  let d = page.getByRole("dialog");
  await d.getByLabel(/^Tên danh mục/).fill(cat + " mới");
  await d.getByRole("button", { name: "Lưu thay đổi" }).click();
  await d.waitFor({ state: "hidden" });
  assert.equal((await read("articles/" + article.id)).category, cat + " mới");
  done.push("Category rename propagated to article");
  const pgName = "Thông tin " + q;
  await createdForm("pages", "trang nội dung", pgName, async (d) => {
    await d.getByLabel(/^Tiêu đề/).fill(pgName);
    await d.getByLabel(/^Nội dung/).fill("Nội dung tĩnh của website minh họa.");
  });
  done.push("Create static page");
  const projectName = "Dự án QA " + q,
    project = await createdForm("projects", "dự án", projectName, async (d) => {
      await d.getByLabel(/^Tiêu đề/).fill(projectName);
      await d.getByLabel(/^Chủ đầu tư/).fill("Công ty minh họa");
      await d.getByLabel(/^Tỉnh \/ thành phố/).fill("Hà Nội");
      await d.getByLabel(/^Quận \/ huyện/).fill("Long Biên");
      await d.getByLabel("Tiến độ", { exact: true }).fill("Đang thi công");
      const img = d.locator(".ra-galleryadd input[type=file]");
      const buf = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9YYrG8cAAAAASUVORK5CYII=",
        "base64",
      );
      await img.setInputFiles([
        { name: "qa-1.png", mimeType: "image/png", buffer: buf },
        { name: "qa-2.png", mimeType: "image/png", buffer: buf },
      ]);
      await d.locator(".ra-gallery>div").nth(1).waitFor();
      await d.getByRole("button", { name: "Chọn ảnh 2 làm bìa" }).click();
      await d.getByRole("button", { name: "Đưa ảnh 2 lên" }).click();
    });
  assert.equal(project.images.length, 2);
  assert.equal(project.coverImage, project.images[0]);
  assert.match(project.images[0], /^\/api\/media\//);
  const img = await ctx.request.get(origin + project.images[0]);
  assert.equal(img.headers()["content-type"], "image/png");
  done.push(
    "Project CRUD + batch R2 uploads, cover, ordering, real image served",
  );
  const accountName = "Tài khoản QA " + q,
    accountEmail = "qa" + q + "@realty.test",
    pwd = randomBytes(20).toString("hex");
  await createdForm("staff", "tài khoản", accountName, async (d) => {
    await d.getByLabel(/^Họ tên/).fill(accountName);
    await d.getByLabel(/^Email đăng nhập/).fill(accountEmail);
    await d.getByLabel(/^Vai trò/).selectOption("agent");
    await d.getByLabel(/^Hồ sơ môi giới/).selectOption(agent.id);
    await d.getByLabel(/^Mật khẩu/).fill(pwd);
  });
  done.push("Create role-scoped agent account");
  const agentCtx = await browser.newContext(),
    other = await agentCtx.newPage();
  await other.goto(origin + "/admin");
  await other.getByLabel("Email đăng nhập").fill(accountEmail);
  await other.getByLabel("Mật khẩu", { exact: true }).fill(pwd);
  await other.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await other.locator(".ra-metrics").waitFor();
  assert.equal(
    await other.getByRole("link", { name: "Thương hiệu", exact: true }).count(),
    0,
  );
  await other.goto(origin + "/admin/settings");
  await other
    .getByRole("heading", { name: "Không có quyền truy cập" })
    .waitFor();
  assert.equal((await agentCtx.request.get(url("settings"))).status(), 403);
  await agentCtx.close();
  done.push(
    "Agent navigation, direct route and server access denied for branding",
  );
  await show("/properties");
  let csvTitle = "CSV thử " + q;
  await page.locator(".ra-listhead input[type=file]").setInputFiles({
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "title,type,purpose,price,area,projectId\n" +
        [csvTitle, "apartment", "sale", 1550000000, 45, project.id].join(","),
      "utf8",
    ),
  });
  d = page.getByRole("dialog");
  await d.getByRole("button", { name: "Nhập tệp" }).click();
  await d.waitFor({ state: "hidden" });
  const prop = (await read("properties?q=" + encodeURIComponent(csvTitle)))
    .items[0];
  assert.ok(prop?.id);
  created.push(["properties", prop.id]);
  await show("/projects?edit=" + project.id);
  await page.getByRole("link", { name: csvTitle, exact: true }).waitFor();
  done.push("CSV import and related listings link in project editor");
  oldSettings = await read("settings");
  await show("/settings");
  await page.getByLabel(/^Tên thương hiệu/).fill("Studio QA " + q);
  await page.getByRole("button", { name: "Lưu cấu hình" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Đã lưu cấu hình" })
    .waitFor();
  const fresh = await ctx.request.get(origin + "/api/settings");
  assert.equal((await fresh.json()).brandName, "Studio QA " + q);
  await page.getByRole("button", { name: "Module & SEO" }).click();
  assert.ok(
    await page.getByLabel("Cho phép công cụ tìm kiếm lập chỉ mục").isDisabled(),
  );
  done.push("Branding persists to public settings and demo SEO locked");
  await show("/pages");
  await page.getByLabel("Tìm trang nội dung").fill(pgName);
  await page
    .getByRole("button", { name: "Xóa " + pgName, exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xóa", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal((await read("pages?q=" + encodeURIComponent(pgName))).total, 0);
  done.push("Delete confirmation removes static page");
  assert.equal(errors.length, 0);
} finally {
  if (oldSettings)
    await ctx.request.patch(url("settings"), {
      headers: originHeaders,
      data: oldSettings,
    });
  for (const [r, id] of created.reverse())
    await ctx.request.delete(url(r + "/" + id), { headers: originHeaders });
  await ctx.request.post(url("logout"), { headers: originHeaders });
  await browser.close();
  writeFileSync(
    resolve(dest, "admin-cms-e2e.json"),
    JSON.stringify(
      {
        at: new Date().toISOString(),
        tests: done,
        pageErrors: errors,
        console: logs,
      },
      null,
      2,
    ),
  );
  console.log(done.join("\n"));
  console.log("page errors", errors.length, "console", logs.length);
}
