# Deployment

This is a Next.js App Router application, not a Vite static build. Use Node.js 24+ and a Next.js-compatible host.

## Validate before deployment

```sh
npm ci
npx playwright install chromium
npm run verify
```

The browser suite uses preview-mode configuration. Keep the public endpoint and site URL empty for that verification build; apply production environment variables for the deployment build afterwards.

## Vercel

1. Import this repository and select the Next.js framework preset.
2. Use `npm ci` to install and `npm run build` to build. Keep the framework-managed output settings; do not configure `dist` as an output directory.
3. Set `NEXT_PUBLIC_SITE_URL` to the official HTTPS origin.
4. Set `NEXT_PUBLIC_CONTACT_ENDPOINT` when the enquiry provider is ready.
5. Optionally set `NEXT_PUBLIC_BOOKING_URL` to connect the contact section's `BOOK A CALL` button to a live scheduling link (when omitted, it focuses the enquiry form instead).
6. Deploy and verify the homepage, metadata and a controlled enquiry through the real provider.

## Other hosts

Use the host's supported Next.js adapter/runtime. For a Node server:

```sh
npm ci
npm run build
npm start
```

Next.js uses `.next/` for its build output and port 3000 by default. Provide a reverse proxy and TLS for a self-hosted public deployment. A static `dist/` upload is not the deployment method configured by this repository.

## Configuration and integration

Public environment variables are compiled into the browser bundle; changing them requires a rebuild. Do not put provider secrets in `NEXT_PUBLIC_*` variables. Invalid URLs fail configuration validation.

The contact provider must accept JSON POST requests containing `name`, `email`, `company`, `service`, `message` and `source`. It must allow the site's origin through CORS and independently enforce validation, field limits, rate limits and spam protection. The frontend waits up to 15 seconds and preserves user input on failure.

No database or authentication service is required. No external hosting or service account is created by the local architecture migration.
