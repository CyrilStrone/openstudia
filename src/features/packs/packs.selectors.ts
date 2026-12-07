import type { InstalledPack, InstalledTestSet, PackAttempt, PackGroup } from '@local/features/packs/packs.schema';

import { isReviewDue, latestReviewForEntry } from './packs.review';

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

export interface TopicProgress {
  /** Attempts for the entry, newest first. */
  attempts: PackAttempt[];
  due: boolean;
  last: PackAttempt | null;
  mastery: number | null;
  nextReviewAt: string | null;
  /** Test sets installed for the entry. */
  sets: InstalledTestSet[];
  /** Scores of the latest attempts, oldest first, for the mini chart. */
  trend: number[];
}

/** Everything a topic card shows. Attempts and test sets must already belong to the pack. */
export function selectTopicProgress(
  attempts: PackAttempt[],
  testSets: InstalledTestSet[],
  entryId: string,
): TopicProgress {
  const entryAttempts = attempts
    .filter((attempt) => attempt.entryId === entryId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  const last = entryAttempts[0] ?? null;
  const review = latestReviewForEntry(entryAttempts, entryId);

  return {
    attempts: entryAttempts,
    due: isReviewDue(review),
    last,
    mastery: last?.score ?? null,
    nextReviewAt: review?.dueAt ?? null,
    sets: testSets.filter((set) => set.entryId === entryId),
    trend: entryAttempts
      .slice(0, 8)
      .reverse()
      .map((attempt) => attempt.score),
  };
}

/**
 * Overall mastery of the whole catalog. A topic counts with its latest score,
 * and untried topics count as 0%, so the number grows only as topics are covered.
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
