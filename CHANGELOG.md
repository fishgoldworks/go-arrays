# Changelog

## 1.0.0

Initial official release, licensed under MIT.

### Added

- 60 array utilities for searching, copying, grouping, membership, stable ordering, batching, in-place mutation, structural deduplication and nested property access.
- A dependency-free distribution with CommonJS, native ES modules, TypeScript declarations and direct function imports. Every function subpath provides named and default ES module exports and a callable CommonJS export.
- Readable and minified browser bundles with source maps and licence notices.

### Contracts and compatibility

- Defined sparse-array, callback, equality, range, property-path and mutation contracts, including accessor/proxy behaviour, captured inputs and partial writes after errors.
- Destination-based mutation types, collection-specific callback receivers, type-guard narrowing and typed nested property paths.
- CommonJS support from Node.js 8.0.0; native ES modules from Node.js 12.17 in the 12.x line or 13.7; declarations for TypeScript 5.3.3 and later.

### Documentation and verification

- Complete API documentation, runnable examples, task navigation, import guides and TypeScript guidance, including structural own-property limits for nested writes.
- Source and installed-package checks for both module formats, coverage, declaration compatibility, runtime/type mutations and Chromium, Firefox and WebKit.
- Reliable test discovery and temporary-directory exclusions, independent child-test execution, pristine controls for type mutations, strict tooling options and verified candidate digests across CI jobs.
