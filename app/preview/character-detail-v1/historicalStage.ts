type Item = Record<string, unknown>;

// canonical_zh is read because it is present in every display language.
// The bold line that opens an item: "**战国文字**\n\n…" gives "战国文字"; alone tells that no text follows it.
function stageHeading(item: Item) {
  const body = typeof item.canonical_zh === "string" ? item.canonical_zh.trim() : "";
  const line = /^\*\*([^*\n]+)\*\*[ \t]*(?:\n|$)/u.exec(body);
  return { heading: line?.[1].trim() ?? "", alone: line?.[0].length === body.length };
}

// A heading names a script or a period when, without its brackets and book titles, it is a short name ending the way
// such names do: 战国文字, 古文（《说文解字》）, 籀文, 石鼓文, 楚简, 帛书, 草书, 魏碑, 西周. No list of scripts is kept, so a
// script not seen before still counts. A heading about a word ("古书中的“机”", "“機”的字形变化") is not such a name.
const SCRIPT_NAME = /^[\p{Script=Han}、·]{1,10}$/u;
const SCRIPT_ENDING = /(?:(?<![原引正上下译譯])文|文字|篆|籀|隶|隸|楷|草|(?<![古考字辞辭图圖])[书書]|简|簡|牍|牘|帛|碑|刻|铭|銘|陶|玺|璽|印|币|幣|八分|[异異]体字?|[异異]體字?|俗字|[简簡繁][体體]字?|[简簡]化字|写法|寫法|字形|时期|時期|时代|時代|[商周秦汉漢晋晉隋唐宋元]代?|[明清][代朝]|春秋|战国|戰國|六朝|南北朝)$/u;
function namesScript(heading: string) {
  const name = heading.replace(/（[^）]*）|\([^)]*\)|《[^》]*》/gu, "").trim();
  return SCRIPT_NAME.test(name) && !name.includes("的") && SCRIPT_ENDING.test(name);
}

// Which historical_forms items are stages of the sequence; the others are ordinary paragraphs.
// A script without historical_form_role is known by its heading, when text follows it. An item
// with a role but no heading, among stages that have one, is a remark about that script, not a stage.
export function historicalStages(items: Item[]): boolean[] {
  const parts = items.map(item => ({ role: Boolean(item.historical_form_role), ...stageHeading(item), picture: Boolean(item.glyph_image) }));
  const headed = parts.some(part => part.role && part.heading);
  return parts.map(part => part.role ? !headed || Boolean(part.heading) || part.picture : !part.alone && namesScript(part.heading));
}
