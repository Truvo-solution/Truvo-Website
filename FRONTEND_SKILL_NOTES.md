# Frontend skill notes applied

Source directory: https://github.com/finfin/awesome-frontend-skills
Selected listed skill: `frontend-ui-engineering`
Skill source: https://github.com/addyosmani/agent-skills/tree/main/skills/frontend-ui-engineering

Applied principles:

1. **Focused component architecture** — header, hero visual, section heading, service card, work card, contact form and footer are isolated components.
2. **Content/presentation separation** — services, process steps, principles and work concepts live in their feature's domain modules under `src/features`. React icons, CSS art mapping and animation configuration remain in presentation. See `docs/ARCHITECTURE.md` for the current dependency rules.
3. **Design-system adherence** — brand colours, typography, spacing, borders and interaction styles are defined centrally in CSS variables and reusable classes.
4. **Responsive, mobile-first layouts** — layouts adapt at tablet and mobile breakpoints, including the navigation, card grids, process flow and form.
5. **Accessibility** — semantic landmarks, skip link, meaningful headings, keyboard-operable buttons, labelled form controls, visible focus treatment, ARIA state for the mobile menu and work filters, and reduced-motion support.
6. **Honest UI states** — the contact form distinguishes preview mode, successful endpoint delivery and errors. It does not claim to send enquiries if no endpoint is configured.
7. **Avoiding generic AI styling** — the site uses Nexus Lab's palette, bespoke CSS artwork, restrained borders, content-led layouts and realistic agency copy rather than generic gradients, fake client logos or fabricated performance metrics.

The `awesome-frontend-skills` repository is a curated directory of skills, not a single framework or executable package. The implementation uses the specific general frontend skill listed above as its engineering guide.
