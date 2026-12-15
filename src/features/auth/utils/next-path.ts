import { HOME_PATH } from '@/config/nav-config';

/** Where to go after signing in. Only pages of this app, so a crafted link can't lead elsewhere. */
export function toNextPath(next: string | string[] | undefined) {
  return typeof next === 'string' && /^\/dashboard(?:[/?]|$)/.test(next) ? next : HOME_PATH;
}
