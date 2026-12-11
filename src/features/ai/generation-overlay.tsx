import { Button } from '@local/components/ui/button';
import { GenerationSpinner } from '@local/features/ai/generation-spinners';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Full-screen AI generation loader; closing it does not cancel the request. */
export function GenerationOverlay({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('translation', { keyPrefix: 'ai.generation' });
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      aria-label={t('loading')}
      aria-modal='true'
      className='fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background/90 p-6 text-center backdrop-blur'
      role='dialog'
    >
      <Button
        aria-label={t('close')}
        className='absolute top-4 right-4'
        onClick={onClose}
        ref={closeRef}
        size='icon'
        type='button'
        variant='ghost'
      >
        <X />
      </Button>

      <GenerationSpinner className='size-20 text-primary' />

      <div className='space-y-1'>
        <p className='text-lg font-semibold'>{t('loading')}</p>
        <p className='max-w-sm text-sm leading-6 text-muted-foreground'>{t('loadingHint')}</p>
      </div>
    </div>
  );
}
