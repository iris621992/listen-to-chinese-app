export type ExampleTurn = { chinese: string; pinyin: string | null; translation: string | null };

const lines = (text: string) => text.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);

/**
 * A dialogue is authored with one speaker per line, in the same order in Chinese, pinyin and translation.
 * Each turn keeps its own pinyin and translation; when the line counts differ, nothing is guessed and
 * the example stays whole.
 */
export function exampleTurns(chinese: string, pinyin?: string | null, translation?: string | null): ExampleTurn[] {
  const spoken = lines(chinese);
  const read = pinyin ? lines(pinyin) : null;
  const translated = translation ? lines(translation) : null;
  const aligned = [read, translated].every(part => !part || part.length === spoken.length);
  if (spoken.length < 2 || !aligned) return [{ chinese, pinyin: pinyin ?? null, translation: translation ?? null }];
  return spoken.map((line, index) => ({
    chinese: line, pinyin: read?.[index] ?? null, translation: translated?.[index] ?? null,
  }));
}
