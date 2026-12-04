# Contributing

Use the contributor default in `.nvmrc` (Node.js 24.20.0). CI also checks the
Node.js 22.16 contributor floor on Windows and Linux. Contributor tooling requires
Node.js 22.16 or later; published CommonJS consumers need Node.js 8.0.0 or later.
CI pins Ubuntu 24.04 because the locked Playwright 1.57 browser installer does not
support Ubuntu 26.04; Windows coverage remains on the current hosted image.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run build
npm test
npm run test:esm
npm run coverage
npm run coverage:esm
npm run test:types
npm run test:tooling
npm run test:package
npm run test:mutations
npm run test:mutations:types
npm run test:esm-context
npm run verify
```

The runtime tests use Node's built-in test runner and require no installed dependencies. Type checks use the exactly pinned TypeScript development dependency. `verify` checks generated ESM drift and syntax, runs the complete suite in CJS and ESM modes with separate coverage gates, checks declarations with normal and exact optional properties, installs an actual packed artefact offline, and performs targeted runtime/type mutation checks. A Node VM module-context check exercises the native import graph without Node runtime globals; that test intentionally uses Node's experimental VM-module facility and is not a real-browser or bundler test. The package test reruns the whole suite in both formats against the installed artefact and checks all 240 CJS and 240 ESM leaf specifiers plus consumer-side TypeScript resolution. Mutation checks deliberately reintroduce targeted runtime and declaration defects in disposable copies and require contract assertions to fail. The complete consumer distribution is generated in ignored `package/`; edit `src` and declarations in the checkout, then run `npm run build`. Install the built directory or tarball for consumer testing.

Runtime scenarios execute against the module format selected by the test command; interoperability/export tests intentionally exercise both formats. Bounded-enumeration and seeded tests use independent references. The [testing guide](https://github.com/fishgoldworks/go-arrays/blob/master/docs/project-testing.md) explains the finite domains and exclusions. Each export must have an entry in the executable input-contract registry. These checks do not enumerate arbitrary callback/proxy executions or all possible input sizes.

Coverage thresholds apply to runtime source and entry points: 100% lines, 99.7% branches and 100% functions. Coverage measures execution, not correctness; seeded reference comparisons and explicit behavioural assertions complement it.

## Documentation and commands

`npm run docs` regenerates the README and full API reference from `scripts/README.template.md` and `scripts/API.template.md`, package metadata, and the public exports. `npm run test:docs` checks freshness without writing and validates the existing examples. Edit the templates when changing prose. The full reference supplies the README summary; maintain source and declaration tooltips alongside API contract changes.

`npm run verify` builds first and runs the complete non-browser checks, including coverage, declarations, generated artefacts and an installed-package consumer. Coverage runs the same runtime suite as `npm test`. `npm run verify:all` adds native-module, DOM/realm, readable/minified bundle and executable README checks in Chromium, Firefox and WebKit, using the same packed candidate. Without a supplied archive, `verify` packs one release candidate in `artifacts/`, records its SHA-256 and checks the digest before and after every subsequent verification stage. A replaced archive fails verification. The gate prints the verified digest when all required stages succeed. After all gates pass, the verifier writes the original digest and archive basename to a `.tgz.sha256` sidecar. CI transports both exact files and compares the complete digest record before either downstream consumer matrix installs the archive. The sidecar describes the last successful verification; recheck it after repacking. `pack:package` creates a real archive even when npm dry-run is inherited. It prepares the archive in a fresh staging directory and replaces/reports the candidate only after npm produces a complete file. npm failures preserve the previous candidate; cleanup errors after replacement identify the installed archive. The private development root rejects packing/publication; `npm run pack:package` builds fresh output once, validates it and packs `package/` without lifecycle recursion. The verifier uses the internal pack-only helper after its own build.

Both `npm run verify -- --tarball PATH` and `npm run verify:all -- --tarball PATH` consume the exact retained archive without repacking it. Source checks still rebuild the generated package, then the installed-package gate proves that the archive matches current source. Keep supplied archives outside generated `package/`, including symlink targets; missing or non-file archives fail before checks. Candidate hashes are checked before and after every gate.

`test:package -- --tarball PATH` compares the installed file inventory and bytes with a fresh in-memory rendering of the current source, declarations, documentation and package generator. It does not use the on-disk `package/` directory as an oracle. A matching stale directory and stale tarball therefore cannot validate each other. An explicitly supplied candidate can be checked without an existing `package/` directory; verification does not rebuild or replace that tarball. Keep `test:artifacts` for checking the local generated tree. Always use `pack:package` to refresh the candidate after source or packaged-documentation changes, even when the package version stays the same.

Go Arrays retains esbuild for its existing staged bundling and minification workflow. It preserves function names and disables syntax folding to protect observable property reads and `document.all` semantics. Artifact checks verify compression and loader contracts; the real-browser matrix exercises both bundles. A second minifier would add another transformation without supplying a missing required check.

The ESM suite has its own `coverage:esm` gate. `test:syntax`, `test:esm-context`, and both mutation checks remain required; the VM context check does not claim real-browser execution.

The build converts the maintained CommonJS modules into a native ESM graph and declarations. It stages the complete output, evaluates the staged module graph, and restores the previous files on replacement failure. If restoration fails, the error identifies the retained backup. `test:build` exercises these failure paths; `test:artifacts` checks generated-file freshness without writing. Generated files live under `package/esm/` and `package/index.mjs`; physical root leaf wrappers preserve Node 8 resolution, and explicit export entries retain native ESM and declaration routing on Node 12.17; standalone readable/minified UMD files and maps live under `package/dist/`. esbuild generates these complete browser outputs and Playwright runs both files and the README example in Chromium, Firefox and WebKit. Install the pinned engines with `npx playwright install chromium firefox webkit`. Importing matching modules initializes the documented literal registry, so the package makes no blanket side-effect-free claim.

## Local package installation

```sh
npm run pack:package
npm install ./artifacts/go-arrays-1.0.0.tgz
```

To select an actual older executable, run `npm run test:runtime -- --node /path/to/node --tarball /path/to/go-arrays-1.0.0.tgz`; add `--esm` where unflagged native ESM is supported. The modern orchestrator installs the supplied tarball offline, prints its SHA-256, and runs JavaScript and compiled TypeScript consumers on that executable. Missing supplied tarballs fail without repacking. Completion markers protect every consumer, including asynchronous ESM imports. Node 8.0.0 and 8.17.0 cover CommonJS; native ESM is checked on Node 12.17.0 and 13.7.0 as well as later releases. Go Arrays [`sort`](docs/API.md#sortarray-comparefn) follows the host sorting implementation. [`orderBy`](docs/API.md#orderbyarray-rules) explicitly preserves ties even on Node 8.

## Executable formatting and lint

`lint` requires zero ESLint/TypeScript warnings; `format:check` checks Prettier formatting
for maintained JS/TS, JSON and CI configuration. Both run in verify and CI.
Git attributes keep text checkouts on LF to match Prettier, including when Windows Git enables `core.autocrlf`. Retained `.tgz` comparison fixtures stay binary.

Generated package files and canonical Markdown examples retain their generator-owned
format. `format` applies the same configuration.

The upstream JSDoc and statement-padding rules separate documented units, setup,
blocks and final returns. Conditional returns use braces. `scripts/readability.mjs`
preserves next-line directive targets and counted coverage spans during spacing
fixes; `test:tooling` checks the actual JS, TypeScript and declaration configuration,
correctness diagnostics, exclusions and stable output on a second formatting cycle.
The externally owned README checker retains correctness lint without local spacing
changes. `format` remains the shared Prettier command; use `lint:fix` explicitly for
ESLint fixes, then `format` and the read-only checks.

Maintainer-owned exceptions preserve sparse-array fixtures, type-only assertions and
callback `this` type checks, and the public `Function` exclusion in `index.d.ts`.
The literal-registry intrinsic-brand failure retains its documented stable error on
Node 8. These narrow compatibility cases remain covered by runtime/type suites; review
them if their contracts change. Published relative imports intentionally use no
application alias. Mutation anchors match exact tokens across formatter whitespace.

The branch floor is 99.7%, below full branch execution to retain the documented unreachable/fallback allowance; line and function coverage remain enforced at 100%.

## Verification infrastructure regressions

`npm run test:tooling` exercises the verifier itself using small disposable fixtures and real Node/compiler subprocesses. It is a separate contributor-tooling gate in `verify`, not part of the published library's runtime test count. It needs the pinned TypeScript development dependency, as do the mutation tools.
Standard test commands clear inherited Node test-worker context before launching independent gates, preventing nested-test skips from appearing as success. Compiler and runtime selection options reject duplicates; benchmarks reject unsupported formats and extra arguments.

The same gate runs benchmark command regressions for directory entry resolution,
CJS/ESM success controls, isolated worker failures and empty workload selection.

Each runtime mutation now runs its selected test on the pristine disposable copy first. It must pass exactly once, without skip/todo status. The source edit must identify one executable token span and remain syntactically valid. A mutation is credited only when the same selected test fails with an assertion and the structured test-runner summary agrees. Unrelated hooks, missing test selection, duplicate names, ordinary errors and premature termination are not successful detections. Node's inspect-only serialization of assertions with function-valued data is recognized only within the selected assertion event.

Type mutations first compile each distinct pristine fixture with the mutation compiler options. Every reported error must come from the mapped consumer fixture; declaration, global, dependency and unrelated diagnostics cannot establish a detection.

Mutation workers stop scheduling further cases after a failure and drain all already-started workers before removing temporary files. Native test-worker timeouts are backed by a supervisor watchdog. These checks establish evidence for the targeted regressions, not an exhaustive mutation score. Pristine controls and syntax checks deliberately add verification work; no speedup is claimed.

Run `npm ci` before contributor gates. A failed dependency install, lint/format command, or unavailable environment is an outstanding check, never a passing release gate. Current release status and remaining gates are recorded in the shared `../library-status.md` tracker. Keep temporary execution logs outside this library. Directories named `temp` or `.tmp` at any depth are reserved for local experiments: they remain untouched and are excluded from build, package, lint, formatting, syntax, test discovery and coverage. Builds also reserve case variants of these names on Windows. Production imports into these directories are rejected.

## TypeScript compatibility

The deferred inference helper preserves destination types, callable-target validation and replacement callback inference. TypeScript 5.2 loses callable-target rejection cases.

Run `npm run test:types -- --compiler /path/to/typescript/lib/tsc.js --package /path/to/installed/go-arrays` to check an external compiler against a built or installed package. The default uses the pinned development compiler. The same inference and rejection fixtures are reused for the supported minimum (5.3.3), the pinned compiler (5.8.3), TypeScript 6.0.3 and TypeScript 7.0.2; CI checks the exact candidate tarball with each. The development compiler stays on 5.8.3 because build and mutation tools use its stable compiler API. Legacy checks adapt fixture extensions and import syntax only where needed. TypeScript 6 requires its deprecation acknowledgement for legacy Node10 resolution; TypeScript 7 removed that mode, so the runner explicitly reports it as skipped while retaining every supported modern mode with normal and exact optional properties. Compilation failures still propagate. Node16/NodeNext, Bundler and exact optional properties remain enabled in the configurations that support them.

The development manifest pins a minimatch 11.0.1 override to address GHSA-g3hv-75wg-m249 until ESLint and typescript-eslint adopt the patched major. Their used matching APIs remain available; lint, ignore-scope regressions and the Node 22.16 contributor checks cover this override. It is not part of the consumer package.
