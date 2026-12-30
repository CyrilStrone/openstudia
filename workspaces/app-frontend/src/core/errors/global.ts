import { logger } from '@local/core/logger';

/**
 * Logs errors that never reach a React boundary: rejected promises, resource
 * load failures and errors thrown outside the component tree.
 */
export function installGlobalErrorHandlers() {
  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Unhandled promise rejection', event.reason);
  });
  window.addEventListener('error', (event) => {
    logger.error('Uncaught error', event.error ?? event.message);
  });
}
