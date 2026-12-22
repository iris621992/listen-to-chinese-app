type Row = Record<string, unknown>;

export type MeaningNode = { key: string; children: MeaningNode[] };
export type MeaningTree = { root: MeaningNode; items: Row[] };

const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
const centerKey = (item: Row) => string(item.center_orientation_key);
const branchKeys = (item: Row, known: ReadonlySet<string>) =>
  (Array.isArray(item.branches) ? item.branches : []).map(string).filter(key => known.has(key));

/**
 * Joins semantic_development items into trees: an item whose center is a branch of another item continues that branch.
 * Every item is drawn exactly once, so a loop or a repeated center becomes a separate tree instead of being lost.
 */
export function buildMeaningTrees(development: readonly Row[], known: ReadonlySet<string>): MeaningTree[] {
  const items = development.filter(item => known.has(centerKey(item)) && branchKeys(item, known).length > 0);
  const used = new Set<Row>();

  const grow = (item: Row, tree: Row[]): MeaningNode => {
    used.add(item);
    tree.push(item);
    return {
      key: centerKey(item),
      children: branchKeys(item, known).map(key => {
        const next = items.find(candidate => !used.has(candidate) && centerKey(candidate) === key);
        return next ? grow(next, tree) : { key, children: [] };
      }),
    };
  };

  const isBranch = (item: Row) => items.some(other => other !== item && branchKeys(other, known).includes(centerKey(item)));
  const trees: MeaningTree[] = [];
  for (const item of [...items.filter(candidate => !isBranch(candidate)), ...items]) {
    if (used.has(item)) continue;
    const members: Row[] = [];
    trees.push({ root: grow(item, members), items: members });
  }
  return trees;
}

export const leafCount = (node: MeaningNode): number =>
  node.children.length ? node.children.reduce((sum, child) => sum + leafCount(child), 0) : 1;
