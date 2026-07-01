# Molvix AI™ — Product Requirements (living doc)

## Original Problem Statement
Molvix AI™ is an AI-powered laboratory platform designed to become the world's most
intuitive digital workspace for biotechnology, microbiology, molecular biology, chemistry,
biochemistry, pharmaceutical, academic, and research laboratories.
Tagline: **Smarter Science. Simpler Labs.**
Vision: an intelligent laboratory OS that combines calculators, reagent preparation,
protocols, an AI mentor, notebook and reports — usable by first-year students without a
manual.

## User Personas
1. **Student** – first-year biotech / molecular biology; wants correct answers with
   explanations, not manuals.
2. **Researcher** – needs quick access to calculators & recipes; keeps work organised.
3. **Lab educator** – uses it to demonstrate concepts and prepare reagents.

## Core Requirements (stable)
- Clean, Apple/Notion-style light UI (Manrope + Inter + JetBrains Mono).
- AI-first: floating chat button on every page + dedicated assistant workspace.
- Universal search across calculators, protocols, notebook.
- Every calculator: title, purpose, inputs, live result, step-by-step, formula, worked
  example, common mistakes, "Ask AI" and "Save".
- Notebook persists across sessions (MongoDB).
- PDF report export.

## Chosen Stack / Integrations
- **AI**: Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) via `emergentintegrations` +
  Emergent Universal LLM Key.
- **Auth**: Skipped for MVP (open access).
- **Backend**: FastAPI + Motor (MongoDB) + reportlab (PDF).
- **Frontend**: React 19 + React Router 7 + Tailwind + Shadcn UI + Sonner + Lucide.

## v1.2 (Implemented — 2026-02) — Code quality pass
- SSE parser (`lib/api.js`) now logs malformed frames instead of silently swallowing.
- `BeginnerProvider` (`lib/beginner.jsx`) logs localStorage failures via `console.warn`.
- `NotebookPage` load fn moved into `useCallback` and effect dep is honest.
- `AssistantPage.sendRaw` moved into `useCallback([busy, session])`; the URL-`?q=`
  prefill effect uses a `useRef` sentinel to guarantee one dispatch per query
  (avoids re-fire when `busy` toggles).
- Reagent-prep component list uses stable keys (`c.name`) instead of index.

## v1 (Implemented — 2026-02)
- Homepage with hero, popular calculators, quick actions, principles.
- Sticky glass header with universal search.
- 4 live calculators: Molarity, Dilution (C₁V₁=C₂V₂), Buffer (Henderson–Hasselbalch),
  DNA/Protein concentration (A260/A280).
- Floating AI Chat + dedicated `/assistant` page with SSE streaming + session history.
- Reagent Prep (natural language → structured JSON recipe).
- Notebook (list + detail + delete).
- PDF Report builder (also saved to notebook).
- All backend endpoints under `/api`, streaming with `X-Accel-Buffering: no`.

## v1.1 (Implemented — 2026-02)
- **Beginner Mode ⓘ tooltips**: `<Term>` component wraps scientific terms with a
  Popover that shows definition / formula / example / related calculator links.
  Global toggle in header persists to `localStorage` (`molvix.beginnerMode`).
  Glossary at `lib/glossary.js`. Applied to Buffer, DNA/Protein and Molarity calcs.
- **Library page** (`/library`) with Chemicals / Buffers / Media tabs. 20 chemicals,
  8 buffers, 8 media. Client-side search. Also integrated with universal search in
  header (chemical/buffer/medium result kinds).
- Homepage gained a 4th quick-action card linking to the Library.

## Prioritized Backlog
### P0 (next up)
- Add "Ask Molvix AI" contextual side-panel embedded in every calculator (prefilled
  context of current inputs).
- Universal Search: allow ⌘K shortcut + arrow-key navigation.
- More calculators: Cell counting / CFU, Protein MW, Enzyme activity, Unit conversions.

### P1
- Beginner-mode ⓘ tooltips on every scientific term.
- Chemical database + Buffer / Media libraries (seed catalog).
- Protocol pages (PCR, Gel, Plasmid, Bradford) with markdown content + troubleshooting.
- Voice input for the AI assistant.

### P2
- Auth (Emergent Google Login) + per-user data isolation.
- Team workspaces + shared protocols.
- Export notebook entries to DOCX.
- Community / templates gallery.

## Next Tasks
1. Contextual "Ask AI about this calculation" side panel.
2. Add Cell Counting + Unit Conversions calculators.
3. Seed Chemical & Buffer databases (JSON) and expose search.
4. Beginner-mode explanations popover.
