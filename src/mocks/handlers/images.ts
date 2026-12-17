import { z } from 'zod';
import { getDb } from '../db';
import { notFound, parseBody, type MockRoute } from '../http';

export const imageRoutes: MockRoute[] = [
  {
    method: 'POST',
    path: '/admin/images',
    permission: 'visuals.design',
    handle: ({ user, body }) => {
      const { size } = parseBody(
        z.object({
          size: z
            .int()
            .positive()
            .max(5 * 1024 * 1024)
        }),
        body
      );
      const id = crypto.randomUUID();
      getDb().images.set(id, { owner: user.id, size });
      return {
        id,
        upload: {
          url: `/api/mock-uploads/${id}`,
          headers: { 'Content-Type': 'application/octet-stream', 'If-None-Match': '*' }
        }
      };
    }
  },
  {
    method: 'POST',
    path: '/admin/images/:id/complete',
    permission: 'visuals.design',
    handle: ({ params, user }) => {
      const image = getDb().images.get(params.id);
      if (!image?.bytes || image.owner !== user.id) throw notFound('image');
      return { url: `/api/mock-uploads/${params.id}` };
    }
  }
];
