import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import { Input } from '@local/components/ui/input';
import { Label } from '@local/components/ui/label';

import { LockKeyhole } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function LoginPage({ onLogin }: { onLogin: (email: string, password: string) => Promise<void> }) {
  const { t } = useTranslation('translation', { keyPrefix: 'auth' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onLogin(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className='flex min-h-screen items-center justify-center bg-background p-4 text-foreground'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <div className='mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
            <LockKeyhole className='size-5' />
          </div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className='space-y-4' onSubmit={(event) => void submit(event)}>
            <div className='space-y-2'>
              <Label htmlFor='login-email'>{t('email')}</Label>
              <Input
                autoComplete='username'
                className='text-base'
                id='login-email'
                onChange={(event) => setEmail(event.target.value)}
                required
                type='email'
                value={email}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='login-password'>{t('password')}</Label>
              <Input
                autoComplete='current-password'
                className='text-base'
                id='login-password'
                onChange={(event) => setPassword(event.target.value)}
                required
                type='password'
                value={password}
              />
            </div>
            {error && (
              <p className='rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive'>
                {error}
              </p>
            )}
            <Button className='w-full' disabled={busy} type='submit'>
              {busy ? t('signingIn') : t('signIn')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
