# GopherAtlas design system baseline

`contracts/design.md` is mandatory. This guide maps it to current implementation;
The P0-5.5 product rebuild preserves the current Admin Shell.

## Public implementation

ADR 0016 defines Modern Geek Editorial, replacing legacy visual fidelity while
retaining ADR 0012's three product lines. Astro 7 renders static pages from the
existing snapshot. The explicit unified Markdown processor and HTML whitespace
compression preserve the established safety pipeline and inline spacing.

StyleX's official Vite plugin compiles layout/home/products TS style modules into
static CSS. Do not put stylex.create in Astro frontmatter. Use border longhands;
border shorthand is not emitted by this compiler. Explicit CSS layer order keeps
development's virtual stylesheet and built CSS consistent. Theme colors remain
semantic custom properties selected by data-theme before paint. The dev-only
virtual stylesheet/HMR import is stripped from static builds.

| Token      | Dark    | Light   |
| ---------- | ------- | ------- |
| Background | #101215 | #f6f6f3 |
| Text       | #e8e9e7 | #202326 |
| Secondary  | #aeb4b9 | #62676b |
| Accent     | #8495a6 | #657a8c |
| Separator  | #30353a | #d5d8d8 |

One IBM Plex Sans Latin variable WOFF2 covers weights 400–600 and is preloaded
on every page. IBM Plex Mono Latin 400 is preloaded on the homepage for the Hero
labels. Both use `swap`; Chinese uses system fonts. Icon.astro selects trusted
static Phosphor Regular SVGs.

The 1200 px shell and 28/72 editorial grid stack below 768 px. The black Hero
uses the original AVIF without recompression; contain and a mobile image frame
trim only black margins, retaining the baked-in text. Copy occupies a separate
lower safe area. Header is 72 px; Footer follows the real content flow.
Footer reads © 2026 DeepFurry & LibreCosta; builds after 2026 output the range
2026–YYYY. `copyrightYears` is evaluated by Layout at build time, never a client timer.
The same Footer link row includes one localized Legal link. `/legal/` and
`/en/legal/` use the existing prose/Markdown layout without a separate legal UI;
code licensing, content rights and asset permissions remain distinct (ADR 0017).
Only artwork disables pointer events/selection; the image also declares
draggable=false and -webkit-user-drag:none. Keep loading priority, preload and
original AVIF bytes. Chinese Hero copy is “代码之内，自有旷野。” followed by
“我们试着理解世界，也不愿停止想象。”; English and CTA wording stay unchanged.
Home Notes sort by lastPublishedAt; group order and Topic sequence are unchanged.

Curated rows have external source/title and internal editorial links. Search text
retains published rationale/source authors/tags even though long rationale now
lives in details. Advanced filter conditions restore on load and popstate, with a
visible summary when collapsed. Groups retain four-item paging and full-group
links. Topics render each entry once and mark the recommendedCount prefix.
Advanced filters have no decorative bottom border: the final tag group has no
bottom margin, followed by 14 px padding and a local 12 px action gap. Hidden
More Tags controls reserve no space; other shared action groups are unchanged.
Topic reading headings and counts share a wrapping baseline row. The number/
Featured column is 84 px; below 768 px it becomes a compact row above the article.

Note, Curated and compatibility Post details share a fluid shell with the
Header. At 1060 px and above a 240–300 px left TOC sticks at 96 px, with a
32–48 px gap before the article. Heading, byline, tags, borderless circular share
actions, body and end matter align to the article column. Prose uses a 72ch
measure, or 42em for Chinese. Media, tables, code and display math use the full
column. Narrow screens show the article in one column with a fixed bottom
capsule for chapters. Anchor offset is 96 px. Group links, shared safe
Markdown/Shiki, copy controls, table overflow, footnotes and lazy Giscus remain.
The same template serves private/no-store/noindex Draft Preview.

Search, author/tag directories, collections, About/Contribute and 404 use this
type/grid system. Locale aliases preserve authored Markdown, canonical routes
and query/fragment navigation. Post compatibility remains outside normal discovery.
Motion mini uses independent scopes for each operated region: Curated results,
each Note group, Pagefind results/status and each Select. DOM state
changes immediately; a new operation cancels old animation work and restores its
inline opacity/transform. Curated/Search results enter for 200 ms / 4 px; only appended Pagefind
rows animate on load-more. Unchanged filter results do not reanimate. Select opens
for 180 ms and closes for 160 ms, becoming inert/aria-hidden before visual exit.
Reduced-motion changes and pagehide settle animations, including pending exits.
No-JS authored content remains visible; no CSS entrance hides it before script load.
Notes use 160 ms opacity only, with no Y displacement. Each multi-page list
reserves its own largest measured four-item page so the tail page's controls and
the following group stay still. Measure real rows synchronously without clones,
restore the current page before paint, and recompute on width/font changes.
Single-page groups and no-JS lists have no reserved height.

Normal Astro dev does not generate the complete Pagefind index. Validate Search
with `pnpm --filter @gopheratlas/web preview` after the fixture build in `make check`;
an unavailable index in dev alone is not a production search failure.

The homepage Hero uses a CSS rise from first paint with fully opaque content.
Eyebrow, H1, subtitle, actions and scroll hint start 60 ms apart, move 6 px
(11 px for H1) and settle over 460 ms with `cubic-bezier(0.4, 0, 0.2, 1)`.
The Header stays visible and stationary. An incoming cross-document transition
suppresses the Hero entrance before first paint. Reduced motion disables both.

Only the scroll hint's Phosphor arrow pulses 0→3→0 px and 0.7→1→0.7 opacity every
2.6 s. IntersectionObserver pauses it outside Hero; pagehide or
a hidden document pauses it too. Reduced motion disables it. Text/anchor stay still,
and the existing narrow-screen hiding rule remains.

Native same-origin cross-document navigation opts into a 180 ms root crossfade
only under prefers-reduced-motion: no-preference. The incoming sticky Header is
its own snapshot and stays above the fade. There is no ClientRouter or
navigation interception. Unsupported browsers navigate normally. This follows
the [native View Transition contract](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@view-transition).
Theme changes separately use `document.startViewTransition` and a native 420 ms
clip-path circle on the new root snapshot (cubic-bezier(0.22,1,0.36,1)), centered
on the theme button and sized to the farthest viewport corner. Only
`html[data-theme-transition='reveal']` overrides snapshot stacking/default fades.
Both directions put the new theme above the old one. Repeat clicks are suppressed
while active. No API/reduced motion/hidden documents switch immediately; failed
snapshots/animations, resize, pagehide/pageswap and reduced-motion changes settle
and remove the marker. Each accepted change updates DOM, optional preference
storage and the Giscus theme event once, even if a skipped callback runs late.

### Public focus and scroll controls

Single Focus Indicator Contract: controls.css overrides only the search input and
Select trigger focus. A 1 px border plus contiguous 1 px inset in --ring forms a
single 2 px edge, with no outer outline/glow or layout shift. Search appearance
is reset so browser-native decoration does not add a second edge. Global
:focus-visible remains for links, buttons and keyboard controls; listbox options
use an inset outline and surface highlight. Do not add a second focus ring to
these fields in component CSS. Admin's Base UI system is independent.

The main#main[tabindex=-1] skip target keeps focus behavior but omits its own outline.
Investigation reproduced a page-wide line at the main/footer boundary after
keyboard skip-link focus: computed outline was 2 px solid --ring, offset 4 px,
with no main/Hero border, shadow or active view-transition animation. Removing only
that outline addresses this observed path; standalone F12/devtools focus transfer
was not established in the in-app browser. Ordinary controls retain focus styling.

The five primary navigation links, theme/locale entrances and two Hero CTAs opt into corner-link.
Four independent 8 px L corners use 1.6 px strokes, 2.5 px radii and --ring (including
the fixed-black Hero/header override). They expand 2 px without changing text or
layout, enter in 180 ms and leave in 140 ms. Keyboard focus uses these corners
instead of a second outer outline; pointer hover is restricted to fine hover
devices. Reduced motion has no transition. Preserve aria-current underlining;
brand, footer, content links and the gauge keep their own focus styling.
GitHub's single anchor wraps the text corners and the arrow outside them.
Theme/locale use an internal corner span activated by the whole control's hover
or focus-visible, with no second outline. Theme keeps its 44 px hit target; locale
adds hit padding offset by margin, preserving navigation spacing.

The vertical gauge uses a 6 px track with height `clamp(42px, 9svh, 75px)`.
Motion follows the window position with stiffness 300, damping 36 and mass 0.6.
A 44 px slider area supports click, drag and keyboard. Gauge and capsule report
the same fraction of total document travel. One controller samples native window
scroll once per frame and refreshes chapter offsets after resize, font loading
and body changes. User input can interrupt a smooth seek.

The rail uses the actual rendered H2/H3 link heights to draw its SVG path.
The bottom capsule springs its shell width, height and radius between the pill
and menu sizes. A hidden pill measures each active title against a viewport
limit, and the menu lays out at its own fixed width. The title layers fade
independently of the clipping shell. Pointer, touch and keyboard can open the menu. Escape and
chapter selection close it. Both navigation surfaces keep their active chapter
visible inside their own scrollports. Reduced motion snaps controls and seeks.

scrollbars.css hides only the document scrollbar chrome. Internal listbox, code,
table and TOC scrollports use thin semantic-color thumbs. Fixed controls include
mobile safe areas and the Toast clears their interactive area. Wheel and touch
keep their native scrolling behavior.

Public Statistics charts share SVG plot width, a padded vertical scale, gridlines,
selection markers and the `chart.ts` Tooltip/controller. Accessible names use ARIA
and descriptions use SVG `desc`; chart SVGs have no native hover `title`. One to
three archived readership days use full-width discrete points with values, stems
and one date row; the caption retains the full selected UTC window and coverage.
Four or more days use calendar-proportional positions and retain missing-day gaps.
Content remains a cumulative step chart with SSR geometry and a native data table.

## Admin implementation

ADR 0010 defines the current Chinese-only editorial workspace. All interface copy
uses shared Chinese terminology; content, enum values and technical identifiers
are preserved. There is no Admin i18n framework.

`styles.css` is the entry point; `styles/tokens.css` owns semantic colors and
Tailwind mappings, with separate base/components/shell/editor/markdown/page layers.
The 208 px sidebar collapses to 56 px; a fixed 48 px top bar provides breadcrumbs,
scoped search (Ctrl/Cmd+K), create, theme and account menus. Sidebar and main work
area scroll independently. Below 768 px the navigation is a Base UI modal drawer.
Main content caps at 1660 px; forms and reading areas use narrower measures.

| Token     | Light     | Dark      |
| --------- | --------- | --------- |
| Canvas    | `#f4f6f8` | `#161b22` |
| Surface   | `#ffffff` | `#1c232d` |
| Text      | `#252e3b` | `#e1e7ef` |
| Secondary | `#667181` | `#a0adbd` |
| Action    | `#315f96` | `#94bdea` |
| Border    | `#dce2e9` | `#323e4c` |

Geist/system CJK, 14 px body, 32 px controls and 6–8 px radii provide working
density. Phosphor is the only Admin icon family. Shadows are limited to overlays.
Thin scrollbars cover the shell, overlays, lists and Markdown source.

Admin input-like focus uses a border plus contiguous 1 px inset in `--ring`;
only `.ui-input`, `.ui-select` and `.date-trigger` omit their detached outline.
Invalid controls retain `--error`; read-only surfaces and disabled states remain.
Ordinary buttons, links, checkboxes, tabs and menu items keep keyboard outlines.

`components/ui` wraps Base UI Button, Select, Combobox, Checkbox, Switch, Menu,
Dialog/Sheet, AlertDialog, Tabs, Tooltip and Popover. A Chinese calendar DatePicker
serves the Curated source date, including arrow/Home/End/PageUp/PageDown navigation.
Shared inputs, form fields, headers, toolbars, tables and loading/error/empty
states keep feature pages consistent. Context menus and unused controls are not
added. shadcn Base UI provenance remains in `docs/third-party-notices.md`.

TanStack Query owns caches and cursor pagination; table data references are stable
during lazy navigation. No page-index reset competes with the server cursor.
Dashboard counts explicitly describe their loaded scope. Content list filters and
updated-time sorting run globally on the server before cursor paging. One compact
toolbar shares search, CMS publication, update sorting and an advanced toggle;
type-specific advanced fields, active counts and clear action restore from URL
history. Relation choices search bounded server pages. Group labels do not wrap
character by character; tables retain named keyboard-accessible scroll regions.

The A2 editor stacks title/summary and full-width Markdown above the metadata
panel for Notes, Curated, Topics and compatibility Posts, at every breakpoint.
Metadata retains its existing tabs/fields, caps at 960 px and follows document
flow without the old Inspector height/scroll limit. Local tag lists still scroll.
Revision/review layout keeps its independent 320 px rail and narrow breakpoint.
历史与路径 remains separate. The sticky header exposes save/workflow actions;
the more menu contains direct publish/unpublish/archive with confirmations.

The normal Markdown pane uses `min(75dvh, clamp(560px, 65dvh, 800px))`;
UIW's inline height is 100%, with one source textarea scrollport and a separate
safe preview scrollport. Below 768 px normal split panes stack at the same
responsive height. No extra reading-width cap applies to the writing surface.
Entering Focus Mode only toggles data-focus-mode on the same root; it fills
100dvh at z-index 50, below Base UI's 60/61 backdrop/dialog. Tools, tabs and bounded
Markdown feedback surround the remaining flexible pane. Narrow focus splits
divide that remaining height vertically. No timer measures the editing height.
The local focus hook makes background siblings inert, locks background scrolling,
contains Tab focus and restores temporary effects on exit/unmount. Portalled
dialogs own their focus/Escape handling; focus toggles preserve UIW identity,
selection, scroll and Undo, and are excluded from image-capture invalidation.
Only editable sessions offer the toggle. The compact live status receives the
existing AutosaveQueue status; errors/conflicts explicitly invite exit to the
unchanged recovery controls. View operations never save Drafts or persist state.

The unchanged autosave queue serializes full snapshots and versions. Ctrl/Cmd+S,
submit and direct publish flush that queue. Conflict stops retries, preserves
local content, and offers copy/inspect/explicit reload. Navigation and beforeunload
guards protect pending edits. Only `gopheratlas-theme` and `gopheratlas-sidebar`
persist; Drafts never enter browser storage.

UIW remains source-only with a Chinese Phosphor H2/H3/formatting toolbar. 源码 /
预览 / 分栏 share the in-memory Draft. react-markdown/GFM renders controlled
images and safe URLs without raw HTML. External images become warnings before
any request. Asset insertion requires alt text and uses the same save queue.
Capture the source selection before the picker opens, then use UIW 4.1.2's
`textApi.setSelectionRange/replaceSelection` after the alt dialog fully closes.
This preserves native insertText undo/redo where supported (UIW supplies its
setRangeText fallback). Changed body/mode, reload or unmount invalidates the
capture; cancel does not write. Without a visited source selection, explicitly
append to the current document. No secondary autosave or Draft persistence.
TagSelect merges known tags by ID and sorts in API ID order. Browser reproduction
showed the old selected-first merge moved the focused row to the top on save and
reset scrollTop from 893 to 0. Stable order/keys remove that jump without scroll
assignment; loaded-page search, pagination and the 100-tag cap remain.
Review/history views show exact immutable Revisions and separate CMS publication
from observed public synchronization.

Sonner announces significant successes, never every autosave. Theme choices are
跟随系统 / 浅色 / 深色, with a quick toggle in the top bar. Reduced-motion CSS
disables transitions/animations; focus and status text remain visible in both
themes. Monitor remains an Admin-only ordinary link opening a new tab with
`noopener noreferrer`, never an iframe; internal links keep router navigation.

The optional AJV resolver peer warning is unchanged: Admin uses only the Zod
adapter, without adding a second validator.

## Review procedure

Run `make check`, then inspect both app previews at desktop and 360 px widths.
Check light/dark surfaces, text contrast, keyboard Tab focus, skip links, absence
of horizontal page overflow, and reduced-motion behavior. A successful compiler
or build is not proof of visual conformance. New shared colors belong in tokens;
use spacing/type/semantic classes in page code. Auth and editor releases require
their own keyboard and assistive-technology checks.

## P0-4 Assets and publication surfaces

Assets is a compact grid of bordered thumbnails with dimensions/MIME/size/time,
copy URL, upload and server-projected delete/restore controls. The shared Base UI
Dialog picker traps focus, returns it on close, and fits 360 px. Cover selection
and required-alt Markdown insertion update the existing RHF/autosave snapshot.
External URLs never create image elements; all thumbnails use the shared safety
helper. Soft deletion explains that historical public URLs remain available.

Publication is visible through retryBuild permission for Reviewer/Admin. It shows
CMS desired generation, observed public marker/status, worker configuration and
bounded job history with safe errors and explicit retry. It never renders config,
Hook URL or arbitrary response properties. Published in CMS remains distinct from
live build observation. Tables scroll inside named regions; tokens/themes and
reduced-motion/focus rules are unchanged. No metrics iframe or shared Public/Admin component system.

## P0-5.5 Admin product surfaces

The unchanged Shell exposes 精选文章 / 话题专区 / 学习随笔. Product tables use
bounded authorized list metadata, with source/rating/Topic/Tag columns for Curated,
entry/recommendation/order columns for Topic, and group/order columns for Notes.
Content filters/sorts use the global authorized server query (ADR 0022).

Curated emphasizes title/summary/rationale and an original-source/curation inspector.
Topic emphasizes guide plus a wider ordered-list inspector; recommendation and
ordinary entries form one list with a boundary. Dragging and keyboard move controls
serialize into the same full Draft snapshot. Notes preserve the large Markdown
workspace and select authoritative existing groups. Admin manages bilingual
metadata on the independent 随笔分组 page; English fields are optional. Tags and
groups use permanent slugs and bounded server search. Published Notes warn about
comment terms before changing groups (ADR 0019). All existing save/conflict/workflow controls,
permissions, source-only editor and local Public Draft Preview remain unchanged.

## Issue #20 editorial workspace

Curated/Topic retain A2/C vertical layout: language text workspace first, full-width
source/curation or reading-path module next, and publishing properties below (960 px
cap). No 320 px editing rail. Chinese/English reuse mounted MarkdownEditor instances,
a shared form/queue and coordinated focus session. Language switching preserves each
textarea selection/Undo, invalidates old image captures and never resets the form.
English publication is an explicit switch with completeness checked at publication;
SEO placeholders do not write fallbacks. Topic has no tag association or tag UI.
