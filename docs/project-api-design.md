# API design decisions

The current public contract is maintained in [Full API documentation](API.md). This guide explains the design constraints behind that contract.

The public surface contains 60 functions. Preserve matching shorthand, mutator identity, equality and multiset policies. Runtime dependencies remain zero. CommonJS consumers require Node 8.0.0+, contributor tools require Node 22.16.0+, and declarations support TypeScript 5.3.3+.

## Contracts

- Mutation typings derive writable element types only from the destination. Supplied values, matchers and replacements do not widen them.
- Optional [`flat`](API.md#flatarray-depth--1) depths include depth 1 when `undefined` is possible.
- Static [`setEach`](API.md#seteacharray-proppath-value) paths reject creation of typed parents with required sibling fields that the path does not initialise. Dynamic paths remain explicitly dynamic. Single-required-field optional containers remain usable; array elements can be absent even if their element type is nonnullable.
- The [`partition`](API.md#partitionarray-predicate) guard overload narrows the negative side with `Exclude`. ESM exports mirror the public CJS type aliases and generic arities.
- [`groupBy`](API.md#groupbyarray-keyselector) returns `Map<K, T[]>`. [`includeBy`](API.md#includebyarray-keys-keyselector) and [`excludeBy`](API.md#excludebyarray-keys-keyselector) take a collection, an array-like or iterable collection of keys, and a selector. All use SameValueZero, skip holes, snapshot input traversal length, call selectors once per present item with the usual `this`/value/index/source contract, retain source order/references, and do not mutate inputs. Iterable key input supports `Set`; array-like keys skip holes. Key membership is snapshotted before callbacks, even when supplied a `Set`.
- [`orderBy`](API.md#orderbyarray-rules) accepts ordered rule objects: `select`, `order` (`asc` by default, or `desc`), `nulls` (`last` by default, or `first`) and optional `compare`. Returns a dense new array of present input values; keys computed once per item/rule. Stable ties. Native keys are homogeneous number/bigint/string/boolean per rule, without coercion. `null`, `undefined` and numeric `NaN` form one missing class, whose placement is independent of direction. Custom comparators receive nonmissing keys and must return finite numbers; normalise other domain values in the selector or supply a comparator. Validate configuration even for empty inputs. Empty rules produce a dense ordered copy.
- [`keyBy`](API.md#keybyarray-keyselector-options) preserves duplicate policy and throws an `Error` with `code` set to `GO_ARRAYS_DUPLICATE_KEY`, plus `key`, `index` and `firstIndex` on error-policy collisions; arbitrary keys are never stringified.
- [`literal`](API.md#literalvalue) uses a versioned identity registry shared by compatible copies and both module formats in the same JS global/realm. It does not inspect target objects/proxies or recognise forged shapes. The registry is not a security boundary, serialisation format or cross-realm transport.
- Generate true ESM leaf/internal modules from the authoritative CJS modules using a fail-closed build script. Conditional exports resolve real ESM leaves, not the CJS root; preserve all existing import spellings. CJS and ESM functions need not have reference identity. Runtime semantics and literal interoperability must agree. TypeScript declarations follow both module formats.

## Non-goals

No async schedulers, numeric/random utilities, currying, zip/window APIs or changes to existing multiset semantics. No claimed speedups or bundler support without executed checks.
