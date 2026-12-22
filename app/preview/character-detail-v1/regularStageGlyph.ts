type StageForm = { glyph: string; scripts: string[] };

// The glyph drawn in a regular-script stage. An authored glyph always wins. Otherwise a stage headed 繁体 or 简体
// shows that form of the character, whichever form the page is on; any other stage shows the form on the page.
// canonical_zh is read because it is present in every display language.
export function regularStageGlyph(item: Record<string, unknown>, forms: StageForm[], current: string) {
  const authored = typeof item.glyph === "string" ? item.glyph.trim() : "";
  if (authored) return authored;
  const heading = typeof item.canonical_zh === "string" ? item.canonical_zh.trim().split("\n")[0] : "";
  const traditional = /繁[体體]/u.test(heading);
  const simplified = /[简簡][体體]/u.test(heading);
  if (traditional === simplified) return current;
  const script = traditional ? "traditional" : "simplified";
  return forms.find(form => form.scripts.includes(script))?.glyph ?? current;
}
