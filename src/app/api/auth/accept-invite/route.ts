import { startSession } from '@/features/auth/api/start-session';
import { acceptInviteSchema } from '@/features/auth/schemas/auth';

export function POST(request: Request) {
  return startSession(request, '/admin/invites/accept', acceptInviteSchema);
}
