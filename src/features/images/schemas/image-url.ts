import * as z from 'zod';

export const imageUrlSchema = z
  .string()
  .trim()
  .pipe(z.url({ protocol: /^https?$/, error: 'Enter a full HTTP or HTTPS image link.' }).max(2048));
