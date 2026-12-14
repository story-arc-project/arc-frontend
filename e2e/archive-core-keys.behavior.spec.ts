import { expect, test } from "@playwright/test";
import { stubApi, corsHeaders, STUB_API_URL } from "./fixtures/stub-api";
import { success } from "./fixtures/api-data";

// Synthetic local API boundary. This verifies the real form routes, not live persistence.
for (const width of [1440, 390]) {
  test(`FRT-187 new form saves core title and summary (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    const stub = await stubApi(page, { authed: true });
    await page.goto("/archive/new");
    await page.getByRole("button", { name: "대외활동", exact: true }).first().click();
    await page.getByRole("textbox", { name: "경험명", exact: true }).fill("안정키 새 경험");
    await page.getByRole("textbox", { name: "한 줄 요약", exact: true }).fill("새 경험 요약");
    await testInfo.attach(`frt187-new-${width}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
    await page.getByRole("button", { name: "완료", exact: true }).click();
    await expect.poll(() => stub.mutations.find(m => m.method === "POST" && m.path === "/experiences/")).toBeTruthy();
    const saved = stub.mutations.find(m => m.method === "POST" && m.path === "/experiences/")!.body;
    expect(saved).toMatchObject({ content: { title: "안정키 새 경험", summary: "새 경험 요약" } });
  });

  test(`FRT-187 legacy restores missing title and edits renamed summary (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await stubApi(page, { authed: true });
    let saved: unknown;
    await page.route(`${STUB_API_URL}/experiences/frt187-legacy`, async route => {
      const headers = corsHeaders(new URL(page.url()).origin);
      if (route.request().method() === "GET") {
        // v1 is a supported persisted shape. The summary uses its actual text type; the title block is absent.
        await route.fulfill({ headers, json: success({
          id: "frt187-legacy", user_id: "e2e-user", type: "extracurricular", importance: null,
          created_at: "2026-12-14T00:00:00Z", updated_at: "2026-12-14T00:00:00Z",
          content: { title: "저장된 제목", summary: "저장된 요약", status: "draft", tags: [],
            coreBlocks: [
              { id: "summary", key: "core.한 줄 요약", label: "짧은 설명", type: "text", value: { type: "text", text: "키 요약" } },
            ], extensionBlocks: [], customBlocks: [],
          },
        }) });
      } else if (["PUT", "PATCH"].includes(route.request().method())) {
        saved = route.request().postDataJSON();
        await route.fulfill({ headers, json: success(null) });
      } else await route.fallback();
    });
    await page.goto("/archive/frt187-legacy/edit");
    await expect(page.getByRole("textbox", { name: "경험명", exact: true })).toHaveValue("저장된 제목");
    await expect(page.getByRole("textbox", { name: "한 줄 요약", exact: true })).toHaveValue("키 요약");
    await page.getByRole("textbox", { name: "경험명", exact: true }).fill("키 제목 수정");
    await testInfo.attach(`frt187-renamed-${width}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
    await page.getByRole("button", { name: "완료", exact: true }).click();
    await expect.poll(() => saved).toBeTruthy();
    expect(saved).toMatchObject({ content: { title: "키 제목 수정", summary: "키 요약" } });
  });
}
