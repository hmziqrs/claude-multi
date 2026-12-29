# AGENTS.md

- Bun only: `bun install`, `bun add`, `bun run <script>`, `bunx`. npm appears only in the publish and install-test workflows.
- The root package is the published CLI (`src/`, `bin/`, `test/`). `web/` is the private site workspace. A website package never goes into the root `package.json`.
- The CLI runs on Node 22+ and on Bun, on macOS, Linux and Windows. Do not use Bun APIs in `src/`.
- After every edit run `bun run lint`. Before you finish run `bun run check`. Fix what they report; never add a suppression or loosen a rule.
- `src/` prints through `print` and `printError` in `src/output.ts`, never `console`.
- Never use `../` imports: `@/*` is the CLI's `src/` in both workspaces, and the site adds `#brand/*`, `#src/*` and `#root/*`.
- Provider templates live in `src/templates`. The site reads its provider tables from there.
- Every site URL is permanent. A page that moves gets a rule in `web/public/_redirects`.
- A new `version` in `package.json` publishes to npm on the next push to `master`. Put changelog entries under `## [Unreleased]` until a release is asked for.
- Before building UI run `bunx hmziq-brand find "<need>" --compact` in `web/` and use the piece it names. Run `bunx hmziq-brand families --compact` before adding any component, and use a recipe from `bunx hmziq-brand show <Name> --section recipes` instead of a component that only presets another one.
- Load the `code-comments` skill before writing, editing or reviewing code, and `antislop-copy` before writing site or README copy. `bunx hmziq-brand init` in `web/` installs the `brand-ui` skill.
