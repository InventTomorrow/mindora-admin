import { submitEmailAction } from '@/features/auth/api/data';
import { emailActionSchema } from '@/features/auth/schemas/auth';
import { appError } from '@/lib/api-error';
import { getApiMode } from '@/lib/server/backend';

export async function POST(request: Request) {
  const input = emailActionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json(
      { code: 'VALIDATION_FAILED', statusCode: 422, message: 'Check your details and try again.' },
      { status: 422 }
    );
  }
  if (getApiMode() === 'mock') {
    return Response.json(appError('DELIVERY_UNAVAILABLE'), { status: 503 });
  }

  const { status, body } = await submitEmailAction(input.data);
  return status >= 400 ? Response.json(body, { status }) : new Response(null, { status: 204 });
}
