import { describe, expect, it } from 'vitest';

import type { InstalledTestSet, PackAttempt, TestMode } from './packs.schema';
import { overallMastery, selectTopicProgress } from './packs.selectors';

function attempt(
  id: string,
  score: number,
  completedAt: string,
  entryId = 'topic',
  mode: TestMode = 'test',
): PackAttempt {
  return {
    answers: [],
    completedAt,
    correct: 1,
    entryId,
    evaluations: [],
    id,
    mode,
    packId: 'pack',
    score,
    startedAt: completedAt,
    testSetKey: 'set',
    testSetTitle: { 'en-US': 'Set', 'ru-RU': 'Набор' },
    total: 1,
  };
}

function testSet(entryId: string, key: string, mode: TestMode, sectionId?: string): InstalledTestSet {
  return {
    data: {
      id: key,
      mode,
      schemaVersion: 1,
      ...(sectionId ? { sectionId } : {}),
      tasks: [],
      title: { 'en-US': 'Set', 'ru-RU': 'Набор' },
      version: '1',
    },
    entryId,
    key,
    packId: 'pack',
    source: 'pack',
    version: '1',
  };
}

describe('selectTopicProgress', () => {
  it('keeps the newest attempt as mastery and builds the trend oldest first', () => {
    const attempts = [
      attempt('first', 40, '2026-12-01T10:00:00.000Z'),
      attempt('latest', 80, '2026-12-03T10:00:00.000Z'),
      attempt('middle', 60, '2026-12-02T10:00:00.000Z'),
      attempt('other', 100, '2026-12-04T10:00:00.000Z', 'other'),
    ];
    const sets = [
      testSet('topic', 'set-test', 'test'),
      testSet('topic', 'set-cards', 'cards'),
      testSet('other', 'set-other', 'test'),
    ];

    const progress = selectTopicProgress(attempts, sets, 'topic');

    expect(progress.mastery).toBe(80);
    expect(progress.last?.id).toBe('latest');
    expect(progress.attempts.map((item) => item.id)).toEqual(['latest', 'middle', 'first']);
    expect(progress.cycleAttempts.map((item) => item.id)).toEqual(['latest', 'middle', 'first']);
    expect(progress.trend).toEqual([40, 60, 80]);
    expect(progress.modes).toEqual({ cards: 0, test: 80, 'theory-review': 0 });
    expect(progress.sets.map((item) => item.key)).toEqual(['set-test', 'set-cards']);
    expect(progress.due).toBe(false);
    expect(progress.nextReviewAt).toBeNull();
  });

  it('limits the trend to the latest eight attempts', () => {
    const attempts = Array.from({ length: 10 }, (_, index) =>
      attempt(`a${index}`, index * 10, `2026-12-${String(index + 1).padStart(2, '0')}T10:00:00.000Z`),
    );

    const progress = selectTopicProgress(attempts, [], 'topic');

    expect(progress.trend).toHaveLength(8);
    expect(progress.trend).toEqual([20, 30, 40, 50, 60, 70, 80, 90]);
  });

  it('reports a review whose date has arrived as due', () => {
    const reviewed = {
      ...attempt('reviewed', 90, '2020-01-01T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2020-01-02T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 1,
        rating: 'good' as const,
        reps: 1,
        reviewedAt: '2020-01-01T10:00:00.000Z',
      },
    };

    const progress = selectTopicProgress([reviewed], [], 'topic');

    expect(progress.due).toBe(true);
    expect(progress.nextReviewAt).toBe('2020-01-02T00:00:00.000Z');
    expect(progress.mastery).toBe(0);
    expect(progress.last).toBeNull();
    expect(progress.cycleAttempts).toEqual([]);
    expect(progress.trend).toEqual([]);
    expect(progress.modes).toEqual({ cards: 0, test: 0, 'theory-review': 0 });
  });

  it('keeps progress before the review date passes, even after a rating', () => {
    const reviewed = {
      ...attempt('reviewed', 80, '2020-01-05T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2999-01-01T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 1,
        rating: 'good' as const,
        reps: 1,
        reviewedAt: '2020-01-05T10:01:00.000Z',
      },
    };
    const attempts = [
      attempt('old', 40, '2020-01-01T10:00:00.000Z'),
      reviewed,
      attempt('cards', 60, '2020-01-06T10:00:00.000Z', 'topic', 'cards'),
    ];

    const progress = selectTopicProgress(attempts, [], 'topic');

    expect(progress.due).toBe(false);
    expect(progress.cycleAttempts.map((item) => item.id)).toEqual(['cards', 'reviewed', 'old']);
    expect(progress.mastery).toBe(60);
    expect(progress.modes).toEqual({ cards: 60, test: 80, 'theory-review': 0 });
    expect(progress.trend).toEqual([40, 80, 60]);
  });

  it('starts a new cycle at the due date that has passed', () => {
    const first = {
      ...attempt('first', 90, '2020-01-01T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2020-01-02T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 1,
        rating: 'good' as const,
        reps: 1,
        reviewedAt: '2020-01-01T10:01:00.000Z',
      },
    };
    const second = {
      ...attempt('second', 70, '2020-01-03T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2999-01-01T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 1,
        rating: 'good' as const,
        reps: 2,
        reviewedAt: '2020-01-03T10:01:00.000Z',
      },
    };
    const attempts = [attempt('before', 30, '2019-12-30T10:00:00.000Z'), first, second];

    const progress = selectTopicProgress(attempts, [], 'topic');

    expect(progress.due).toBe(false);
    expect(progress.cycleAttempts.map((item) => item.id)).toEqual(['second']);
    expect(progress.mastery).toBe(70);
    expect(progress.modes.test).toBe(70);
  });

  it('does not reset progress when reviewing early', () => {
    const first = {
      ...attempt('first', 80, '2020-01-01T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2020-01-10T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 9,
        rating: 'good' as const,
        reps: 1,
        reviewedAt: '2020-01-01T10:01:00.000Z',
      },
    };
    const early = {
      ...attempt('early', 60, '2020-01-03T10:00:00.000Z'),
      review: {
        counted: true,
        dueAt: '2999-01-01T00:00:00.000Z',
        ease: 2.5,
        intervalDays: 9,
        rating: 'good' as const,
        reps: 2,
        reviewedAt: '2020-01-03T10:01:00.000Z',
      },
    };
    const attempts = [attempt('mid', 70, '2020-01-02T10:00:00.000Z'), first, early];

    const progress = selectTopicProgress(attempts, [], 'topic');

    expect(progress.due).toBe(false);
    expect(progress.cycleAttempts.map((item) => item.id)).toEqual(['early', 'mid', 'first']);
    expect(progress.mastery).toBe(60);
  });

  it('scores theory by section coverage instead of the last section', () => {
    const sets = [
      testSet('topic', 'set-s1', 'theory-review', 'section-1'),
      testSet('topic', 'set-s2', 'theory-review', 'section-2'),
    ];
    const attempts = [
      { ...attempt('s1', 100, '2020-01-01T10:00:00.000Z', 'topic', 'theory-review'), testSetKey: 'set-s1' },
      { ...attempt('s2', 60, '2020-01-02T10:00:00.000Z', 'topic', 'theory-review'), testSetKey: 'set-s2' },
    ];

    const progress = selectTopicProgress(attempts, sets, 'topic', ['section-1', 'section-2', 'section-3']);

    expect(progress.modes['theory-review']).toBe(53);
    expect(progress.mastery).toBe(53);
  });
});

describe('overallMastery', () => {
  it('counts untried topics as zero', () => {
    expect(overallMastery([100, 100, null, null])).toBe(50);
  });

  it('rounds the result', () => {
    expect(overallMastery([100, null, null])).toBe(33);
  });

  it('returns null for an empty catalog', () => {
    expect(overallMastery([])).toBeNull();
  });
});
