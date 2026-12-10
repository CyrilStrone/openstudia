import type {
  InstalledPack,
  InstalledTestSet,
  PackAttempt,
  PackGroup,
  TestMode,
} from '@local/features/packs/packs.schema';

import { isReviewDue, latestReviewForEntry, reviewCycleStart } from './packs.review';

/**
 * Attempts that still belong to a test set of the installed pack.
 * Rows written by older app versions have no matching test set and must not
 * appear in the current subject's progress.
 */
export function selectCurrentAttempts(
  attempts: PackAttempt[],
  testSets: InstalledTestSet[],
  packId: string | undefined,
  entryId?: string,
) {
  if (!packId) return [];

  const keys = new Set(testSets.filter((set) => set.packId === packId).map((set) => set.key));

  return attempts.filter(
    (attempt) => attempt.packId === packId && keys.has(attempt.testSetKey) && (!entryId || attempt.entryId === entryId),
  );
}

/** Group ids stay stable; the title is only for the interface. */
export function groupTitle(group: PackGroup) {
  return group.title ?? group.id;
}

export const TOPIC_MODES: TestMode[] = ['test', 'cards', 'theory-review'];

export interface TopicProgress {
  /** Attempts for the entry, newest first, for lifetime counters. */
  attempts: PackAttempt[];
  /** Attempts of the current review cycle, newest first; empty once the review is due. */
  cycleAttempts: PackAttempt[];
  due: boolean;
  last: PackAttempt | null;
  mastery: number | null;
  /**
   * Result per mode inside the current cycle. Test and cards use the latest
   * attempt; theory averages the best score of every theory section, so an
   * untouched section lowers the number instead of being ignored.
   */
  modes: Record<TestMode, number>;
  nextReviewAt: string | null;
  /** Test sets installed for the entry. */
  sets: InstalledTestSet[];
  /** Scores of the current cycle, oldest first, for the mini chart. */
  trend: number[];
}

/** Everything a topic card shows. Attempts and test sets must already belong to the pack. */
export function selectTopicProgress(
  attempts: PackAttempt[],
  testSets: InstalledTestSet[],
  entryId: string,
  theorySectionIds: string[] = [],
): TopicProgress {
  const entryAttempts = attempts
    .filter((attempt) => attempt.entryId === entryId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  const review = latestReviewForEntry(entryAttempts, entryId);
  const due = isReviewDue(review);
  const cycleStart = reviewCycleStart(entryAttempts, entryId);

  const cycleAttempts = (
    cycleStart ? entryAttempts.filter((attempt) => new Date(attempt.completedAt) >= cycleStart) : entryAttempts
  ).filter(() => !due);

  const last = cycleAttempts[0] ?? null;
  const modes = Object.fromEntries(
    TOPIC_MODES.map((mode) => [mode, cycleAttempts.find((attempt) => attempt.mode === mode)?.score ?? 0]),
  ) as Record<TestMode, number>;

  const theoryAttempts = cycleAttempts.filter((attempt) => attempt.mode === 'theory-review');
  const sectionIdBySetKey = new Map(
    testSets
      .filter((set) => set.entryId === entryId && set.data.mode === 'theory-review' && set.data.sectionId)
      .map((set) => [set.key, set.data.sectionId as string]),
  );

  if (theorySectionIds.length > 0 && sectionIdBySetKey.size > 0) {
    const theoryScore = theorySectionIds.reduce((sum, sectionId) => {
      const scores = theoryAttempts
        .filter((attempt) => sectionIdBySetKey.get(attempt.testSetKey) === sectionId)
        .map((attempt) => attempt.score);
      return sum + (scores.length > 0 ? Math.max(...scores) : 0);
    }, 0);

    modes['theory-review'] = Math.round(theoryScore / theorySectionIds.length);
  }

  return {
    attempts: entryAttempts,
    cycleAttempts,
    due,
    last,
    mastery: due ? 0 : last ? modes[last.mode] : null,
    modes,
    nextReviewAt: review?.dueAt ?? null,
    sets: testSets.filter((set) => set.entryId === entryId),
    trend: cycleAttempts
      .slice(0, 8)
      .reverse()
      .map((attempt) => attempt.score),
  };
}

/**
 * Overall mastery of the whole catalog. A topic counts with its current
 * mastery; untried and overdue topics count as 0%, so the number reflects what
 * is actually confirmed right now.
 */
export function overallMastery(scores: Array<number | null>) {
  if (scores.length === 0) return null;
  return Math.round(scores.reduce<number>((sum, score) => sum + (score ?? 0), 0) / scores.length);
}

/** Reads the single theory document, including packs installed before v2. */
export function packTheory(pack: InstalledPack, entryId: string) {
  return (
    pack.theory[entryId] ??
    pack.theory[`${entryId}:${pack.theoryLanguage}`] ??
    pack.theory[`${entryId}:ru-RU`] ??
    pack.theory[`${entryId}:en-US`] ??
    Object.entries(pack.theory).find(([key]) => key.startsWith(`${entryId}:`))?.[1] ??
    ''
  );
}
