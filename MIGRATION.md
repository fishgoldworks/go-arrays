# Upgrading to 1.0.0

This guide compares 1.0.0 with the published npm package **0.0.1 (2 August 2022)**. The intervening 0.1–0.3 versions were development drafts, not npm releases.

The 0.0.1 archive cannot load through its package root: `index.js` requires the absent `src/Functions` module. Its `src/Arrays.js` also requires absent `Types`, `Objects` and `Numbers` modules. Consequently, the source comparisons below describe the shipped source, not a working installed baseline. Applications that copied or repaired that source should check the changed contracts explicitly.

## Imports and supported environments

Load the package with `require('go-arrays')` or a native ESM default or named import. For a single function such as [`append`](docs/API.md#appendarray-values), use its subpath `go-arrays/append`. The old monolithic `go-arrays/src/Arrays` path is no longer supplied. Internal modules are private. Each function supports the four spellings documented in the [Function subpaths](README.md#function-subpaths).

CommonJS now requires Node.js 8.0.0 or later. Native ESM requires Node.js 12.17+ in the 12.x line or 13.7+. The published 0.0.1 manifest used a nonstandard `engine` field mentioning Node 0.10; that is not the current support promise. TypeScript declarations are included for TypeScript 5.3.3 or later. Browser consumers can use native modules or the self-contained readable/minified UMD bundles, with the requirements in the [browser guide](README.md#browser).

Both module formats have the same API and interoperable literal wrappers in the same realm. Function reference identity can differ between CommonJS, ESM and browser bundles. No runtime dependencies are installed.

## API changes

The current API contains 60 functions. These names from the old source are absent:

| Old name                                                                     | Migration                                                                                                                                                      |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `difference`                                                                 | Use [`diff`](docs/API.md#diffarrays); subtraction retains strict-identity occurrence counts.                                                                   |
| `intersection`                                                               | Use [`intersect`](docs/API.md#intersectarrays); results follow the first input's order and minimum occurrence counts.                                          |
| `isEmpty`, `isNonEmpty`, `isBlank`, `isNonBlank`, `isArrayOf`                | Validate the accepted input domain in the application, then use length or a suitable predicate. There are no direct exported replacements.                     |
| `checkNonEmpty`, `checkNonBlank`, `checkArrayOf`, `checkIndex`, `checkRange` | Perform application-specific assertions. Public operations validate their own inputs and bounds.                                                               |
| `isEqual`, `equals`, `areEqual`                                              | Use an explicit equality policy in the application. [`unique`](docs/API.md#uniquearray-equals) deduplicates values and is not an equality-testing replacement. |
| `toString`                                                                   | Choose an explicit element conversion and separator, such as `values.map(String).join(',')`; this does not reproduce the old absent `Objects.toString` helper. |
| `EMPTY_ARRAY`                                                                | Create an application-owned empty array; freeze it if immutability is required.                                                                                |

Added APIs include [`literal`](docs/API.md#literalvalue), [`chunk`](docs/API.md#chunkarray-size), [`partition`](docs/API.md#partitionarray-predicate), [`move`](docs/API.md#movearray-fromindex-toindex), [`uniqueBy`](docs/API.md#uniquebyarray-keyselector), [`countBy`](docs/API.md#countbyarray-keyselector), [`keyBy`](docs/API.md#keybyarray-keyselector-options), [`groupBy`](docs/API.md#groupbyarray-keyselector), [`includeBy`](docs/API.md#includebyarray-keys-keyselector), [`excludeBy`](docs/API.md#excludebyarray-keys-keyselector), [`orderBy`](docs/API.md#orderbyarray-rules), [`getEach`](docs/API.md#geteacharray-proppath-defaultvalue) and [`setEach`](docs/API.md#seteacharray-proppath-value). See the [full API](docs/API.md) for signatures and examples.

## Behaviour to check when upgrading

- **Inputs and mutation:** read-only helpers accept validated non-function array-like values with an integer length from 0 through 2^32 − 1. Mutators require actual arrays and return the original array. Invalid lengths and unsafe paths fail explicitly; accessor/callback errors propagate and earlier writes are not rolled back.
- **Search callbacks:** predicates use truthiness, whereas the old search source tested `=== true`. Callbacks are synchronous, receive the value, original index and collection, and use the original collection as their receiver. Traversal captures its initial length. Literal searches skip holes; predicates can see them as `undefined`.
- **Matching shorthand:** functions in overloaded matching slots are predicates. All-match target arrays supply alternatives in source order. Use [`literal`](docs/API.md#literalvalue) as in `literal(fn)` for callable data, or `literal(array)` to force an array to be one value in an alternatives slot. Searches use strict identity, so `NaN` does not match itself.
- **Search results:** [`search`](docs/API.md#searcharray-target-fromindex) and [`searchLast`](docs/API.md#searchlastarray-target-fromindex) return `{ index, value }` or `undefined`; [`searchAll`](docs/API.md#searchallarray-target-fromindex) returns matching records in source order. The old reverse-search helper returned values despite its record-shaped documentation. Do not depend on that defect or target-by-target ordering from its old all-search loop.
- **Ranges and copies:** search starts and most ranges accept end-relative negatives; range ends are exclusive. [`iterator`](docs/API.md#iteratorarray-fromindex-toindex-step) uses absolute bounds. Copies use ordinary arrays and preserve the documented holes, without caller species constructors. Review sparse-array handling per operation instead of assuming all helpers treat holes alike.
- **Equality:** [`unique`](docs/API.md#uniquearray-equals) uses its documented structural comparison for supported values, including cycles and graph topology, or an explicit comparator. It no longer delegates to the missing `Objects.equals` module. Keyed operations use SameValueZero; [`union`](docs/API.md#unionarrays), [`intersect`](docs/API.md#intersectarrays) and [`diff`](docs/API.md#diffarrays) use strict-identity multiset counts. These are intentionally different policies.
- **Property paths:** [`getEach`](docs/API.md#geteacharray-proppath-defaultvalue) and [`setEach`](docs/API.md#seteacharray-proppath-value) traverse own properties. Writes reject prototype-related segments, preserve shared references, and may create permitted missing parents. Use the path examples and TypeScript constraints in the API reference.
- **Types:** mutation types derive permitted values from the destination. Readonly targets and known incompatible callbacks are rejected. Model sparse or deletion-prone values with `undefined`; broad aliases, explicit type widening, assertions and `any` cannot recover erased information. Long heterogeneous ordering rules should be separately typed readonly tuples.

## Licence

The published 0.0.1 archive declares GNU LGPLv3 and includes that licence. Version 1.0.0 uses the existing [MIT licence](LICENSE.md), as confirmed by the owner for this release. This does not change the licence attached to the older published archive.
