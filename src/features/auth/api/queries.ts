import { mutationOptions } from '@tanstack/react-query';
import { acceptInvite, emailAction } from './service';

export const authMutations = {
  acceptInvite: () => mutationOptions({ mutationFn: acceptInvite, gcTime: 0 }),
  emailAction: () => mutationOptions({ mutationFn: emailAction, gcTime: 0 })
};
