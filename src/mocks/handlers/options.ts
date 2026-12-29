import { OPTION_GROUPS, type OptionGroup } from '@/features/managed-options/api';
import * as z from 'zod';
import { getDb, newId } from '../db';
import { MockHttpError, notFound, parseBody, type MockRoute } from '../http';

export const optionRoutes = (Object.keys(OPTION_GROUPS) as OptionGroup[]).flatMap(
  (group): MockRoute[] => {
    const { kind } = OPTION_GROUPS[group];
    const path = `/admin/options/${group}`;
    const permission = group === 'plan-features' ? 'billing.manage' : 'books.manage';
    const name = z
      .string()
      .trim()
      .min(1)
      .max(group === 'audiences' ? 200 : 80);
    const list = () => getDb().managedOptions.filter((option) => option.kind === kind);
    const find = (id: string) => {
      const row = list().find((option) => option.id === id);
      if (!row) throw notFound('option');
      return row;
    };
    const checkDuplicate = (name: string, key: string, id?: string) => {
      if (
        list().some(
          (option) =>
            option.id !== id &&
            (option.name.toLowerCase() === name.toLowerCase() ||
              option.key.toLowerCase() === key.toLowerCase())
        )
      ) {
        throw new MockHttpError(409, 'DUPLICATE_RECORD', 'This option already exists');
      }
    };
    return [
      {
        method: 'GET',
        path,
        permission: group === 'plan-features' ? permission : undefined,
        handle: () => list().toSorted((a, b) => a.name.localeCompare(b.name))
      },
      {
        method: 'POST',
        path,
        permission,
        handle: ({ body }) => {
          const input = parseBody(
            z.object({
              name,
              code:
                group === 'languages'
                  ? z
                      .string()
                      .trim()
                      .max(35)
                      .regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/)
                  : z.undefined().optional()
            }),
            body
          );
          const key =
            input.code ?? (group === 'plan-features' ? input.name.toLowerCase() : input.name);
          checkDuplicate(input.name, key);
          const option = { id: newId('option'), kind, key, name: input.name, visible: true };
          getDb().managedOptions.push(option);
          return option;
        }
      },
      {
        method: 'PATCH',
        path: path + '/:id',
        permission,
        handle: ({ body, params }) => {
          const option = find(params.id);
          const input = parseBody(
            z.object({ name: name.optional(), visible: z.boolean().optional() }),
            body
          );
          const key =
            group === 'languages' || !input.name
              ? option.key
              : group === 'plan-features'
                ? input.name.toLowerCase()
                : input.name;
          if (input.name) checkDuplicate(input.name, key, option.id);
          if (group === 'audiences' && key !== option.key) {
            for (const book of getDb().books) {
              if (book.audience === option.key) {
                book.audience = key;
                book.revision++;
              }
            }
          }
          return Object.assign(option, input, { key });
        }
      },
      {
        method: 'DELETE',
        path: path + '/:id',
        permission,
        handle: ({ params }) => {
          const option = find(params.id);
          const db = getDb();
          const inUse =
            group === 'languages'
              ? db.books.some((book) => book.language === option.key)
              : group === 'audiences' && db.books.some((book) => book.audience === option.key);
          if (inUse)
            throw new MockHttpError(
              409,
              'OPTION_IN_USE',
              'Books already use this option. Hide it instead.'
            );
          db.managedOptions = db.managedOptions.filter((item) => item.id !== option.id);
          if (group === 'plan-features') {
            for (const plan of db.plans)
              plan.featureIds = plan.featureIds.filter((id) => id !== option.id);
          }
        }
      }
    ];
  }
);
