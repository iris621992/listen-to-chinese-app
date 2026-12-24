export type OverviewLocale = "vi" | "zh" | "en";

type Form = {
  glyph: string;
  scripts: string[];
  radical: string | null;
  structureCode: string | null;
  structureLabel: string | null;
  components: string | null;
  strokeCount: number | null;
};

export type CharacterOverview = {
  forms: Form[];
  readings: { pinyin: string; hanViet: string[]; explanations: Partial<Record<OverviewLocale, string>>[] }[];
  /** Rare, literary, surname and similar readings: named on the page, but never taught as a main reading. */
  otherReadings?: { pinyin: string; status: string }[];
};

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const objects = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const strings = (value: unknown): string[] => Array.isArray(value)
  ? value.filter((item): item is string => typeof item === "string" && !!item.trim())
  : [];
const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;

function present(value: unknown) {
  const field = object(value);
  return field.state === "present" ? field : {};
}

// Reads the Character Knowledge v2 fields shared by an Admin draft and a learner entry.
export function readCharacterOverview(value: unknown): CharacterOverview | null {
  const character = object(value);
  const forms = objects(character.forms);
  const profiles = objects(character.form_profiles);
  const primaryKey = text(object(character.identity).primary_form_key);
  if (!primaryKey) return null;
  const primary = forms.find(form => form.form_key === primaryKey);
  if (!primary || !text(primary.glyph)) return null;

  const byGlyph = new Map<string, Form>();
  for (const form of [primary, ...forms.filter(form => form !== primary)]) {
    const glyph = text(form.glyph);
    const scripts = strings(form.script_roles).filter(role => role === "simplified" || role === "traditional");
    if (!glyph || (form !== primary && scripts.length === 0)) continue;

    const existing = byGlyph.get(glyph);
    if (existing) {
      existing.scripts = [...new Set([...existing.scripts, ...scripts])];
      continue;
    }

    const profile = profiles.find(profile => profile.form_key === form.form_key);
    const radical = object(present(profile?.radical).data);
    const structure = object(present(profile?.structure).data);
    const decomposition = object(present(profile?.graphical_decomposition).data);
    const count = present(profile?.stroke_count).value;
    const radicalGlyph = text(radical.radical_character);
    const displayForm = text(radical.display_form);

    byGlyph.set(glyph, {
      glyph, scripts,
      radical: radicalGlyph && displayForm && radicalGlyph !== displayForm
        ? `${radicalGlyph} (${displayForm})` : radicalGlyph ?? displayForm,
      structureCode: text(structure.structure_code),
      structureLabel: text(structure.canonical_zh_label),
      components: text(decomposition.expression) ?? text(structure.structure_formula),
      strokeCount: typeof count === "number" && Number.isInteger(count) && count > 0 ? count : null,
    });
  }

  const readings = objects(character.reading_contexts).flatMap(reading => {
    const pinyin = text(reading.pinyin);
    if (!pinyin || (reading.reading_status && reading.reading_status !== "current")) return [];
    const hanViet = objects(present(reading.han_viet).items)
      .flatMap(item => text(item.value) ?? []);
    const explanations = objects(present(reading.semantic_orientations).items).map(item => {
      const localizations = object(item.localizations);
      return {
        zh: text(item.canonical_zh) ?? undefined,
        vi: text(localizations.vi) ?? undefined,
        en: text(localizations.en) ?? undefined,
      };
    });
    return [{ pinyin, hanViet: [...new Set(hanViet)], explanations }];
  });

  // A published lesson lists them apart from reading_contexts; a draft package does not.
  const otherReadings = [...objects(character.reading_contexts), ...objects(character.other_readings)].flatMap(reading => {
    const pinyin = text(reading.pinyin);
    const status = text(reading.reading_status);
    return pinyin && status && status !== "current" && status !== "historical_reference" ? [{ pinyin, status }] : [];
  });

  return { forms: [...byGlyph.values()], readings, otherReadings };
}
