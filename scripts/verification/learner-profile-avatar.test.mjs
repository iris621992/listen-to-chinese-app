import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL("../../" + path, import.meta.url), "utf8");

test("learner profile is optional and loaded only under verified identity", async () => {
  const page = await read("app/account/page.tsx");
  assert.match(page, /requireLearner\(\)/);
  assert.match(page, /createServerAuthClient\(\)/);
  assert.match(page, /\.from\("profiles"\)/);
  assert.match(page, /\.eq\("user_id", identity\.userId\)/);
  assert.match(page, /\.maybeSingle\(\)/);
  assert.match(page, /avatar_url\.startsWith\(identity\.userId \+ "\/"\)/);
  assert.doesNotMatch(page, /service_role|user_roles|\.insert\(|\.upsert\(/);
});

test("profile writes are first-save only, authenticated and self-owned", async () => {
  const editor = await read("app/account/ProfileEditor.tsx");
  assert.match(editor, /"use client"/);
  assert.match(editor, /getBrowserAuthClient/);
  assert.match(editor, /\.auth\.getUser\(\)/);
  assert.match(editor, /\.from\("profiles"\)\.upsert\(/);
  assert.match(editor, /user_id: auth\.user\.id/);
  assert.match(editor, /onConflict: "user_id"/);
  assert.match(editor, /cleanName\.length > 60/);
  assert.doesNotMatch(editor, /service_role|auth\.admin|localStorage|\.createBucket\(/);
});

test("avatar uploads are private, bounded, self-scoped and never overwrite", async () => {
  const editor = await read("app/account/ProfileEditor.tsx");
  assert.match(editor, /const BUCKET = "learner-avatars"/);
  assert.match(editor, /const MAX_AVATAR_BYTES = 2 \* 1024 \* 1024/);
  for (const mime of ["image/jpeg", "image/png", "image/webp"])
    assert.ok(editor.includes(mime));
  assert.match(editor, /file\.size > MAX_AVATAR_BYTES/);
  assert.match(editor, /auth\.user\.id \+ "\/" \+ crypto\.randomUUID\(\)/);
  assert.match(editor, /upsert: false/);
  assert.match(editor, /avatar_url: path/);
  assert.match(editor, /createSignedUrl\(path, 600\)/);
  assert.match(editor, /\.remove\(\[path\]\)/);
  assert.doesNotMatch(editor, /getPublicUrl|URL\.createObjectURL|dangerouslySetInnerHTML/);
});

test("UI stays in existing account and CI includes bounded regression suite", async () => {
  const [page, editor, css, pkg] = await Promise.all([
    read("app/account/page.tsx"),
    read("app/account/ProfileEditor.tsx"),
    read("app/auth/auth.module.css"),
    read("package.json").then(JSON.parse),
  ]);
  assert.match(page, /<ProfileEditor/);
  assert.match(page, /Đăng xuất/);
  assert.match(editor, /Tên hiển thị/);
  assert.match(editor, /Ảnh đại diện/);
  assert.match(css, /\.avatarImage/);
  assert.match(pkg.scripts["test:learner-profile-avatar"], /learner-profile-avatar\.test\.mjs/);
  assert.match(pkg.scripts.build, /test:learner-profile-avatar/);
});
