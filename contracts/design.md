# Design contract — mandatory for Public and Admin

This is an engineering constraint, not optional visual inspiration. Implementation
tokens and examples are documented in `docs/design-system.md`. New screens must
be checked in light/dark themes, narrow layouts and reduced-motion mode.

## Public: Modern Geek Editorial

ADR 0016 supersedes the legacy visual requirements in ADRs 0012/0009. Product,
published data, route, safety and editorial semantics stay unchanged.

- Use a text-only GopherAtlas wordmark, self-hosted IBM Plex Sans (400/500/600)
  and IBM Plex Mono (400), system CJK fallbacks, and static Phosphor Regular SVGs.
  No compass, Sora/Jakarta branding, decorative glow or glass panels.
- Dark defaults to #101215 / #e8e9e7; Light to #f6f6f3 / #202326. Secondary text
  and controls must remain readable in both. Central semantic tokens own colors.
- The 72 px header is transparent over the black homepage Hero, and becomes an
  opaque reading surface after it. Brand links home; short Articles/Topics/Notes,
  Search, GitHub, theme and locale controls remain. Mobile menu closes on Escape
  and restores focus. Footer follows the whole content flow, without a border.
  Its build-time copyright is © 2026 DeepFurry & LibreCosta, using 2026–YYYY
  after 2026. No runtime date script or additional organization links.
- Hero uses the supplied 1920×1080 AVIF, unchanged. Its baked-in localhost text
  is never duplicated as visible HTML. Use contain; mobile may trim surrounding
  black space but must retain every character. Alt text supplies equivalent
  semantics. Hero stays black in Light theme. No image animation or filters.
  The artwork is non-draggable and non-selectable; copy/links retain interaction.
  Chinese Hero copy is “代码之内，自有旷野。” / “我们试着理解世界，也不愿停止想象。”;
  English, eyebrow and CTA labels retain their existing wording.
- Below the Hero: Notes, Curated Articles, then Topics. A 1200 px maximum shell
  uses a 28/72 editorial grid, stacking below 768 px. Home Notes use descending
  lastPublishedAt; group pages retain groupOrder/order. Empty Topics are omitted.
  All titles, dates, ratings and counts come from published snapshot data.
- Curated rows show source/language, title, short summary, small Mono rating,
  external original and internal editorial links. Full metadata/rationale stays
  in details. Filters keep all existing parameters, legacy links and 12-item pages;
  advanced conditions restore visibly. No new business fields or endpoints.
- Note groups and Topics are text directories. Groups keep four-item pagination
  and full-group links. Topics render one ordered list, marking its leading
  recommendedCount entries without duplicating them.
- Note, Curated and compatibility Post details and their Header use a fluid
  shell with 32–64 px desktop gutters. At 1060 px and above, chapter navigation
  occupies a 240–300 px sticky left rail with a 32–48 px gap. The article heading,
  Markdown and end matter share one left edge. Summaries, prose, captions, code,
  figures, tables and math use the full body width. Keep 17 px / 1.85 reading
  type, 13–14 px code and 32–46 px H1. Narrow screens use one column and the
  fixed bottom chapter capsule. Group access remains at the heading and end.
- StyleX definitions live in ordinary TS modules, consumed by static Astro
  templates. Preserve global CSS for reset/fonts, tokens, safe Markdown/Shiki and
  DOM-driven states. Public has no Tailwind or hydrated React runtime. Do not
  import Admin styles, components, clients or private services.
- All canonical paths, /en/ chrome aliases, search, Markdown safety, Giscus,
  transient Draft Preview, RSS/sitemap/SEO and direct redirects remain intact.
- Single Focus Indicator Contract: search/text fields and Select triggers have
  one continuous focus edge, without a second outline or external glow. Public
  links/buttons keep visible keyboard focus; never globally disable focus-visible.
  Listbox options retain keyboard highlighting and an inset focus indicator.
  The noninteractive main#main[tabindex=-1] skip target alone omits its page-sized
  outline. Five primary nav links, theme/locale entrances and two Hero CTAs use B
  rounded corner brackets as their sole focus indicator. GitHub frames its text
  inside one link, leaving the arrow outside; brand and other links do not opt in.
- Use a vertical window scroll gauge on scrollable pages, with a 6 px round
  track, 44 px interaction width, 11 px Mono label and native scrolling.
  It stays visible from 0% to 100%. Click seeks smoothly, drag tracks directly
  and keyboard steps are 2.5% or 10%, with Home and End for the endpoints.
  Show a fixed, morphing chapter capsule where an article has headings, using
  the same H2/H3 state and scroll controller as the rail. Its menu and the rail
  can scroll internally. Honor safe areas and keep feedback clear of the controls.
  Internal listboxes, code, tables and TOCs retain thin, visible scrollbars.
- CSS moves the homepage Hero's sibling groups into place from first paint, with
  fully opaque copy and no Header movement. Motion mini handles user-driven list
  and Select changes over 160–200 ms and 0–4 px. Only the scroll hint
  arrow pulses 3 px / 2.6 s, paused outside the Hero and disabled for reduced
  motion. Apply new state immediately, cancel obsolete work and restore CSS
  when animation ends. Closing overlays become
  inert immediately. Content stays readable without JS; reduced motion settles
  active animations and skips new ones. Never add repeated scroll reveals.
- Native same-origin cross-document View Transitions may crossfade the page for
  180 ms when motion is allowed. The incoming Header stays above the fade, and
  an incoming homepage skips its Hero entrance. Unsupported browsers keep
  ordinary navigation. Client history and scroll semantics remain native.
- Same-document theme changes may reveal the new theme from the button center
  for 420 ms. Scope snapshot animation/stacking overrides to the temporary theme
  transition marker; preserve cross-document fades. Unsupported APIs, reduced
  motion and interrupted transitions settle instantly with one preference/event
  update per accepted click. The black Hero remains unchanged.
- Notes paging uses a 160 ms opacity change without vertical movement. Reserve
  each multi-page group's largest measured page height, remeasure at new widths
  and after fonts load, and leave single-page/SSR lists unreserved.
- Detail sharing uses five 38 px circular controls after title metadata/tags and
  before the body. Theme-aware translucent neutral fills and monochrome marks;
  hover changes only color/background/border over 420 ms, with no transforms.
  Reduced motion removes the transition; keyboard focus remains visible. Reuse
  Clipboard/Toast, with one copy action per page and no preview sharing.

## Admin: dense, calm editorial workspace

- Chinese is the only Admin UI language; no i18n framework or bilingual labels.
  Central mappings own role/state/type/action names. Technical identifiers and
  user-authored content retain their original values. See ADR 0010.
- A 208 px sidebar collapses to 56 px, with tooltips and permission-aware groups.
  A 48 px top bar contains breadcrumbs, scoped search, create, theme and account.
  Below 768 px navigation becomes a modal drawer; the workspace stays full width.
- Phosphor is the Admin icon family. Base UI wrappers in `components/ui` provide
  consistent controls, keyboard/focus semantics, bounded overlays and scrollbars.
  The Markdown-first editor has a grouped inspector and separate history view.
- A2 writing layout supersedes the old 320 px editing Inspector: every editable
  content type places title/summary and full-width Markdown above metadata in
  natural flow. Keep metadata fields/tabs and local list scrolling; revision and
  review layouts retain their independent rules.
- Focus mode is a CSS viewport overlay on the same MarkdownEditor DOM, below
  Base UI dialogs. Preserve textarea identity, selection, scroll and native Undo;
  do not portal/remount the editor or invalidate image captures on focus toggles.
  Isolate the covered workspace, contain keyboard navigation, and let dialog Esc
  close the dialog before a second Esc exits focus. Show the existing queue's
  real save/error/conflict status; no new save requests or persisted view state.
- Admin input-like controls (Input/Textarea/Select/SearchSelect/DatePicker) use
  one continuous focus edge, not a border plus a detached outline. Preserve error,
  disabled and read-only states and visible keyboard focus on other controls.
- Image insertion captures the source selection before opening the asset picker.
  Replace that selection through UIW's text API after the dialogs close; stale
  body/mode/session captures cannot write. No source selection appends explicitly.
  Tag choices retain API ID order across save refreshes, with a 100-tag limit.
  Tag/group searches use bounded server pages, never full-table browser downloads.
- Tags and independent Note groups have optional English metadata; Admin UI stays
  Chinese. Slugs are create-only/read-only on edit. Notes select existing groups
  and order only; published Notes warn before a group change about retained URL
  redirects and changed Giscus terms without comment migration (ADR 0019).
- React + Vite, **shadcn/ui with Base UI primitives**, Tailwind CSS v4. Do not mix
  Radix or React Aria primitives without an ADR explaining a concrete need.
- Medium/high information density; flat surfaces, small 6–8 px radii, restrained
  shadows, predictable desktop navigation. Baseline text 14 px, controls 32 px high.
- Use semantic colors for surfaces, text, borders, focus and actions. Density must
  preserve readable labels, keyboard access and clearly associated errors.
- Role-aware navigation/actions arrive with real server policy. Do not present
  fake role controls or make unfinished workflows look functional.
- Monitor remains a protected ordinary link, without iframe or copied metrics.
- Show editorial state separately from “已在 CMS 发布”. Never imply a public
  build/deploy completed. Save status uses aria-live; conflicts require explicit
  recovery and preserve local text. High-impact actions use Base UI AlertDialog.

## Shared interaction and accessibility requirements

- Public defaults to dark with a persisted light/dark toggle. Admin offers 跟随系统 / 浅色 / 深色;
  only theme and sidebar-collapse preferences may use localStorage. Draft content may not.
- Honor `prefers-reduced-motion`. Admin transitions are 150–250 ms; Public
  uses 180 ms hover transitions and the reduced-motion-aware entry timings above.
- Visible keyboard focus, semantic headings/landmarks, skip links, named controls,
  status announcements, and meaningful image alt text are required.
- Aim for WCAG AA contrast (4.5:1 normal text, 3:1 large text/control indicators).
  Color alone must not communicate status. Check overflow at 360 px width.
- App-specific tokens are intentionally separate. Do not force Public into the
  Admin component system to reuse styles.
