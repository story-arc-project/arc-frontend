import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { API_ORIGIN } from "./fixtures/api-origin";
import { corsHeaders, stubApi } from "./fixtures/stub-api";
import type { Block } from "../types/archive";

const longOption = "매우긴선택지이름이좁은화면에서도삭제버튼을밀어내지않아야합니다".repeat(2);
const longTag = "매우긴아카이브태그이름이좁은화면에서도줄바꿈됩니다".repeat(2);
const blocks: Block[] = [
  {
    id: "touch-checklist", type: "checklist", label: "활동 체크리스트",
    value: { type: "checklist", options: [longOption, "남겨둘 선택지"], checked: ["남겨둘 선택지"] },
  },
  {
    id: "touch-tags", type: "tags", label: "활동 태그",
    value: { type: "tags", tags: [longTag, "남겨둘 태그"] },
  },
  {
    id: "touch-single", type: "single-select", label: "활동 선택",
    value: { type: "single-select", options: ["첫 번째", "두 번째"], selected: "두 번째" },
  },
  {
    id: "touch-repeatable", type: "repeatable-cell", label: "반복 기록 예시",
    value: {
      type: "repeatable-cell",
      columns: [{ key: "name", label: "제목", blockType: "text" }],
      rows: [{ id: "row-1", cells: { name: "첫 번째 기록" } }],
    },
  },
  {
    id: "touch-table", type: "table", label: "활동 비교표",
    value: { type: "table", columns: ["활동", "결과"], rows: [["첫 활동", "첫 결과"], ["둘째 활동", "둘째 결과"]] },
  },
];

async function openArchive(page: Page) {
  const stub = await stubApi(page, { authed: true });
  await page.route(`${API_ORIGIN}/experiences/exp-e2e-2`, async route => {
    if (route.request().method() !== "GET") return route.fallback();
    await route.fulfill({
      headers: corsHeaders(route.request().headers()["origin"] ?? "http://localhost:3000"),
      json: {
        status: "success", data: {
          id: "exp-e2e-2", user_id: "e2e-user", type: "team-project", importance: 3,
          created_at: "2026-02-20T09:00:00Z", updated_at: "2026-02-20T09:00:00Z",
          content: {
            title: "아카이브 터치 영역 확인", summary: "FRT-198 mock", status: "draft", tags: [],
            coreBlocks: [], extensionBlocks: [], customBlocks: blocks,
          },
        },
      },
    });
  });
  await page.goto("/archive/exp-e2e-2/edit");
  return stub;
}

async function expectSize(target: Locator, expected: number) {
  await expect(target).toBeVisible();
  await expect.poll(async () => {
    const box = await target.boundingBox();
    return box ? [box.width, box.height] : [];
  }).toEqual([expected, expected]);
}

async function tapEdge(page: Page, target: Locator) {
  await target.evaluate(element => element.scrollIntoView({ block: "center", inline: "center" }));
  const box = await target.boundingBox();
  if (!box) throw new Error("Expected a rendered touch target");
  const point = { x: box.x + box.width - 2, y: box.y + box.height / 2 };
  expect(await target.evaluate((element, { x, y }) => element.contains(document.elementFromPoint(x, y)), point)).toBe(true);
  await page.touchscreen.tap(point.x, point.y);
}

for (const width of [320, 390, 640, 1440]) {
  const mobile = width < 640;
  test.describe(`archive block targets at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, hasTouch: mobile });
    test("checklist, tags and table targets keep nearby fields intact", async ({ page }, testInfo) => {
      const stub = await openArchive(page);
      const checklistDelete = page.getByRole("button", { name: `${longOption} 삭제`, exact: true });
      const tagDelete = page.getByRole("button", { name: `${longTag} 삭제`, exact: true });
      const table = page.getByRole("group", { name: "활동 비교표" });
      const tableDelete = table.getByRole("button", { name: "행 삭제", exact: true }).first();
      await expectSize(checklistDelete, mobile ? 44 : 16);
      await expectSize(tagDelete, mobile ? 44 : 16);
      await expectSize(tableDelete, mobile ? 44 : 22);
      await expectSize(page.getByRole("button", { name: "블록 삭제", exact: true }).last(), mobile ? 44 : 22);
      // The experience-level tag field is outside the archive block card.
      const checklist = page.getByRole("group", { name: "활동 체크리스트" });
      const customBlocks = checklist.locator("xpath=ancestor::section[1]");
      const bounds = await customBlocks.evaluate(section => {
        const { left, right } = section.getBoundingClientRect();
        return { left, right, scrollWidth: section.scrollWidth, clientWidth: section.clientWidth };
      });
      expect(bounds.left).toBeGreaterThanOrEqual(0);
      expect(bounds.right).toBeLessThanOrEqual(width);
      expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth);
      // Check the content column as well as the card, since the edit/delete rail sits inside the card.
      const checklistRow = checklist.locator("xpath=ancestor::div[.//button[@aria-label='블록 편집']][1]");
      const actionRail = checklistRow.getByRole("button", { name: "블록 편집", exact: true }).locator("..");
      const railBounds = (await actionRail.boundingBox())!;
      for (const control of [checklistDelete, checklist.getByPlaceholder("항목 추가...")]) {
        const box = (await control.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(railBounds.x);
      }

      if (process.env.FRT198_CAPTURE) {
        await mkdir(process.env.FRT198_CAPTURE, { recursive: true });
        await customBlocks.screenshot({
          path: join(process.env.FRT198_CAPTURE, `archive-blocks-${width}.png`),
          animations: "disabled",
          style: "header, [class*=sticky], [class*=fixed], nextjs-portal { visibility: hidden !important; }",
        });
      }

      const neighbor = page.getByRole("checkbox", { name: /남겨둘 선택지/ });
      await expect(neighbor).toBeChecked();
      if (mobile) {
        await testInfo.attach(`checklist-${width}`, {
          body: await checklist.screenshot({ animations: "disabled" }),
          contentType: "image/png",
        });
        await tapEdge(page, checklistDelete);
        await expect(checklistDelete).toHaveCount(0);
        await expect(neighbor).toBeChecked();
        await tapEdge(page, tagDelete);
        await expect(tagDelete).toHaveCount(0);
        await expect(page.getByText("남겨둘 태그", { exact: true })).toBeVisible();
        await tapEdge(page, tableDelete);
        await expect(table.getByRole("textbox", { name: "활동 비교표 1행 1열 활동" })).toHaveValue("둘째 활동");
        await expect(table.getByRole("textbox", { name: "활동 비교표 2행 1열 활동" })).toHaveCount(0);
      }
      expect(stub.mutations).toHaveLength(0);
    });

    test("block settings retain option constraints and keep actual delete targets", async ({ page }) => {
      await openArchive(page);
      const dialog = page.getByRole("dialog", { name: "블록 설정" });
      const single = page.getByRole("combobox", { name: "활동 선택", exact: true });
      const singleBlock = single.locator("xpath=ancestor::div[3]");
      await singleBlock.getByRole("button", { name: "옵션 편집" }).click();
      const inlineDelete = singleBlock.getByRole("button", { name: "옵션 삭제" });
      await expectSize(inlineDelete.first(), mobile ? 44 : 20);
      await inlineDelete.first().click();
      await expect(inlineDelete).toBeDisabled();
      await expect(single).toHaveValue("두 번째");

      const modalCases = [
        { label: "활동 선택", name: "옵션 삭제", desktop: 20, disabled: true },
        { label: "반복 기록 예시", name: "열 삭제", desktop: 20 },
        { label: "활동 비교표", name: "활동 삭제" },
      ];
      for (const { label, name, desktop, disabled } of modalCases) {
        const block = page.getByText(label, { exact: true }).first()
          .locator("xpath=ancestor::div[.//button[@aria-label='블록 편집']][1]");
        await block.getByRole("button", { name: "블록 편집", exact: true }).click();
        const target = dialog.getByRole("button", { name, exact: true });
        if (mobile || desktop) await expectSize(target, mobile ? 44 : desktop!);
        if (disabled) {
          await expect(target).toBeDisabled();
        } else if (mobile) {
          await tapEdge(page, target);
          await expect(target).toHaveCount(0);
        }
        await dialog.getByRole("button", { name: "취소", exact: true }).click();
      }
    });

    test("hiding an optional block leaves the required input intact", async ({ page }) => {
      const stub = await stubApi(page, { authed: true });
      await page.goto("/archive/new");
      await page.getByRole("button", { name: "대외활동", exact: true }).click();
      const title = page.getByRole("textbox", { name: "경험명" });
      await title.fill("선택 필드 숨김 확인");
      const hide = page.getByRole("button", { name: /숨기기$/ }).first();
      await expectSize(hide, mobile ? 44 : 22);
      const hideName = await hide.getAttribute("aria-label");
      if (mobile) await tapEdge(page, hide);
      else await hide.click();
      await expect(page.getByRole("button", { name: hideName!, exact: true })).toHaveCount(0);
      await expect(title).toHaveValue("선택 필드 숨김 확인");
      expect(stub.mutations).toHaveLength(0);
    });
  });
}
