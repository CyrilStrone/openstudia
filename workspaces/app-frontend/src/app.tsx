import { Toaster } from '@local/components/ui/sonner';
import { ProviderLanguage } from '@local/contexts/context-language';
import { ProviderPWA } from '@local/contexts/context-pwa';
import { ProviderRunActivity } from '@local/contexts/context-run-activity';
import { ProviderTheme } from '@local/contexts/context-theme';
import { ProviderAuth } from '@local/features/auth/auth.provider';
import { ProviderPacks } from '@local/features/packs/packs.provider';
import { ServerConflictDialog } from '@local/features/server/server-conflict-dialog';
import { ProviderServerSync } from '@local/features/server/server-sync.provider';
import { ProviderStorage } from '@local/features/storage/storage.provider';
import { ProviderSubject } from '@local/features/subjects/subject.provider';
import { LayoutErrorBoundary } from '@local/layouts/layout-error';
import { LayoutRouter } from '@local/layouts/layout-router';

function App() {
  return (
    <ProviderLanguage>
      <LayoutErrorBoundary>
        <ProviderPWA>
          <ProviderAuth>
            <ProviderStorage>
              <ProviderServerSync>
                <ProviderTheme>
                  <ProviderPacks>
                    <ProviderSubject>
                      <ProviderRunActivity>
                        <LayoutRouter />
                        <ServerConflictDialog />
                        <Toaster />
                      </ProviderRunActivity>
                    </ProviderSubject>
                  </ProviderPacks>
                </ProviderTheme>
              </ProviderServerSync>
            </ProviderStorage>
          </ProviderAuth>
        </ProviderPWA>
      </LayoutErrorBoundary>
    </ProviderLanguage>
  );
}

export default App;
