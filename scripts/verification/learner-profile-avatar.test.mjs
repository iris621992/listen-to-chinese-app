import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL("../../" + path, import.meta.url), "utf8");

test("learner profile is optional and loaded only under verified identity", async () => {
  const page = await read("lib/auth/accountPage.ts");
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
    read("app/account/settings/page.tsx"),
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


test("saved profile defaults to read-only; editing is explicit, reversible, and collapses on save", async () => {
  const editor = await read("app/account/ProfileEditor.tsx");
  assert.match(editor, /const \[editingName, setEditingName\] = useState\(false\)/);
  assert.match(editor, /const \[savedName, setSavedName\] = useState\(initialName\)/);
  assert.match(editor, /!editingName \? \(/);
  assert.match(editor, /editingName \? \(/);
  assert.match(editor, /setEditingName\(true\)/);
  assert.match(editor, /setSavedName\(cleanName\)/);
  assert.match(editor, /setEditingName\(false\)/);
  assert.match(editor, /onClick=\{cancelNameEdit\}/);
  assert.match(editor, /Chỉnh sửa/);
  assert.match(editor, /Hủy/);
  assert.match(editor, /autoFocus/);
});

test("avatar picker is activated by its image button, and save/cancel remain hidden until a file is selected", async () => {
  const [editor, css] = await Promise.all([
    read("app/account/ProfileEditor.tsx"),
    read("app/auth/auth.module.css"),
  ]);
  assert.match(editor, /fileInput\.current\?\.click\(\)/);
  assert.match(editor, /className=\{styles\.avatarEditButton\}/);
  assert.match(editor, /className=\{styles\.avatarCameraBadge\}/);
  assert.match(editor, /file \? \(/);
  assert.match(editor, /onClick=\{cancelAvatarEdit\}/);
  assert.match(editor, /if \(fileInput\.current\) fileInput\.current\.value = ""/);
  assert.match(css, /\.hiddenFileInput \{ display: none; \}/);
  assert.match(css, /\.avatarEditButton:focus-visible/);
  assert.doesNotMatch(editor, /type="file"[\s\S]{0,400}className=\{styles\.input\}/);
});


test("header displays a verified learner name and private avatar with scoped fallbacks", async () => {
  const [header, authLink, css, editor] = await Promise.all([
    read("components/Header.tsx"),
    read("components/LearnerAuthLink.tsx"),
    read("components/Header.module.css"),
    read("app/account/ProfileEditor.tsx"),
  ]);
  assert.match(header, /LearnerAuthLink/);
  assert.match(authLink, /auth\.getUser\(\)/);
  assert.match(authLink, /\.from\("profiles"\)/);
  assert.match(authLink, /\.eq\("user_id", user\.id\)/);
  assert.match(authLink, /\.select\("display_name,avatar_url"\)/);
  assert.match(authLink, /user\.email\?\.split\("@"\)\[0\]/);
  assert.match(authLink, /\.createSignedUrl\(path, 3600\)/);
  assert.match(authLink, /path\?\.startsWith\(user\.id \+ "\/"\)/);
  assert.match(authLink, /styles\.headerUserAvatar/);
  assert.match(authLink, /styles\.headerUserFallback/);
  assert.match(authLink, /styles\.headerUserName/);
  assert.match(authLink, /hrefFor\(signedIn \? "\/account" : "\/login"\)/);
  assert.match(authLink, /onAuthStateChange/);
  assert.match(authLink, /setIdentity\(null\)/);
  assert.match(css, /\.accountIdentityLink/);
  assert.match(css, /\.headerUserName \{/);
  assert.match(css, /text-overflow: ellipsis/);
  const event = "yunchinese:learner-profile-updated";
  assert.ok(authLink.includes(event));
  assert.equal(editor.split(event).length - 1, 2, "saving both name and avatar refreshes header");
  assert.doesNotMatch(authLink, /getPublicUrl|service_role|localStorage|user_metadata|auth\.admin/);
});


test("mobile drawer keeps account above navigation and language, without a bottom CTA", async () => {
  const [header, css] = await Promise.all([
    read("components/Header.tsx"),
    read("components/Header.module.css"),
  ]);
  const drawer = header.slice(header.indexOf("{drawerOpen ? ("), header.indexOf("function LocalizedHeader"));
  const headerIndex = drawer.indexOf("styles.drawerHead");
  const accountIndex = drawer.indexOf("styles.drawerAccountBlock");
  const navIndex = drawer.indexOf("styles.drawerNav");
  const controlsIndex = drawer.indexOf("styles.drawerControls");
  assert.ok(headerIndex >= 0 && headerIndex < accountIndex
    && accountIndex < navIndex && navIndex < controlsIndex,
    "expected Header > Account > Navigation > Language");
  assert.match(drawer, /styles\.drawerBrand/);
  assert.match(drawer, /className=\{styles\.drawerAccount\}/);
  assert.match(drawer, /onNavigate=\{\(\) => setDrawerOpen\(false\)\}/);
  assert.equal(drawer.match(/<LearnerAuthLink/g)?.length, 1);
  assert.ok(drawer.indexOf("styles.drawerControl") > navIndex);
  assert.doesNotMatch(drawer, /className=\{styles\.drawerSignIn\}/);
  assert.match(css, /\.drawerAccountBlock/);
  assert.match(css, /\.drawerAccount\.accountIdentityLink/);
  assert.match(css, /\.drawerAccount \.headerUserName/);
  assert.match(css, /text-overflow: ellipsis/);
  assert.match(css, /\.drawerAccount::after/);
  assert.match(css, /\.drawerControls \{ padding-top: 16px/);
  assert.match(css, /@media \(max-width: 620px\)/);
});
