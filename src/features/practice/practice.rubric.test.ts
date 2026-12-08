import { describe, expect, it } from 'vitest';

import { rubricPoints } from './practice.rubric';

describe('rubricPoints', () => {
  it('splits an inline numbered rubric', () => {
    expect(rubricPoints('1. Смысл: всё передано. 2. Грамматика: формы верные. 3. Орфография: без ошибок.')).toEqual([
      'Смысл: всё передано.',
      'Грамматика: формы верные.',
      'Орфография: без ошибок.',
    ]);
  });

  it('keeps a numbered rubric that already has line breaks', () => {
    expect(rubricPoints('1. Смысл\n2. Грамматика\n3) Орфография')).toEqual(['Смысл', 'Грамматика', 'Орфография']);
  });

  it('strips bullet markers', () => {
    expect(rubricPoints('- Смысл\n- Грамматика\n• Орфография')).toEqual(['Смысл', 'Грамматика', 'Орфография']);
  });

  it('returns a plain sentence as one point', () => {
    expect(rubricPoints('Перевод должен звучать естественно.')).toEqual(['Перевод должен звучать естественно.']);
  });

  it('ignores blank lines and surrounding spaces', () => {
    expect(rubricPoints('  1. Смысл  \n\n  2. Грамматика  ')).toEqual(['Смысл', 'Грамматика']);
  });
});
