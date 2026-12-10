import { PageHeader } from '@local/components/page-header';
import { StatGrid } from '@local/components/stat-grid';
import { Badge } from '@local/components/ui/badge';
import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import type { TestMode } from '@local/features/packs/packs.schema';
import {
  overallMastery,
  packTheory,
  selectCurrentAttempts,
  selectTopicProgress,
} from '@local/features/packs/packs.selectors';
import { useStorage } from '@local/features/storage/storage.provider';
import { useSubject } from '@local/features/subjects/subject.provider';
import { parseTheorySections } from '@local/features/theory/theory-sections';
import { formatDate } from '@local/lib/utils';

import { useLiveQuery } from '@tanstack/react-db';
import { Link } from '@tanstack/react-router';
import { Activity, BookOpen, Brain, CalendarClock, ChartNoAxesColumn, Gauge, Layers } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

const MODES: TestMode[] = ['test', 'cards', 'theory-review'];
const MODE_ICONS = { cards: Layers, test: BookOpen, 'theory-review': Brain } as const;

export function PageProgress() {
  const { t, i18n } = useTranslation('translation', { keyPrefix: 'progress' });
  const { t: tCommon } = useTranslation('translation', { keyPrefix: 'common' });
  const { activePack } = useSubject();
  const { packAttempts, packTestSets } = useStorage();
  const { data: testSetRows } = useLiveQuery((q) => q.from({ testSet: packTestSets }));
  const { data: attemptRows } = useLiveQuery((q) => q.from({ attempt: packAttempts }));

  const attemptRowsList = attemptRows ?? [];
  const testSetRowsList = testSetRows ?? [];
  const attempts = useMemo(
    () =>
      selectCurrentAttempts(attemptRowsList, testSetRowsList, activePack?.id).sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
      ),
    [activePack?.id, attemptRowsList, testSetRowsList],
  );

  const topics = useMemo(() => {
    if (!activePack) return [];

    const sets = testSetRowsList.filter((set) => set.packId === activePack.id);
    return activePack.config.catalog.map((entry) => ({
      entry,
      progress: selectTopicProgress(
        attempts,
        sets,
        entry.id,
        parseTheorySections(packTheory(activePack, entry.id), entry.title).map((section) => section.id),
      ),
    }));
  }, [activePack, attempts, testSetRowsList]);

  const studied = topics.filter(({ progress }) => progress.mastery !== null);
  const dueTopics = topics.filter(({ progress }) => progress.due);
  const average =
    attempts.length > 0 ? Math.round(attempts.reduce((sum, item) => sum + item.score, 0) / attempts.length) : null;
  const mastery = overallMastery(topics.map(({ progress }) => progress.mastery));

  const modeStats = MODES.map((mode) => {
    const sets = testSetRowsList.filter((set) => set.packId === activePack?.id && set.data.mode === mode);
    const modeAttempts = attempts.filter((attempt) => attempt.mode === mode);

    return {
      average:
        modeAttempts.length > 0
          ? Math.round(modeAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / modeAttempts.length)
          : null,
      attempts: modeAttempts.length,
      mode,
      sets: sets.length,
    };
  });

  if (!activePack) return null;

  const entryTitle = (entryId: string) => {
    const entry = activePack.config.catalog.find((item) => item.id === entryId);
    return entry ? entry.title : entryId;
  };

  return (
    <div className='space-y-6'>
      <PageHeader description={t('subtitle')} eyebrow={activePack.title} title={t('title')} />

      <StatGrid
        items={[
          {
            hint: t('masteryHint'),
            icon: Gauge,
            label: t('mastery'),
            value: mastery === null ? '—' : `${mastery}%`,
          },
          {
            hint: t('overallHint'),
            icon: ChartNoAxesColumn,
            label: t('average'),
            value: average === null ? '—' : `${average}%`,
          },
          {
            hint: t('dueHint'),
            icon: CalendarClock,
            label: t('due'),
            tone: dueTopics.length > 0 ? 'warning' : 'default',
            value: `${dueTopics.length}`,
          },
          {
            hint: t('attemptsHint'),
            icon: Activity,
            label: tCommon('attempts'),
            value: `${attempts.length}`,
          },
          {
            hint: t('studiedHint'),
            icon: Layers,
            label: t('studied'),
            value: `${studied.length}/${activePack.config.catalog.length}`,
          },
        ]}
      />

      {dueTopics.length > 0 && (
        <Card className='gap-3 border-warning/40 bg-warning/5 p-5'>
          <CardHeader className='gap-1'>
            <CardTitle className='flex items-center gap-2 text-warning'>
              <CalendarClock className='size-4' />
              {t('dueCount', { count: dueTopics.length })}
            </CardTitle>
            <CardDescription>{t('dueHint')}</CardDescription>
          </CardHeader>
          <CardContent className='divide-y'>
            {dueTopics.slice(0, 3).map(({ entry, progress }) => (
              <div className='flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0' key={entry.id}>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-medium'>{entry.title}</p>
                  {progress.nextReviewAt && (
                    <p className='text-xs text-muted-foreground'>
                      {t('reviewDate', {
                        date: formatDate(progress.nextReviewAt, i18n.language, { dateStyle: 'medium' }),
                      })}
                    </p>
                  )}
                </div>
                <Button asChild size='sm' variant='outline'>
                  <Link params={{ entryId: entry.id }} search={{ type: 'cards' }} to='/catalog/$entryId'>
                    {t('dueAction')}
                  </Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className='grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]'>
        <Card className='gap-4 p-5'>
          <CardHeader>
            <CardTitle>{t('modesTitle')}</CardTitle>
            <CardDescription>{t('modesHint')}</CardDescription>
          </CardHeader>
          <CardContent className='divide-y'>
            {modeStats.map(({ average: modeAverage, attempts: modeAttempts, mode, sets }) => {
              const Icon = MODE_ICONS[mode];

              return (
                <div className='flex items-center gap-3 py-3 first:pt-0 last:pb-0' key={mode}>
                  <span className='flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/40 text-muted-foreground'>
                    <Icon className='size-4' />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-medium'>{t(`mode.${mode}`)}</p>
                    <p className='mt-0.5 text-xs text-muted-foreground'>
                      {t('attemptsCount', { count: modeAttempts })} · {t('setsCount', { count: sets })}
                    </p>
                  </div>
                  <span className='text-sm font-semibold tabular-nums'>
                    {modeAverage === null ? '—' : `${modeAverage}%`}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className='gap-4 p-5'>
          <CardHeader>
            <CardTitle>{t('recent')}</CardTitle>
            <CardDescription>{t('recentHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            {attempts.length === 0 ? (
              <div className='space-y-3 rounded-xl border border-dashed p-5 text-center'>
                <p className='text-sm font-medium'>{t('noData')}</p>
                <p className='text-xs leading-5 text-muted-foreground'>{t('emptyHint')}</p>
                <Button asChild size='sm'>
                  <Link to='/catalog'>{t('startNow')}</Link>
                </Button>
              </div>
            ) : (
              <div className='divide-y'>
                {attempts.slice(0, 10).map((attempt) => (
                  <Link
                    className='flex items-center justify-between gap-3 py-3 text-sm transition-colors first:pt-0 last:pb-0 hover:text-primary'
                    key={attempt.id}
                    params={{ entryId: attempt.entryId }}
                    search={{ type: attempt.mode }}
                    to='/catalog/$entryId'
                  >
                    <span className='min-w-0'>
                      <span className='block truncate font-medium'>{entryTitle(attempt.entryId)}</span>
                      <span className='mt-0.5 block text-xs text-muted-foreground'>
                        {t(`mode.${attempt.mode}`)} ·{' '}
                        {formatDate(attempt.completedAt, i18n.language, { dateStyle: 'medium' })}
                      </span>
                    </span>
                    <Badge variant='secondary'>{attempt.score}%</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
