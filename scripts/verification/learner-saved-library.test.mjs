import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  cleanCollectionName, describeMix, filterSavedItems, groupSavedItems,
  parseSavedItems, savedItemHref, savedItemsCsv,
} from "../../lib/savedLibrary.ts";
import { cleanNote, filterNotes, groupNotes, noteMonths, parseNotes } from "../../lib/learnerNotes.ts";
import { pageCount, pageNumbers } from "../../lib/pages.ts";
import { parseMyReports } from "../../lib/myFeedback.ts";

const read = (path) => readFile(path, "utf8");
const row = (over) => ({
  kind: "vocabulary", id: "word-1", page: "vocab_1", text: "知道", pinyin: "zhīdào", meaning: "Biết; hiểu",
  saved_at: "2026-12-23T03:00:00+00:00", collections: [], available: true, ...over,
});
const all = { query: "", kind: "all", collection: "all", sort: "new" };

test("saved rows are read strictly and unpublished lessons keep their place without a link", () => {
  assert.equal(parseSavedItems(null), null);
  assert.equal(parseSavedItems({}), null);
  const items = parseSavedItems([
    row(), row({ kind: "character", id: "character_1", page: "character_1", text: "清" }),
    row({ id: "word-2", page: null, text: null, available: false }), row({ kind: "grammar" }), null, row({ id: "" }),
  ]);
  assert.deepEqual(items.map((item) => item.id), ["word-1", "character_1", "word-2"]);
  assert.equal(savedItemHref(items[0], "vi"), "/knowledge/vocabulary/vocab_1?uiLang=vi");
  assert.equal(savedItemHref(items[1], "en"), "/knowledge/characters/character_1");
  assert.equal(savedItemHref(items[2], "vi"), null);
});

test("search accepts Chinese, pinyin with or without tones, and Vietnamese with or without marks", () => {
  const items = parseSavedItems([
    row(), row({ id: "word-2", text: "学", pinyin: "xué", meaning: "Học kiến thức", kind: "character" }),
    row({ id: "word-3", text: "对", pinyin: "duì", meaning: "Đúng", collections: ["c1"] }),
  ]);
  const ids = (over) => filterSavedItems(items, { ...all, ...over }).map((item) => item.id);
  assert.deepEqual(ids({ query: "知" }), ["word-1"]);
  assert.deepEqual(ids({ query: "zhi dao" }), ["word-1"]);
  assert.deepEqual(ids({ query: "Xué" }), ["word-2"]);
  assert.deepEqual(ids({ query: "kien thuc" }), ["word-2"]);
  assert.deepEqual(ids({ query: "dung" }), ["word-3"]);
  assert.deepEqual(ids({ kind: "character" }), ["word-2"]);
  assert.deepEqual(ids({ collection: "c1" }), ["word-3"]);
  assert.deepEqual(ids({ collection: "none" }), ["word-1", "word-2"]);
  assert.deepEqual(ids({ sort: "pinyin" }), ["word-3", "word-2", "word-1"]);
});

test("the list is grouped by when it was saved or by the first pinyin letter", () => {
  const now = new Date(2026, 11, 23, 15);
  const at = (day, month = 11) => new Date(2026, month, day, 9).toISOString();
  const items = parseSavedItems([
    row({ id: "a", saved_at: at(23) }), row({ id: "b", saved_at: at(18) }),
    row({ id: "c", saved_at: at(2) }), row({ id: "d", saved_at: at(5, 9), pinyin: null }),
  ]);
  assert.deepEqual(groupSavedItems(items, "new", "vi", now).map((group) => group.label),
    ["Hôm nay", "7 ngày qua", "Tháng 12/2026", "Tháng 10/2026"]);
  assert.deepEqual(groupSavedItems(items, "pinyin", "vi", now).map((group) => [group.label, group.items.length]),
    [["Z", 3], ["Khác", 1]]);
});

test("collection names, summaries and the spreadsheet file", () => {
  assert.equal(cleanCollectionName("  Công   việc "), "Công việc");
  assert.equal(cleanCollectionName("   "), null);
  assert.equal(cleanCollectionName("a".repeat(81)), null);
  const items = parseSavedItems([
    row({ collections: ["c1", "gone"], meaning: 'Biết "rõ", hiểu' }),
    row({ kind: "character", id: "k", text: "清", meaning: "=1+1" }),
  ]);
  assert.equal(describeMix(items, "vi"), "1 từ vựng · 1 Hán tự");
  assert.equal(describeMix([], "vi"), "Chưa có mục nào");
  const lines = savedItemsCsv(items, [{ id: "c1", name: "Công việc" }], "vi").split("\r\n");
  assert.ok(lines[0].startsWith('\ufeff"Chữ Hán","Pinyin"'));
  assert.equal(lines[1], '"知道","zhīdào","Biết ""rõ"", hiểu","Từ vựng","Công việc","2026-12-23"');
  assert.match(lines[2], /"'=1\+1"/);
  // The learner picks the columns; the Chinese always stays and the order never changes.
  const some = savedItemsCsv(items, [], "vi", ["meaning", "pinyin"]).split("\r\n");
  assert.equal(some[0], '\ufeff"Chữ Hán","Pinyin","Nghĩa"');
  assert.equal(some[1], '"知道","zhīdào","Biết ""rõ"", hiểu"');
  assert.equal(savedItemsCsv(items, [], "vi", []).split("\r\n")[1], '"知道"');
});

test("both lesson pages offer the same save control, bound to permanent identifiers", async () => {
  const [word, character, button] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/characters/[characterKey]/PublishedCharacterLesson.tsx"),
    read("components/SavedItemButton.tsx"),
  ]);
  assert.match(word, /SavedItemButton kind="vocabulary" publicId=\{detail\.publicId\}/);
  assert.match(character, /SavedItemButton kind="character" publicId=\{characterKey\}/);
  assert.match(button, /\.auth\.getUser\(\)/);
  assert.match(button, /saved_library_vocabulary_resolve_public_id_v1/);
  assert.match(button, /role="dialog" aria-modal="true"/);
  // Opening the dialog must not write; saving comes before collection membership.
  const open = button.split("async function openPicker()")[1].split("function closePicker()")[0];
  assert.doesNotMatch(open, /\.insert\(/);
  const save = button.split("async function saveSelection()")[1].split("async function unsave()")[0];
  const saved = save.indexOf(".insert({ user_id: userId, [keyColumn]: entryId })");
  assert.ok(saved >= 0 && save.indexOf(".insert(toAdd.map") > saved);
  assert.doesNotMatch(button, /service_role|localStorage|user_metadata/);
});

test("every library change is limited to the signed-in learner and asks before removing", async () => {
  const [writes, list, forms, page] = await Promise.all([
    read("lib/savedLibraryWrites.ts"), read("app/account/SavedList.tsx"),
    read("app/account/collections/CollectionForms.tsx"), read("lib/auth/accountPage.ts"),
  ]);
  const functions = writes.split("export async function ").slice(1).filter((body) => !body.startsWith("currentUser"));
  assert.equal(functions.length, 6);
  for (const body of functions) {
    assert.match(body, /const userId = await currentUser\(\)/);
    assert.match(body, /user_id: userId|\.eq\("user_id", userId\)/);
  }
  assert.match(list, /window\.confirm/);
  assert.match(forms, /Các mục bên trong vẫn còn trong Đã lưu/);
  assert.match(page, /requireLearner\(\)/);
  assert.match(page, /saved_library_list_v1/);
  assert.doesNotMatch(writes + list + forms + page, /service_role|localStorage|user_metadata|user_roles/);
});

test("the former saved-vocabulary address still leads to the saved list", async () => {
  assert.match(await read("app/account/saved/vocabulary/page.tsx"), /redirect\(accountHref\("\/account\/saved"/);
});

test("account deletion needs the password and an allowed check before anything is removed", async () => {
  const action = await read("app/account/settings/actions.ts");
  const order = ["signInWithPassword", "p_check_only: true", "bucket.remove", "p_check_only: false", "signOut"]
    .map((step) => action.indexOf(step));
  assert.ok(order.every((position, index) => position > (order[index - 1] ?? 0)), String(order));
  assert.match(action, /signedIn\.user\?\.id !== identity\.userId/);
  assert.doesNotMatch(action, /service_role|auth\.admin/);
});

test("the exercise family is called Bài tập in Vietnamese", async () => {
  for (const path of ["components/Header.tsx", "lib/homeCopy.ts", "app/knowledge/vocabulary/[publicId]/VocabularyDetailLabels.ts"]) {
    const source = await read(path);
    assert.match(source, /practice: "Bài tập"/, path);
    assert.doesNotMatch(source, /practice: "Luyện tập"/, path);
  }
});

test("the interface language is one dropdown fed by the shared language list", async () => {
  const [page, select] = await Promise.all([read("app/account/settings/page.tsx"), read("app/account/settings/LanguageSelect.tsx")]);
  assert.match(page, /<LanguageSelect locale=\{locale\}/);
  assert.match(select, /enabledInterfaceLocales/);
  assert.match(select, /languages\.map\(.*<option/);
});

test("settings are aligned rows grouped by topic, with account deletion last", async () => {
  const page = await read("app/account/settings/page.tsx");
  const order = ["<ProfileEditor", "/auth/signout", "<LanguageSelect", "<DownloadList", 'id="delete-account"'].map((part) => page.indexOf(part));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), "expected profile, sign-in, language, data, deletion");
});

const noteRow = (over) => ({
  id: "n1", body: "Hay nhầm với 请", item_kind: "character", item_id: "character_1", item_text: "清", item_pinyin: "qīng",
  item_page: "character_1", to_research: false, pinned: false, created_at: new Date(2026, 11, 23, 9).toISOString(), ...over,
});
const free = { item_kind: null, item_id: null, item_text: null, item_pinyin: null, item_page: null };

test("notes keep their lesson, and are found by text, Chinese or pinyin", () => {
  assert.equal(parseNotes(null), null);
  const notes = parseNotes([
    noteRow(), noteRow({ ...free, id: "n2", body: "Gọi món ở quán", to_research: true, created_at: new Date(2026, 11, 22, 9).toISOString() }),
    noteRow({ id: "n3", body: "Cũ", item_kind: "vocabulary", item_id: "w", item_text: null, item_pinyin: null, item_page: null, pinned: true, created_at: new Date(2026, 9, 5).toISOString() }),
    noteRow({ id: "n4", body: "  " }), null,
  ]);
  assert.deepEqual(notes.map((note) => note.id), ["n1", "n2", "n3"]);
  assert.equal(savedItemHref(notes[0].item, "vi"), "/knowledge/characters/character_1?uiLang=vi");
  assert.equal(savedItemHref(notes[2].item, "vi"), null);
  const none = { query: "", about: "all", month: "all", mark: "all" };
  const ids = (over) => filterNotes(notes, { ...none, ...over }).map((note) => note.id);
  assert.deepEqual(ids({}), ["n3", "n1", "n2"], "pinned first, then newest");
  assert.deepEqual(ids({ query: "goi mon" }), ["n2"]);
  assert.deepEqual(ids({ query: "QING" }), ["n1"]);
  assert.deepEqual(ids({ query: "清" }), ["n1"]);
  assert.deepEqual(ids({ about: "free" }), ["n2"]);
  assert.deepEqual(ids({ about: "vocabulary" }), ["n3"]);
  assert.deepEqual(ids({ about: "character:character_1" }), ["n1"]);
  assert.deepEqual(ids({ mark: "research" }), ["n2"]);
  assert.deepEqual(ids({ month: "2026-10" }), ["n3"]);
  assert.deepEqual(noteMonths(notes), ["2026-12", "2026-10"]);
  assert.deepEqual(groupNotes(filterNotes(notes, none), "vi", new Date(2026, 11, 23, 15)).map((group) => group.label),
    ["Đã ghim", "Hôm nay", "Hôm qua"]);
  assert.equal(cleanNote(" \n "), null);
  assert.equal(cleanNote("a".repeat(2001)), null);
});

test("every note change is limited to the signed-in learner, and lesson pages offer notes", async () => {
  const [writes, button, list] = await Promise.all([
    read("lib/learnerNotesWrites.ts"), read("components/SavedItemButton.tsx"), read("app/account/notes/NotesList.tsx"),
  ]);
  assert.equal(writes.match(/await currentUser\(\)/g).length, 4);
  assert.equal(writes.match(/user_id: userId|\.eq\("user_id", userId\)/g).length, 4);
  assert.match(button, /<ItemNotes/);
  assert.match(list, /window\.confirm/);
  assert.doesNotMatch(writes + list, /service_role|localStorage/);
});

test("a learner reads the state of their own reports, and only site addresses become links", async () => {
  assert.equal(parseMyReports(null, "vi"), null);
  const [first, second] = parseMyReports([
    { id: "1", category: "ui_bug", status: "fixed", message: "Nút không bấm được", page_url: "/knowledge", created_at: "2026-12-23T03:00:00Z" },
    { id: "2", category: "new", status: "new", message: "x", page_url: "//evil.example", created_at: "" },
  ], "vi");
  assert.deepEqual([first.topic, first.status, first.open, first.page], ["Trang hiển thị hoặc hoạt động sai", "Đã xử lý", false, "/knowledge"]);
  assert.deepEqual([second.topic, second.status, second.page], ["Khác", "Đã nhận", null]);
  assert.match(await read("app/account/feedback/page.tsx"), /\.eq\("user_id", identity\.userId\)/);
});

test("long lists are split into pages with the first, last and nearby numbers", () => {
  assert.deepEqual([0, 20, 21, 200].map(pageCount), [1, 1, 2, 10]);
  assert.deepEqual(pageNumbers(1, 3), [1, 2, 3]);
  assert.deepEqual(pageNumbers(1, 10), [1, 2, null, 10]);
  assert.deepEqual(pageNumbers(3, 10), [1, 2, 3, 4, null, 10]);
  assert.deepEqual(pageNumbers(4, 10), [1, 2, 3, 4, 5, null, 10]);
  assert.deepEqual(pageNumbers(6, 10), [1, null, 5, 6, 7, null, 10]);
  assert.deepEqual(pageNumbers(10, 10), [1, null, 9, 10]);
});
