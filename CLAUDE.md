# foundry-getting-lost

Shared standards live in `.claude/rules/` (loaded automatically); this file covers only what is specific to this package.

Those files and the lint/CI configs are copies managed by the jconabree/foundry-standards repo: edit them there, then run tools/sync. Check this repo against it with `node ../foundry-standards/tools/check.mjs .` (CI runs the same check as `standards`).

## What this is

Foundry VTT module "Getting Lost Helper" (id `foundry-getting-lost`). Adds two `JournalEntryPage` subtypes:

- `foundry-getting-lost.lostMap`: map image + number of divisions (1-6) + flavor text. The "Run Lost Map" button (shown to users who can update the parent journal) rolls `{divisions}d20`, creates a result page, posts the roll to chat and shows the page.
- `foundry-getting-lost.lostMapResult`: read-only page showing the map, the rolls (as compass quadrants), and the landing spot, with toggleable division lines.

TypeScript, compiled with `tsc` to `dist/`. Target: Foundry v13 minimum, v14 verified. Intended to be system-agnostic (see Gotchas).

## Commands

- `npm ci`: install dependencies.
- `npm run check`: ESLint (type-aware), Stylelint (`lint:css`), Prettier check, JSON validation of `module.json` and `src/languages/en.json`, `tsc --noEmit`, and the unit tests (which build `dist/scripts` first). Must exit 0 before every commit; CI runs the same command.
- `npm run lint:fix` (ESLint and Stylelint) / `npm run format`: auto-fix lint and formatting.
- `npm run build:all`: clean `dist/`, compile `src/scripts` via `tsc`, copy other `src/*` folders into `dist/`.
- `npm run watch:all`: `tsc --watch` plus static-file copy on change.
- `npm run typecheck` (`tsc --noEmit`): type check only. Must pass (`strict` is on).
- `npm run test`: `tsc` into `dist/`, then `node --test test/*.test.mjs` (unit tests for the pure logic, models, guard, registration and sheets). It rewrites `dist/scripts`.

## Layout

- `src/scripts/module.ts`: entry point. The `init` hook (wrapped in `guard`) calls `settings.init()` and `registerModule()`.
- `src/scripts/constants.ts`: module id, subtype ids, `MAX_DIVISIONS` (6), `ROOT_CLASS`, setting key.
- `src/scripts/guard.ts`: wraps hook/action handlers so they log via the logger and never throw.
- `src/scripts/registration.ts`: `registerModule()` registers the data models and sheets (called from the `init` hook).
- `src/scripts/types.d.ts`: fvtt-types declarations for the two `JournalEntryPage` subtype models and the setting key.
- `src/scripts/logic/`: pure logic: `src/scripts/logic/divisions.ts` (division lines), `src/scripts/logic/quadrant.ts` (roll to quadrant), `src/scripts/logic/run-map.ts` (`canRun`, `runLostMap`).
- `src/scripts/settings.ts`: setting registration and typed get/set wrapper.
- `src/scripts/models/`: `TypeDataModel`s for the map and the result (the result extends the map and adds `rollResult`).
- `src/scripts/sheets/`: AppV2 page sheet per subtype (`LostMapSheet`, `LostMapResultSheet`; both extend `JournalEntryPageHandlebarsSheet`) plus `src/scripts/sheets/shared.ts` (division line shaping, dnd5e class helper).
- `test/models.test.mjs` and siblings: Node test runner suites against the compiled `dist/scripts`.
- `src/scripts/logger.ts`: module logger (prefix `Getting Lost Helper`). Use it instead of `console.*`.
- `src/templates/journal/`: Handlebars templates: map edit, map view, result edit, result view.
- `src/styles/module.css`, `src/languages/en.json` (the only language file): copied verbatim to `dist/`.
- `copyStatic.mjs`: copies every `src/*` folder except `src/scripts` into `dist/`.
- `.github/workflows/main.yml`: on GitHub release, replaces tokens in `module.json`/`package.json`, runs `npm ci` and `npm run build:all`, zips `module.json README.md LICENSE dist/`.
- `module.json` loads `dist/scripts/module.js`, `dist/styles/module.css`, `dist/languages/en.json`.

## Foundry integration

- Subtypes declared in `module.json` `documentTypes.JournalEntryPage` (`lostMap`, `lostMapResult`); both have `filePathFields.mapImage`. Flavour text lives in core `text`, not a manifest html field.
- `init` hook: `CONFIG.JournalEntryPage.dataModels` gets both models; `foundry.applications.apps.DocumentSheetConfig.registerSheet(foundry.documents.JournalEntryPage, 'foundry-getting-lost', ...)` registers one sheet per subtype (`makeDefault: true`, `canConfigure: false`); sheet ids are `foundry-getting-lost.*`.
- Setting `foundry-getting-lost.results-show-divisions` (world, boolean, default true): initial visibility of division lines on result pages.
- Sheet actions (`data-action`): `runMap` (calls `runLostMap`; the button is disabled while a run is in progress, and `canRun`/readiness are re-checked), `toggleDivisions` (class toggle only, not persisted).
- Result math: each roll picks a quadrant via `quadrantFor` (1-5 NW, 6-9 NE, 10-15 SE, 16-20 SW); position halves per roll. Lines/coordinates are computed in the sheets and passed to templates as CSS custom properties.
- i18n keys: `foundry-getting-lost.*` in `src/languages/en.json`. CSS classes are prefixed `fgl-`.
- Async hooks (`no-misused-promises`): wrap the handler in `guard` and call it as `Hooks.once('init', () => { void onInit(); })`. Never mark the hook callback itself `async`, and never suppress `no-misused-promises` for it.
- Running a map: result page is `"<name> - Result"` (`foundry-getting-lost.result.pageName`), `sort` is max existing sort plus `CONST.SORT_INTEGER_DENSITY`, the roll is posted with `roll.toMessage` at default visibility, then `Journal.show`. Failures show translated notifications.

## Known legacy patterns

None remain in `src/`.

## Verification checklist

Static (report actual output):

1. `npm run check` exits 0 (lint, format, JSON, `tsc --noEmit`).
2. `npm run build:all` exits 0; `dist/scripts/module.js`, `dist/styles/module.css`, `dist/languages/en.json`, `dist/templates/journal/*.hbs` exist.
3. Every new i18n key is in the language file (JSON validity is covered by `npm run check`).

Manual in Foundry (list for the user; never claim they pass until the user confirms):

- B1. Create a Lost Map page; edit name, image, divisions, flavour text; save; reopen; try divisions 1 and 6.
- B2. Run: roll appears in chat; result page is created last and shown; quadrant and division lines are correct; Show/Hide divisions toggle works.
- B3. Every existing Lost Map / Result page in the world opens read-only and renders.
- B4. dnd5e styling is present (non-dnd5e world unverified unless the user provides one).
- B5. As an Observer: Run is hidden.
- B6. Console on load: no `getting-lost` deprecation warnings.

## Gotchas

- Edit `src/`, never `dist/`. `dist/` is git-ignored build output; the release CI rebuilds it.
- `MAX_DIVISIONS` is 6 (model, sheet select and the CSS palette `--fgl-division-1..6` agree). The `divisions` field is `initial: 3`, non-nullable; existing pages with a missing value load as 3.
- System-agnostic: the `dnd5e2-journal` class is added to the sheets only when `game.system.id === 'dnd5e'`. Non-dnd5e worlds are unverified live.
- `module.json`: `compatibility.minimum` is 13, `library` is boolean `false`, and `relationships.systems` is empty because the module is system-agnostic. Do not add a system requirement.
- `module.json` `version` must stay the `#{VERSION}#` token; the release workflow fills it. Do not hard-code a version.
- `package.json` also uses `#{VERSION}#`, so npm prints that string as the version. This is expected.
- `LostMapResult` extends `LostMap` and inherits its schema; schema changes affect both subtypes and existing documents. Changing `defineSchema` or field names needs a migration plan; ask first.
- `rollTableAdjustments` is stored as a JSON string but it is copied to result pages and nothing consumes it.
- Template paths are built from `dist/templates`, so templates only load after `npm run build:all`.
- fvtt-types tracks Foundry types loosely; some casts (`as never`, `as unknown as`) in `src/scripts/logic/run-map.ts` are for that reason.
