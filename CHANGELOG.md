# Changelog

## Unreleased — 1.0.0

- Supply a complete dependency-free distribution with CommonJS, native ESM, TypeScript declarations, direct function imports and readable/minified browser bundles with source maps and licence notices.
- Provide 60 documented array utilities, including keyed grouping, membership, stable ordering, partitioning, batching, movement, explicit literal matching and nested property access.
- Define and verify sparse-array, callback, mutation, equality, range and path contracts. Preserve captured values and own result properties around accessors, proxies and inherited numeric properties; protect mutation boundaries and unsafe property paths.
- Strengthen destination-based mutation typing, callback receivers, collection unions and typed property paths. Support TypeScript 5.3.3 and later.
- Verify generated output, installed consumers, minimum supported runtimes, both module formats, documentation examples and the Chromium/Firefox/WebKit browser matrix. Exclude temporary experiments from builds and contributor checks.
- Replace the historical incomplete package layout and document breaking API changes from 0.0.1 in [MIGRATION.md](MIGRATION.md). CommonJS requires Node.js 8.0.0; native ESM requires Node.js 12.17+ in the 12.x line or 13.7+.
- Provide matching named and default ESM exports at every function subpath while preserving callable CommonJS imports.
- Use MIT for 1.0.0. The previously published 0.0.1 archive retains its GNU LGPLv3 licence.

## 0.0.1 — 2022-08-02

- Initial npm publication containing the monolithic array utility source.
- The published root referenced the absent `src/Functions` module; `src/Arrays.js` also referenced absent companion modules. No bundled declarations or standalone browser distribution were supplied.
- Published under GNU LGPLv3.
