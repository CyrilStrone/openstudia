/**
 * Splits an AI rubric into points. The model usually returns an inline list
 * ("1. ... 2. ..."), but line breaks and bullets appear in older sessions too.
 */
export function rubricPoints(rubric: string): string[] {
  const normalized = rubric
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+(?=\d+[.)]\s)/g, '\n');

  const points = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      line
        .replace(/^\d+[.)]\s*/, '')
        .replace(/^[-*•–]\s*/, '')
        .trim(),
    )
    .filter(Boolean);

  return points.length > 0 ? points : [rubric.trim()];
}
