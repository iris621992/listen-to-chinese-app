import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(path, "utf8");

test("real Vocabulary detail offers authenticated saved-word control, not a simulated state", async () => {
  const [detail, button] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("components/SavedVocabularyButton.tsx"),
  ]);
  assert.match(detail, /SavedVocabularyButton publicId=\{detail\.publicId\}/);
  assert.match(button, /getBrowserAuthClient/);
  assert.match(button, /\.auth\.getUser\(\)/);
  assert.match(button, /saved_library_vocabulary_resolve_public_id_v1/);
  assert.match(button, /from\("saved_library_vocabulary"\)/);
  assert.match(button, /\.insert\(\{ user_id: userId, lexical_entry_id: entryId \}\)/);
  assert.match(button, /\.delete\(\)/);
  assert.doesNotMatch(button, /service_role|localStorage|user_metadata/);
});

test("saved Vocabulary library is authenticated, RLS-backed and obtains canonical forms", async () => {
  const [page, account] = await Promise.all([
    read("app/account/saved/vocabulary/page.tsx"),
    read("app/account/page.tsx"),
  ]);
  assert.match(page, /requireLearner/);
  assert.match(page, /createServerAuthClient/);
  assert.match(page, /saved_library_vocabulary_list_public_refs_v1/);
  assert.match(page, /loadVocabularyDetail/);
  assert.match(page, /family_code", "vocabulary"/);
  assert.match(page, /if \(foldersResult\.error \|\| itemsResult\.error \|\| refsResult\.error/);
  assert.match(account, /accountHref\("\/account\/saved\/vocabulary", locale\)/);
  assert.doesNotMatch(page, /service_role|localStorage|user_metadata/);
});

test("folders never mix families, remain user-owned, and allow a saved word in many folders", async () => {
  const source = await read("app/account/saved/vocabulary/SavedVocabularyManager.tsx");
  assert.match(source, /getBrowserAuthClient\(\)\.auth\.getUser\(\)/);
  assert.match(source, /from\("saved_library_folders"\)/);
  assert.match(source, /from\("saved_library_vocabulary_folder_items"\)/);
  assert.match(source, /family_code: "vocabulary"/);
  assert.match(source, /folder\.family_code !== "vocabulary"/);
  assert.match(source, /from\("saved_library_vocabulary"\)/);
  assert.match(source, /\.eq\("user_id", uid\)/);
  assert.match(source, /\.insert\(\{ user_id: uid, lexical_entry_id: wordId, folder_id: folderId, family_code: "vocabulary" \}\)/);
  assert.match(source, /setMemberships\(\(previous\) => \[\.\.\.previous,/);
  assert.match(source, /router\.refresh\(\)/);
  assert.doesNotMatch(source, /service_role|\\.upsert\(|localStorage/);
});

test("non-destructive folder removal and destructive unsave have separate confirmation", async () => {
  const source = await read("app/account/saved/vocabulary/SavedVocabularyManager.tsx");
  assert.match(source, /Xóa thư mục này\? Các từ vẫn được giữ trong thư viện/);
  assert.match(source, /Bỏ lưu từ này\? Từ sẽ được gỡ khỏi mọi thư mục/);
  assert.match(source, /setFolders\(\(previous\) => previous\.filter/);
  assert.match(source, /setWords\(\(previous\) => previous\.filter/);
  const pkg = JSON.parse(await read("package.json"));
  assert.match(pkg.scripts["test:saved-vocabulary-ui"], /learner-saved-vocabulary-ui-v1\.test\.mjs/);
  assert.match(pkg.scripts.build, /test:learner-account && npm run test:saved-vocabulary-ui &&/);
});
