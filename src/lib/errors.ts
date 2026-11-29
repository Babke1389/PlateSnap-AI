import i18n from '../i18n';

export function getErrorMessage(err: unknown, fallback?: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return fallback ?? i18n.t('errors.somethingWrong');
}
