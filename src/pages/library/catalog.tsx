import { PageHeader } from '@local/components/page-header';
import { Badge } from '@local/components/ui/badge';
import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@local/components/ui/collapsible';
import { Input } from '@local/components/ui/input';
import { Progress } from '@local/components/ui/progress';
import type { PackCatalogEntry } from '@local/features/packs/packs.schema';
import type { TopicProgress } from '@local/features/packs/packs.selectors';
import {
  groupTitle,
  packTheory,
  selectCurrentAttempts,
  selectTopicProgress,
  TOPIC_MODES,
} from '@local/features/packs/packs.selectors';
import { MiniTrend, TOPIC_STATUS_VARIANT, topicStatus } from '@local/features/packs/topic-progress';
import { useStorage } from '@local/features/storage/storage.provider';
import { useSubject } from '@local/features/subjects/subject.provider';
import { parseTheorySections } from '@local/features/theory/theory-sections';
import { cn, formatDate } from '@local/lib/utils';

import { useLiveQuery } from '@tanstack/react-db';
import { Link } from '@tanstack/react-router';
import { BookOpen, ChevronDown, ChevronRight, LibraryBig, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

type CatalogView = 'all' | 'due';

export function PageCatalog() {
  const { t } = useTranslation('translation', { keyPrefix: 'catalog' });
  const { activePack } = useSubject();
  const { packAttempts, packTestSets } = useStorage();
  const { data: testSetRows } = useLiveQuery((q) => q.from({ testSet: packTestSets }));
  const { data: attemptRows } = useLiveQuery((q) => q.from({ attempt: packAttempts }));
  const [query, setQuery] = useState('');
  const [view, setView] = useState<CatalogView>('all');
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => [...(activePack?.config.groups ?? [])].sort((a, b) => a.order - b.order), [activePack]);

  const attempts = useMemo(
    () => selectCurrentAttempts(attemptRows ?? [], testSetRows ?? [], activePack?.id),
    [activePack?.id, attemptRows, testSetRows],
  );

  const sets = useMemo(
    () => (testSetRows ?? []).filter((set) => set.packId === activePack?.id),
    [activePack?.id, testSetRows],
  );

  const theorySectionsByEntry = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!activePack) return map;

    for (const entry of activePack.config.catalog) {
      map.set(
        entry.id,
        parseTheorySections(packTheory(activePack, entry.id), entry.title).map((section) => section.id),
      );
    }

    return map;
  }, [activePack]);

  const progressByEntry = useMemo(
    () =>
      new Map(
        (activePack?.config.catalog ?? []).map((entry) => [
          entry.id,
          selectTopicProgress(attempts, sets, entry.id, theorySectionsByEntry.get(entry.id) ?? []),
        ]),
      ),
    [activePack, attempts, sets, theorySectionsByEntry],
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
            const open = !closedGroups[group.id];

            return (
              <Collapsible
                asChild
                key={group.id}
                onOpenChange={(next) => setClosedGroups((current) => ({ ...current, [group.id]: !next }))}
                open={open}
              >
                <section className='space-y-3'>
                  <h2 className='text-xl font-semibold tracking-tight'>
                    <CollapsibleTrigger asChild>
                      <button
                        aria-controls={`catalog-group-${group.id}`}
                        className='flex w-full items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                        type='button'
                      >
                        <LibraryBig aria-hidden className='size-4 shrink-0 text-primary' />
                        <span className='truncate'>{groupTitle(group)}</span>
                        <Badge variant='outline'>{groupEntries.length}</Badge>
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            'ml-auto size-4 shrink-0 text-muted-foreground motion-safe:transition-transform',
                            !open && '-rotate-90',
                          )}
                        />
                      </button>
                    </CollapsibleTrigger>
                  </h2>

                  <CollapsibleContent id={`catalog-group-${group.id}`}>
                    <div className='grid gap-4 sm:grid-cols-2'>
                      {groupEntries.map((entry) => {
                        const progress = progressByEntry.get(entry.id);

                        return progress ? <TopicCard entry={entry} key={entry.id} progress={progress} /> : null;
                      })}
                    </div>
                  </CollapsibleContent>
                </section>
              </Collapsible>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TopicCard({ entry, progress }: { entry: PackCatalogEntry; progress: TopicProgress }) {
  const { t, i18n } = useTranslation('translation', { keyPrefix: 'catalog' });
  const status = progress.due ? 'due' : topicStatus(progress.mastery);

  return (
    <Card
      className={cn(
        'flex h-full min-w-0 flex-col gap-4 p-5 transition-shadow hover:shadow-md',
        progress.due && 'border-warning/40',
      )}
    >
      <CardHeader className='gap-2'>
        <div className='flex items-start justify-between gap-3'>
          <CardTitle className='line-clamp-2 text-lg leading-6 sm:min-h-12' title={entry.title}>
            {entry.title}
          </CardTitle>
          <Badge className='mt-0.5' variant={TOPIC_STATUS_VARIANT[status]}>
            {t(`status.${status}`)}
          </Badge>
        </div>
        <CardDescription className='line-clamp-2 leading-6 sm:min-h-12'>{entry.description}</CardDescription>
      </CardHeader>

      <CardContent className='flex flex-1 flex-col gap-3'>
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between gap-3'>
            <span className='text-[11px] font-medium tracking-wide text-muted-foreground uppercase'>
              {t('mastery')}
            </span>
            <div className='flex items-center gap-3'>
              {progress.trend.length > 0 && <MiniTrend scores={progress.trend} />}
              <span className='text-lg leading-none font-semibold tabular-nums' title={t('topicMasteryHint')}>
                {progress.mastery === null ? '—' : `${progress.mastery}%`}
              </span>
            </div>
          </div>
          <Progress className='h-1.5' value={progress.mastery ?? 0} />
        </div>

        <div className='flex flex-wrap gap-1.5' title={t('modeBadgesHint')}>
          {TOPIC_MODES.map((mode) => (
            <Badge className='gap-1 font-normal' key={mode} variant='outline'>
              <span className='text-muted-foreground'>{t(`modeBadges.${mode}`)}</span>
              <span className='font-semibold tabular-nums'>{progress.modes[mode]}%</span>
            </Badge>
          ))}
        </div>

        <div className='space-y-1 text-xs text-muted-foreground'>
          {progress.cycleAttempts.length > 0 || progress.sets.length > 0 ? (
            <>
              <p>
                {t('attemptsCount', { count: progress.cycleAttempts.length })} ·{' '}
                {t('setsCount', { count: progress.sets.length })}
              </p>
              <p className={progress.last ? 'font-medium text-foreground' : undefined}>
                {progress.last
                  ? t('last', {
                      value: progress.last.score,
                      date: formatDate(progress.last.completedAt, i18n.language, { dateStyle: 'medium' }),
                    })
                  : t('lastEmpty')}
              </p>
              <p>
                {progress.due && progress.nextReviewAt ? (
                  <span className='inline-flex flex-wrap items-center gap-1.5'>
                    <Link
                      className='rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 font-medium text-warning transition-colors hover:bg-warning/20'
                      params={{ entryId: entry.id }}
                      search={{ type: 'cards' }}
                      to='/catalog/$entryId'
                    >
                      {t('dueAction')}
                    </Link>
                    <span>{formatDate(progress.nextReviewAt, i18n.language, { dateStyle: 'medium' })}</span>
                  </span>
                ) : progress.nextReviewAt ? (
                  t('reviewDate', {
                    date: formatDate(progress.nextReviewAt, i18n.language, { dateStyle: 'medium' }),
                  })
                ) : (
                  t('noReview')
                )}
              </p>
            </>
          ) : (
            <p>{t('noActivity')}</p>
          )}
        </div>

        <div className='mt-auto grid grid-cols-2 gap-2'>
          <Button asChild size='sm'>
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
      </CardContent>
    </Card>
  );
}
