# Enforcement kit — standards to checks

## Which check for which standard

| Standard rule | Check | JS/TS | Python | Java/Kotlin | Go | C# |
|---|---|---|---|---|---|---|
| Nesting ≤ 3, complexity ≤ 15 | lint | ESLint `max-depth`, `complexity` | Ruff `C901`, `PLR1702` | Checkstyle / detekt | gocyclo, nestif | analyzers CA1502 |
| No swallowed errors | lint | `no-empty` (allowEmptyCatch false) | Ruff `S110`, `BLE001` | detekt `SwallowedException` | errcheck | CA1031 |
| No console/print as logging in server code | lint | `no-console` | Ruff `T20` | Checkstyle regexp | forbidigo | banned API analyzer |
| No untyped input past the boundary | lint/types | `@typescript-eslint/no-explicit-any` | mypy strict | — | — | nullable enabled |
| Layers: transport → service → repository; no DB in routes | import rules | ESLint `no-restricted-syntax` with `Program:has(...)`, dependency-cruiser, eslint-plugin-boundaries | import-linter | ArchUnit, Konsist | go-arch-lint | NetArchTest |
| Modules only through their public entry | import rules | dependency-cruiser, eslint-plugin-boundaries | import-linter | ArchUnit | go-arch-lint | NetArchTest |
| Vendor SDKs only in adapters | lint | `no-restricted-imports` + per-folder `off` | import-linter forbidden | ArchUnit | depguard | banned API analyzer |
| No `fetch` in components (API client layer) | lint | `no-restricted-globals` on `*.tsx/vue/svelte` | — | — | — | — |
| API contract lint | spec lint | Spectral (OpenAPI/AsyncAPI), buf lint (proto), graphql-schema-linter | same | same | same | same |
| No breaking API change | spec diff | oasdiff, buf breaking, graphql-inspector | same | same | same | same |
| Secrets never committed | scanner | gitleaks | same | same | same | same |
| Vulnerable dependencies | scanner | OSV-Scanner, `npm/pnpm audit` | pip-audit | OWASP dep-check | govulncheck | `dotnet list package --vulnerable` |
| Code patterns (injection, unsafe APIs) | SAST | Semgrep, CodeQL | Bandit, Semgrep | Semgrep, SpotBugs | gosec | Semgrep |
| Migrations never edited | repo test | compare with base branch | same | same | same | same |

## Ratchet (baseline that only shrinks)

- **ESLint ≥ 9.24:** `eslint . --suppress-all` once → `eslint-suppressions.json` committed. New
  breaks fail; fixed breaks leave unused suppressions, which fail until
  `eslint . --prune-suppressions`. Never run `--suppress-all` again to pass a change.
- **Other tools:** store the current findings in a committed baseline file; a repo test fails on
  findings not in it and on entries no longer found (prune command), keyed by file + rule + target.
- Moved files keep their entries (follow `git mv` renames).

## ESLint template (flat config)

```js
// Engineering standards. Existing breaks live in eslint-suppressions.json; new ones fail.
{
  files: ['**/*.{ts,tsx}'],
  ignores: ['**/test/**', '**/*.test.{ts,tsx}'],
  rules: {
    'max-depth': ['error', 3],
    complexity: ['error', 15],
    'no-empty': ['error', { allowEmptyCatch: false }],
  },
},
{
  files: ['<server>/src/**/*.ts'],
  rules: {
    'no-console': 'error',
    'no-restricted-syntax': ['error', {
      // A file that builds routes (imports the web framework) must not import the database layer.
      selector: "Program:has(ImportDeclaration[source.value='express']) ImportDeclaration[importKind='value'][source.value=/^(drizzle-orm|pg|knex|typeorm|@prisma\\/client)$|\\/db$/]",
      message: 'A route file does not reach the database. Put the query in a repository or service.',
    }],
    'no-restricted-imports': ['error', { patterns: [{
      group: ['stripe', 'nodemailer', '@sendgrid/*', '@anthropic-ai/sdk', 'openai', '@aws-sdk/*', 'googleapis'],
      message: 'An outside vendor is reached only through its adapter.',
    }] }],
  },
},
{ files: ['<server>/src/<adapters folder>/**'], rules: { 'no-restricted-imports': 'off' } },
{
  // Composition root wires DB into routes; the logger and CLI scripts print.
  files: ['<server>/src/index.ts', '<server>/src/<logger>/**', '<server>/src/scripts/**'],
  rules: { 'no-restricted-syntax': 'off', 'no-console': 'off' },
},
{
  files: ['<web>/src/**/*.tsx', '<mobile>/**/*.tsx'],
  rules: { 'no-restricted-globals': ['error', { name: 'fetch', message: 'Use the API client layer.' }] },
},
```

Swap the framework (`express` → `fastify`, `koa`, `@nestjs/common`, …), DB packages, vendor list and
folders for the repo's own.

## Proving a rule

Write a throwaway file that breaks it on purpose, run the check on that file, confirm the error and
message, delete the file, confirm `git status` is clean.

## CI template (GitHub Actions, when CI is used)

```yaml
name: standards
on: [push, pull_request]
jobs:
  standards:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<pinned-sha>
        with: { fetch-depth: 0 }
      - # set up the language toolchain (pinned), install dependencies from the lockfile
      - run: <lint command>                     # includes the ratcheted standards rules
      - run: <boundary/import check>
      - run: spectral lint <spec> && oasdiff breaking <base-spec> <spec> --fail-on ERR
      - run: gitleaks git --redact --exit-code 1
      - run: osv-scanner scan source --lockfile <lockfile>
```
Pin every action by commit SHA and every scanner by version + checksum.
