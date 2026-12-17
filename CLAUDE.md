# Mindora admin

The studio where users turn books into cards, summaries, flashcards and quizzes for the mobile app. Next.js 16, React 19, TypeScript, Tailwind v4, shadcn/ui on Base UI, TanStack Query, Table and Form, nuqs, Zod, Bun.

This file overrides the root `CLAUDE.md` for folder structure, and `AGENTS.md` where they differ. `AGENTS.md` and the other files in `docs/` still describe the starter kit. What's left to build is in `pending-tasks.md` in the folder above this repository.

## Folder structure

```text
src/
  app/
    auth/                        # sign in, accept invite
    dashboard/<page>/            # routes only: load data, check access, render a feature
      books/[bookId]/            # details, visual-summary, studio, summary, flashcards, quiz, about, reviews
    api/
      auth/                      # sign in and out; sets the session cookie
      admin/[...path]/           # the browser's one way to the backend
      invoices/                  # PDF download
      mock-uploads/              # stands in for file storage, mock mode only
  features/<name>/
    api/types.ts                 # request and response shapes
    api/data.ts                  # server only, calls lib/server/backend.ts
    api/service.ts               # browser, calls apiClient('/admin/...')
    api/queries.ts               # query and mutation options
    components/  schemas/  constants/  hooks/  utils/  __tests__/
  features/experiences/
    contract/                    # card types and rules shared with the mobile app
    renderer/                    # cards drawn for the web
    studio/                      # card studio, built on Puck
  mocks/                         # mock backend: routes, sample data, upload queue
  components/
    ui/  data-table/             # library components, don't edit
    forms/  layout/              # form fields, app frame
  lib/
    server/                      # session cookie and backend calls, server only
    permissions.ts               # what each role can do
  proxy.ts                       # sign-in redirect and origin check
e2e/                             # Playwright
```

- Keep code used by one feature inside that feature. Move it to `components/` or `lib/` when a second feature needs it.
- Only `lib/server/backend.ts` talks to the backend. `ADMIN_API_MODE` picks `mock` or `live`.
- Role checks in the UI only hide things. The backend decides.
- Change `VERSION` in `src/mocks/db.ts` when the sample data changes shape, or a running dev server keeps the old data.

## Code

- Load on the server with `queryClient.query(...)` and `HydrationBoundary`, then read with `useSuspenseQuery`.
- Filters, sorting and pages live in the URL through nuqs.
- Forms use `useAppForm` with a Zod schema and the fields in `components/forms/fields`.
- Import icons from `@/components/icons` only.
- Page titles and header buttons go through `PageContainer`.
- Never use `any`. Single quotes, no trailing commas, 2 spaces; `bun run format` does this.

## Design

- Primary buttons are ink. The brand red marks where you are, and is never used for delete.
- Use theme colours only, no raw colours. Cards are the exception: their colours come from the card theme.
- A status is always an icon and words, never colour alone. Use `StatusLabel`.
- Every list has loading, empty, no-results and error states.
- Buttons say what they do: "Upload 3 books", not "Submit". Sentence case everywhere.
- Text contrast is at least 4.5:1, everything works with a keyboard, and pages work from 375px wide.
- Anything that can be dragged can also be moved with buttons.

## Checks

```bash
bun run typecheck
bun run lint
bun run test
bun run test:e2e
bun run build
```
