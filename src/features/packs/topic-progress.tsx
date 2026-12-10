import { Badge } from '@local/components/ui/badge';

import type { ComponentProps } from 'react';

export type TopicStatus = 'new' | 'weak' | 'due' | 'developing' | 'good' | 'strong' | 'mastered';

export const TOPIC_STATUS_VARIANT: Record<TopicStatus, ComponentProps<typeof Badge>['variant']> = {
  developing: 'secondary',
  due: 'warning',
  good: 'secondary',
  mastered: 'success',
  new: 'outline',
  strong: 'default',
  weak: 'warning',
};

export function topicStatus(value: number | null): TopicStatus {
  if (value === null) return 'new';
  if (value >= 90) return 'mastered';
  if (value >= 75) return 'strong';
  if (value >= 60) return 'good';
  if (value >= 40) return 'developing';
  return 'weak';
}

/** Sparkline of the latest topic scores, oldest first. */
export function MiniTrend({ scores }: { scores: number[] }) {
  if (scores.length === 0) return <span className='text-xs text-muted-foreground'>—</span>;

  return (
    <div aria-hidden='true' className='flex h-8 items-end gap-1'>
      {scores.slice(-8).map((score, index) => (
        <span
          className='w-1.5 rounded-sm bg-primary/25 last:bg-primary'
          key={`${score}-${index}`}
          style={{ height: `${Math.max(8, score)}%` }}
        />
      ))}
    </div>
  );
}
