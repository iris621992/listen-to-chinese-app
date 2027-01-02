import assert from "node:assert/strict";
import test from "node:test";
import { visitSource } from "../../lib/visitSource.ts";

const source = (query, referrer = "") => visitSource(`https://yunchinese.com/knowledge/vocabulary/x${query}`, referrer);

test("a post's own link decides before the referring site", () => {
  assert.deepEqual(source("?uiLang=vi&utm_source=facebook&utm_campaign=b12345678", "https://l.instagram.com/"), { p_source: "facebook", p_post: "b12345678" });
  assert.equal(source("?utm_source=constructor").p_source, "other");
});

test("the referring site is recognised by its host", () => {
  for (const [referrer, name] of [["https://www.google.com.vn/", "google"], ["https://m.facebook.com/", "facebook"], ["https://old.reddit.com/r/x", "reddit"],
    ["https://notfacebook.com/", "other"], ["android-app://com.google.android.gm/", "other"], ["", "direct"]]) assert.equal(source("", referrer).p_source, name, referrer);
});

test("moving within the site is not a new visit", () => assert.equal(source("", "https://www.yunchinese.com/practice"), null));
