import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { SIZES, SKILLS, countFor, practisedTargets, readChoice, sessionHref, shuffled, targetHref } from "../../lib/practice/session.ts";

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const WORD = `vocab_${"a1".repeat(32)}`;
const CHARACTER = "character_540fe6c9-3a79-4362-8ca7-6b10aa6ed6a1";
const COLLECTION = "99999999-9999-4999-8999-999999999999";
const reread = (choice) => readChoice(Object.fromEntries(new URL(sessionHref(choice, {}), "https://x.test").searchParams));

test("a choice survives the address", () => {
  const nothing = { families: [], skills: [], targets: [], group: null, size: 10 };
  assert.deepEqual(readChoice({}), nothing);
  const full = { families: ["vocabulary", "character"], skills: ["sound", "form"], targets: [WORD, CHARACTER], group: null, size: 20 };
  assert.equal(sessionHref({ ...full, targets: [] }, {}), "/practice/session?family=vocabulary,character&skill=sound,form&size=20");
  assert.deepEqual(reread(full), full);
  for (const group of ["saved", "review", COLLECTION]) assert.deepEqual(reread({ ...nothing, group }), { ...nothing, group });
  for (const size of SIZES) assert.equal(reread({ size }).size, size);
});

test("an unknown choice is refused and a long one is cut", () => {
  assert.equal(readChoice({ family: "grammar" }), null);
  assert.equal(readChoice({ skill: "listening" }), null);
  assert.equal(readChoice({ target: "vocab_unknown" }), null);
  assert.equal(readChoice({ from: "everyone" }), null);
  assert.equal(readChoice({ size: "9999" }).size, 10);
  assert.equal(readChoice({ target: Array(30).fill(WORD).join(",") }).targets.length, 20);
});

test("totals add up by kind of knowledge and kind of question", () => {
  const counts = [{ family: "vocabulary", skill: "meaning", count: 5 }, { family: "vocabulary", skill: "sound", count: 2 }, { family: "character", skill: "sound", count: 3 }];
  assert.equal(countFor(counts), 10);
  assert.equal(countFor(counts, ["character"]), 3);
  assert.equal(countFor(counts, [], ["sound"]), 5);
  assert.equal(countFor(counts, ["character"], ["meaning"]), 0);
  assert.equal(SKILLS.reduce((sum, skill) => sum + countFor(counts, [], [skill]), 0), 10);
  assert.equal(practisedTargets([{ target: { id: WORD } }, { target: { id: WORD } }, { target: { id: CHARACTER } }]).length, 2);
});

test("the page never receives the whole bank", async () => {
  // Questions come from the database one set at a time, however many there are.
  assert.match(await read("lib/practice/bank.ts"), /practice_draw_v1/);
  assert.match(await read("lib/practice/bankBrowser.ts"), /practice_find_v1/);
  assert.doesNotMatch(await read("app/practice/PracticeBuilder.tsx"), /practice_draw|sentence|others/);
});

test("every request for questions names the learner's language", async () => {
  // Without it the database leaves out the questions written for one language.
  for (const path of ["lib/practice/bank.ts", "lib/practice/bankBrowser.ts"]) {
    const source = await read(path);
    const requests = source.split("rpc(\"practice_").slice(1).filter((request) => !request.startsWith("answer_v1"));
    assert.ok(requests.length);
    for (const request of requests) assert.match(request.slice(0, request.indexOf("})")), /p_locale: locale/);
  }
});

test("answers are kept only for a signed-in learner", async () => {
  assert.match(await read("app/practice/session/SessionRunner.tsx"), /if \(!signedIn\) return;[\s\S]*recordAnswer\(/);
  assert.match(await read("app/practice/session/page.tsx"), /if \(group && !learner\) redirect\(accountHref\("\/login"/);
});

test("shuffling keeps every option and leaves the original order alone", () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual([...shuffled(items)].sort(), items);
  assert.deepEqual(shuffled(items, () => 0), [2, 3, 4, 5, 1]);
  assert.deepEqual(items, [1, 2, 3, 4, 5]);
});

test("links keep the chosen language and level", () => {
  assert.equal(sessionHref({}, {}), "/practice/session");
  assert.equal(sessionHref({ skills: ["form"] }, { uiLang: "vi", level: "3" }), "/practice/session?skill=form&uiLang=vi&level=3");
  assert.equal(targetHref({ family: "character", id: "character_x" }, { uiLang: "vi" }), "/knowledge/characters/character_x?uiLang=vi");
  assert.equal(targetHref({ family: "vocabulary", id: "vocab_x" }, {}), "/knowledge/vocabulary/vocab_x");
});

test("word and character lessons lead to their questions, and questions can be reported", async () => {
  assert.match(await read("app/knowledge/vocabulary/[publicId]/page.tsx"), /<PracticeLink id=\{result\.detail\.publicId\}/);
  assert.match(await read("app/knowledge/characters/[characterKey]/PublishedCharacterLesson.tsx"), /<PracticeLink id=\{characterKey\}/);
  assert.match(await read("app/practice/session/SessionRunner.tsx"), /new CustomEvent\(FEEDBACK_OPEN_EVENT/);
  assert.match(await read("components/FeedbackButton.tsx"), /addEventListener\(FEEDBACK_OPEN_EVENT, report\)/);
});
