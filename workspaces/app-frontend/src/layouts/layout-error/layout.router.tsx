import { Button } from '@local/components/ui/button';
import { logger } from '@local/core/logger';

import { CatchBoundary, type ErrorComponentProps } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { isChunkLoadError, recoverFromStaleCache, resetCacheAndReload } from './layout.recovery';

export function LayoutErrorRouter({ error }: Partial<ErrorComponentProps>) {
  const { t } = useTranslation('translation', { keyPrefix: 'boundary' });
  const message = error instanceof Error ? error.message : error ? String(error) : '';

  useEffect(() => {
    if (!error) return;

    logger.error('Route error', error);
    if (isChunkLoadError(error)) void recoverFromStaleCache();
  }, [error]);

  return (
    <CatchBoundary
      getResetKey={() => 'reset'}
      onCatch={(caught) => {
        logger.error('Error screen failed', caught);
      }}
    >
      <main className='flex min-h-screen items-center justify-center bg-background p-6'>
        <div className='w-full max-w-lg rounded-2xl border bg-card p-8 text-center shadow-sm'>
          <div className='mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-xl font-bold text-destructive'>
            !
          </div>
          <h1 className='text-xl font-semibold'>{t('title')}</h1>
          <p className='mt-2 text-sm text-muted-foreground'>{t('text')}</p>
          {message && (
            <details className='mt-4 text-left'>
              <summary className='cursor-pointer text-xs text-muted-foreground select-none'>{t('details')}</summary>
              <pre className='mt-2 max-h-32 overflow-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap text-muted-foreground'>
                {message}
              </pre>
            </details>
          )}
          <div className='mt-6 flex flex-wrap justify-center gap-2'>
            <Button onClick={() => window.location.reload()}>{t('reload')}</Button>
            <Button onClick={() => void resetCacheAndReload()} variant='outline'>
              {t('resetCache')}
            </Button>
          </div>
        </div>
      </main>
    </CatchBoundary>
  );
}
