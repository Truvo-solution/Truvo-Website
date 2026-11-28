# Editing website content

All business copy lives in `src/content/data/*.json` and is validated against `src/content/schemas.ts` when the site builds. **A typo in a field name, an unknown icon, an http link or a malformed email fails the build instead of shipping.**

| File                   | What it controls                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `site.json`            | Name, meta description, title suffix, locale, legal operator name, brand line, contact details, social links |
| `services.json`        | Service cards (and the capability strip and contact-form options derived from them)                          |
| `work-concepts.json`   | Illustrative 3D concept studies (`kind: "concept"`). These are **not** client case studies.                  |
| `approach-stages.json` | Text for Discover / Define / Create / Improve. Scroll timing lives in `src/features/approach/stages.ts`.     |
| `principles.json`      | "About" principles                                                                                           |
| `testimonials.json`    | Client reviews                                                                                               |

## Publication rules

- An entry is public only with `"status": "approved"`. Use `draft` or `pending_approval` to keep it off the site.
- Testimonials additionally need `"permissionGranted": true`, which means written client consent.
- A section whose list is empty is **not rendered at all**. There are no placeholder or "coming soon" blocks.
- Unknown business details stay `null` in `site.json`, and their UI is hidden. For example, the email row only appears once `contact.email` is set. **Never put guessed values here.**
- Icons are referenced by name. Allowed names are listed in `ICON_NAMES` (`schemas.ts`), and adding one requires a matching entry in `src/shared/icons.ts`.

## Where the current copy comes from

| Content                                                                           | Source (business documents, not in the repo once R-14 is done)                                                   |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Meta description, service descriptions                                            | `TRUVO_Company_Profile.docx` ("About TRUVO", "What we do")                                                       |
| Grouping of 8 pillars into 4 cards                                                | `TRUVO_Company_Profile_Deck.pptx`, slide 3                                                                       |
| Process stage wording                                                             | Company Profile "How we work"                                                                                    |
| Footer line "A connected marketing partner for businesses ready to move forward." | Deck slide 1                                                                                                     |
| Palette                                                                           | `TRUVO_Brand_Guidelines.docx`                                                                                    |
| Infinity mark                                                                     | `TRUVO_High_Quality_Logo/TRUVO_Infinity_Mark_Orange.svg` (path copied unchanged into `src/shared/brand/mark.ts`) |

Copy carried over from the previous site (hero headline, section headings, principles, concept studies) still needs **business review**. See the launch blockers in `docs/IMPLEMENTATION_PLAN.md`.
