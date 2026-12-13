import { expect, test } from "@playwright/test";
import { H, makePdf } from "./fixtures";

const KEY = "sk-ant-e2e-0123456789abcdefghijklmnop";

const goodQuestion = {
  title: "Double the number",
  type: "write_function",
  difficulty: "exam",
  prompt: "Read an integer n and print 2n.\n\n**Example:** input `3` -> output `6`",
  starter_code: `${H}main_program { int n; cin >> n; /* your code */ }\n`,
  reference_solution: `${H}main_program { long long n; cin >> n; cout << 2 * n << endl; }\n`,
  tests: [
    { stdin: "3", expected_stdout: "6" },
    { stdin: "0", expected_stdout: "0" },
    { stdin: "-4", expected_stdout: "-8" },
    { stdin: "1000000", expected_stdout: "2000000" },
    { stdin: "2147483647", expected_stdout: "4294967294" },
  ],
  expected_output: null,
};

test("upload with your own key: limits, exam map, self-checked questions, key never sent to Percy", async ({ page }) => {
  // Every request to Percy's own origin is checked for the key.
  const leaks: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost")) return;
    const blob = `${r.url()} ${JSON.stringify(r.headers())} ${r.postData() ?? ""}`;
    if (blob.includes(KEY)) leaks.push(r.url());
  });

  let generateCalls = 0;
  const sawHeaders: Record<string, string>[] = [];
  await page.route("https://api.anthropic.com/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, GET" },
      });
    }
    sawHeaders.push(req.headers());
    const body = req.postDataJSON() as { system: string; model: string };
    let out: unknown;
    if (body.system.includes("list the course's topics")) {
      out = {
        topics: [
          { name: "Loops", slide_share: 0.6, summary: "while and repeat loops" },
          { name: "Arrays", slide_share: 0.4, summary: "indexing arrays" },
        ],
      };
    } else if (body.system.includes("past exam papers")) {
      out = {
        questions: [
          { topic: "Loops", marks: 10, excerpt: "Q1 loops" },
          { topic: "Arrays", marks: 5, excerpt: "Q2 arrays" },
        ],
      };
    } else {
      generateCalls++;
      // The first generated question is broken: its self-check must reject it and trigger a rewrite.
      out =
        generateCalls === 1
          ? { ...goodQuestion, reference_solution: `${H}main_program { int n; cin >> n; cout << n << endl; }\n` }
          : goodQuestion;
    }
    await route.fulfill({
      status: 200,
      headers: { "access-control-allow-origin": "*", "content-type": "application/json" },
      body: JSON.stringify({
        model: body.model,
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(out) }],
        usage: { input_tokens: 120, output_tokens: 80 },
      }),
    });
  });

  await page.goto("/key");
  await page.getByTestId("api-key").fill(KEY);
  await page.getByTestId("save-key").click();
  await expect(page.getByTestId("key-badge")).toContainText("Your Anthropic key");

  await page.goto("/upload");
  await page.getByLabel("Course name").fill("E2E Course");
  const slides = makePdf([
    "Lecture 1. Loops: while loops, for loops and repeat in simplecpp. We count, sum digits and search with loops.",
    "Lecture 2. Arrays: declaring arrays, indexing from zero, finding the maximum and reversing arrays.",
  ]);
  const paper = makePdf([
    "Midsem 2024. Q1 (10 marks) Write a loop that sums the digits of n. Q2 (5 marks) Find the largest element of an array of n integers.",
  ]);

  // Limits are enforced before any AI call: a slides-only upload is refused.
  await page.getByTestId("pick-slides").setInputFiles({ name: "slides.pdf", mimeType: "application/pdf", buffer: slides });
  await expect(page.getByTestId("upload-issues")).toContainText("past paper");
  await expect(page.getByTestId("start-upload")).toBeDisabled();

  await page.getByTestId("pick-paper").setInputFiles({ name: "midsem.pdf", mimeType: "application/pdf", buffer: paper });
  await page.getByRole("button", { name: "6" }).click();
  await page.getByTestId("start-upload").click();

  await expect(page).toHaveURL(/\/course\/[0-9a-f-]{36}/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "E2E Course" })).toBeVisible();
  await expect(page.getByTestId("exam-map")).toBeVisible();
  await expect(page.getByRole("link", { name: /Double the number/ }).first()).toBeVisible();
  expect(generateCalls).toBeGreaterThan(6); // one rejected by self-check, then rewritten

  // Browser-side call carried the key and the direct-browser-access header; Percy's server never saw it.
  expect(sawHeaders[0]["x-api-key"]).toBe(KEY);
  expect(sawHeaders[0]["anthropic-dangerous-direct-browser-access"]).toBe("true");
  expect(leaks).toEqual([]);
});
