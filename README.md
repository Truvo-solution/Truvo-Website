# Nexus Lab — Marketing Agency Website

A responsive, single-page marketing agency website built for Nexus Lab using React, TypeScript and Vite.

## Brand system

- Nexus Orange: `#FA3002`
- Pure Black: `#000000`
- Nexus Off-White: `#E3E3E3`
- Primary logo: approved off-white horizontal infinity + NEXUS LAB lockup on dark backgrounds.
- Positioning: a modern marketing agency connecting brand strategy, creative and content, performance marketing, and website/funnel design.
- Tagline: **Strategy. Creativity. Growth.**

## Reference and implementation approach

The site uses Flex Media's public-facing information architecture as a reference: client-focused positioning, an agency introduction, a clear service showcase, credibility/process content and a contact path. Nexus Lab's own services, copy and brand identity are used throughout; Flex Media's copy, logos, testimonials and other proprietary assets are not copied.

The frontend structure follows the `frontend-ui-engineering` skill listed in [finfin/awesome-frontend-skills](https://github.com/finfin/awesome-frontend-skills), sourced from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills): focused components, composable UI, separation of content and presentation, mobile-first responsive layouts, semantic headings, keyboard-friendly controls, labelled forms, focus states, reduced-motion support and meaningful form states.

## Features

- Responsive navigation with accessible mobile menu.
- Hero section with custom CSS/SVG-style visual system (no external stock-photo dependency).
- Four agency service pillars.
- Filterable illustrative creative directions (explicitly labelled as concepts, not client case studies).
- Four-step working process.
- Brand principles section.
- Responsive contact form with validation and sending/error/preview states.
- Local brand logo and favicon assets.
- SEO basics: title, description, Open Graph metadata and semantic landmarks.

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Vite will print a local development URL, normally `http://localhost:5173`.

## Production build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

## Contact form configuration

The contact form validates fields in the browser. It does **not** deliver enquiries until an endpoint is configured.

1. Copy `.env.example` to `.env`.
2. Set `VITE_CONTACT_ENDPOINT` to your form provider, CRM integration, or serverless API endpoint.
3. The endpoint should accept a JSON `POST` request containing `name`, `email`, `company`, `service`, `message` and `source`.
4. Rebuild and deploy the site.

If no endpoint is configured, the site shows an explicit preview-mode message rather than pretending an enquiry was sent.

For production, configure server-side spam protection, rate limiting, validation, consent/privacy language and secure handling of personal data.

## Before publishing

- Confirm the official domain, contact email, phone number and social profile URLs.
- Connect the contact form to a real endpoint / CRM.
- Add approved client logos, testimonials and verified case studies only after receiving permission.
- Add final privacy, cookie and legal pages that reflect the actual business and applicable jurisdiction.
- Configure analytics and consent controls if required.
- Review all copy, accessibility and responsive layouts on real devices.

## Project structure

```text
public/
  assets/
    nexus-lab-logo-offwhite.png
    nexus-lab-logo-black.png
    nexus-lab-icon-offwhite.svg
  favicon.svg
src/
  components/
    ContactForm.tsx
    Footer.tsx
    Header.tsx
    HeroVisual.tsx
    SectionHeading.tsx
    ServiceCard.tsx
    WorkCard.tsx
  App.tsx
  data.ts
  main.tsx
  styles.css
index.html
package.json
vite.config.ts
```

## Notes

This package is the frontend source code. It does not include a database, CMS, authentication system, analytics account, CRM credentials or a deployed backend. Those integrations should be selected and configured for Nexus Lab's actual operating requirements.
