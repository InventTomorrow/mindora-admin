import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { getErrorMessage } from '@/lib/api-error';

/** Why a save failed, next to the form that failed. Shows nothing while there's no error. */
export function MutationError({ error, fallback }: { error: Error | null; fallback: string }) {
  if (!error) return null;
  return (
    <Alert variant='destructive'>
      <Icons.alertCircle />
      <AlertTitle>{getErrorMessage(error, fallback)}</AlertTitle>
    </Alert>
  );
}
