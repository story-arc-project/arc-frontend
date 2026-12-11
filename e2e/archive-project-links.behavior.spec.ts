import { expect, test } from "@playwright/test";
import { stubApi, corsHeaders, STUB_API_URL } from "./fixtures/stub-api";
import { success } from "./fixtures/api-data";
import { getTemplateForType } from "../lib/constants/templates-v2";

for (const width of [1440, 390]) {
  test(`FRT-289 preserves distinct project links after save (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await stubApi(page, { authed: true });
    const sections = getTemplateForType("education").extensions;
    const source = sections.find(s => s.id === "edu-detail")!.blocks.find(b => b.linkConfig)!;
    const target = sections.find(s => s.id === "edu-projects")!.blocks.find(b => b.type === "repeatable-cell")!;
    let content = {
      schema_version: 2, title: "수업 프로젝트 연결 확인", status: "draft", tags: [], custom: [],
      fields: {
        [source.key!]: { ...source.value, rows: [
          { id: "a", cells: { item: "사용자 인터뷰 분석" }, linkedProjectRowId: 5 },
          { id: "b", cells: { item: "시장 조사" }, linkedProjectRowId: "5" },
        ] },
        [target.key!]: { ...target.value, rows: [
          { id: "5", cells: { name: "시장 조사 보고서" } },
          { id: 5, cells: { name: "사용자 인터뷰 보고서" } },
        ] },
      },
    };
    let saved = false;
    await page.route(`${STUB_API_URL}/experiences/frt289-preview`, async route => {
      const headers = corsHeaders(new URL(page.url()).origin);
      if (route.request().method() === "GET") {
        return route.fulfill({ headers, json: success({
          id: "frt289-preview", user_id: "e2e-user", type: "education", importance: 3, content,
          created_at: "2026-08-12T00:00:00Z", updated_at: "2026-08-12T00:00:00Z",
        }) });
      }
      if (["PATCH", "PUT"].includes(route.request().method())) {
        content = route.request().postDataJSON().content;
        saved = true;
        return route.fulfill({ headers, json: success(null) });
      }
      return route.fallback();
    });
    const links = page.getByRole("button", { name: "연결됨", exact: true });
    const open = async () => {
      await page.goto("/archive/frt289-preview/edit");
      await expect(links).toHaveCount(2);
      await expect(links.first()).toHaveAttribute("title", "사용자 인터뷰 보고서");
      await expect(links.last()).toHaveAttribute("title", "시장 조사 보고서");
    };
    await open();
    await links.first().hover();
    await testInfo.attach(`frt289-links-${width}`, {
      body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png",
    });
    await links.first().click();
    await expect(page.locator('[data-row-id="5-1"]').first()).toBeInViewport();
    await testInfo.attach(`frt289-target-${width}`, {
      body: await page.screenshot({ animations: "disabled" }), contentType: "image/png",
    });
    await page.getByRole("button", { name: "완료", exact: true }).click();
    await expect.poll(() => saved).toBe(true);
    expect(content.fields[source.key!].rows).toMatchObject([{ linkedProjectRowId: "5-1" }, { linkedProjectRowId: "5" }]);
    await open();
  });
}
