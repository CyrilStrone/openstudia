import { PageHeader } from '@local/components/page-header';
import { Badge } from '@local/components/ui/badge';
import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import { Input } from '@local/components/ui/input';
import { Progress } from '@local/components/ui/progress';
import type { PackCatalogEntry } from '@local/features/packs/packs.schema';
import type { TopicProgress } from '@local/features/packs/packs.selectors';
import { groupTitle, selectCurrentAttempts, selectTopicProgress } from '@local/features/packs/packs.selectors';
import { MiniTrend, TOPIC_STATUS_VARIANT, topicStatus } from '@local/features/packs/topic-progress';
import { useStorage } from '@local/features/storage/storage.provider';
import { useSubject } from '@local/features/subjects/subject.provider';
import { formatDate } from '@local/lib/utils';

import { useLiveQuery } from '@tanstack/react-db';
import { Link } from '@tanstack/react-router';
import { BookOpen, ChevronRight, LibraryBig, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

const MODES = ['test', 'cards', 'theory-review'] as const;

type CatalogView = 'all' | 'due';

export function PageCatalog() {
  const { t } = useTranslation('translation', { keyPrefix: 'catalog' });
  const { activePack } = useSubject();
  const { packAttempts, packTestSets } = useStorage();
  const { data: testSetRows } = useLiveQuery((q) => q.from({ testSet: packTestSets }));
  const { data: attemptRows } = useLiveQuery((q) => q.from({ attempt: packAttempts }));
  const [query, setQuery] = useState('');
  const [view, setView] = useState<CatalogView>('all');

  const groups = useMemo(() => [...(activePack?.config.groups ?? [])].sort((a, b) => a.order - b.order), [activePack]);

  const attempts = useMemo(
    () => selectCurrentAttempts(attemptRows ?? [], testSetRows ?? [], activePack?.id),
    [activePack?.id, attemptRows, testSetRows],
  );

  const sets = useMemo(
    () => (testSetRows ?? []).filter((set) => set.packId === activePack?.id),
    [activePack?.id, testSetRows],
  );

  const progressByEntry = useMemo(
    () =>
      new Map(
        (activePack?.config.catalog ?? []).map((entry) => [entry.id, selectTopicProgress(attempts, sets, entry.id)]),
      ),
    [activePack, attempts, sets],
  );

  const dueCount = useMemo(
    () => (activePack?.config.catalog ?? []).filter((entry) => progressByEntry.get(entry.id)?.due).length,
    [activePack, progressByEntry],
  );

  const entries = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return (activePack?.config.catalog ?? []).filter((entry) => {
      if (view === 'due' && !progressByEntry.get(entry.id)?.due) return false;
      if (!normalized) return true;
      return (
        entry.title.toLowerCase().includes(normalized) ||
        entry.description.toLowerCase().includes(normalized) ||
        entry.id.toLowerCase().includes(normalized)
      );
    });
  }, [activePack, progressByEntry, query, view]);

  const orderedEntries = useMemo(() => {
    const groupOrder = new Map(groups.map((group, index) => [group.id, index]));

    return [...entries].sort((a, b) => {
      if (view === 'due') {
        const aDue = progressByEntry.get(a.id)?.nextReviewAt ?? '';
        const bDue = progressByEntry.get(b.id)?.nextReviewAt ?? '';
        if (aDue !== bDue) return aDue.localeCompare(bDue);
      }

      const group = (groupOrder.get(a.group) ?? 0) - (groupOrder.get(b.group) ?? 0);
      return group || a.order - b.order || a.title.localeCompare(b.title, 'ru');
    });
  }, [entries, groups, progressByEntry, view]);

  if (!activePack) {
    return null;
  }

  const visibleGroups = groups.filter((group) => orderedEntries.some((entry) => entry.group === group.id));

  return (
    <div className='space-y-6'>
      <PageHeader description={activePack.description} eyebrow={t('subject')} title={t('title')} />

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
        <div className='relative min-w-0 flex-1'>
          <Search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            aria-label={t('search')}
            className='pl-9'
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('search')}
            value={query}
          />
        </div>
        <fieldset aria-label={t('view.label')} className='flex shrink-0 gap-2 border-0 p-0'>
          <Button
            aria-pressed={view === 'all'}
            onClick={() => setView('all')}
            size='sm'
            type='button'
            variant={view === 'all' ? 'default' : 'outline'}
          >
            {t('view.all')}
          </Button>
          <Button
            aria-pressed={view === 'due'}
            onClick={() => setView('due')}
            size='sm'
            type='button'
            variant={view === 'due' ? 'default' : 'outline'}
          >
            {t('view.due', { count: dueCount })}
          </Button>
        </fieldset>
      </div>

      {visibleGroups.length === 0 ? (
        <Card>
          <CardContent className='flex flex-col items-center gap-2 py-12 text-center'>
            <p className='text-sm font-medium'>{view === 'due' && dueCount === 0 ? t('view.empty') : t('empty')}</p>
            {view === 'due' && dueCount === 0 && (
              <>
                <p className='text-xs text-muted-foreground'>{t('view.emptyHint')}</p>
                <Button onClick={() => setView('all')} size='sm' type='button' variant='outline'>
                  {t('view.showAll')}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className='space-y-8'>
          {visibleGroups.map((group) => {
            const groupEntries = orderedEntries.filter((entry) => entry.group === group.id);

            return (
              <section className='space-y-3' key={group.id}>
                <div className='flex items-center gap-3'>
                  <LibraryBig className='size-4 text-primary' />
                  <h2 className='text-xl font-semibold tracking-tight'>{groupTitle(group)}</h2>
                  <Badge variant='outline'>{groupEntries.length}</Badge>
                </div>

                <div className='grid auto-rows-fr gap-4 sm:grid-cols-2'>
                  {groupEntries.map((entry) => {
                    const progress = progressByEntry.get(entry.id);

                    return progress ? <TopicCard entry={entry} key={entry.id} progress={progress} /> : null;
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TopicCard({ entry, progress }: { entry: PackCatalogEntry; progress: TopicProgress }) {
  const { t, i18n } = useTranslation('translation', { keyPrefix: 'catalog' });
  const status = topicStatus(progress.mastery);
  const counts = MODES.map((mode) => ({
    count: progress.sets.filter((set) => set.data.mode === mode).length,
    mode,
  })).filter((item) => item.count > 0);

  return (
    <Card className='flex h-full min-w-0 flex-col gap-4 p-5'>
      <CardHeader className='gap-2'>
        <div className='flex items-start justify-between gap-3'>
          <CardTitle className='min-w-0 text-lg leading-snug'>{entry.title}</CardTitle>
          <div className='flex shrink-0 flex-wrap justify-end gap-1.5'>
            {progress.due && <Badge variant='warning'>{t('due')}</Badge>}
            <Badge variant={TOPIC_STATUS_VARIANT[status]}>{t(`status.${status}`)}</Badge>
          </div>
        </div>
        <CardDescription className='line-clamp-2 leading-6'>{entry.description}</CardDescription>
      </CardHeader>

      <CardContent className='mt-auto space-y-3'>
        <div className='space-y-1.5'>
          <div className='flex items-baseline justify-between gap-2'>
            <span className='text-[11px] font-medium tracking-wide text-muted-foreground uppercase'>
              {t('mastery')}
            </span>
            <span className='text-lg leading-none font-semibold tabular-nums' title={t('topicMasteryHint')}>
              {progress.mastery === null ? '—' : `${progress.mastery}%`}
            </span>
          </div>
          <Progress className='h-1.5' value={progress.mastery ?? 0} />
        </div>

        <div className='flex items-end justify-between gap-4'>
          <div className='min-w-0 space-y-1 text-xs text-muted-foreground'>
            <p>
              {t('attemptsCount', { count: progress.attempts.length })} ·{' '}
              {t('setsCount', { count: progress.sets.length })}
            </p>
            {counts.length > 0 && (
              <p>{counts.map(({ count, mode }) => `${t(`modes.${mode}`)} ${count}`).join(' · ')}</p>
            )}
            {progress.last && (
              <p className='font-medium text-foreground'>
                {t('last', {
                  value: progress.last.score,
                  date: formatDate(progress.last.completedAt, i18n.language, { dateStyle: 'medium' }),
                })}
              </p>
            )}
            {progress.nextReviewAt && (
              <p>
                {t('reviewDate', {
                  date: formatDate(progress.nextReviewAt, i18n.language, { dateStyle: 'medium' }),
                })}
              </p>
            )}
          </div>
          <MiniTrend scores={progress.trend} />
        </div>

        <div className='space-y-2'>
          {progress.due && (
            <Button asChild className='w-full' size='sm'>
              <Link params={{ entryId: entry.id }} search={{ type: 'cards' }} to='/catalog/$entryId'>
                {t('dueAction')}
              </Link>
            </Button>
          )}
          <div className='grid grid-cols-2 gap-2'>
            <Button asChild size='sm' variant={progress.due ? 'outline' : 'default'}>
              <Link params={{ entryId: entry.id }} to='/catalog/$entryId'>
                {t('open')}
                <ChevronRight />
              </Link>
            </Button>
            <Button asChild size='sm' variant='outline'>
              <Link params={{ entryId: entry.id }} to='/theory/$entryId'>
                <BookOpen />
                {t('theory')}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
