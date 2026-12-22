type Row = Record<string, unknown>;

export type MeaningNode = { key: string; children: MeaningNode[] };
export type MeaningTree = { root: MeaningNode; items: Row[] };
type Diagram = { item: Row; center: string; branches: string[] };

const string = (value: unknown) => typeof value === "string" ? value.trim() : "";

/** Diagrams connected by a shared key: the center of one is a branch of another. */
function linkedGroups(diagrams: readonly Diagram[]) {
  const linked = (a: Diagram, b: Diagram) => a.branches.includes(b.center) || b.branches.includes(a.center);
  const left = new Set(diagrams);
  return diagrams.flatMap(start => {
    if (!left.delete(start)) return [];
    const group = [start];
    for (const member of group) for (const other of left) if (linked(member, other)) {
      left.delete(other);
      group.push(other);
    }
    return [diagrams.filter(diagram => group.includes(diagram))];
  });
}

/** The root of a group whose keys describe exactly one tree: one root, one parent per meaning, one order_basis. */
function onlyRoot(group: readonly Diagram[]) {
  const children = group.flatMap(diagram => diagram.branches);
  const roots = group.filter(diagram => !children.includes(diagram.center));
  return roots.length === 1
    && new Set(children).size === children.length
    && new Set(group.map(diagram => diagram.center)).size === group.length
    && new Set(group.map(diagram => string(diagram.item.order_basis))).size === 1 ? roots[0] : null;
}

/**
 * Joins semantic_development items into trees: an item whose center is a branch of another item continues that branch.
 * Linked items that do not describe one clear tree (a loop, two parents, a repeated center, mixed order_basis)
 * are not joined; each keeps its own diagram, as authored.
 */
export function buildMeaningTrees(development: readonly Row[], known: ReadonlySet<string>): MeaningTree[] {
  const diagrams = development.map(item => ({
    item,
    center: string(item.center_orientation_key),
    branches: (Array.isArray(item.branches) ? item.branches : []).map(string).filter(key => known.has(key)),
  })).filter(({ center, branches }) => known.has(center) && branches.length > 0);

  return linkedGroups(diagrams).flatMap(group => {
    const root = onlyRoot(group);
    if (!root) return group.map(({ item, center, branches }) => ({
      root: { key: center, children: branches.map(key => ({ key, children: [] })) }, items: [item],
    }));
    const byCenter = new Map(group.map(diagram => [diagram.center, diagram]));
    const grow = (key: string): MeaningNode => ({ key, children: (byCenter.get(key)?.branches ?? []).map(grow) });
    return [{ root: grow(root.center), items: group.map(diagram => diagram.item) }];
  });
}

export const leafCount = (node: MeaningNode): number =>
  node.children.length ? node.children.reduce((sum, child) => sum + leafCount(child), 0) : 1;
