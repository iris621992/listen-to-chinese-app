import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { EXERCISES } from "../../lib/practice/exercises.ts";
import { SKILLS, exercisesFor, practisedTargets, readChoice, sessionHref, shuffled, targetHref } from "../../lib/practice/session.ts";

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const both = (value) => typeof value === "string" ? [value, value] : [value.vi, value.en];

test("every question is complete in both languages and has distinct options", () => {
  assert.equal(new Set(EXERCISES.map(({ id }) => id)).size, EXERCISES.length);
  for (const exercise of EXERCISES) {
    assert.match(exercise.id, /^bt-\d{3}$/);
    assert.ok(exercise.revision >= 1 && SKILLS.includes(exercise.skill), exercise.id);
    for (const text of [exercise.prompt, exercise.note, ...(exercise.meaning ? [exercise.meaning] : [])]) {
      assert.ok(text.vi.trim() && text.en.trim() && text.vi !== text.en, exercise.id);
    }
    const options = [exercise.answer, ...exercise.others];
    assert.equal(options.length, 3, exercise.id);
    for (const language of [0, 1]) assert.equal(new Set(options.map((option) => both(option)[language])).size, 3, exercise.id);
    assert.ok((exercise.sentence?.match(/___/g) ?? []).length <= 1, exercise.id);
    if (exercise.sentence?.includes("___")) assert.equal(typeof exercise.answer, "string", exercise.id);
  }
});

test("questions point at permanent word, sense and character identifiers", () => {
  for (const { id, target } of EXERCISES) {
    if (target.family === "vocabulary") {
      assert.match(target.id, /^vocab_[0-9a-f]{64}$/, id);
      assert.match(target.sense, /^ri_[0-9a-f]{64}$/, id);
    } else assert.match(target.id, /^character_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, id);
  }
});

test("a set is chosen by skill or by word, and unknown choices are refused", () => {
  assert.equal(exercisesFor({}, EXERCISES).length, EXERCISES.length);
  assert.equal(SKILLS.reduce((sum, skill) => sum + exercisesFor({ skills: [skill] }, EXERCISES).length, 0), EXERCISES.length);
  assert.equal(practisedTargets().reduce((sum, { count }) => sum + count, 0), EXERCISES.length);
  for (const { target, count } of practisedTargets()) assert.equal(exercisesFor({ targets: [target.id] }, EXERCISES).length, count);
  assert.equal(exercisesFor({ skills: ["listening"] }, EXERCISES), null);
  assert.equal(exercisesFor({ targets: ["vocab_unknown"] }, EXERCISES), null);
  assert.equal(exercisesFor({ skills: ["sound"] }, []), null);
});

test("kinds of knowledge and of question can be combined, and survive the address", () => {
  const words = exercisesFor({ families: ["vocabulary"] }, EXERCISES);
  const characters = exercisesFor({ families: ["character"] }, EXERCISES);
  assert.ok(words.every(({ target }) => target.family === "vocabulary"));
  assert.equal(words.length + characters.length, EXERCISES.length);
  assert.ok(exercisesFor({ families: ["character"], skills: ["sound", "form"] }, EXERCISES)
    .every(({ skill, target }) => target.family === "character" && ["sound", "form"].includes(skill)));
  assert.equal(exercisesFor({ families: ["character"], skills: ["meaning"] }, EXERCISES), null);
  assert.equal(exercisesFor({ families: ["grammar"] }, EXERCISES), null);

  const choice = { families: ["vocabulary", "character"], skills: ["sound", "form"], targets: [], size: 20 };
  const href = sessionHref(choice, {});
  assert.equal(href, "/practice/session?family=vocabulary,character&skill=sound,form&size=20");
  assert.deepEqual(readChoice(Object.fromEntries(new URL(href, "https://x.test").searchParams)), choice);
  assert.equal(readChoice({ size: "9999" }).size, 10);

  const picked = [words[0].target.id, characters[0].target.id];
  const both = exercisesFor(readChoice({ target: picked.join(",") }), EXERCISES);
  assert.deepEqual(new Set(both.map(({ target }) => target.id)), new Set(picked));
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
