# Deployment

The starter deploys to Vercel out of the box, or anywhere Docker runs. `next.config.ts` sets `output: 'standalone'`, so production builds are optimized for self-hosting.

## Vercel (Recommended)

1. Connect the repository to Vercel
2. Add environment variables in the dashboard
3. Deploy

For other platforms, see the [Next.js deployment docs](https://nextjs.org/docs/app/getting-started/deploying).

## Environment Variables for Production

Ensure these are set in your deployment platform:

- All `NEXT_PUBLIC_*` variables for client-side access
- `SENTRY_*` variables if using error tracking

Sentry source maps are uploaded automatically in CI.

## Docker

Two production-ready Dockerfiles are included: `Dockerfile` (Node.js) and `Dockerfile.bun` (Bun). Pass `NEXT_PUBLIC_*` variables as `--build-arg` at build time and runtime secrets via `-e` at run time.

Build the image:

```bash
# Node.js
docker build \
  -t shadcn-dashboard .

# OR Bun
docker build -f Dockerfile.bun \
  -t shadcn-dashboard .
```

Run the container:

```bash
docker run -d -p 3000:3000 \
  --restart unless-stopped \
  --name shadcn-dashboard \
  shadcn-dashboard
```

## File uploads

Keep AWS credentials on the API server. In live mode, use the server's S3 setup instructions and allow the admin origin in bucket CORS. If you use a Content Security Policy, allow the bucket origin in `connect-src` and the image delivery and bucket origins in `img-src`. The admin sends book sources and images directly to signed PUT URLs. With S3 disabled, book imports still use the admin proxy and images require storage configuration. Set the API's `PUBLIC_API_URL` or `CDN_BASE_URL` to a reader-accessible HTTPS origin before publishing images.
