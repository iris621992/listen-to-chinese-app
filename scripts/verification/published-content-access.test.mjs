import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { SHARED_READS, contentKeyHeaders, createSharedFetch } from "../../lib/supabase/contentAccess.ts";

const root = new URL("../../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const KEY = "publishable-key-for-tests";
const SITE = "https://projectref.supabase.co/rest/v1/";
const DETAIL = `${SITE}rpc/get_public_vocabulary_entry_v12`;
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });

/** A database and an empty shelf, both of which count what they are asked. */
function setup(answer = () => json({ entry: 1 })) {
  const state = { version: "7", now: 0, asked: [], kept: new Map(), versionReads: 0 };
  const request = async (url, init) => {
    if (String(url).endsWith("published_content_version_v1")) {
      state.versionReads += 1;
      return state.version instanceof Response ? state.version.clone() : json(state.version);
    }
    state.asked.push(String(url));
    return answer(url, init);
  };
  const keep = async (key, load) => {
    const id = JSON.stringify(key);
    if (!state.kept.has(id)) state.kept.set(id, await load());
    return state.kept.get(id);
  };
  return { state, read: createSharedFetch(KEY, { request, keep, now: () => state.now }) };
}
const post = (body = "{}", headers = {}) => ({ method: "POST", body, headers: { authorization: `Bearer ${KEY}`, ...headers } });

test("the same lesson asked for twice at the same moment is read once, and a failure reaches both", async () => {
  const { state, read } = setup();
  const answers = await Promise.all([read(DETAIL, post()), read(DETAIL, post()), read(DETAIL, post('{"p_locale_code":"en"}'))]);
  assert.deepEqual(await Promise.all(answers.map((answer) => answer.json())), Array(3).fill({ entry: 1 }));
  assert.equal(state.asked.length, 2);
  const broken = setup(() => json({ message: "timeout" }, 500));
  const failures = await Promise.all([broken.read(DETAIL, post()), broken.read(DETAIL, post())]);
  assert.deepEqual(failures.map(({ status }) => status), [500, 500]);
  assert.equal(broken.state.asked.length, 1);
  await broken.read(DETAIL, post());
  assert.equal(broken.state.asked.length, 2, "a failure is not remembered");
});

test("a published lesson is read once for every reader and again after a new publication", async () => {
  const { state, read } = setup();
  assert.deepEqual(await (await read(DETAIL, post())).json(), { entry: 1 });
  assert.deepEqual(await (await read(DETAIL, post())).json(), { entry: 1 });
  assert.equal(state.asked.length, 1);
  assert.equal(state.versionReads, 1);
  await read(DETAIL, post('{"p_locale_code":"en"}'));
  assert.equal(state.asked.length, 2);
  state.version = "8";
  state.now += 11_000;
  await read(DETAIL, post());
  assert.equal(state.asked.length, 3);
});

test("nothing read with a learner's session is kept", async () => {
  const { state, read } = setup();
  await read(DETAIL, post("{}", { authorization: "Bearer a.learner.session" }));
  await read(DETAIL, post("{}", { authorization: "Bearer a.learner.session" }));
  assert.equal(state.asked.length, 2);
  assert.equal(state.kept.size, 0);
});

test("personal reads are never kept, even through the shared client", async () => {
  const { state, read } = setup();
  for (const name of ["profiles", "saved_library_vocabulary", "learner_notes", "rpc/saved_library_list_v1", "rpc/learner_notes_list_v1",
    "rpc/practice_groups_v1", "rpc/practice_history_v1", "rpc/practice_draw_v1", "rpc/practice_count_v1"]) {
    await read(SITE + name, name.startsWith("rpc/") ? post() : { method: "GET", headers: {} });
  }
  assert.equal(state.asked.length, 9);
  assert.equal(state.kept.size, 0);
});

test("the list of shared reads holds published lessons only", () => {
  // A new name needs a deliberate change here: check first that its answer is the same for every reader.
  for (const name of SHARED_READS) {
    assert.match(name, /^(hanzi_character_current_publications_v2|grammar_current_publications_v1|rpc\/get_public_vocabulary_entr(ies|y_v\d+))$/);
  }
});

test("a failure is never kept", async () => {
  let fail = true;
  const { state, read } = setup(() => fail ? json({ message: "busy" }, 503) : json({ entry: 1 }));
  assert.equal((await read(DETAIL, post())).status, 503);
  assert.equal(state.kept.size, 0);
  fail = false;
  assert.equal((await read(DETAIL, post())).status, 200);
});

test("copies stay readable while the database cannot answer", async () => {
  const { state, read } = setup();
  await read(DETAIL, post());
  state.version = json({ message: "down" }, 503);
  state.now += 11_000;
  assert.equal((await read(DETAIL, post())).status, 200);
  assert.equal(state.asked.length, 1);
});

test("a database without versions is read directly, and a missing function is asked for once", async () => {
  const { state, read } = setup((url) => String(url) === DETAIL ? json({ code: "PGRST202" }, 404) : json({ entry: 1 }));
  state.version = json({ code: "PGRST202" }, 404);
  for (let page = 0; page < 3; page += 1) {
    assert.equal((await (await read(DETAIL, post())).json()).code, "PGRST202");
    await read(`${SITE}rpc/get_public_vocabulary_entry_v9`, post());
  }
  assert.equal(state.kept.size, 0);
  assert.equal(state.versionReads, 1);
  assert.equal(state.asked.filter((url) => url === DETAIL).length, 1);
  assert.equal(state.asked.length, 4);
});

test("the site's key is sent only when it is set and never has a public name", async () => {
  const before = process.env.LEARNER_SITE_KEY;
  try {
    delete process.env.LEARNER_SITE_KEY;
    assert.deepEqual(contentKeyHeaders(), {});
    process.env.LEARNER_SITE_KEY = "abc";
    assert.deepEqual(contentKeyHeaders(), { "x-learner-site-key": "abc" });
  } finally {
    if (before === undefined) delete process.env.LEARNER_SITE_KEY; else process.env.LEARNER_SITE_KEY = before;
  }
});

test("the browser never asks the database for lessons or questions", async () => {
  const files = [];
  for (const folder of ["app", "components", "lib"]) {
    for (const entry of await readdir(new URL(folder, root), { recursive: true })) {
      if (/\.tsx?$/.test(entry)) files.push(`${folder}/${entry}`);
    }
  }
  for (const path of files) {
    const source = await read(path);
    assert.doesNotMatch(source, /NEXT_PUBLIC_[A-Z_]*SITE_KEY/, path);
    if (!/^"use client"/.test(source) && !/getBrowserAuthClient|supabase\/client"/.test(source)) continue;
    assert.doesNotMatch(source, /get_public_|_current_publications_|search_published_|practice_(find|count|draw)_|loadPublishedCharacterOverviews/, path);
  }
});

test("typed searches are not kept", async () => {
  assert.match(await read("lib/vocabularySearch.ts"), /createServerSupabaseClient\(\)/);
  assert.match(await read("lib/publishedCharacters.ts"), /createServerSupabaseClient\(\)\.rpc\("search_published/);
  assert.doesNotMatch(await read("lib/practice/bank.ts"), /shared: true/);
});
