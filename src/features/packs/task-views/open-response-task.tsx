import { Textarea } from '@local/components/ui/textarea';
import { rubricPoints } from '@local/lib/rubric';

import { useTranslation } from 'react-i18next';

import type { BaseTaskViewProps, OpenResponseTask } from './types';

export function OpenResponseTaskView({
  answer,
  disabled,
  large,
  onChange,
  showResult,
  task,
}: BaseTaskViewProps & { task: OpenResponseTask }) {
  const { t } = useTranslation('translation', { keyPrefix: 'packTest' });
  const value = typeof answer === 'string' ? answer : '';
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const rubric = showResult ? rubricPoints(task.rubric) : [];

  return (
    <div className='space-y-2'>
      <p className='text-xs leading-5 text-muted-foreground'>{t('openResponseHint')}</p>
      <Textarea
        className={large ? 'min-h-40 text-base' : undefined}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('answerPlaceholder')}
        rows={5}
        value={value}
      />
      <p className='text-right text-xs text-muted-foreground tabular-nums'>
        {words}
        {task.minWords > 0 ? ` / ${task.minWords}` : ''} {t('words')}
      </p>
      {rubric.length > 0 ? (
        <div className='rounded-xl border bg-muted/20 p-3'>
          <p className='text-xs font-medium'>{t('rubric')}</p>
          <ol className='mt-1.5 list-decimal space-y-1 pl-5 text-xs leading-5 text-muted-foreground'>
            {rubric.map((point, index) => (
              <li key={`${index}-${point}`}>{point}</li>
            ))}
          </ol>
        </div>
      ) : (
        <p className='text-xs leading-5 text-muted-foreground'>{t('openResponseGrading')}</p>
      )}
    </div>
  );
}
