# Version Pins

Packages intentionally held back from latest, with rationale.

| Package     | Pinned | Latest  | Reason                                                                                                                                                                     |
| ----------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pnpm        | 8.15.0 | 10.33.3 | pnpm 9/10 changed lockfile format (v9). Upgrading requires full lockfile regeneration and risks breaking workspace protocol resolution. pnpm 8 is stable for this project. |
| eslint      | 8.56.0 | 10.3.0  | ESLint 9+ requires flat config migration. Current project has no eslint config. Needs full setup before major bump.                                                        |
| husky       | 8.0.3  | 9.1.7   | Husky 9 changed install approach (no longer uses `husky install`). `prepare` script needs update.                                                                          |
| turbo       | 1.12.0 | 2.9.9   | Turbo 2 has breaking config changes (turbo.json schema, pipeline → tasks rename). Needs migration guide review.                                                            |
| typescript  | 5.3.3  | 6.0.3   | TypeScript 6 is a major release with potential breaking type changes across 14+ services. Requires staged migration.                                                       |
| electron    | 28.1.3 | 41.5.0  | Electron 28 → 41 is 13 major versions. Desktop wrapper needs compatibility testing.                                                                                        |
| lint-staged | 15.2.0 | 16.4.0  | lint-staged 16 has breaking changes to config format.                                                                                                                      |

**Bumped this run:** @types/node (20→24), prettier (3.2→3.8), tsx (4.7→4.21)

Last reviewed: 2026-05-04
