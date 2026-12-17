# Mindora Admin

Mindora Admin is the internal workspace for creating, reviewing, and publishing Mindora's visual book experiences. It is built with Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui.

## Main areas

- **Books:** create books and manage summaries, flashcards, quizzes, reviews, and visual summaries.
- **Authors and categories:** maintain the people and topics used to organize book content.
- **Users and team:** manage user accounts, invitations, roles, and access.
- **Plans and billing:** review plans, subscriptions, and invoices.
- **Settings:** configure account and workspace preferences.

The dashboard opens at `/dashboard/books`. Users sign in at `/auth/sign-in`. Invited users can accept their invitation at `/auth/accept-invite`.

## Run locally

```sh
bun install
bun run dev
```

The app runs at `http://localhost:3001`. By default, it uses the Mindora server at `http://localhost:3000/api/v1`. Apply the server migrations and start that API before signing in. Copy `env.example.txt` to `.env.local` to change `BACKEND_URL` or opt into `ADMIN_API_MODE=mock` for local demos. Production requires an HTTPS backend URL.

## Project layout

- `src/app` — pages, layouts, and API routes
- `src/features` — content, users, billing, team, and settings workflows
- `src/mocks` — local API handlers and seed data
- `src/components` — shared interface and layout components

## Repository

```sh
git clone git@github.com:InventTomorrow/mindora-admin.git
cd mindora-admin
bun install
bun run dev
```
