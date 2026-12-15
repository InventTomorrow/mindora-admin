import 'server-only';
import { notFound } from 'next/navigation';
import { ApiError } from '@/lib/api-error';

/** Shows the "not found" page when the backend has no such record. Other errors carry on. */
export async function orNotFound<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
