import assert from "node:assert/strict";
import test from "node:test";
import { isBot, pageKind, signupStep, vietnamDay, visitAt } from "../../lib/siteVisit.ts";
import { keptSource, signupSourceData } from "../../lib/signupSource.ts";

const NOON = Date.UTC(2027, 0, 10, 5), DAY = 86_400_000, newId = () => "new";

test("a visit goes on for half an hour without use, and then a new one cannot be joined to it", () => {
  const first = visitAt(null, null, NOON, newId);
  assert.deepEqual(first, { id: "new", at: NOON, daysSince: null });
  const kept = { id: "old", at: NOON, daysSince: 4 };
  assert.deepEqual(visitAt(kept, 0, NOON + 29 * 60_000, newId), { ...kept, at: NOON + 29 * 60_000 });
  assert.deepEqual(visitAt(kept, vietnamDay(NOON), NOON + 31 * 60_000, newId), { id: "new", at: NOON + 31 * 60_000, daysSince: 0 });
  assert.equal(visitAt(kept, vietnamDay(NOON), NOON + 3 * DAY, newId).daysSince, 3);
  assert.equal(visitAt("broken", null, NOON, newId).id, "new");
});

test("days are Vietnamese days", () => {
  assert.equal(vietnamDay(Date.UTC(2027, 0, 9, 17)), vietnamDay(Date.UTC(2027, 0, 10, 16, 59)));
  assert.equal(vietnamDay(Date.UTC(2027, 0, 9, 17)) - vietnamDay(Date.UTC(2027, 0, 9, 16, 59)), 1);
});

test("an address belongs to one part of the site", () => {
  for (const [path, area, lesson = ""] of [["/", "home"], ["/knowledge", "knowledge"], ["/knowledge/vocabulary", "vocabulary"],
    ["/knowledge/vocabulary/all", "vocabulary"], ["/knowledge/vocabulary/%E6%87%82", "vocabulary", "懂"], ["/knowledge/characters/懂", "characters", "懂"],
    ["/knowledge/grammar/ruguo", "grammar", "ruguo"], ["/practice/session", "practice"], ["/account/notes", "account"], ["/signup", "account"],
    ["/resources", "other"]]) assert.deepEqual(pageKind(path), { area, lesson }, path);
});

test("the steps towards an account", () => {
  assert.equal(signupStep("/signup", new URLSearchParams("error=invalid")), "signup_open");
  assert.equal(signupStep("/login", new URLSearchParams("uiLang=vi&check_email=1")), "signup_sent");
  assert.equal(signupStep("/login", new URLSearchParams()), null);
});

test("bots that say so are recognised, and phones and apps are not taken for bots", () => {
  for (const agent of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "bingbot/2.0", "ClaudeBot/1.0", "HeadlessChrome/140", "facebookexternalhit/1.1"]) assert.ok(isBot(agent, false), agent);
  for (const agent of ["Mozilla/5.0 (Linux; Android 13; CUBOT P80) Chrome/140 Mobile", "Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/500]"]) assert.ok(!isBot(agent, false), agent);
  assert.ok(isBot("Chrome", true));
});

test("an account keeps the first known site, and only known values", () => {
  const from = (p_source, p_post = "") => ({ p_source, p_post });
  const facebook = keptSource(null, from("facebook", "b12345678"), 100);
  assert.equal(keptSource(facebook, from("google"), 150), facebook);
  assert.equal(keptSource(facebook, from("google"), 190).source, "google");
  assert.equal(keptSource({ source: "direct", post: "", day: 100 }, from("google"), 101).source, "google");
  assert.deepEqual(signupSourceData("facebook b12345678"), { signup_source: "facebook", signup_post: "b12345678" });
  assert.deepEqual(signupSourceData("google <script>"), { signup_source: "google" });
  for (const value of ["", "constructor", "evil"]) assert.deepEqual(signupSourceData(value), {});
});
