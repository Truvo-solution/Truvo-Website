# Feature-first architecture

Organize by product capability first, then by responsibility. A feature owns its content, models, rules, interaction state, provider integration and UI. Layers exist where there is a real responsibility; do not create empty services or repositories for static content.

```text
src/
  app/                         Next.js routes, metadata and root layout
  widgets/
    homepage/                  Server composition of feature public APIs
    site-shell/                Site header, footer and navigation behavior
  features/
    about/
    approach/
    contact/
      domain/                  Validation, contracts and delivery port
      application/             Submit use case and form state controller
      infrastructure/          HTTP provider adapter
      presentation/components/ Container, form view and contact section
      index.ts                 Public section export
    hero/
    reviews/
    services/
    work/
  shared/
    config/                    Validated public environment and site config
    hooks/                     Browser subscriptions and rendering capabilities
    lib/                       Pure helpers, browser navigation and Three.js tools
    styles/                    Existing site design system
    ui/                        Reusable controls, typography and attributed effects
```

## Dependency direction

```mermaid
flowchart TD
  Routes[Next.js routes] --> Widgets[Page and shell widgets]
  Widgets --> Public[Feature public API]
  Public --> Presentation[Feature presentation and composition]
  Presentation --> Application[Application use cases and controllers]
  Presentation --> Infrastructure[Provider adapters]
  Application --> Domain[Domain models, policies and ports]
  Infrastructure --> Domain
  Presentation --> Shared[Shared UI and platform utilities]
```

- Domain code is independent of React, Next.js, HTTP, DOM APIs and environment variables. Zod is allowed for validation.
- Application code owns use cases and state transitions. It depends on domain contracts rather than concrete provider adapters. React controller hooks are client entry points within the application layer; pure use cases remain framework-independent.
- Infrastructure implements ports and owns network details. It does not import application controllers or presentation.
- Presentation contains JSX, visual configuration, animation controllers and WebGL rendering. Animation state belongs here because it describes the view, not business policy.
- A feature must not import another feature. Compose capabilities through widgets using public `index.ts` exports.
- Shared code must not depend on features, widgets or routes. A reusable control receives data or callbacks; a feature-specific card stays with its feature.
- Next.js routes and widgets import feature public APIs. Feature internals use direct imports to avoid public-barrel cycles.

## Concrete examples

The contact container composes the HTTP gateway with `useContactForm`. The controller manages validation feedback, pending state, duplicate prevention, success and failure. The submit use case validates and normalizes input before invoking the `ContactGateway` port. The adapter owns JSON serialization and the 15-second timeout. `ContactFormView` renders state and forwards user actions; it neither reads environment configuration nor calls `fetch`.

The work feature is kept but not currently composed into the homepage or navigation; it returns once real client projects can be shown. Work filtering is a pure domain function. `useWorkFilter` owns the selected filter; `useWorkSection` coordinates scroll/animation state. Icons and CSS art names live in presentation instead of domain records.

The reviews feature is kept but not currently composed into the homepage; it returns once real, approved client reviews exist. Review publication rules require an explicit production/development policy. A server container reads the local source, invokes the application selector, and passes only eligible testimonials to the client view. Unapproved/demo content is not handed to the production client view.

Approach process copy lives in the domain, while animation timing and stage placement live in presentation. Shared WebGL capability detection uses a conservative server snapshot and enables rendering only after browser support is confirmed. `src/shared/lib/three/renderBudget.ts` compiles shaders before the first frame and lowers a scene's resolution, then its frame rate, when a device cannot keep up; the hero finally stops on a still image.

Search metadata is built by `src/shared/lib/seo`: `createPageMetadata` gives every route its own canonical address and sharing details, and `structuredData.ts` describes the business, services and articles. Location and company facts come from `AppConfig`; nothing is emitted without a configured site URL. The service pages at `/services/[slug]` are listed in the sitemap.

Service and FAQ text can be edited in Sanity Studio. The five service pages and their addresses are fixed in `features/services/domain`; a published `service` document replaces the built-in text field by field. Published `faq` documents replace the whole built-in list. When Sanity is not configured, unreachable or empty, visitors see the built-in text.

The privacy policy and the terms live in `features/legal`. Published `legalPage` documents from Sanity Studio replace the built-in text of a page as a whole; the built-in text shows only when Sanity cannot be read or a document is incomplete. Update the privacy policy whenever the website starts to send personal data to a new service.

Festive themes are `festiveTheme` documents in Sanity Studio with an on/off switch, dates and a style; `features/festive/domain` picks the one for today in Sri Lanka time. The root layout renders `FestiveLayer`, which downloads the decorations after the page's `load` event and never starts falling snow on a device that is already below about 40 frames per second. It finds its places through two attributes, `data-festive-logo` on the logo and `data-snow-surface` on the service cards, so other features do not depend on it.

Fonts are declared in `src/app/fonts.ts` with `next/font/google`: they are downloaded during the build (which therefore needs network access) and served from the site's own domain. Blog entrances run in CSS, and the hero scene starts loading after the page's `load` event, so text never waits for JavaScript or 3D.

The homepage template contains server-rendered composition and cross-section visual coordination. It does not implement enquiry delivery, work filtering or testimonial approval rules.

## Automated enforcement

Run `npm run check:architecture`. It resolves TypeScript imports, re-exports and dynamic imports and checks the dependency rules above. It rejects unresolved application imports, cross-feature dependencies, domain access to browser/environment APIs, and imports of concrete infrastructure from application code. Tests verify representative allowed and forbidden dependencies.

The command is part of `npm run check` and therefore `npm run verify` and CI. Tests are excluded from production-layer rules so integration tests can compose multiple layers. Retained Codrops snapshots are excluded because they are third-party reference material rather than active application modules.

## Adding a feature

1. Add its models and pure rules to `features/<name>/domain` if it has business rules.
2. Add application use cases/controllers for state transitions or workflows.
3. Define a domain port before adding an infrastructure implementation for external services.
4. Keep components, visual configuration, animations and scenes in presentation.
5. Export the supported entry points from the feature's `index.ts` and compose them in a widget.
6. Add rule/use-case tests and user-facing regression tests, then run `npm run verify`.

The current migration keeps existing branding and styles. It adds no authentication, database or external service accounts. Real contact delivery still requires a configured provider with server-side validation and abuse protection.
