# Deployment notes

## Vercel

1. Import this folder as a new project.
2. Framework preset: Vite.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add `VITE_CONTACT_ENDPOINT` in Project Environment Variables if using a live form endpoint.
6. Deploy.

## Netlify

1. Create a new site from this folder or its Git repository.
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add `VITE_CONTACT_ENDPOINT` under Site configuration → Environment variables if using a live form endpoint.
5. Deploy.

## Contact form

The form does not send data until an endpoint is configured. The endpoint must accept a JSON POST body with `name`, `email`, `company`, `service`, `message`, and `source`. Add server-side validation, spam protection, rate limiting, and privacy controls before production use.
