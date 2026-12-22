import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync("app/preview/character-detail-v1/meaningTree.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exports = {};
new Function("exports", outputText)(exports);
const { buildMeaningTrees, leafCount } = exports;

const item = (center, ...branches) => ({ center_orientation_key: center, branches });
const known = new Set(["grow", "birth", "arise", "life", "innate", "happen", "produce", "lifetime", "living", "vital"]);
const outline = node => node.children.length ? { [node.key]: node.children.map(outline) } : node.key;
const outlines = development => buildMeaningTrees(development, known).map(tree => outline(tree.root));

const sheng = [
  item("grow", "birth", "arise"), item("birth", "life", "innate"),
  item("life", "lifetime", "living", "vital"), item("arise", "happen", "produce"),
];
const shengTree = { grow: [
  { birth: [{ life: ["lifetime", "living", "vital"] }, "innate"] }, { arise: ["happen", "produce"] },
] };

test("the four items of 生 join into one four-level tree, whatever order they are listed in", () => {
  assert.deepEqual(outlines(sheng), [shengTree]);
  assert.deepEqual(outlines([...sheng].reverse()), [shengTree]);
  const [tree] = buildMeaningTrees(sheng, known);
  assert.equal(leafCount(tree.root), 6);
  assert.equal(tree.items.length, 4);
});

test("a single item stays a centre with branches, and unrelated items stay separate", () => {
  assert.deepEqual(outlines([item("grow", "birth", "arise")]), [{ grow: ["birth", "arise"] }]);
  assert.deepEqual(outlines([item("grow", "birth"), item("life", "living")]), [{ grow: ["birth"] }, { life: ["living"] }]);
});

test("linked items that do not describe one clear tree keep their own diagrams", () => {
  for (const [reason, development] of [
    ["loop", [item("grow", "birth"), item("birth", "grow")]],
    ["loop below a root", [item("grow", "birth"), item("birth", "life"), item("life", "birth")]],
    ["repeated centre", [item("grow", "birth"), item("birth", "life"), item("birth", "innate")]],
    ["two parents", [item("grow", "life"), item("arise", "life"), item("life", "living")]],
    ["shared branch", [item("grow", "birth", "living"), item("birth", "living")]],
    ["mixed order_basis", [{ ...item("grow", "birth"), order_basis: "memory_aid" },
      { ...item("birth", "life"), order_basis: "documented_chronology" }]],
  ]) {
    const trees = buildMeaningTrees(development, known);
    assert.deepEqual(trees.map(tree => tree.items), development.map(entry => [entry]), reason);
    assert.deepEqual(trees.map(tree => outline(tree.root)),
      development.map(entry => ({ [entry.center_orientation_key]: entry.branches })), reason);
  }
});

test("an unclear group does not stop another group from joining", () => {
  assert.deepEqual(outlines([item("grow", "birth"), item("birth", "grow"), item("arise", "life"), item("life", "living")]),
    [{ grow: ["birth"] }, { birth: ["grow"] }, { arise: [{ life: ["living"] }] }]);
});

test("undeclared meanings and items without branches are left out", () => {
  assert.deepEqual(outlines([item("missing", "birth"), item("grow", "missing", "birth"), item("birth")]), [{ grow: ["birth"] }]);
});
