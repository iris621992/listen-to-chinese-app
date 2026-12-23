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

const imagesCompiled = ts.transpileModule(await read("lib/feedbackImages.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { sendFeedbackImages } = await import(`data:text/javascript,${encodeURIComponent(imagesCompiled)}`);

function fakeClient(reply, upload) {
  const calls = [];
  return { calls,
    rpc: async (name, args) => { calls.push([name, args]); return reply; },
    storage: { from: (bucket) => ({ upload: async (path, blob, options) => {
      calls.push([bucket, path, options.upsert]);
      return upload(path);
    } }) },
  };
}

test("pictures go only to the places reserved for the report, and only stored ones count", async () => {
  const client = fakeClient({ data: { outcome_code: "RESERVED", paths: ["a.jpg", "b.jpg"] }, error: null },
    (path) => path === "a.jpg" ? { error: null } : { error: { message: "refused" } });
  assert.equal(await sendFeedbackImages(client, "report", [new Blob(["1"]), new Blob(["2"])]), 1);
  assert.deepEqual(client.calls, [
    ["reserve_feedback_images_v1", { p_report_id: "report", p_count: 2 }],
    ["feedback-images", "a.jpg", false], ["feedback-images", "b.jpg", false],
  ]);
});

test("without a reserved place nothing is uploaded and nothing throws", async () => {
  const none = () => assert.fail("must not upload");
  for (const reply of [{ data: { outcome_code: "STORAGE_FULL" }, error: null }, { data: null, error: { code: "PGRST202" } }]) {
    assert.equal(await sendFeedbackImages(fakeClient(reply, none), "report", [new Blob(["1"])]), 0);
  }
  const unused = fakeClient(null, none);
  assert.equal(await sendFeedbackImages(unused, undefined, [new Blob(["1"])]), 0);
  assert.equal(await sendFeedbackImages(unused, "report", []), 0);
  assert.equal(unused.calls.length, 0);
});
