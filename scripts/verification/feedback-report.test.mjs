import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const compiled = ts.transpileModule(await read("lib/feedbackReport.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { feedbackOutcome } = await import(`data:text/javascript,${encodeURIComponent(compiled)}`);

test("only an explicit SUBMITTED reply counts as sent", () => {
  assert.equal(feedbackOutcome({ outcome_code: "SUBMITTED" }, null), "SUBMITTED");
  assert.equal(feedbackOutcome({ outcome_code: "RATE_LIMITED" }, null), "RATE_LIMITED");
  assert.equal(feedbackOutcome({ outcome_code: "INVALID_INPUT" }, null), "INVALID_INPUT");
  for (const reply of [null, undefined, "SUBMITTED", {}, { outcome_code: "NEW_CODE" }]) {
    assert.equal(feedbackOutcome(reply, null), "FAILED");
  }
});

test("a refused guest is asked to sign in, any other error is a failure", () => {
  assert.equal(feedbackOutcome(null, { code: "42501" }), "SIGN_IN_REQUIRED");
  assert.equal(feedbackOutcome(null, { code: "PGRST202" }), "FAILED");
  assert.equal(feedbackOutcome({ outcome_code: "SUBMITTED" }, {}), "FAILED");
});

test("the form is on every learner page and writes only through the RPC", async () => {
  const [layout, button] = await Promise.all([read("app/layout.tsx"), read("components/FeedbackButton.tsx")]);
  assert.match(layout, /<FeedbackButton \/>/);
  assert.match(button, /pathname\.startsWith\("\/preview"\)\) return null/);
  assert.match(button, /rpc\("submit_feedback_report_v1"/);
  assert.doesNotMatch(button, /\.from\("feedback_reports"\)/);
  // The path is sent without its query string, which can carry search text.
  assert.match(button, /p_page_path: pathname,/);
});
