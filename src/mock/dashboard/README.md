# Inactive dashboard routes

These route files are stored outside `src/app`, so Next.js does not expose them as routes. Their feature components remain under `src/features`.

To restore a route, move its directory back into `src/app/dashboard`, for example:

```sh
mv src/mock/dashboard/chat src/app/dashboard/chat
```

Update `src/config/nav-config.ts` when restoring a route so the sidebar and command menu link to it.
