import { expect, test } from "@playwright/test";
import { DIGIT_SUM_BAD, DIGIT_SUM_OK, setEditor } from "./fixtures";

test("open question, submit a correct solution, pass", async ({ page }) => {
  await page.goto("/course/cs101");
  await page.getByRole("link", { name: /Sum of digits/ }).click();
  await expect(page.getByTestId("question-title")).toHaveText("Sum of digits");
  await setEditor(page, DIGIT_SUM_OK);
  await page.getByTestId("submit").click();
  const verdict = page.getByTestId("verdict");
  await expect(verdict).toHaveAttribute("data-passed", "true", { timeout: 30_000 });
  await expect(verdict).toContainText("All 5 tests passed");
  await expect(page.getByTestId("test-result")).toHaveCount(5);
});

test("a wrong solution shows which visible test failed, and the hidden test stays hidden", async ({ page }) => {
  await page.goto("/practice/cs101-digit-sum");
  await setEditor(page, DIGIT_SUM_BAD);
  await page.getByTestId("submit").click();
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-passed", "false", { timeout: 30_000 });
  const firstFail = page.locator('[data-testid="test-result"][data-passed="false"][data-hidden="false"]').first();
  await expect(firstFail).toContainText("Expected");
  await expect(firstFail).toContainText("1234");
  const hidden = page.locator('[data-testid="test-result"][data-hidden="true"]');
  await expect(hidden).toHaveCount(1);
  await expect(hidden).not.toContainText("Expected");
  await expect(hidden).toContainText("This test is hidden");
});

test("compile errors and infinite loops get clear messages", async ({ page }) => {
  await page.goto("/practice/cs101-digit-sum");
  await setEditor(page, "#include <simplecpp>\nmain_program { int x = ; }\n");
  await page.getByTestId("submit").click();
  await expect(page.getByTestId("verdict")).toContainText("didn't compile", { timeout: 30_000 });
  await setEditor(page, "#include <simplecpp>\nmain_program { while (true) {} }\n");
  await page.getByTestId("run").click();
  await expect(page.getByTestId("run-output")).toContainText("Time limit exceeded", { timeout: 30_000 });
});

test("without a server key, AI help sends you to the bring-your-own-key screen", async ({ page }) => {
  await page.goto("/practice/cs101-digit-sum");
  await page.getByTestId("explain").click();
  await expect(page).toHaveURL(/\/key\?reason=no_key/);
  await expect(page.getByTestId("byok-reason")).toBeVisible();
});
