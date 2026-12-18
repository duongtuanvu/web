/* Run against an isolated local preview, never a production URL. The account is
   read from local bootstrap, never printed. No persistence required beyond QA. */
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const origin = process.env.REALTY_TEST_ORIGIN || "http://localhost:3000";
assert.ok(
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname),
  "Local preview only.",
);
const credentials = JSON.parse(
  readFileSync(
    process.env.REALTY_TEST_CREDENTIALS ||
      resolve(root, "apps/api/.local-admin.json"),
    "utf8",
  ),
);
const output = process.env.TEST_OUTPUT || resolve(root, "test-results/admin");
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : existsSync("/usr/lib/chromium/chromium")
      ? { executablePath: "/usr/bin/chromium" }
      : {}),
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const context = await browser.newContext({
  locale: "vi-VN",
  timezoneId: "Asia/Ho_Chi_Minh",
});
const page = await context.newPage();
page.setDefaultTimeout(45000);
const errors = [],
  logs = [],
  done = [],
  created = [];
const tick = Date.now().toString(36);
const headers = { Origin: origin };
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") logs.push(m.text());
});
const visit = async (path) => {
  await page.goto(origin + path, { waitUntil: "domcontentloaded" });
};
const result = async (resource, q) => {
  const r = await context.request.get(
    origin + "/api/admin/" + resource + "?q=" + encodeURIComponent(q),
  );
  assert.ok(r.ok(), resource + " " + r.status());
  return r.json();
};
const addRecord = async (resource, label, title, fill) => {
  await visit("/admin/" + resource);
  await page
    .getByRole("button", { name: "Thêm " + label, exact: true })
    .click();
  const d = page.getByRole("dialog");
  await fill(d);
  await d.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
  await d.waitFor({ state: "hidden" });
  const item = (await result(resource, title)).items.find(
    (v) => v.title === title || v.name === title,
  );
  assert.ok(item, "Saved " + resource + " must be in the API");
  created.push([resource, item.id]);
  return item;
};
try {
  await visit("/admin");
  await page.getByLabel("Email đăng nhập").fill(credentials.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.getByRole("heading", { name: "Tổng quan", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Hoạt động theo ngày" }).waitFor();
  done.push("Authenticated dashboard via HttpOnly cookie; API stats rendered");
  await page.reload();
  await page.getByRole("heading", { name: "Tổng quan", exact: true }).waitFor();
  done.push("Session persists after refresh");
  const propTitle = "Tin kiểm thử " + tick,
    prop = await addRecord(
      "properties",
      "bất động sản",
      propTitle,
      async (d) => {
        await d.getByLabel(/^Tiêu đề \*/).fill(propTitle);
        await d.getByLabel(/^Giá \(VNĐ\)/).fill("3500000000");
        await d.getByLabel(/^Diện tích/).fill("75");
        await d.getByLabel(/^Tỉnh \/ thành phố/).fill("Hà Nội");
        await d.getByLabel(/^Quận \/ huyện/).fill("Long Biên");
      },
    );
  assert.equal(prop.price, 3500000000);
  done.push("Create property from form and verify D1 data");
  await visit("/admin/properties?edit=" + prop.id);
  let d = page.getByRole("dialog");
  await d.getByLabel(/^Giá \(VNĐ\)/).fill("3600000000");
  await d.getByRole("button", { name: "Lưu thay đổi" }).click();
  await d.waitFor({ state: "hidden" });
  assert.equal(
    (await result("properties", propTitle)).items.find((x) => x.id === prop.id)
      .price,
    3600000000,
  );
  done.push("Deep-link listing, edit price, verified after request");
  const leadName = "Khách kiểm thử " + tick,
    lead = await addRecord("leads", "khách hàng", leadName, async (d) => {
      await d.getByLabel(/^Họ tên/).fill(leadName);
      await d.getByLabel(/^Số điện thoại/).fill("0900000001");
      await d.getByLabel(/^Bất động sản quan tâm/).selectOption(prop.id);
      await d.getByLabel("Lịch hẹn", { exact: true }).fill("2027-02-03T09:30");
    });
  assert.equal(
    new Date(lead.viewingAt).toISOString(),
    "2027-02-03T02:30:00.000Z",
  );
  done.push("Assigned lead + local appointment correctly stored UTC");
  await visit("/admin/leads?edit=" + lead.id);
  d = page.getByRole("dialog");
  await d.getByLabel("Ghi chú mới").fill("Khách hẹn xem căn mẫu");
  await d.getByRole("button", { name: "Thêm ghi chú" }).click();
  await d.getByText("Khách hẹn xem căn mẫu", { exact: true }).waitFor();
  await d.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.getByRole("button", { name: "Kanban", exact: true }).click();
  await page.getByLabel("Trạng thái của " + leadName).selectOption("scheduled");
  await page
    .getByRole("status")
    .filter({ hasText: "Đã cập nhật trạng thái." })
    .waitFor();
  assert.equal(
    (await result("leads", leadName)).items.find((x) => x.id === lead.id)
      .status,
    "scheduled",
  );
  done.push("Add note, Kanban stage persists in D1");
  await visit("/admin/properties");
  await page.getByLabel("Tìm bất động sản").fill(propTitle);
  await page
    .getByRole("button", { name: "Sửa " + propTitle, exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Nhân bản " + propTitle, exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Đã nhân bản tin đăng." })
    .waitFor();
  const clone = (await result("properties", propTitle)).items.find(
    (x) => x.id !== prop.id,
  );
  assert.ok(clone);
  created.push(["properties", clone.id]);
  assert.equal(clone.status, "draft");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất CSV", exact: true }).click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /\.csv$/);
  done.push("Search, clone, download real CSV");
  const widths = [375, 390, 768, 1024, 1440];
  for (const [section, ready] of [
    ["", ".ra-metrics"],
    ["/properties", ".ra-table"],
    ["/leads", ".ra-table"],
    ["/settings", ".ra-settingsbody"],
  ]) {
    await visit("/admin" + section);
    await page.locator(ready).waitFor();
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const dim = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        innerWidth,
      ]);
      assert.ok(
        dim[0] <= dim[1] + 1,
        section + " " + w + "px overflow: " + dim,
      );
      if ((w === 375 || w === 1440) && section === "")
        await page.screenshot({
          path: resolve(output, "dashboard-" + w + ".jpg"),
          type: "jpeg",
          quality: 83,
        });
    }
    done.push(
      "Real admin " +
        (section || "dashboard") +
        " renders without page overflow across " +
        widths.join("/") +
        "px",
    );
  }
  await page.setViewportSize({ width: 375, height: 844 });
  await page.getByRole("button", { name: "Mở điều hướng" }).click();
  await page.getByRole("link", { name: "Bất động sản", exact: true }).click();
  await page
    .getByRole("heading", { name: "Bất động sản", exact: true })
    .waitFor();
  done.push("Mobile navigation works at 375px");
  await visit("/admin/leads?edit=" + lead.id);
  await page.getByText("Khách hẹn xem căn mẫu", { exact: true }).waitFor();
  done.push("Note persists upon reopening");
  assert.deepEqual(errors, []);
} finally {
  for (const [r, id] of created.reverse()) {
    const s = await context.request.delete(
      origin + "/api/admin/" + r + "/" + id,
      { headers },
    );
    if (!s.ok()) console.error("Test cleanup did not complete", r, s.status());
  }
  await context.request.post(origin + "/api/admin/logout", { headers });
  await browser.close();
  writeFileSync(
    resolve(output, "admin-e2e.json"),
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
  console.log("Page errors:", errors.length, "console errors:", logs.length);
}
